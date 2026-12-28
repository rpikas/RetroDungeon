using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

/// <summary>When the adventure starts and when it gets dark. A turn is ten minutes.</summary>
public sealed class AdventureTime
{
    public int StartingHour { get; set; } = 8;
    public int SunriseHour { get; set; } = 6;
    public int SunsetHour { get; set; } = 18;
}

/// <summary>A way between two places, usable from both sides. It needs no entry in the locations' links.</summary>
public sealed class AdventureDoor
{
    public string Id { get; set; } = "";
    public string From { get; set; } = "";
    public string To { get; set; } = "";

    /// <summary>Unknown to the party until found by searching on either side, or revealed by an event.</summary>
    public bool Secret { get; set; }

    /// <summary>A search finds a secret door on this roll or lower on a d6; elves and half-elves add one.</summary>
    public int DetectOnD6 { get; set; } = 1;

    public bool Locked { get; set; }

    /// <summary>Item that unlocks the door when the party interacts beside it.</summary>
    public string? KeyItem { get; set; }

    public string? LockedTextId { get; set; }
    public string? FoundTextId { get; set; }
    public string? UnlockedTextId { get; set; }

    public bool Touches(string locationId) => From == locationId || To == locationId;

    public string OtherSide(string locationId) => From == locationId ? To : From;
}

public sealed class AdventureTreasure
{
    public string Id { get; set; } = "";
    public string LocationId { get; set; } = "";

    /// <summary>Found by searching; otherwise it is in plain sight and taken by interacting.</summary>
    public bool RequiresSearch { get; set; }

    /// <summary>The treasure cannot be taken before this encounter has been won.</summary>
    public string? GuardEncounterId { get; set; }

    public List<string> Items { get; set; } = new();

    /// <summary>See <see cref="DiceExpression"/>; null for no gold.</summary>
    public string? Gold { get; set; }

    public string? TextId { get; set; }
}

public sealed class AdventureNpc
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string LocationId { get; set; } = "";
    public string Attitude { get; set; } = "Neutral";

    /// <summary>What the NPC says when no talk event applies.</summary>
    public string? DialogueId { get; set; }
}

public sealed class EncounterTable
{
    public string Id { get; set; } = "";

    /// <summary>Chance of an encounter at each check.</summary>
    [JsonRequired] public int ChancePercent { get; set; }

    public List<EncounterTableEntry> Entries { get; set; } = new();
}

public sealed class EncounterTableEntry
{
    public string EncounterId { get; set; } = "";
    public int Weight { get; set; } = 1;
}

public sealed class DoorState
{
    public bool? Locked { get; set; }
    public bool Open { get; set; }
}

/// <summary>How often the party has met an encounter and how it ended.</summary>
public sealed class EncounterRecord
{
    public int Victories { get; set; }
    public int Escapes { get; set; }
    public int Defeats { get; set; }
}
