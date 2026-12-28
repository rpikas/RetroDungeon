using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

/// <summary>A logical place. Coordinates are optional and several locations may share a map square.</summary>
public sealed class AdventureLocation
{
    public string Id { get; set; } = "";
    public string RegionId { get; set; } = "";
    public string? MapId { get; set; }
    public string Name { get; set; } = "";
    public int? X { get; set; }
    public int? Y { get; set; }
    public string? DescriptionId { get; set; }

    /// <summary>Whether the way in is barred at the start of the adventure.</summary>
    public bool Locked { get; set; }
    public string? LockedTextId { get; set; }

    /// <summary>Whether the party does not know of the place at the start of the adventure.</summary>
    public bool Hidden { get; set; }

    /// <summary>No wandering monsters here.</summary>
    public bool Safe { get; set; }
    public List<string> EntryEventIds { get; set; } = new();
    public List<string> ExitEventIds { get; set; } = new();
    public List<LocationInteraction> Interactions { get; set; } = new();
    public string? EncounterId { get; set; }

    /// <summary>Ids of the locations reachable from here.</summary>
    public List<string> Links { get; set; } = new();
}

public sealed class LocationInteraction
{
    /// <summary>Id of the event the interaction runs.</summary>
    public string ActionId { get; set; } = "";
    [JsonRequired] public AdventureTrigger Trigger { get; set; }
}
