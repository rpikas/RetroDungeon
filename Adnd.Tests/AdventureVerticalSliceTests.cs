using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Data.Adventures;
using Xunit;

namespace Adnd.Tests;

/// <summary>Plays the shipped first slice of I6 with a stand-in for screen and combat.</summary>
public sealed class AdventureVerticalSliceTests : IDisposable
{
    private const string Id = "I6_Ravenloft";

    private readonly string _states = Path.Combine(Path.GetTempPath(), "adventure-slice-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;
    private readonly FakeHost _host = new();
    private readonly AdventureDefinition _definition;
    private AdventureManager _manager;

    public AdventureVerticalSliceTests()
    {
        _repository = new AdventureRepository(Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures"), _states);
        _definition = _repository.LoadDefinition(Id);

        // The story alone: time and wandering monsters have their own tests.
        foreach (var region in _definition.Regions)
        {
            region.EncounterCheckEveryTurns = 0;
            region.TurnsPerMove = 1;
        }

        _definition.Antagonists.ForEach(a => a.CheckPhases.Clear());

        _manager = new AdventureManager(_definition, AdventureState.CreateNew(_definition, 1), _host);
        _manager.Begin();
    }

    public void Dispose()
    {
        if (Directory.Exists(_states)) Directory.Delete(_states, true);
    }

    [Fact]
    public void Entry_and_exit_events_happen_once()
    {
        Assert.Equal(1, _host.Count("INN_ARRIVAL"));

        Walk("OLD_ROAD", "START_INN", "OLD_ROAD", "START_INN");

        Assert.Equal(1, _host.Count("INN_ARRIVAL"));
        Assert.Equal(1, _host.Count("INN_DEPARTURE"));
        Assert.Contains("OLD_ROAD", _manager.State.VisitedLocations);
        Assert.Equal(4, _manager.State.ElapsedTurns);
    }

    [Theory]
    [InlineData(CombatOutcome.Escaped)]
    [InlineData(CombatOutcome.Defeat)]
    public void Guard_drives_back_a_party_that_does_not_win_and_waits_for_the_next_try(CombatOutcome outcome)
    {
        Walk("OLD_ROAD", "CROSSROADS");
        _host.Outcome = outcome;

        Assert.Equal(AdventureMoveResult.Repelled, _manager.MoveTo("CASTLE_GATE"));
        Assert.Equal(AdventureMoveResult.Repelled, _manager.MoveTo("CASTLE_GATE"));

        Assert.Equal("CROSSROADS", _manager.State.CurrentLocationId);
        Assert.Equal(2, _host.Fights.Count);
        Assert.Empty(_manager.State.DefeatedEncounters);
        Assert.DoesNotContain("GATE_GUARD", _manager.State.CompletedEvents);
        Assert.All(_host.Fights, fight =>
        {
            Assert.Equal("Zombie", fight.Single().MonsterId);
            Assert.InRange(fight.Single().Count, 3, 6);
        });
    }

    [Fact]
    public void Courtyard_opens_only_with_the_key_and_progress_survives_reload()
    {
        Walk("OLD_ROAD", "CROSSROADS", "CASTLE_GATE");
        Assert.Contains("GATE_GUARDS", _manager.State.DefeatedEncounters);
        Assert.True(_manager.Interact());
        Assert.Equal(1, _host.Count("GATE_NEEDS_KEY"));
        Assert.Equal(AdventureMoveResult.Locked, _manager.MoveTo("K1_FRONT_COURTYARD"));
        Assert.Equal(AdventureMoveResult.NotReachable, _manager.MoveTo("START_INN"));

        Walk("CROSSROADS");
        Assert.True(_manager.Search());
        Assert.False(_manager.Search());
        Walk("CASTLE_GATE");
        Assert.True(_manager.Interact());
        Walk("K1_FRONT_COURTYARD");

        _repository.SaveState(Id, _manager.State, _definition);
        _manager = new AdventureManager(_definition, _repository.LoadState(Id, _definition)!, _host);

        Assert.Equal("K1_FRONT_COURTYARD", _manager.State.CurrentLocationId);
        Assert.Equal("CASTLE_COURTYARD", _manager.State.CurrentRegionId);
        Assert.Equal(["GATE_KEY"], _manager.State.CollectedItems);
        Assert.Equal((FlagValue)true, _manager.State.Flags["CastleEntered"]);
        Walk("CASTLE_GATE", "K1_FRONT_COURTYARD");
        Assert.Equal(1, _host.Count("CASTLE_ARRIVAL"));
        Assert.Single(_host.Fights);
        Assert.Equal(AdventureStatus.InProgress, _manager.State.Status);
    }

    private void Walk(params string[] locations)
    {
        foreach (var location in locations)
            Assert.Equal(AdventureMoveResult.Moved, _manager.MoveTo(location));
    }

    private sealed class FakeHost : IAdventureHost
    {
        private readonly List<string> _texts = new();

        public CombatOutcome Outcome { get; set; } = CombatOutcome.Victory;
        public List<IReadOnlyList<(string MonsterId, int Count)>> Fights { get; } = new();
        public IReadOnlyList<Character> Party { get; } = [];

        public void ShowText(string text) => _texts.Add(text);

        public void AwardGold(int amount)
        {
        }

        public EncounterResult RunEncounter(
            AdventureEncounter encounter,
            IReadOnlyList<(string MonsterId, int Count)> groups,
            IReadOnlyList<Character> fighters)
        {
            Fights.Add(groups);
            return Outcome;
        }

        public int Count(string textId)
        {
            var path = Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures", Id, "dialogue.json");
            var texts = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(path))!;
            return _texts.Count(t => t == texts[textId]);
        }
    }
}
