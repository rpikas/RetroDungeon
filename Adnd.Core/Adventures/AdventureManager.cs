using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Dices;

namespace Adnd.Core.Adventures;

/// <summary>What the running adventure needs from the game around it.</summary>
public interface IAdventureHost
{
    IReadOnlyList<Character> Party { get; }

    void ShowText(string text);

    /// <param name="fighters">The party members who take part.</param>
    EncounterResult RunEncounter(
        AdventureEncounter encounter,
        IReadOnlyList<(string MonsterId, int Count)> groups,
        IReadOnlyList<Character> fighters);

    /// <summary>Gold found by the party.</summary>
    void AwardGold(int amount);
}

/// <summary>How a fight ended. <see cref="Withdrawal"/> says that it was the enemy that left.</summary>
public readonly record struct EncounterResult(CombatOutcome Outcome, EnemyWithdrawal Withdrawal = EnemyWithdrawal.None)
{
    public static implicit operator EncounterResult(CombatOutcome outcome) => new(outcome);
}

public enum AdventureMoveResult
{
    Moved,
    NotReachable,
    Locked,
    Repelled,
    AdventureOver
}

/// <summary>
/// Plays one adventure: moves the party and runs the events of its definition against its state. It knows
/// nothing about any particular adventure, the screen or the disk; the caller saves the state.
/// </summary>
public sealed partial class AdventureManager
{
    private readonly IAdventureHost _host;
    private readonly IDice _dice;
    private readonly HashSet<string> _running = new();
    private bool _fought;

    public AdventureDefinition Definition { get; }
    public AdventureState State { get; }

    /// <param name="dice">Only for tests; by default the rolls follow the state's seed.</param>
    public AdventureManager(
        AdventureDefinition definition, AdventureState state, IAdventureHost host, IDice? dice = null)
    {
        Definition = definition;
        State = state;
        _host = host;
        _dice = dice ?? new AdventureDice(state);
    }

    public AdventureLocation CurrentLocation => Location(State.CurrentLocationId);

    /// <summary>Places reachable from here that the party knows about, locked ones included.</summary>
    public IReadOnlyList<AdventureLocation> Exits
    {
        get
        {
            var here = State.CurrentLocationId;
            var behindDoors = Definition.Doors.Where(d => d.Touches(here)).Select(d => d.OtherSide(here));
            return CurrentLocation.Links.Union(behindDoors)
                .Where(id => DoorBetween(here, id) is not { } door || IsKnown(door))
                .Select(Location)
                .Where(l => !IsHidden(l))
                .ToList();
        }
    }

    /// <summary>Whether the way from here to the place is barred.</summary>
    public bool IsLocked(AdventureLocation location)
        => (State.LocationStates.GetValueOrDefault(location.Id)?.Locked ?? location.Locked)
           || (DoorBetween(State.CurrentLocationId, location.Id) is { } door && IsLocked(door));

    public bool IsHidden(AdventureLocation location)
        => State.LocationStates.GetValueOrDefault(location.Id)?.Hidden ?? location.Hidden;

    public string Text(string textId) => Definition.Texts.GetValueOrDefault(textId, textId);

    /// <summary>Runs the arrival events of the starting place. Call once, for a new adventure only.</summary>
    public void Begin()
    {
        if (State.Status != AdventureStatus.InProgress)
            return;

        Enter();
        CheckEnding();
    }

    public AdventureMoveResult MoveTo(string locationId)
    {
        if (State.Status != AdventureStatus.InProgress)
            return AdventureMoveResult.AdventureOver;

        var target = Exits.FirstOrDefault(l => l.Id == locationId);
        if (target == null)
            return AdventureMoveResult.NotReachable;

        if (IsLocked(target))
        {
            var door = DoorBetween(State.CurrentLocationId, target.Id);
            var textId = door != null && IsLocked(door) ? door.LockedTextId : target.LockedTextId;
            if (textId != null)
                _host.ShowText(Text(textId));
            return AdventureMoveResult.Locked;
        }

        _fought = false;
        var from = CurrentLocation;
        var leaving = EventsAt(from, AdventureTrigger.OnExit, from.ExitEventIds)
            .Where(e => e.ToLocationId == null || e.ToLocationId == target.Id);
        if (!RunAll(leaving))
        {
            CheckEnding();
            return AdventureMoveResult.Repelled;
        }

        // An exit event may itself have moved the party or ended the adventure.
        if (State.CurrentLocationId != from.Id || State.Status != AdventureStatus.InProgress)
        {
            CheckEnding();
            return AdventureMoveResult.Moved;
        }

        if (DoorBetween(from.Id, target.Id) is { } passed)
            DoorStateOf(passed.Id).Open = true;

        var turnsBefore = State.ElapsedTurns;
        var wasNight = IsNight;
        SetLocation(target);
        State.ElapsedTurns += Definition.Regions.Single(r => r.Id == target.RegionId).TurnsPerMove;
        ExpireFlags();

        if (!Enter() || !PassTime(turnsBefore, wasNight))
        {
            // Whoever did not win the fight is back where they came from, so it cannot be walked past. What
            // happens after an escape or defeat may already have sent them elsewhere.
            if (State.CurrentLocationId == target.Id)
                SetLocation(from);
            MoveFollowers();
            CheckEnding();
            return AdventureMoveResult.Repelled;
        }

        MoveFollowers();
        CheckEnding();
        return AdventureMoveResult.Moved;
    }

    /// <summary>Takes a turn. Returns false when nothing was found.</summary>
    public bool Search()
    {
        if (State.Status != AdventureStatus.InProgress)
            return false;

        _fought = false;
        var found = FindSecretDoors();
        found |= Act(AdventureTrigger.OnSearch);
        found |= TakeTreasures(searching: true);
        found |= TakeFortuneItems();

        var before = State.ElapsedTurns;
        var wasNight = IsNight;
        State.ElapsedTurns++;
        PassTime(before, wasNight);
        CheckEnding();
        return found;
    }

    /// <summary>Returns false when nothing happened.</summary>
    public bool Interact()
    {
        if (State.Status != AdventureStatus.InProgress)
            return false;

        var happened = UnlockDoors();
        happened |= Act(AdventureTrigger.OnInteract);
        happened |= TakeTreasures(searching: false);
        happened |= DestroyInTombs();
        CheckEnding();
        return happened;
    }

    private bool Act(AdventureTrigger trigger)
    {
        var location = CurrentLocation;
        var listed = location.Interactions.Where(i => i.Trigger == trigger).Select(i => i.ActionId);

        // Which events apply is decided before any of them runs, so that one cannot switch on the next.
        var events = EventsAt(location, trigger, listed).Where(CanRun).ToList();
        foreach (var adventureEvent in events)
        {
            if (!Execute(adventureEvent))
                break;
        }

        return events.Count > 0;
    }

    private bool Enter()
    {
        var location = CurrentLocation;
        State.VisitedLocations.Add(location.Id);
        if (!RunAll(EventsAt(location, AdventureTrigger.OnEnter, location.EntryEventIds)))
            return false;

        if (State.CurrentLocationId != location.Id)
            return true;

        return (location.EncounterId == null
                || State.DefeatedEncounters.Contains(location.EncounterId)
                || Fight(location.EncounterId))
               && (State.CurrentLocationId != location.Id || MeetAntagonists());
    }

    private IEnumerable<AdventureEvent> EventsAt(
        AdventureLocation location, AdventureTrigger trigger, IEnumerable<string> listedIds)
    {
        var listed = listedIds.ToHashSet();

        // Events about time passing may belong to the whole adventure rather than to a place.
        var anywhere = trigger is AdventureTrigger.OnDayChanged or AdventureTrigger.OnTurnElapsed
            or AdventureTrigger.OnVictory or AdventureTrigger.OnFailure;
        return Definition.Events.Where(e => e.Trigger == trigger
            && (listed.Contains(e.Id)
                || e.LocationId == location.Id
                || (e.LocationId == null && (e.RegionId == location.RegionId || (anywhere && e.RegionId == null)))));
    }

    /// <summary>False when a fight stopped the events.</summary>
    private bool RunAll(IEnumerable<AdventureEvent> events)
    {
        foreach (var adventureEvent in events.ToList())
        {
            if (CanRun(adventureEvent) && !Execute(adventureEvent))
                return false;
        }

        return true;
    }

    private bool CanRun(AdventureEvent adventureEvent)
        => !_running.Contains(adventureEvent.Id)
           && (adventureEvent.Repeatable || !State.CompletedEvents.Contains(adventureEvent.Id))
           && adventureEvent.Conditions.All(Holds);

    private bool Execute(AdventureEvent adventureEvent)
    {
        _running.Add(adventureEvent.Id);
        try
        {
            foreach (var action in adventureEvent.Actions)
            {
                if (!Apply(action))
                    return false;
            }

            State.CompletedEvents.Add(adventureEvent.Id);
            return true;
        }
        finally
        {
            _running.Remove(adventureEvent.Id);
        }
    }

    private bool Holds(AdventureCondition condition)
    {
        var result = condition.Type switch
        {
            AdventureConditionType.Flag => FlagHolds(condition),
            AdventureConditionType.HasItem => State.CollectedItems.Contains(condition.Target!),
            AdventureConditionType.Location => State.CurrentLocationId == condition.Target,
            AdventureConditionType.Region => State.CurrentRegionId == condition.Target,
            AdventureConditionType.PartyLevel => _host.Party.Any(c => InRange(c.Level, condition)),
            AdventureConditionType.PartyAlignment => _host.Party.Any(c =>
                string.Equals(c.Alignment.ToString(), condition.Target, StringComparison.OrdinalIgnoreCase)),
            AdventureConditionType.PartyClass => _host.Party.Any(c => c.Classes.Any(k =>
                string.Equals(k.ToString(), condition.Target, StringComparison.OrdinalIgnoreCase))),
            AdventureConditionType.EncounterCompleted => State.DefeatedEncounters.Contains(condition.Target!),
            AdventureConditionType.Random => _dice.Roll(100) <= condition.Chance,
            AdventureConditionType.EventCompleted => State.CompletedEvents.Contains(condition.Target!),
            AdventureConditionType.TimeOfDay =>
                string.Equals(condition.Target, IsNight ? "Night" : "Day", StringComparison.OrdinalIgnoreCase),
            AdventureConditionType.NpcAttitude => string.Equals(
                NpcStateOf(condition.Target!).Attitude, condition.ExpectedValue?.Text, StringComparison.OrdinalIgnoreCase),
            AdventureConditionType.NpcFollowing => NpcStateOf(condition.Target!).Following,
            AdventureConditionType.TreasureLooted => State.LootedTreasures.Contains(condition.Target!),
            _ => throw new InvalidOperationException($"Unknown condition type {condition.Type}.")
        };

        return result != condition.Negate;
    }

    /// <summary>A flag that was never set counts as false, zero or empty.</summary>
    private bool FlagHolds(AdventureCondition condition)
    {
        var isSet = State.Flags.TryGetValue(condition.Flag!, out var value);
        if (condition.ExpectedValue is { } expected)
        {
            return isSet
                ? value == expected
                : expected.Boolean == false || expected.Number == 0 || expected.Text == "";
        }

        return InRange(value.Number ?? 0, condition);
    }

    private static bool InRange(long value, AdventureCondition condition)
        => (condition.AtLeast == null || value >= condition.AtLeast)
           && (condition.AtMost == null || value <= condition.AtMost);

    /// <summary>False when the event must stop here.</summary>
    private bool Apply(AdventureAction action)
    {
        switch (action.Type)
        {
            case AdventureActionType.DisplayText:
                _host.ShowText(Text(action.TextId!));
                break;
            case AdventureActionType.SetFlag:
                State.Flags[action.Flag!] = action.Value!.Value;
                if (action.Amount is { } duration)
                    State.FlagExpiries[action.Flag!] = State.ElapsedTurns + duration;
                else
                    State.FlagExpiries.Remove(action.Flag!);
                break;
            case AdventureActionType.IncrementFlag:
                State.Flags[action.Flag!] =
                    (State.Flags.GetValueOrDefault(action.Flag!).Number ?? 0) + (action.Amount ?? 1);
                break;
            case AdventureActionType.ClearFlag:
                State.Flags.Remove(action.Flag!);
                State.FlagExpiries.Remove(action.Flag!);
                break;
            case AdventureActionType.ReadFortune:
                ReadFortune();
                break;
            case AdventureActionType.SetDoorLocked:
                DoorStateOf(action.Target!).Locked = action.Value!.Value.Boolean;
                break;
            case AdventureActionType.RevealDoor:
                State.RevealedSecretDoors.Add(action.Target!);
                break;
            case AdventureActionType.SetNpcAttitude:
                NpcStateOf(action.Target!).Attitude = action.Value!.Value.Text;
                break;
            case AdventureActionType.MoveNpc:
                NpcStateOf(action.Target!).LocationId = action.LocationId;
                break;
            case AdventureActionType.SetNpcFollowing:
                var npc = NpcStateOf(action.Target!);
                npc.Following = action.Value!.Value.Boolean == true;
                if (npc.Following)
                    npc.LocationId = State.CurrentLocationId;
                break;
            case AdventureActionType.MoveParty:
                SetLocation(Location(action.Target!));
                MoveFollowers();
                return Enter();
            case AdventureActionType.GrantItem:
                State.CollectedItems.Add(action.Target!);
                _host.ShowText($"The party gains: {Text(action.Target!)}.");
                break;
            case AdventureActionType.RemoveItem:
                State.CollectedItems.Remove(action.Target!);
                break;
            case AdventureActionType.StartEncounter:
                return Fight(action.Target!);
            case AdventureActionType.StartDialogue:
                _host.ShowText(Text(action.Target!));
                break;
            case AdventureActionType.SetLocked:
                LocationStateOf(action.Target!).Locked = action.Value!.Value.Boolean;
                break;
            case AdventureActionType.RevealLocation:
                LocationStateOf(action.Target!).Hidden = false;
                break;
            case AdventureActionType.HideLocation:
                LocationStateOf(action.Target!).Hidden = true;
                break;
            case AdventureActionType.SetAntagonistState:
                ControllerOf(action.Target!).SetStatus(Enum.Parse<AntagonistStatus>(action.Value!.Value.Text!));
                break;
            case AdventureActionType.ScheduleAction:
                State.ScheduledActions.Add(new ScheduledAdventureAction
                {
                    EventId = action.Target!,
                    DueTurn = State.ElapsedTurns + action.Amount!.Value
                });
                break;
            case AdventureActionType.CompleteAdventure:
                EndAdventure(AdventureStatus.Completed);
                break;
            case AdventureActionType.FailAdventure:
                EndAdventure(AdventureStatus.Failed);
                break;
        }

        return true;
    }

    private bool Fight(string encounterId, bool wandering = false)
    {
        // An outcome action cannot restart the fight it came from.
        var guard = "encounter:" + encounterId;
        if (!_running.Add(guard))
            return false;

        try
        {
            var encounter = Definition.Encounters.Single(e => e.Id == encounterId);
            var groups = new List<(string MonsterId, int Count)>();
            foreach (var group in encounter.Groups)
            {
                DiceExpression.TryParse(group.CountExpression, out var count);
                groups.Add((group.MonsterId, Math.Max(1, count!.Roll(_dice))));
            }

            var location = CurrentLocation;
            _fought = true;
            RunAll(EventsAt(location, AdventureTrigger.OnCombatStart, []));
            var result = _host.RunEncounter(encounter, groups, FightersFor(encounter));
            var outcome = result.Outcome;
            var withdrew = result.Withdrawal != EnemyWithdrawal.None;
            var record = RecordOf(encounterId);
            List<AdventureAction> aftermath;
            if (encounter.AntagonistId != null)
                AfterAntagonistFight(encounter.AntagonistId, result);

            if (withdrew)
            {
                aftermath = [];
            }
            else if (outcome == CombatOutcome.Victory)
            {
                record.Victories++;
                aftermath = encounter.VictoryActions;

                // Wandering monsters can be met again, so beating them does not clear a scripted guard.
                if (!wandering)
                    State.DefeatedEncounters.Add(encounterId);
            }
            else if (outcome == CombatOutcome.Defeat)
            {
                record.Defeats++;
                aftermath = encounter.DefeatActions;
            }
            else
            {
                record.Escapes++;
                aftermath = encounter.EscapeActions;
            }

            RunAll(EventsAt(location, AdventureTrigger.OnCombatEnd, []));
            foreach (var action in aftermath)
            {
                if (!Apply(action))
                    break;
            }

            // One member singled out does not drive the others back, however that fight went.
            return outcome == CombatOutcome.Victory || withdrew || encounter.SinglePartyMember;
        }
        finally
        {
            _running.Remove(guard);
        }
    }

    private EncounterRecord RecordOf(string encounterId)
    {
        if (!State.EncounterRecords.TryGetValue(encounterId, out var record))
            State.EncounterRecords[encounterId] = record = new EncounterRecord();
        return record;
    }

    private void RunScheduled()
    {
        var due = State.ScheduledActions.Where(a => a.DueTurn <= State.ElapsedTurns).ToList();
        foreach (var scheduled in due)
        {
            State.ScheduledActions.Remove(scheduled);
            RunAll(Definition.Events.Where(e => e.Id == scheduled.EventId));
        }
    }

    private void CheckEnding()
    {
        if (State.Status != AdventureStatus.InProgress)
            return;

        if (Definition.FailureCondition != null && Holds(Definition.FailureCondition))
            EndAdventure(AdventureStatus.Failed);
        else if (Definition.VictoryCondition != null && Holds(Definition.VictoryCondition))
            EndAdventure(AdventureStatus.Completed);
    }

    private void EndAdventure(AdventureStatus status)
    {
        if (State.Status != AdventureStatus.InProgress)
            return;

        State.Status = status;
        var trigger = status == AdventureStatus.Completed ? AdventureTrigger.OnVictory : AdventureTrigger.OnFailure;
        RunAll(EventsAt(CurrentLocation, trigger, []));
    }

    private AdventureLocation Location(string id) => Definition.Locations.Single(l => l.Id == id);

    private void SetLocation(AdventureLocation location)
    {
        State.CurrentLocationId = location.Id;
        State.CurrentRegionId = location.RegionId;
    }

    private LocationState LocationStateOf(string id)
    {
        if (!State.LocationStates.TryGetValue(id, out var state))
            State.LocationStates[id] = state = new LocationState();
        return state;
    }
}
