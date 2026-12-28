using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

public enum AdventureTrigger
{
    OnEnter,
    OnExit,
    OnSearch,
    OnInteract,
    OnDayChanged,
    OnTurnElapsed,
    OnCombatStart,
    OnCombatEnd,
    OnItemUsed,
    OnItemCollected,
    OnNpcTalk,
    OnAntagonistCheck,
    OnVictory,
    OnFailure
}

public enum AdventureConditionType
{
    Flag,
    HasItem,
    Location,
    Region,
    PartyLevel,
    PartyAlignment,
    PartyClass,
    EncounterCompleted,
    Random,
    EventCompleted,
    TimeOfDay,
    NpcAttitude,
    NpcFollowing,
    TreasureLooted
}

public enum AdventureActionType
{
    DisplayText,
    SetFlag,
    IncrementFlag,
    ClearFlag,
    MoveParty,
    GrantItem,
    RemoveItem,
    StartEncounter,
    StartDialogue,
    SetLocked,
    RevealLocation,
    HideLocation,
    SetAntagonistState,
    ScheduleAction,
    CompleteAdventure,
    FailAdventure,
    SetDoorLocked,
    RevealDoor,
    SetNpcAttitude,
    MoveNpc,
    SetNpcFollowing,
    ReadFortune
}

public sealed class AdventureEvent
{
    public string Id { get; set; } = "";
    [JsonRequired] public AdventureTrigger Trigger { get; set; }
    public string? LocationId { get; set; }
    public string? RegionId { get; set; }

    /// <summary>For <see cref="AdventureTrigger.OnExit"/>: only when leaving towards this location.</summary>
    public string? ToLocationId { get; set; }

    /// <summary>For <see cref="AdventureTrigger.OnNpcTalk"/>: only when talking to this NPC.</summary>
    public string? NpcId { get; set; }
    public bool Repeatable { get; set; }
    public List<AdventureCondition> Conditions { get; set; } = new();
    public List<AdventureAction> Actions { get; set; } = new();
}

/// <summary>One test; which of the optional fields apply depends on <see cref="Type"/>.</summary>
public sealed class AdventureCondition
{
    public AdventureConditionType Type { get; set; } = AdventureConditionType.Flag;
    public string? Flag { get; set; }

    [JsonPropertyName("Equals")]
    public FlagValue? ExpectedValue { get; set; }

    public long? AtLeast { get; set; }
    public long? AtMost { get; set; }

    /// <summary>Item, location, region, class, alignment, encounter or event id.</summary>
    public string? Target { get; set; }

    /// <summary>Percent chance (1-100) for <see cref="AdventureConditionType.Random"/>.</summary>
    public int? Chance { get; set; }

    public bool Negate { get; set; }
}

/// <summary>One effect; which of the optional fields apply depends on <see cref="Type"/>.</summary>
public sealed class AdventureAction
{
    [JsonRequired] public AdventureActionType Type { get; set; }
    public string? TextId { get; set; }
    public string? Flag { get; set; }
    public FlagValue? Value { get; set; }

    /// <summary>Item, location, encounter, dialogue, antagonist, door, NPC or event id.</summary>
    public string? Target { get; set; }

    /// <summary>Destination for <see cref="AdventureActionType.MoveNpc"/>.</summary>
    public string? LocationId { get; set; }

    /// <summary>
    /// Increment size, the delay in turns for a scheduled event, or how many turns a set flag lasts.
    /// </summary>
    public int? Amount { get; set; }
}
