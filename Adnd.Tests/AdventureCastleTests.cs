using System.Text.Json;
using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Data.Adventures;
using Adnd.Data.Monsters;
using Xunit;

namespace Adnd.Tests;

/// <summary>Castle Ravenloft, one region at a time: its map, fights, events and saved progress.</summary>
public sealed class AdventureCastleTests : IDisposable
{
    private const string Id = "I6_Ravenloft";

    private readonly string _states = Path.Combine(Path.GetTempPath(), "adventure-castle-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;
    private readonly AdventureDefinition _definition;
    private readonly Host _host = new();

    public AdventureCastleTests()
    {
        _repository = new AdventureRepository(Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures"), _states);
        _definition = _repository.LoadDefinition(Id);
        foreach (var region in _definition.Regions)
            region.EncounterCheckEveryTurns = 0;
        _definition.Antagonists.ForEach(a =>
        {
            a.CheckPhases.Clear();
            a.EncounterId = null;
        });
    }

    public void Dispose()
    {
        if (Directory.Exists(_states)) Directory.Delete(_states, true);
    }

    private AdventureManager At(string locationId)
    {
        var state = AdventureState.CreateNew(_definition, 1);
        state.CurrentLocationId = locationId;
        state.CurrentRegionId = _definition.Locations.Single(l => l.Id == locationId).RegionId;
        return new AdventureManager(_definition, state, _host);
    }

    private AdventureManager Reload(AdventureManager manager)
    {
        _repository.SaveState(Id, manager.State, _definition);
        return new AdventureManager(_definition, _repository.LoadState(Id, _definition)!, _host);
    }

    private void Walk(AdventureManager manager, params string[] locations)
    {
        foreach (var location in locations)
        {
            Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo(location));
        }
    }

    /// <summary>Everywhere that can be walked, or be carried, to from the start, whatever is locked or secret.</summary>
    private HashSet<string> Reachable()
    {
        var seen = new HashSet<string> { _definition.StartingLocationId };
        var next = new Queue<string>(seen);
        while (next.TryDequeue(out var here))
        {
            var location = _definition.Locations.Single(l => l.Id == here);
            var carried = _definition.Events.Where(e => e.LocationId == here)
                .SelectMany(e => e.Actions)
                .Where(a => a.Type == AdventureActionType.MoveParty)
                .Select(a => a.Target!);
            var doors = _definition.Doors.Where(d => d.Touches(here)).Select(d => d.OtherSide(here));
            foreach (var there in location.Links.Concat(doors).Concat(carried))
            {
                if (seen.Add(there))
                    next.Enqueue(there);
            }
        }

        return seen;
    }

    [Theory]
    [InlineData("CASTLE_COURTYARD", 6)]
    [InlineData("CASTLE_MAIN_FLOOR", 12)]
    [InlineData("CASTLE_UPPER", 39)]
    [InlineData("CASTLE_SERVICE", 19)]
    [InlineData("CASTLE_DUNGEON", 12)]
    [InlineData("CASTLE_CATACOMBS", 8)]
    public void Region_map_is_complete_and_reachable(string regionId, int rooms)
    {
        var locations = _definition.Locations.Where(l => l.RegionId == regionId).ToList();
        var reachable = Reachable();

        Assert.Equal(rooms, locations.Count);
        Assert.All(locations, l =>
        {
            Assert.Contains(l.Id, reachable);
            Assert.True(_definition.Texts.ContainsKey(l.DescriptionId!), $"{l.Id} has no description");
        });
    }

    [Fact]
    public void Courtyard_can_be_walked_and_is_remembered()
    {
        var manager = At("K1_FRONT_COURTYARD");

        Walk(manager, "K2_CENTER_GATE", "K3_SERVANTS_COURT", "K4_CARRIAGE_HOUSE");
        Assert.True(manager.Search());
        manager = Reload(manager);

        Assert.Equal("CASTLE_COURTYARD", manager.State.CurrentRegionId);
        Assert.Contains("COACH_SEARCH", manager.State.CompletedEvents);
        Assert.Contains("K3_SERVANTS_COURT", manager.State.VisitedLocations);
        Walk(manager, "K3_SERVANTS_COURT", "K2_CENTER_GATE", "K5_CHAPEL_GARDEN", "K6_OVERLOOK");
        Assert.Empty(_host.Fights);
    }

    [Fact]
    public void Entry_dragons_attack_only_a_party_that_is_leaving()
    {
        var manager = At("K1_FRONT_COURTYARD");
        manager.State.LocationStates["K1_FRONT_COURTYARD"] = new LocationState { Locked = false };
        Walk(manager, "K_ENTRY_HALL", "K8_GREAT_ENTRY", "K_ENTRY_HALL");
        Assert.Empty(_host.Fights);

        _host.Result = CombatOutcome.Escaped;
        Assert.Equal(AdventureMoveResult.Repelled, manager.MoveTo("K1_FRONT_COURTYARD"));

        _host.Result = CombatOutcome.Victory;
        Walk(manager, "K1_FRONT_COURTYARD", "K_ENTRY_HALL", "K1_FRONT_COURTYARD");
        Assert.Equal(["ENTRY_DRAGONS", "ENTRY_DRAGONS"], _host.Fights.Select(f => f.Id));
    }

    [Fact]
    public void Gargoyles_wait_for_a_second_visit_and_stay_beaten_after_a_reload()
    {
        var manager = At("K_ENTRY_HALL");
        Walk(manager, "K8_GREAT_ENTRY");
        Assert.Empty(_host.Fights);

        Walk(manager, "K9_GUESTS_HALL", "K8_GREAT_ENTRY");
        Assert.Equal(("Gargoyle", 8), Assert.Single(Assert.Single(_host.Fights).Groups));
        manager = Reload(manager);
        Walk(manager, "K13_ACCESS_HALL", "K8_GREAT_ENTRY", "K13_ACCESS_HALL", "K14_HALL_OF_FAITH", "K15_CHAPEL");

        Assert.Single(_host.Fights);
    }

    [Fact]
    public void Upper_halls_keep_their_guards_spiders_and_loot()
    {
        var manager = At("K19_GRAND_LANDING");

        _host.Result = CombatOutcome.Escaped;
        Walk(manager, "K20_HALL_OF_HONOR");
        Assert.Equal(AdventureMoveResult.Repelled, manager.MoveTo("K35_GUARDIANS"));

        _host.Result = CombatOutcome.Victory;
        Walk(manager, "K35_GUARDIANS", "K36_COUNTS_DINING", "K37_STUDY", "K38_FALSE_TREASURY",
            "K39_HALL_OF_RICHES");
        Assert.True(manager.Interact());
        Walk(manager, "K40_BELFRY");
        Assert.True(manager.Interact());
        manager = Reload(manager);

        Assert.False(manager.Interact());
        Assert.Contains("RICHES", manager.State.LootedTreasures);
        Assert.Equal(["FACING_GUARDIANS", "FACING_GUARDIANS", "BELFRY_SPIDERS"], _host.Fights.Select(f => f.Id));
    }

    [Fact]
    public void Service_maid_kitchen_and_guards_fight_once_and_stay_beaten()
    {
        var manager = At("K32_MAIDS_HALL");
        Assert.True(manager.Talk("MAID"));
        Walk(manager, "K34_SERVANTS_UPPER", "K24_SERVANTS_QUARTERS", "K23_SERVANTS_ENTRANCE",
            "K62_SERVANTS_HALL", "K65_KITCHEN");
        Assert.True(manager.Search());
        manager = Reload(manager);

        Assert.False(manager.Search());
        Assert.Equal(["MAID_HELGA", "KITCHEN_POT"], _host.Fights.Select(f => f.Id));
        Assert.Equal(("Zombie", 3), Assert.Single(_host.Fights[1].Groups));
    }

    [Fact]
    public void Elevator_trap_sometimes_carries_the_party_to_the_shaft_and_back_up_to_the_tower()
    {
        var sprung = 0;
        for (var seed = 1; seed <= 100; seed++)
        {
            var state = AdventureState.CreateNew(_definition, seed);
            state.CurrentLocationId = "K21_SOUTH_STAIR";
            state.CurrentRegionId = "CASTLE_UPPER";
            var manager = new AdventureManager(_definition, state, _host);
            manager.MoveTo("K61_HALLWAY");
            if (manager.State.CurrentLocationId == "K31A_SHAFT")
                sprung++;
        }

        Assert.InRange(sprung, 15, 45);
        Assert.Equal("K47_LANDING", _definition.Doors.Single(d => d.Id == "TRAP_ACCESS").OtherSide("K31A_SHAFT"));
    }

    [Fact]
    public void Dungeon_golems_wake_on_a_search_and_stay_beaten_after_a_reload()
    {
        var manager = At("K78_BRAZIER");
        Assert.Empty(_host.Fights);

        Assert.True(manager.Search());
        manager = Reload(manager);

        Assert.False(manager.Search());
        Assert.Equal(("Iron Golem", 2), Assert.Single(Assert.Single(_host.Fights).Groups));
    }

    [Fact]
    public void Catacombs_teleport_to_the_coffin_and_the_curtain_throws_the_unworthy_back()
    {
        var manager = At("K85_SERGEI_CRYPT");

        Assert.True(manager.Interact());
        Assert.Equal("CRYPT_32_EMPTY", manager.State.CurrentLocationId);
        Assert.True(manager.Interact());
        manager = Reload(manager);
        Assert.Equal("K86_STRAHD_CRYPT", manager.State.CurrentLocationId);

        Walk(manager, "K84_CATACOMBS");
        manager.MoveTo("K87_GUARDIANS");
        Assert.Equal("K84_CATACOMBS", manager.State.CurrentLocationId);
    }

    [Fact]
    public void Every_room_fits_the_nine_choice_menu_and_every_monster_exists()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !Directory.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters")))
            dir = dir.Parent;
        var monsters = Directory.GetFiles(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters"), "*.json")
            .Where(f => Path.GetFileName(f).StartsWith("Level") || f.EndsWith("Outdoor.json"))
            .SelectMany(f => JsonSerializer.Deserialize<MonsterLevelJsonModel>(File.ReadAllText(f))!.Monsters!)
            .Select(m => m.Name)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        Assert.All(_definition.Locations, l => Assert.True(
            l.Links.Count
            + _definition.Doors.Count(d => d.Touches(l.Id))
            + _definition.Npcs.Count(n => n.LocationId == l.Id) <= 9, l.Id));
        Assert.All(_definition.Encounters.SelectMany(e => e.Groups),
            g => Assert.Contains(g.MonsterId, monsters));
    }

    private sealed class Host : IAdventureHost
    {
        public EncounterResult Result { get; set; } = Adnd.Core.Combat.Sessions.CombatOutcome.Victory;
        public List<(string Id, IReadOnlyList<(string MonsterId, int Count)> Groups)> Fights { get; } = new();
        public List<string> Texts { get; } = new();
        public IReadOnlyList<Character> Party { get; set; } = [];

        public void ShowText(string text) => Texts.Add(text);

        public void AwardGold(int amount)
        {
        }

        public EncounterResult RunEncounter(
            AdventureEncounter encounter,
            IReadOnlyList<(string MonsterId, int Count)> groups,
            IReadOnlyList<Character> fighters)
        {
            Fights.Add((encounter.Id, groups));
            return Result;
        }
    }
}
