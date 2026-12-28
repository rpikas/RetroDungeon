using Adnd.Core.Characters;

namespace Adnd.Core.Adventures;

// Time, doors, treasures, NPCs and wandering monsters.
public sealed partial class AdventureManager
{
    public const int TurnsPerHour = 6;
    private const int TurnsPerDay = 24 * TurnsPerHour;

    private long AbsoluteTurn => (Definition.Time.StartingHour * TurnsPerHour) + (long)State.ElapsedTurns;

    public int Day => (int)(AbsoluteTurn / TurnsPerDay) + 1;

    public int Hour => (int)(AbsoluteTurn % TurnsPerDay) / TurnsPerHour;

    public int Minute => (int)(AbsoluteTurn % TurnsPerHour) * (60 / TurnsPerHour);

    public bool IsNight => Hour < Definition.Time.SunriseHour || Hour >= Definition.Time.SunsetHour;

    /// <summary>NPCs in the same place as the party.</summary>
    public IReadOnlyList<AdventureNpc> NpcsHere
        => Definition.Npcs.Where(n => NpcLocation(n) == State.CurrentLocationId).ToList();

    public bool Talk(string npcId)
    {
        var npc = NpcsHere.FirstOrDefault(n => n.Id == npcId);
        if (State.Status != AdventureStatus.InProgress || npc == null)
            return false;

        var events = EventsAt(CurrentLocation, AdventureTrigger.OnNpcTalk, [])
            .Where(e => e.NpcId == null || e.NpcId == npc.Id)
            .Where(CanRun)
            .ToList();
        foreach (var adventureEvent in events)
        {
            if (!Execute(adventureEvent))
                break;
        }

        if (events.Count == 0 && npc.DialogueId != null)
            _host.ShowText(Text(npc.DialogueId));

        CheckEnding();
        return events.Count > 0 || npc.DialogueId != null;
    }

    /// <summary>Stays in place for an hour, which may bring wandering monsters.</summary>
    public void Wait()
    {
        if (State.Status != AdventureStatus.InProgress)
            return;

        _fought = false;
        var before = State.ElapsedTurns;
        var wasNight = IsNight;
        State.ElapsedTurns += TurnsPerHour;
        PassTime(before, wasNight);
        CheckEnding();
    }

    private AdventureDoor? DoorBetween(string from, string to)
        => Definition.Doors.FirstOrDefault(d => d.Touches(from) && d.OtherSide(from) == to);

    private bool IsKnown(AdventureDoor door) => !door.Secret || State.RevealedSecretDoors.Contains(door.Id);

    private bool IsLocked(AdventureDoor door) => State.DoorStates.GetValueOrDefault(door.Id)?.Locked ?? door.Locked;

    private DoorState DoorStateOf(string id)
    {
        if (!State.DoorStates.TryGetValue(id, out var state))
            State.DoorStates[id] = state = new DoorState();
        return state;
    }

    private bool FindSecretDoors()
    {
        var found = false;
        var bonus = _host.Party.Any(c => c.Race is Race.Elf or Race.HalfElf) ? 1 : 0;
        foreach (var door in Definition.Doors)
        {
            if (!door.Touches(State.CurrentLocationId) || IsKnown(door) || _dice.Roll(6) > door.DetectOnD6 + bonus)
                continue;

            State.RevealedSecretDoors.Add(door.Id);
            _host.ShowText(door.FoundTextId != null ? Text(door.FoundTextId) : "You find a secret door.");
            found = true;
        }

        return found;
    }

    private bool UnlockDoors()
    {
        var unlocked = false;
        foreach (var door in Definition.Doors)
        {
            if (!door.Touches(State.CurrentLocationId) || !IsKnown(door) || !IsLocked(door)
                || door.KeyItem == null || !State.CollectedItems.Contains(door.KeyItem))
            {
                continue;
            }

            DoorStateOf(door.Id).Locked = false;
            _host.ShowText(door.UnlockedTextId != null ? Text(door.UnlockedTextId) : "You unlock the door.");
            unlocked = true;
        }

        return unlocked;
    }

    private bool TakeTreasures(bool searching)
    {
        var taken = false;
        foreach (var treasure in Definition.Treasures)
        {
            if (treasure.LocationId != State.CurrentLocationId
                || treasure.RequiresSearch != searching
                || State.LootedTreasures.Contains(treasure.Id)
                || (treasure.GuardEncounterId != null && !State.DefeatedEncounters.Contains(treasure.GuardEncounterId)))
            {
                continue;
            }

            State.LootedTreasures.Add(treasure.Id);
            taken = true;
            if (treasure.TextId != null)
                _host.ShowText(Text(treasure.TextId));

            foreach (var item in treasure.Items)
            {
                State.CollectedItems.Add(item);
                _host.ShowText($"The party gains: {Text(item)}.");
            }

            if (DiceExpression.TryParse(treasure.Gold, out var gold) && gold!.Roll(_dice) is > 0 and var amount)
            {
                _host.AwardGold(amount);
                _host.ShowText($"The party finds {amount} gold pieces.");
            }
        }

        return taken;
    }

    private string NpcLocation(AdventureNpc npc)
        => State.NpcStates.GetValueOrDefault(npc.Id)?.LocationId ?? npc.LocationId;

    private NpcState NpcStateOf(string id)
    {
        if (!State.NpcStates.TryGetValue(id, out var state))
        {
            var npc = Definition.Npcs.Single(n => n.Id == id);
            State.NpcStates[id] = state = new NpcState { LocationId = npc.LocationId, Attitude = npc.Attitude };
        }

        return state;
    }

    private void MoveFollowers()
    {
        foreach (var follower in State.NpcStates.Values.Where(n => n.Following))
            follower.LocationId = State.CurrentLocationId;
    }

    /// <summary>
    /// Everything that happens because turns have gone by. False when wandering monsters appeared and the party
    /// did not win.
    /// </summary>
    private bool PassTime(int turnsBefore, bool wasNight)
    {
        ExpireFlags();
        var location = CurrentLocation;
        if (wasNight != IsNight && !RunAll(EventsAt(location, AdventureTrigger.OnDayChanged, [])))
            return false;
        if (!RunAll(EventsAt(CurrentLocation, AdventureTrigger.OnTurnElapsed, [])))
            return false;

        RunScheduled();
        return RunAntagonists(turnsBefore) && CheckWanderingMonsters(turnsBefore);
    }

    private void ExpireFlags()
    {
        foreach (var (flag, turn) in State.FlagExpiries.Where(f => f.Value <= State.ElapsedTurns).ToList())
        {
            State.FlagExpiries.Remove(flag);
            State.Flags.Remove(flag);
        }
    }

    private bool CheckWanderingMonsters(int turnsBefore)
    {
        var location = CurrentLocation;
        var region = Definition.Regions.Single(r => r.Id == location.RegionId);
        var every = region.EncounterCheckEveryTurns;
        if (location.Safe || every <= 0)
            return true;

        var checks = (State.ElapsedTurns / every) - (turnsBefore / every);
        for (var i = 0; i < checks && !_fought && State.Status == AdventureStatus.InProgress; i++)
        {
            var tableId = IsNight
                ? region.NightEncounterTableId ?? region.RandomEncounterTableId
                : region.RandomEncounterTableId;
            var table = Definition.EncounterTables.FirstOrDefault(t => t.Id == tableId);
            if (table == null || _dice.Roll(100) > table.ChancePercent)
                continue;

            var roll = _dice.Roll(table.Entries.Sum(e => e.Weight));
            var entry = table.Entries.First(e => (roll -= e.Weight) <= 0);
            if (!Fight(entry.EncounterId, wandering: true))
                return false;
        }

        return true;
    }
}
