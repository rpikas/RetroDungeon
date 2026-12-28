namespace Adnd.Core.Adventures;

public sealed class AdventureEncounter
{
    public string Id { get; set; } = "";
    public List<EncounterGroup> Groups { get; set; } = new();
    public int? DungeonLevel { get; set; }
    public bool CannotRun { get; set; }
    public List<string> SpecialRules { get; set; } = new();
}

public sealed class EncounterGroup
{
    public string MonsterId { get; set; } = "";

    /// <summary>See <see cref="DiceExpression"/>.</summary>
    public string CountExpression { get; set; } = "1";
}
