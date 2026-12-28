using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Dices;
using Adnd.Data.Adventures;
using Xunit;

namespace Adnd.Tests;

public sealed class AdventureEndingTests : IDisposable
{
    private const string Id = "I6_Ravenloft";
    private readonly string _states = Path.Combine(Path.GetTempPath(), "adventure-ending-" + Guid.NewGuid());
    private readonly AdventureRepository _repository;
    private readonly AdventureDefinition _definition;
    private readonly Host _host = new();
    private readonly IDice _dice = new FixedDice();

    public AdventureEndingTests()
    {
        _repository = new AdventureRepository(Path.Combine(AppContext.BaseDirectory, "Assets", "Adventures"), _states);
        _definition = _repository.LoadDefinition(Id);
        foreach (var region in _definition.Regions)
            region.EncounterCheckEveryTurns = 0;
        _definition.Antagonists.ForEach(a => a.CheckPhases.Clear());
    }

    public void Dispose()
    {
        if (Directory.Exists(_states))
            Directory.Delete(_states, true);
    }

    private AdventureManager At(string id, AdventureState? state = null)
    {
        state ??= AdventureState.CreateNew(_definition, 1);
        state.CurrentLocationId = id;
        state.CurrentRegionId = _definition.Locations.Single(l => l.Id == id).RegionId;
        return new AdventureManager(_definition, state, _host, _dice);
    }

    private AdventureManager Reload(AdventureManager manager)
    {
        _repository.SaveState(Id, manager.State, _definition);
        return new AdventureManager(_definition, _repository.LoadState(Id, _definition)!, _host, _dice);
    }

    [Fact]
    public void Optional_reunion_and_victory_survive_a_real_route_and_reload()
    {
        var manager = At("START_INN");
        manager.State.Antagonists["STRAHD"].LocationId = "K15_CHAPEL";
        Assert.True(manager.Talk("IREENA"));
        Walk(manager, "OLD_ROAD", "CROSSROADS");
        Assert.True(manager.Search());
        Walk(manager, "CASTLE_GATE");
        Assert.True(manager.Interact());
        Walk(manager, "K1_FRONT_COURTYARD", "K_ENTRY_HALL", "K8_GREAT_ENTRY", "K13_ACCESS_HALL",
            "K14_HALL_OF_FAITH", "K15_CHAPEL", "K17_SOUTH_ALCOVES");
        Assert.Equal(AntagonistStatus.InTomb, manager.State.Antagonists["STRAHD"].Status);
        Assert.True(manager.Search());
        Walk(manager, "KEEP_STAIR", "CRYPT_STAIR", "K84_CATACOMBS", "K85_SERGEI_CRYPT");
        Assert.True(manager.Talk("IREENA"));
        manager = Reload(manager);
        Assert.False(manager.State.NpcStates["IREENA"].Following);
        Assert.Equal("K85_SERGEI_CRYPT", manager.State.NpcStates["IREENA"].LocationId);
        Assert.Equal(AdventureStatus.InProgress, manager.State.Status);
        Assert.True(manager.Talk("IREENA"));
        Assert.Equal(_definition.Texts["IREENA_WAITS"], _host.Texts[^1]);

        Walk(manager, "K84_CATACOMBS", "K86_STRAHD_CRYPT");
        Assert.True(manager.Interact());
        manager = Reload(manager);

        Assert.Equal(AdventureStatus.Completed, manager.State.Status);
        Assert.Equal(AntagonistStatus.Destroyed, manager.State.Antagonists["STRAHD"].Status);
        Assert.Equal((FlagValue)true, manager.State.Flags["StrahdDestroyed"]);
        Assert.Equal((FlagValue)true, manager.State.Flags["Reunited"]);
        Assert.Contains("REUNION_ENDING", manager.State.CompletedEvents);
        Assert.Equal(1, _host.Texts.Count(t => t == _definition.Texts["REUNION_ENDING"]));
        manager.Begin();
        Assert.False(manager.Interact());
        Assert.Equal(1, _host.Texts.Count(t => t == _definition.Texts["REUNION_ENDING"]));
    }

    [Fact]
    public void Destroying_strahd_without_the_reunion_still_completes_the_adventure()
    {
        var manager = At("K86_STRAHD_CRYPT");
        manager.ControllerOf("STRAHD").OnDefeatedInCombat();
        Assert.True(manager.Interact());
        manager = Reload(manager);

        Assert.Equal(AdventureStatus.Completed, manager.State.Status);
        Assert.False(manager.State.Flags.ContainsKey("Reunited"));
        Assert.DoesNotContain(_definition.Texts["REUNION_ENDING"], _host.Texts);
    }

    [Fact]
    public void Eight_hour_deadline_survives_reload_and_prevents_late_destruction()
    {
        var manager = At("K86_STRAHD_CRYPT");
        manager.ControllerOf("STRAHD").OnDefeatedInCombat();
        for (var i = 0; i < 7; i++)
            manager.Wait();
        manager = Reload(manager);
        Assert.Equal(AntagonistStatus.InTomb, manager.State.Antagonists["STRAHD"].Status);

        manager.Wait();
        Assert.Equal(AntagonistStatus.Active, manager.State.Antagonists["STRAHD"].Status);
        Assert.False(manager.Interact());
        Assert.Equal(AdventureStatus.InProgress, manager.State.Status);
    }

    [Fact]
    public void Strahd_can_be_destroyed_during_the_last_turn()
    {
        var manager = At("K86_STRAHD_CRYPT");
        manager.ControllerOf("STRAHD").OnDefeatedInCombat();
        for (var i = 0; i < 7; i++)
            manager.Wait();
        for (var i = 0; i < 5; i++)
            manager.Search();
        manager = Reload(manager);
        Assert.Equal(1, manager.State.Antagonists["STRAHD"].TombTurnsRemaining);

        Assert.True(manager.Interact());
        Assert.Equal(AdventureStatus.Completed, manager.State.Status);
    }

    [Fact]
    public void Teleport_carries_followers_without_starting_the_reunion()
    {
        var manager = At("START_INN");
        Assert.True(manager.Talk("IREENA"));
        manager = At("K85_SERGEI_CRYPT", manager.State);
        manager.State.NpcStates["IREENA"].LocationId = "K85_SERGEI_CRYPT";
        Assert.True(manager.Interact());
        manager = Reload(manager);

        Assert.Equal("CRYPT_32_EMPTY", manager.State.CurrentLocationId);
        Assert.Contains(manager.NpcsHere, n => n.Id == "IREENA");
        Assert.False(manager.State.Flags.ContainsKey("ReunionAwaitingVictory"));
    }

    [Fact]
    public void Failure_condition_takes_precedence_and_its_event_runs_only_once()
    {
        _definition.FailureCondition = new AdventureCondition { Flag = "Lost", ExpectedValue = (FlagValue)true };
        _definition.Events.Add(new AdventureEvent
        {
            Id = "FAILURE_ENDING",
            Trigger = AdventureTrigger.OnFailure,
            Actions = [new AdventureAction { Type = AdventureActionType.IncrementFlag, Flag = "FailureCount" }]
        });
        var manager = At("START_INN");
        manager.State.Flags["Lost"] = true;
        manager.State.Flags["StrahdDestroyed"] = true;

        manager.Wait();
        manager = Reload(manager);
        Assert.Equal(AdventureStatus.Failed, manager.State.Status);
        Assert.Equal((FlagValue)1L, manager.State.Flags["FailureCount"]);
        Assert.Contains("FAILURE_ENDING", manager.State.CompletedEvents);
        manager.Begin();
        manager.Wait();
        Assert.Equal(AdventureMoveResult.AdventureOver, manager.MoveTo("OLD_ROAD"));
        Assert.Equal((FlagValue)1L, manager.State.Flags["FailureCount"]);
    }

    [Theory]
    [InlineData(AdventureActionType.CompleteAdventure, AdventureTrigger.OnVictory, AdventureStatus.Completed)]
    [InlineData(AdventureActionType.FailAdventure, AdventureTrigger.OnFailure, AdventureStatus.Failed)]
    public void Explicit_terminal_actions_dispatch_their_ending_once(
        AdventureActionType action, AdventureTrigger trigger, AdventureStatus status)
    {
        _definition.Events.Add(new AdventureEvent
        {
            Id = "END_NOW", Trigger = AdventureTrigger.OnInteract, LocationId = "START_INN",
            Actions = [new AdventureAction { Type = action }]
        });
        _definition.Events.Add(new AdventureEvent
        {
            Id = "ENDING", Trigger = trigger,
            Actions = [new AdventureAction { Type = AdventureActionType.IncrementFlag, Flag = "EndingCount" }]
        });
        var manager = At("START_INN");
        Assert.True(manager.Interact());
        manager = Reload(manager);
        Assert.Equal(status, manager.State.Status);
        Assert.Equal((FlagValue)1L, manager.State.Flags["EndingCount"]);
        Assert.False(manager.Interact());
    }

    private static void Walk(AdventureManager manager, params string[] locations)
    {
        foreach (var location in locations)
            Assert.Equal(AdventureMoveResult.Moved, manager.MoveTo(location));
    }

    private sealed class FixedDice : IDice
    {
        public int Roll(int sides) => 1;
        public int RollMany(int sides, int count) => count;
        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => 0;
    }

    private sealed class Host : IAdventureHost
    {
        public IReadOnlyList<Character> Party => [];
        public List<string> Texts { get; } = new();
        public void ShowText(string text) => Texts.Add(text);
        public void AwardGold(int amount) { }
        public EncounterResult RunEncounter(
            AdventureEncounter encounter,
            IReadOnlyList<(string MonsterId, int Count)> groups,
            IReadOnlyList<Character> fighters) => CombatOutcome.Victory;
    }
}
