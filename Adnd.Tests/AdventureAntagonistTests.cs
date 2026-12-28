using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Dices;
using Adnd.Data.Adventures;
using Xunit;

namespace Adnd.Tests;

/// <summary>Reports, attacks, retreats and the tomb of the Ravenloft antagonist, with scripted dice.</summary>
public sealed class AdventureAntagonistTests : IDisposable
{
    private const string Id = "I6_Ravenloft";

    // The adventure starts at 16:00, so dusk is turn 12.
    private const int Dusk = 12;

    private readonly string _states = Path.Combine(Path.GetTempPath(), "adventure-foe-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;
    private readonly AdventureDefinition _definition;
    private readonly Host _host = new();
    private readonly Dice _dice = new();

    public AdventureAntagonistTests()
    {
        _repository = new AdventureRepository(Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures"), _states);
        _definition = _repository.LoadDefinition(Id);
        foreach (var region in _definition.Regions)
            region.EncounterCheckEveryTurns = 0;
    }

    public void Dispose()
    {
        if (Directory.Exists(_states)) Directory.Delete(_states, true);
    }

    private ActiveAntagonist Strahd => _definition.Antagonists.Single();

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

    private static void Wait(AdventureManager manager, int hours)
    {
        for (var i = 0; i < hours; i++)
            manager.Wait();
    }

    [Theory]
    [InlineData(60, true)]
    [InlineData(61, false)]
    public void A_report_tells_where_the_party_is_on_sixty_percent(int roll, bool learns)
    {
        var controller = At("OLD_ROAD").ControllerOf("STRAHD");
        _dice.Script(roll, 5);

        Assert.Equal(learns, controller.TryLearnPartyLocation(DayPhase.Dusk, Dusk, "OLD_ROAD"));

        Assert.Equal(learns ? "OLD_ROAD" : null, controller.State.KnownPartyLocationId);
        Assert.Equal(learns ? Dusk + 5 : null, controller.State.PlannedAttackTurn);
    }

    [Fact]
    public void Reports_come_at_dawn_noon_dusk_and_midnight_only()
    {
        var manager = At("START_INN");
        _dice.Fallback = 100;

        Wait(manager, 24);

        Assert.Equal(4, _dice.Rolls.Count(sides => sides == 100));
        Assert.Null(manager.State.Antagonists["STRAHD"].PlannedAttackTurn);
    }

    [Fact]
    public void A_learned_location_brings_an_attack_within_two_hours_that_survives_a_reload()
    {
        var manager = At("OLD_ROAD");
        _dice.Script(1, 12);
        Wait(manager, 2);
        Assert.Equal(Dusk + 12, manager.State.Antagonists["STRAHD"].PlannedAttackTurn);
        manager = Reload(manager);
        Wait(manager, 1);
        Assert.Empty(_host.Fights);

        _dice.Script(2); // the second attack: zombies
        Wait(manager, 1);

        var group = Assert.Single(_host.Fights).Groups.Single();
        Assert.Equal("Zombie", group.MonsterId);
        Assert.InRange(group.Count, 10, 15);
        Assert.Equal(["ZOMBIES"], manager.State.Antagonists["STRAHD"].UsedAbilities);
    }

    [Fact]
    public void Each_attack_is_made_once()
    {
        var manager = At("OLD_ROAD");
        _dice.Fallback = 1;

        Wait(manager, 48);

        Assert.Equal(["STRAHD_AMBUSH", "STRAHD_ZOMBIES", "STRAHD_WOLVES"], _host.Fights.Select(f => f.Id));
    }

    [Fact]
    public void A_lone_member_is_singled_out_and_the_party_holds_its_ground()
    {
        _definition.Encounters.Single(e => e.Id == "STRAHD_AMBUSH").SinglePartyMember = true;
        _host.Party = [new Character { Name = "Ann" }, new Character { Name = "Bo" }];
        _host.Result = CombatOutcome.Defeat;
        var manager = At("OLD_ROAD");
        manager.State.Antagonists["STRAHD"].PlannedAttackTurn = 1;
        _dice.Script(1, 2); // first attack, second member

        Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo("CROSSROADS"));

        Assert.Equal("Bo", Assert.Single(Assert.Single(_host.Fights).Fighters).Name);
    }

    [Theory]
    [InlineData(CombatOutcome.Victory, AdventureMoveResult.Moved)]
    [InlineData(CombatOutcome.Escaped, AdventureMoveResult.Repelled)]
    [InlineData(CombatOutcome.Defeat, AdventureMoveResult.Repelled)]
    public void Strahd_ambush_includes_the_whole_party(CombatOutcome outcome, AdventureMoveResult expected)
    {
        _host.Party = new[] { "Ann", "Bo", "Cai", "Dee", "Eli" }
            .Select(name => new Character { Name = name }).ToList();
        _host.Result = outcome;
        var manager = At("OLD_ROAD");
        manager.State.Antagonists["STRAHD"].PlannedAttackTurn = 1;
        _dice.Script(1);

        Assert.Equal(expected, manager.MoveTo("CROSSROADS"));

        var fight = Assert.Single(_host.Fights);
        Assert.Equal("STRAHD_AMBUSH", fight.Id);
        Assert.Equal(_host.Party, fight.Fighters);
    }

    [Fact]
    public void A_wounded_vampire_escapes_in_another_form_and_returns_later()
    {
        _host.Result = new EncounterResult(CombatOutcome.Escaped, EnemyWithdrawal.Wounded);
        var manager = At("K14_HALL_OF_FAITH");
        manager.State.Antagonists["STRAHD"].LocationId = "K15_CHAPEL";

        Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo("K15_CHAPEL"));

        Assert.Equal(AntagonistStatus.Retreating, manager.State.Antagonists["STRAHD"].Status);
        Assert.Contains(_definition.Texts["STRAHD_RETREAT_WOLF"], _host.Texts);
        manager = Reload(manager);
        Wait(manager, 1);
        Assert.Equal(AntagonistStatus.Retreating, manager.State.Antagonists["STRAHD"].Status);
        Wait(manager, 1);
        Assert.Equal(AntagonistStatus.Active, manager.State.Antagonists["STRAHD"].Status);
    }

    [Fact]
    public void A_party_that_flees_the_lair_is_driven_back()
    {
        _host.Result = CombatOutcome.Escaped;
        var manager = At("K14_HALL_OF_FAITH");
        manager.State.Antagonists["STRAHD"].LocationId = "K15_CHAPEL";

        Assert.Equal(AdventureMoveResult.Repelled, manager.MoveTo("K15_CHAPEL"));
        Assert.Equal(AntagonistStatus.Active, manager.State.Antagonists["STRAHD"].Status);
    }

    [Fact]
    public void Beaten_vampire_rises_from_the_tomb_after_eight_hours()
    {
        var manager = At("K15_CHAPEL");
        var controller = manager.ControllerOf("STRAHD");
        controller.State.PlannedAttackTurn = 1;
        controller.OnDefeatedInCombat();
        Assert.Null(controller.State.PlannedAttackTurn);
        manager = Reload(manager);
        _dice.Fallback = 1;

        Wait(manager, 7);
        Assert.Equal(AntagonistStatus.InTomb, manager.State.Antagonists["STRAHD"].Status);
        Assert.Empty(_host.Fights); // no reports or attacks from the coffin
        _dice.Fallback = 100;
        Wait(manager, 1);
        Assert.Equal(AntagonistStatus.Active, manager.State.Antagonists["STRAHD"].Status);
    }

    [Fact]
    public void Destroying_him_in_the_coffin_in_time_completes_the_adventure()
    {
        var manager = At("K86_STRAHD_CRYPT");
        Assert.False(manager.Interact());
        manager.ControllerOf("STRAHD").OnDefeatedInCombat();

        Assert.True(manager.Interact());

        Assert.Equal(AntagonistStatus.Destroyed, manager.State.Antagonists["STRAHD"].Status);
        Assert.Equal(AdventureStatus.Completed, manager.State.Status);
    }

    [Fact]
    public void Winning_the_fight_in_the_lair_sends_him_to_the_tomb()
    {
        var manager = At("K14_HALL_OF_FAITH");
        manager.State.Antagonists["STRAHD"].LocationId = "K15_CHAPEL";

        manager.MoveTo("K15_CHAPEL");

        Assert.Equal("STRAHD_CONFRONTATION", Assert.Single(_host.Fights).Id);
        Assert.Equal(AntagonistStatus.InTomb, manager.State.Antagonists["STRAHD"].Status);
        Assert.Equal(Strahd.TombHours * 6, manager.State.Antagonists["STRAHD"].TombTurnsRemaining);
    }

    private sealed class Dice : IDice
    {
        private readonly Queue<int> _script = new();

        public int? Fallback { get; set; }

        /// <summary>The die size of every roll made.</summary>
        public List<int> Rolls { get; } = new();

        public void Script(params int[] rolls)
        {
            _script.Clear();
            foreach (var roll in rolls) _script.Enqueue(roll);
        }

        public int Roll(int sides)
        {
            Rolls.Add(sides);
            return Math.Min(_script.TryDequeue(out var roll) ? roll : Fallback ?? sides, sides);
        }

        public int RollMany(int sides, int count) => Enumerable.Range(0, count).Sum(_ => Roll(sides));

        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => 0;
    }

    private sealed class Host : IAdventureHost
    {
        public EncounterResult Result { get; set; } = CombatOutcome.Victory;

        public List<(string Id, IReadOnlyList<(string MonsterId, int Count)> Groups, IReadOnlyList<Character> Fighters)>
            Fights { get; } = new();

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
            Fights.Add((encounter.Id, groups, fighters));
            return Result;
        }
    }
}
