using System.Text.Json.Serialization;

namespace Adnd.Core.Adventures;

/// <summary>Static, read-only description of one adventure. Runtime changes belong in <see cref="AdventureState"/>.</summary>
public sealed class AdventureDefinition
{
    public const int CurrentSchemaVersion = 1;

    public int SchemaVersion { get; set; } = CurrentSchemaVersion;
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public LevelRange RecommendedLevels { get; set; } = new();
    public string StartingRegionId { get; set; } = "";
    public string StartingLocationId { get; set; } = "";
    public AdventureCondition? VictoryCondition { get; set; }
    public AdventureCondition? FailureCondition { get; set; }
    public Dictionary<string, FlagValue> InitialFlags { get; set; } = new();

    // Each of these has its own file next to adventure.json.
    [JsonIgnore] public List<AdventureRegion> Regions { get; set; } = new();
    [JsonIgnore] public List<AdventureLocation> Locations { get; set; } = new();
    [JsonIgnore] public List<AdventureEvent> Events { get; set; } = new();
    [JsonIgnore] public List<AdventureEncounter> Encounters { get; set; } = new();
    [JsonIgnore] public List<ActiveAntagonist> Antagonists { get; set; } = new();

    /// <summary>The text pack (dialogue.json): text id to wording. Also names the adventure's items.</summary>
    [JsonIgnore] public Dictionary<string, string> Texts { get; set; } = new();
}

public sealed class LevelRange
{
    public int Minimum { get; set; } = 1;
    public int Maximum { get; set; } = 1;
}
