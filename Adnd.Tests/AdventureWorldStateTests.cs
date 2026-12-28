using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Dices;
using Adnd.Data.Adventures;
using Xunit;

namespace Adnd.Tests;

/// <summary>Time, doors, treasures, NPCs, wandering monsters and fight results, with scripted dice.</summary>
public sealed class AdventureWorldStateTests : IDisposable
{
    private const string Id = "I6_Ravenloft";

    private readonly string _states = Path.Combine(Path.GetTempPath(), "adventure-world-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;
    private readonly AdventureDefinition _definition;
    private readonly Host _host = new();
    private readonly Dice _dice = new();

    public AdventureWorldStateTests()
    {
        _repository = new AdventureRepository(Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures"), _states);
        _definition = _repository.LoadDefinition(Id);
        // Antagonists have their own tests; their reports would take scripted rolls.
        _definition.Antagonists.ForEach(a => a.CheckPhases.Clear());
    }

    public void Dispose()
    {
        if (Directory.Exists(_states)) Directory.Delete(_states, true);
    }

    private AdventureManager At(string locationId, AdventureState? state = null)
    {
        state ??= AdventureState.CreateNew(_definition, 1);
        state.CurrentLocationId = locationId;
        state.CurrentRegionId = _definition.Locations.Single(l => l.Id == locationId).RegionId;
        return new AdventureManager(_definition, state, _host, _dice);
    }

    private AdventureManager Reload(AdventureManager manager)
    {
        _repository.SaveState(Id, manager.State, _definition);
        return new AdventureManager(_definition, _repository.LoadState(Id, _definition)!, _host, _dice);
    }

    [Fact]
    public void Secret_door_stays_found_and_its_treasure_is_taken_once()
    {
        var manager = At("K_ENTRY_HALL");
        Assert.DoesNotContain(manager.Exits, l => l.Id == "K_HIDDEN_CLOSET");

        _dice.Script(3, 100); // over the 2 in 6, then no wandering monsters
        Assert.False(manager.Search());
        _dice.Script(2);
        Assert.True(manager.Search());

        manager = Reload(manager);
        Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo("K_HIDDEN_CLOSET"));
        _dice.Fallback = 1;
        Assert.True(manager.Interact());
        manager = Reload(manager);
        Assert.False(manager.Interact());

        Assert.Equal(10, _host.Gold);
        Assert.Equal(["SILVER_SYMBOL"], manager.State.CollectedItems);
        Assert.True(manager.State.DoorStates["PANEL_DOOR"].Open);
    }

    [Theory]
    [InlineData(Race.Human, false)]
    [InlineData(Race.Elf, true)]
    public void Elves_find_secret_doors_more_easily(Race race, bool found)
    {
        _host.Party = [new Character { Name = "Scout", Race = race }];
        _dice.Script(3);

        Assert.Equal(found, At("K_ENTRY_HALL").Search());
    }

    [Fact]
    public void Locked_door_opens_with_its_key_and_stays_open()
    {
        var door = _definition.Doors.Single(d => d.Id == "KEEP_DOORS");
        door.Locked = true;
        door.KeyItem = "GATE_KEY";
        var manager = At("K1_FRONT_COURTYARD");

        Assert.Equal(AdventureMoveResult.Locked, manager.MoveTo("K_ENTRY_HALL"));
        Assert.False(manager.Interact());

        manager.State.CollectedItems.Add("GATE_KEY");
        Assert.True(manager.Interact());

        manager = Reload(manager);
        Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo("K_ENTRY_HALL"));
    }

    [Theory]
    [InlineData(8, 10, true)]
    [InlineData(8, 11, false)]
    [InlineData(22, 25, true)]
    [InlineData(22, 26, false)]
    public void Barovia_uses_its_day_or_night_chance(int hour, int roll, bool attacked)
    {
        _definition.Time.StartingHour = hour;
        var manager = At("OLD_ROAD");
        _dice.Script(roll, 1);

        manager.Wait();

        Assert.Equal(attacked, _host.Fights.Count == 1);
    }

    [Theory]
    [InlineData(8, 4, "Zombie")]
    [InlineData(22, 8, "Werewolf")]
    public void Table_roll_picks_by_weight_and_brings_all_groups(int hour, int pick, string first)
    {
        _definition.Time.StartingHour = hour;
        _dice.Script(1, pick);
        _dice.Fallback = 1;

        At("OLD_ROAD").Wait();

        var fight = Assert.Single(_host.Fights);
        Assert.Equal(2, fight.Count);
        Assert.Equal(first, fight[0].MonsterId);
    }

    [Fact]
    public void Castle_table_applies_in_the_castle_and_safe_places_are_not_checked()
    {
        _dice.Script(16, 4);
        At("K_ENTRY_HALL").Wait();
        At("START_INN").Wait();

        Assert.Equal("Giant Rat", Assert.Single(_host.Fights).Single().MonsterId);
    }

    [Theory]
    [InlineData(CombatOutcome.Escaped, 0, 1, 0)]
    [InlineData(CombatOutcome.Defeat, 0, 0, 1)]
    [InlineData(CombatOutcome.Victory, 1, 0, 0)]
    public void Fight_result_is_recorded_and_runs_its_own_actions(
        CombatOutcome outcome, int victories, int escapes, int defeats)
    {
        var encounter = _definition.Encounters.Single(e => e.Id == "GATE_GUARDS");
        encounter.VictoryActions = [Set("Result", "won")];
        encounter.EscapeActions = [Set("Result", "fled")];
        encounter.DefeatActions =
            [Set("Result", "beaten"), new() { Type = AdventureActionType.MoveParty, Target = "START_INN" }];
        _host.Outcome = outcome;
        _dice.Fallback = 1;
        var manager = At("CROSSROADS");

        manager.MoveTo("CASTLE_GATE");
        manager = Reload(manager);

        var record = manager.State.EncounterRecords["GATE_GUARDS"];
        Assert.Equal((victories, escapes, defeats), (record.Victories, record.Escapes, record.Defeats));
        Assert.Equal(outcome == CombatOutcome.Victory, manager.State.DefeatedEncounters.Contains("GATE_GUARDS"));
        var (result, place) = outcome switch
        {
            CombatOutcome.Victory => ("won", "CASTLE_GATE"),
            CombatOutcome.Escaped => ("fled", "CROSSROADS"),
            _ => ("beaten", "START_INN")
        };
        Assert.Equal((FlagValue)result, manager.State.Flags["Result"]);
        Assert.Equal(place, manager.State.CurrentLocationId);
    }

    [Fact]
    public void Temporary_flag_expires_after_its_turns_even_across_a_reload()
    {
        _definition.Events.Add(new AdventureEvent
        {
            Id = "BLESS",
            Trigger = AdventureTrigger.OnInteract,
            LocationId = "START_INN",
            Actions = [Set("Blessed", "yes", turns: 7)]
        });
        var manager = At("START_INN");
        manager.Interact();

        manager.Wait();
        manager = Reload(manager);
        Assert.True(manager.State.Flags.ContainsKey("Blessed"));

        manager.Wait();
        Assert.False(manager.State.Flags.ContainsKey("Blessed"));
    }

    [Fact]
    public void Night_falls_once_when_the_sun_sets()
    {
        var manager = At("START_INN");

        manager.Wait();
        Assert.False(manager.IsNight);
        manager.Wait();
        manager.Wait();

        Assert.True(manager.IsNight);
        Assert.Equal(1, _host.Texts.Count(t => t == _definition.Texts["NIGHT_FALLS"]));
    }

    [Fact]
    public void Npc_talk_attitude_and_following_persist()
    {
        _definition.Events.Single(e => e.Id == "INNKEEPER_WARNING").Actions.AddRange(
        [
            new() { Type = AdventureActionType.SetNpcAttitude, Target = "INNKEEPER", Value = (FlagValue)"Friendly" },
            new() { Type = AdventureActionType.SetNpcFollowing, Target = "INNKEEPER", Value = (FlagValue)true }
        ]);
        var manager = At("START_INN");

        Assert.True(manager.Talk("INNKEEPER"));
        manager.MoveTo("OLD_ROAD");
        manager = Reload(manager);

        Assert.Equal("Friendly", manager.State.NpcStates["INNKEEPER"].Attitude);
        Assert.Equal("INNKEEPER", Assert.Single(manager.NpcsHere).Id);
        Assert.True(manager.Talk("INNKEEPER"));
        Assert.Equal(_definition.Texts["INNKEEPER_AGAIN"], _host.Texts[^1]);
    }

    [Fact]
    public void Broken_world_references_are_reported()
    {
        var folder = Path.Combine(_states, Id);
        Directory.CreateDirectory(folder);
        var root = Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures", Id);
        foreach (var file in Directory.GetFiles(root, "*.json", SearchOption.AllDirectories))
        {
            var json = File.ReadAllText(file)
                .Replace("\"To\": \"K_HIDDEN_CLOSET\"", "\"To\": \"NOWHERE\"")
                .Replace("\"EncounterId\": \"ROAD_WOLVES\"", "\"EncounterId\": \"NOBODY\"")
                .Replace("\"TextId\": \"GATE_GUARDS_FALL\"", "\"TextId\": \"NO_TEXT\"");
            var copy = Path.Combine(folder, Path.GetRelativePath(root, file));
            Directory.CreateDirectory(Path.GetDirectoryName(copy)!);
            File.WriteAllText(copy, json);
        }

        var error = Assert.ThrowsAny<Exception>(
            () => new AdventureRepository(_states, _states).LoadDefinition(Id)).Message;

        Assert.Contains("NOWHERE", error);
        Assert.Contains("NOBODY", error);
        Assert.Contains("NO_TEXT", error);
    }

    [Fact]
    public void Fortune_deals_five_different_cards_even_when_every_roll_is_the_same()
    {
        _dice.Fallback = 1;

        var cards = _definition.Fortune!.Deal(_dice);

        Assert.Equal(["HolySymbol", "Tome", "Strahd", "Sunsword", "Goal"], cards.Keys);
        Assert.Equal(5, cards.Values.Distinct().Count());
    }

    [Fact]
    public void Reading_at_the_camp_assigns_everything_and_survives_a_reload()
    {
        var manager = At("GYPSY_CAMP");
        // Picks from the cards that are left, in rank then suit order.
        _dice.Script(17, 9, 30, 9, 1);

        Assert.True(manager.Talk("FORTUNE_TELLER"));
        manager = Reload(manager);

        Assert.Equal(
            Cards("Jack-Hearts", "7-Hearts", "Ace-Spades", "7-Diamonds", "3-Hearts"),
            manager.State.FortuneConfiguration);
        Assert.Equal("K86_STRAHD_CRYPT", manager.State.Antagonists["STRAHD"].LocationId);
        Assert.Equal("NEW_IDENTITY", manager.State.Antagonists["STRAHD"].GoalId);
    }

    [Fact]
    public void Card_places_hold_the_items_and_modifiers_and_a_new_reading_moves_only_what_is_left()
    {
        var state = AdventureState.CreateNew(_definition, 1);
        state.FortuneConfiguration = Cards("Jack-Hearts", "7-Spades", "Ace-Clubs", "King-Diamonds", "3-Hearts");
        var manager = At("K85_SERGEI_CRYPT", state);
        Assert.Equal((1, -1), manager.FortuneModifiers);
        Assert.True(manager.Search());
        Assert.Equal(["HOLY_SYMBOL"], manager.State.CollectedItems);

        state.FortuneConfiguration = Cards("King-Hearts", "Jack-Spades", "Ace-Clubs", "7-Diamonds", "3-Hearts");
        manager = At("K25_AUDIENCE_HALL", Reload(manager).State);
        Assert.False(manager.Search());
        manager = At("K85_SERGEI_CRYPT", manager.State);
        Assert.Equal((-1, 1), manager.FortuneModifiers);
        Assert.True(manager.Search());

        Assert.Equal(["HOLY_SYMBOL", "TOME_OF_STRAHD"], manager.State.CollectedItems);
    }

    [Fact]
    public void New_and_older_adventures_have_a_reading_and_a_repeated_card_is_refused()
    {
        var state = AdventureState.CreateNew(_definition, 7);
        Assert.Equal(5, state.FortuneConfiguration!.Values.Distinct().Count());

        state.FortuneConfiguration = null;
        var manager = At("START_INN", state);
        Assert.True(manager.EnsureFortune());
        Assert.False(manager.EnsureFortune());

        state.FortuneConfiguration!["Tome"] = state.FortuneConfiguration["HolySymbol"];
        var error = Assert.ThrowsAny<Exception>(() => Reload(manager));
        Assert.Contains("same card twice", error.Message);
    }

    private static Dictionary<string, string> Cards(
        string symbol, string tome, string lair, string sword, string goal)
        => new()
        {
            ["HolySymbol"] = symbol, ["Tome"] = tome, ["Strahd"] = lair, ["Sunsword"] = sword, ["Goal"] = goal
        };

    private static AdventureAction Set(string flag, string value, int? turns = null)
        => new() { Type = AdventureActionType.SetFlag, Flag = flag, Value = (FlagValue)value, Amount = turns };

    /// <summary>Rolls the scripted numbers, then <see cref="Fallback"/> (by default the highest face).</summary>
    private sealed class Dice : IDice
    {
        private readonly Queue<int> _script = new();

        public int? Fallback { get; set; }

        public void Script(params int[] rolls)
        {
            _script.Clear();
            foreach (var roll in rolls) _script.Enqueue(roll);
        }

        public int Roll(int sides) => _script.TryDequeue(out var roll) ? roll : Fallback ?? sides;

        public int RollMany(int sides, int count) => Enumerable.Range(0, count).Sum(_ => Roll(sides));

        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => 0;
    }

    private sealed class Host : IAdventureHost
    {
        public CombatOutcome Outcome { get; set; } = CombatOutcome.Victory;
        public List<IReadOnlyList<(string MonsterId, int Count)>> Fights { get; } = new();
        public List<string> Texts { get; } = new();
        public int Gold { get; private set; }
        public IReadOnlyList<Character> Party { get; set; } = [];

        public void ShowText(string text) => Texts.Add(text);

        public void AwardGold(int amount) => Gold += amount;

        public EncounterResult RunEncounter(
            AdventureEncounter encounter,
            IReadOnlyList<(string MonsterId, int Count)> groups,
            IReadOnlyList<Character> fighters)
        {
            Fights.Add(groups);
            return Outcome;
        }
    }
}
