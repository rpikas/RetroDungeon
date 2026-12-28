namespace Adnd.Core.Adventures;

public sealed class AdventureEncounter
{
    public string Id { get; set; } = "";
    public List<EncounterGroup> Groups { get; set; } = new();
    public int? DungeonLevel { get; set; }
    public bool CannotRun { get; set; }
    public List<string> SpecialRules { get; set; } = new();

    /// <summary>The antagonist taking part: winning sends it to its tomb.</summary>
    public string? AntagonistId { get; set; }

    /// <summary>One random party member fights alone.</summary>
    public bool SinglePartyMember { get; set; }

    /// <summary>The enemy leaves after this many combat rounds; 0 for no limit.</summary>
    public int MaxRounds { get; set; }

    /// <summary>The enemy flees once at or below this percentage of its hit points; 0 for never.</summary>
    public int WithdrawAtHitPointPercent { get; set; }

    /// <summary>What happens to the world after each way the fight can end.</summary>
    public List<AdventureAction> VictoryActions { get; set; } = new();
    public List<AdventureAction> EscapeActions { get; set; } = new();
    public List<AdventureAction> DefeatActions { get; set; } = new();
}

public sealed class EncounterGroup
{
    public string MonsterId { get; set; } = "";

    /// <summary>See <see cref="DiceExpression"/>.</summary>
    public string CountExpression { get; set; } = "1";
}
