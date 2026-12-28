using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

public enum AdventureStatus
{
    InProgress,
    Completed,
    Failed
}

/// <summary>Everything about a running adventure that can change and must be saved.</summary>
public sealed class AdventureState
{
    public const int CurrentVersion = 1;

    [JsonRequired] public string AdventureId { get; set; } = "";
    [JsonRequired] public int Version { get; set; } = CurrentVersion;
    [JsonRequired] public AdventureStatus Status { get; set; }
    [JsonRequired] public string CurrentRegionId { get; set; } = "";
    [JsonRequired] public string CurrentLocationId { get; set; } = "";
    public int ElapsedTurns { get; set; }
    [JsonRequired] public int RandomSeed { get; set; }

    /// <summary>Random numbers already drawn, so a reloaded game continues the same sequence.</summary>
    public long RandomDraws { get; set; }

    /// <summary>Randomized initial setup; null until it has been produced.</summary>
    public Dictionary<string, string>? FortuneConfiguration { get; set; }

    public Dictionary<string, FlagValue> Flags { get; set; } = new();

    /// <summary>Flag name to the elapsed turn at which a temporary flag is cleared.</summary>
    public Dictionary<string, int> FlagExpiries { get; set; } = new();
    public HashSet<string> VisitedLocations { get; set; } = new();
    public HashSet<string> CompletedEvents { get; set; } = new();
    public HashSet<string> DefeatedEncounters { get; set; } = new();
    public Dictionary<string, EncounterRecord> EncounterRecords { get; set; } = new();
    public List<string> CollectedItems { get; set; } = new();
    public HashSet<string> LootedTreasures { get; set; } = new();
    public HashSet<string> RevealedSecretDoors { get; set; } = new();
    public Dictionary<string, DoorState> DoorStates { get; set; } = new();
    public Dictionary<string, LocationState> LocationStates { get; set; } = new();
    public Dictionary<string, NpcState> NpcStates { get; set; } = new();
    public Dictionary<string, AntagonistState> Antagonists { get; set; } = new();

    /// <summary>Last elapsed turn the antagonists have acted on.</summary>
    public int? AntagonistTurn { get; set; }
    public List<ScheduledAdventureAction> ScheduledActions { get; set; } = new();

    public static AdventureState CreateNew(AdventureDefinition definition, int randomSeed)
    {
        var state = new AdventureState
        {
            AdventureId = definition.Id,
            CurrentRegionId = definition.StartingRegionId,
            CurrentLocationId = definition.StartingLocationId,
            RandomSeed = randomSeed,
            Flags = new Dictionary<string, FlagValue>(definition.InitialFlags),
            VisitedLocations = new HashSet<string> { definition.StartingLocationId },
            NpcStates = definition.Npcs.ToDictionary(
                n => n.Id,
                n => new NpcState { LocationId = n.LocationId, Attitude = n.Attitude }),
            Antagonists = definition.Antagonists.ToDictionary(
                a => a.Id,
                a => new AntagonistState { LocationId = a.StartingLocationId })
        };

        // The cards are dealt before play begins.
        if (definition.Fortune != null)
            AdventureManager.Assign(definition, state, definition.Fortune.Deal(new AdventureDice(state)));
        return state;
    }
}

/// <summary>Overrides for a location; null means unchanged from the definition.</summary>
public sealed class LocationState
{
    public bool? Open { get; set; }
    public bool? Locked { get; set; }
    public bool? Trapped { get; set; }
    public bool? Hidden { get; set; }
}

public sealed class NpcState
{
    public string? LocationId { get; set; }
    public string? Attitude { get; set; }
    public bool Following { get; set; }
}

public sealed class ScheduledAdventureAction
{
    public string EventId { get; set; } = "";
    public int DueTurn { get; set; }
}
