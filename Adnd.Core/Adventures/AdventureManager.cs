using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;

namespace Adnd.Core.Adventures;

/// <summary>What the running adventure needs from the game around it.</summary>
public interface IAdventureHost
{
    IReadOnlyList<Character> Party { get; }

    void ShowText(string text);

    CombatOutcome RunEncounter(AdventureEncounter encounter, IReadOnlyList<(string MonsterId, int Count)> groups);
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
public sealed class AdventureManager
{
    private readonly IAdventureHost _host;
    private readonly AdventureDice _dice;
    private readonly HashSet<string> _running = new();

    public AdventureDefinition Definition { get; }
    public AdventureState State { get; }

    public AdventureManager(AdventureDefinition definition, AdventureState state, IAdventureHost host)
    {
        Definition = definition;
        State = state;
        _host = host;
        _dice = new AdventureDice(state);
    }

    public AdventureLocation CurrentLocation => Location(State.CurrentLocationId);

    /// <summary>Places linked from here that the party knows about, locked ones included.</summary>
    public IReadOnlyList<AdventureLocation> Exits
        => CurrentLocation.Links.Select(Location).Where(l => !IsHidden(l)).ToList();

    public bool IsLocked(AdventureLocation location)
        => State.LocationStates.GetValueOrDefault(location.Id)?.Locked ?? location.Locked;

    public bool IsHidden(AdventureLocation location)
        => State.LocationStates.GetValueOrDefault(location.Id)?.Hidden ?? location.Hidden;

    public string Text(string textId) => Definition.Texts.GetValueOrDefault(textId, textId);

    /// <summary>Runs the arrival events of the starting place. Call once, for a new adventure only.</summary>
    public void Begin()
    {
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
            if (target.LockedTextId != null)
                _host.ShowText(Text(target.LockedTextId));
            return AdventureMoveResult.Locked;
        }

        var from = CurrentLocation;
        if (!RunAll(EventsAt(from, AdventureTrigger.OnExit, from.ExitEventIds)))
            return AdventureMoveResult.Repelled;

        // An exit event may itself have moved the party or ended the adventure.
        if (State.CurrentLocationId != from.Id || State.Status != AdventureStatus.InProgress)
        {
            CheckEnding();
            return AdventureMoveResult.Moved;
        }

        SetLocation(target);
        State.ElapsedTurns++;
        if (!Enter())
        {
            // Whoever did not win the fight is back where they came from, so it cannot be walked past.
            SetLocation(from);
            return AdventureMoveResult.Repelled;
        }

        RunScheduled();
        CheckEnding();
        return AdventureMoveResult.Moved;
    }

    /// <summary>Returns false when nothing happened.</summary>
    public bool Search() => Act(AdventureTrigger.OnSearch);

    /// <summary>Returns false when nothing happened.</summary>
    public bool Interact() => Act(AdventureTrigger.OnInteract);

    private bool Act(AdventureTrigger trigger)
    {
        if (State.Status != AdventureStatus.InProgress)
            return false;

        var location = CurrentLocation;
        var listed = location.Interactions.Where(i => i.Trigger == trigger).Select(i => i.ActionId);

        // Which events apply is decided before any of them runs, so that one cannot switch on the next.
        var events = EventsAt(location, trigger, listed).Where(CanRun).ToList();
        foreach (var adventureEvent in events)
        {
            if (!Execute(adventureEvent))
                break;
        }

        CheckEnding();
        return events.Count > 0;
    }

    private bool Enter()
    {
        var location = CurrentLocation;
        State.VisitedLocations.Add(location.Id);
        if (!RunAll(EventsAt(location, AdventureTrigger.OnEnter, location.EntryEventIds)))
            return false;

        return location.EncounterId == null
               || State.CurrentLocationId != location.Id
               || State.DefeatedEncounters.Contains(location.EncounterId)
               || Fight(location.EncounterId);
    }

    private IEnumerable<AdventureEvent> EventsAt(
        AdventureLocation location, AdventureTrigger trigger, IEnumerable<string> listedIds)
    {
        var listed = listedIds.ToHashSet();
        return Definition.Events.Where(e => e.Trigger == trigger
            && (listed.Contains(e.Id)
                || e.LocationId == location.Id
                || (e.LocationId == null && e.RegionId == location.RegionId)));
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
                break;
            case AdventureActionType.IncrementFlag:
                State.Flags[action.Flag!] =
                    (State.Flags.GetValueOrDefault(action.Flag!).Number ?? 0) + (action.Amount ?? 1);
                break;
            case AdventureActionType.ClearFlag:
                State.Flags.Remove(action.Flag!);
                break;
            case AdventureActionType.MoveParty:
                SetLocation(Location(action.Target!));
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
                State.Antagonists[action.Target!].Status = Enum.Parse<AntagonistStatus>(action.Value!.Value.Text!);
                break;
            case AdventureActionType.ScheduleAction:
                State.ScheduledActions.Add(new ScheduledAdventureAction
                {
                    EventId = action.Target!,
                    DueTurn = State.ElapsedTurns + action.Amount!.Value
                });
                break;
            case AdventureActionType.CompleteAdventure:
                State.Status = AdventureStatus.Completed;
                break;
            case AdventureActionType.FailAdventure:
                State.Status = AdventureStatus.Failed;
                break;
        }

        return true;
    }

    private bool Fight(string encounterId)
    {
        var encounter = Definition.Encounters.Single(e => e.Id == encounterId);
        var groups = new List<(string MonsterId, int Count)>();
        foreach (var group in encounter.Groups)
        {
            DiceExpression.TryParse(group.CountExpression, out var count);
            groups.Add((group.MonsterId, Math.Max(1, count!.Roll(_dice))));
        }

        var location = CurrentLocation;
        RunAll(EventsAt(location, AdventureTrigger.OnCombatStart, []));
        var won = _host.RunEncounter(encounter, groups) == CombatOutcome.Victory;
        if (won)
            State.DefeatedEncounters.Add(encounterId);
        RunAll(EventsAt(location, AdventureTrigger.OnCombatEnd, []));
        return won;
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
            State.Status = AdventureStatus.Failed;
        else if (Definition.VictoryCondition != null && Holds(Definition.VictoryCondition))
            State.Status = AdventureStatus.Completed;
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
