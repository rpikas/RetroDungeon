namespace Adnd.Core.Adventures;

public enum DayPhase
{
    Dawn,
    Noon,
    Dusk,
    Midnight
}

public enum AntagonistStatus
{
    Active,
    Retreating,
    InTomb,
    Destroyed
}

/// <summary>Data describing an enemy that acts on its own schedule.</summary>
public sealed class ActiveAntagonist
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string MonsterId { get; set; } = "";
    public string StartingLocationId { get; set; } = "";

    /// <summary>Percent chance to learn where the party is at each check phase.</summary>
    public int KnowledgeCheckChancePercent { get; set; }

    public List<DayPhase> CheckPhases { get; set; } = new();
    public List<string> Abilities { get; set; } = new();
    public List<string> RetreatForms { get; set; } = new();
    public List<string> ServantEncounterIds { get; set; } = new();
    public List<string> GoalIds { get; set; } = new();
    public string? TombLocationId { get; set; }

    /// <summary>Hours in the tomb before true destruction is no longer possible.</summary>
    public int TombHours { get; set; }
}

/// <summary>Runtime state of one <see cref="ActiveAntagonist"/>.</summary>
public sealed class AntagonistState
{
    public AntagonistStatus Status { get; set; } = AntagonistStatus.Active;
    public string LocationId { get; set; } = "";
    public string? KnownPartyLocationId { get; set; }
    public string? GoalId { get; set; }
    public int TombTurnsRemaining { get; set; }
    public HashSet<string> UsedAbilities { get; set; } = new();
}
