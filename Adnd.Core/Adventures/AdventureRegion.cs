using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

public enum RegionMovementType
{
    Linear,
    Grid,
    NodeGraph
}

public sealed class AdventureRegion
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    [JsonRequired] public RegionMovementType MovementType { get; set; }
    public string? MapId { get; set; }
    public string? RandomEncounterTableId { get; set; }

    /// <summary>Used after sunset; null means the same table as by day.</summary>
    public string? NightEncounterTableId { get; set; }

    /// <summary>Zero means the region has no timed encounter checks.</summary>
    public int EncounterCheckEveryTurns { get; set; }

    public int TurnsPerMove { get; set; } = 1;
}
