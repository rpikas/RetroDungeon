using Adnd.Core.Adventures;
using Adnd.Data.Adventures;
using Xunit;

namespace Adnd.Tests;

public sealed class AdventureSystemTests : IDisposable
{
    private const string Id = "TEST_ADVENTURE";

    private readonly string _root = Path.Combine(Path.GetTempPath(), "adventures-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;

    public AdventureSystemTests()
    {
        _repository = new AdventureRepository(Path.Combine(_root, "content"), Path.Combine(_root, "states"));

        Content("adventure.json", """
            {
              "Id": "TEST_ADVENTURE", "Name": "Test",
              "RecommendedLevels": { "Minimum": 1, "Maximum": 3 },
              "StartingRegionId": "LANDS", "StartingLocationId": "INN",
              "VictoryCondition": { "Flag": "Won", "Equals": true },
              "InitialFlags": { "Won": false, "Visits": 0, "Mood": "calm" }
            }
            """);
        Content("regions.json", """[ { "Id": "LANDS", "Name": "Lands", "MovementType": "NodeGraph" } ]""");
        Content("locations.json", """
            [
              { "Id": "INN", "RegionId": "LANDS", "Name": "Inn", "Links": [ "YARD" ] },
              { "Id": "YARD", "RegionId": "LANDS", "Name": "Yard", "EntryEventIds": [ "YARD_ENTER" ] }
            ]
            """);
        Content("events.json", """
            [ { "Id": "YARD_ENTER", "Trigger": "OnEnter",
                "Conditions": [ { "Flag": "Won", "Equals": false } ],
                "Actions": [ { "Type": "StartEncounter", "Target": "GUARDS" } ] } ]
            """);
        Content("encounters.json", """
            [ { "Id": "GUARDS", "Groups": [ { "MonsterId": "Goblin", "CountExpression": "2d6+1" } ] } ]
            """);
        Content("antagonists.json", """
            [ { "Id": "FOE", "Name": "Foe", "MonsterId": "Vampire", "StartingLocationId": "YARD",
                "KnowledgeCheckChancePercent": 60, "CheckPhases": [ "Dusk" ] } ]
            """);
    }

    public void Dispose()
    {
        if (Directory.Exists(_root)) Directory.Delete(_root, true);
    }

    [Fact]
    public void Definition_loads_all_its_files()
    {
        var definition = _repository.LoadDefinition(Id);

        Assert.Equal((FlagValue)true, definition.VictoryCondition!.ExpectedValue!.Value);
        Assert.Equal(AdventureActionType.StartEncounter, definition.Events.Single().Actions.Single().Type);
        Assert.Equal("Goblin", definition.Encounters.Single().Groups.Single().MonsterId);
        Assert.Equal(DayPhase.Dusk, definition.Antagonists.Single().CheckPhases.Single());
    }

    [Fact]
    public void Missing_definition_file_names_the_file()
    {
        File.Delete(Path.Combine(_root, "content", Id, "locations.json"));

        var error = Assert.Throws<FileNotFoundException>(() => _repository.LoadDefinition(Id));

        Assert.Contains("locations.json", error.Message);
    }

    [Fact]
    public void Invalid_definition_reports_every_problem_with_file_and_id()
    {
        Content("locations.json", """
            [
              { "Id": "INN", "RegionId": "NOWHERE", "Name": "Inn", "X": 1 },
              { "Id": "inn", "RegionId": "LANDS", "Name": "Copy" },
              null
            ]
            """);
        Content("encounters.json", """[ { "Id": "GUARDS", "Groups": [ { "MonsterId": "", "CountExpression": "many" } ] } ]""");

        var errors = Assert.Throws<AdventureValidationException>(() => _repository.LoadDefinition(Id)).Errors;

        void Reported(params string[] parts)
            => Assert.Contains(errors, e => parts.All(e.Contains));

        Reported("locations.json", "INN", "NOWHERE");
        Reported("locations.json", "INN", "X and Y");
        Reported("locations.json", "duplicate");
        Reported("locations.json", "#2", "null");
        Reported("encounters.json", "GUARDS", "MonsterId");
        Reported("encounters.json", "GUARDS", "many");
        Reported("antagonists.json", "FOE", "YARD");
    }

    [Theory]
    [InlineData("events.json", """[ { "Id": "YARD_ENTER" } ]""")]
    [InlineData("events.json", """[ { "Id": "YARD_ENTER", "Trigger": 0 } ]""")]
    [InlineData("regions.json", """[ { "Id": "LANDS", "Name": "Lands" } ]""")]
    [InlineData("regions.json", """[ { "Id": "LANDS", "Name": null, "MovementType": "Grid" } ]""")]
    [InlineData("regions.json", "not json")]
    public void Malformed_definition_json_names_the_file(string file, string json)
    {
        Content(file, json);

        var error = Assert.Throws<AdventureValidationException>(() => _repository.LoadDefinition(Id));

        Assert.Contains(file, error.Message);
    }

    [Fact]
    public void State_round_trips_without_touching_the_content()
    {
        var definition = _repository.LoadDefinition(Id);
        Assert.Null(_repository.LoadState(Id));
        var state = AdventureState.CreateNew(definition, 42);
        state.CurrentLocationId = "YARD";
        state.ElapsedTurns = 7;
        state.Flags["Won"] = true;
        state.Flags["Visits"] = 2;
        state.CompletedEvents.Add("YARD_ENTER");
        state.CollectedItems.AddRange(["Torch", "Torch"]);
        state.LocationStates["YARD"] = new LocationState { Locked = true };
        state.Antagonists["FOE"].Status = AntagonistStatus.InTomb;
        state.FortuneConfiguration = new() { ["Sword"] = "INN" };
        var content = ContentSnapshot();

        _repository.SaveState(Id, state, definition);
        var loaded = _repository.LoadState(Id, definition)!;

        Assert.Equal("YARD", loaded.CurrentLocationId);
        Assert.Equal(7, loaded.ElapsedTurns);
        Assert.Equal((FlagValue)true, loaded.Flags["Won"]);
        Assert.Equal((FlagValue)2L, loaded.Flags["Visits"]);
        Assert.Equal((FlagValue)"calm", loaded.Flags["Mood"]);
        Assert.Contains("YARD_ENTER", loaded.CompletedEvents);
        Assert.Equal(["Torch", "Torch"], loaded.CollectedItems);
        Assert.True(loaded.LocationStates["YARD"].Locked);
        Assert.Equal(AntagonistStatus.InTomb, loaded.Antagonists["FOE"].Status);
        Assert.Equal("INN", loaded.FortuneConfiguration!["Sword"]);
        Assert.Equal((FlagValue)false, definition.InitialFlags["Won"]);
        Assert.Equal(content, ContentSnapshot());
    }

    [Fact]
    public void Invalid_state_is_not_saved_over_a_good_one()
    {
        var definition = _repository.LoadDefinition(Id);
        var state = AdventureState.CreateNew(definition, 1);
        _repository.SaveState(Id, state, definition);
        state.CurrentLocationId = "NOWHERE";

        Assert.Throws<AdventureValidationException>(() => _repository.SaveState(Id, state, definition));

        Assert.Equal("INN", _repository.LoadState(Id)!.CurrentLocationId);
    }

    [Theory]
    [InlineData("""{ "AdventureId": "TEST_ADVENTURE" }""")]
    [InlineData("""{ "AdventureId": "TEST_ADVENTURE", "Version": 1 }""")]
    [InlineData("""{ "Version": 99 }""")]
    [InlineData("""{ "Version": "1" }""")]
    [InlineData("""{ "Version": 1, "Version": 1 }""")]
    [InlineData("[]")]
    public void Broken_or_newer_state_is_rejected_with_the_file_name(string json)
    {
        StateFile(json);

        var error = Assert.Throws<AdventureValidationException>(() => _repository.LoadState(Id));

        Assert.Contains("adventure-state.json", error.Message);
    }

    [Fact]
    public void Old_state_is_migrated_one_version_at_a_time()
    {
        StateFile("""
            { "AdventureId": "TEST_ADVENTURE", "Version": 1, "Status": "InProgress",
              "CurrentRegionId": "LANDS", "Place": "INN", "RandomSeed": 5 }
            """);
        var migrator = new AdventureStateMigrator(3, new Dictionary<int, Action<System.Text.Json.Nodes.JsonObject>>
        {
            [1] = json => { json["CurrentLocationId"] = json["Place"]!.GetValue<string>(); json.Remove("Place"); },
            [2] = json => json["ElapsedTurns"] = 10
        });
        var repository = new AdventureRepository(Path.Combine(_root, "content"), Path.Combine(_root, "states"), migrator);

        var state = repository.LoadState(Id)!;

        Assert.Equal(3, state.Version);
        Assert.Equal("INN", state.CurrentLocationId);
        Assert.Equal(10, state.ElapsedTurns);
    }

    [Fact]
    public void Same_seed_rolls_the_same_sequence_and_resumes_after_reload()
    {
        var definition = _repository.LoadDefinition(Id);
        var uninterrupted = new AdventureDice(AdventureState.CreateNew(definition, 1258407));
        var expected = Enumerable.Range(0, 40).Select(_ => uninterrupted.Roll(100)).ToList();

        var state = AdventureState.CreateNew(definition, 1258407);
        var dice = new AdventureDice(state);
        var actual = Enumerable.Range(0, 15).Select(_ => dice.Roll(100)).ToList();
        _repository.SaveState(Id, state);
        var resumed = new AdventureDice(_repository.LoadState(Id)!);
        actual.AddRange(Enumerable.Range(0, 25).Select(_ => resumed.Roll(100)));

        Assert.Equal(expected, actual);
        Assert.All(actual, roll => Assert.InRange(roll, 1, 100));
        var other = new AdventureDice(AdventureState.CreateNew(definition, 1));
        Assert.NotEqual(expected, Enumerable.Range(0, 40).Select(_ => other.Roll(100)).ToList());
    }

    [Theory]
    [InlineData("3", 3, 3)]
    [InlineData("d4", 1, 4)]
    [InlineData("2d6+1", 3, 13)]
    [InlineData("1d4-2", 0, 2)]
    public void Count_expressions_roll_within_their_range(string text, int minimum, int maximum)
    {
        Assert.True(DiceExpression.TryParse(text, out var expression));
        var dice = new AdventureDice(new AdventureState { RandomSeed = 3 });

        var rolls = Enumerable.Range(0, 500).Select(_ => expression!.Roll(dice)).ToList();

        Assert.Equal(minimum, rolls.Min());
        Assert.Equal(maximum, rolls.Max());
    }

    [Theory]
    [InlineData("../other")]
    [InlineData("")]
    public void Adventure_id_cannot_escape_the_adventure_folders(string id)
        => Assert.Throws<ArgumentException>(() => _repository.LoadState(id));

    private void Content(string file, string json)
    {
        var folder = Path.Combine(_root, "content", Id);
        Directory.CreateDirectory(folder);
        File.WriteAllText(Path.Combine(folder, file), json);
    }

    private void StateFile(string json)
    {
        var folder = Path.Combine(_root, "states", Id);
        Directory.CreateDirectory(folder);
        File.WriteAllText(Path.Combine(folder, "adventure-state.json"), json);
    }

    private List<string> ContentSnapshot()
        => Directory.GetFiles(Path.Combine(_root, "content"), "*", SearchOption.AllDirectories)
            .Order()
            .Select(File.ReadAllText)
            .ToList();
}
