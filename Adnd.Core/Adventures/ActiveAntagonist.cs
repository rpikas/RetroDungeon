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
    public List<string> GoalIds { get; set; } = new();

    /// <summary>Fought when the party enters the place where the antagonist is.</summary>
    public string? EncounterId { get; set; }

    /// <summary>An attack comes within this many turns of learning where the party is.</summary>
    public int AttackWithinTurns { get; set; }

    /// <summary>Attacks on the party, each made at most once.</summary>
    public List<AntagonistAttack> Attacks { get; set; } = new();

    /// <summary>Text ids for the ways it escapes; one is picked at random.</summary>
    public List<string> RetreatForms { get; set; } = new();

    /// <summary>How long it stays away after escaping.</summary>
    public int RetreatTurns { get; set; }

    public string? TombLocationId { get; set; }

    /// <summary>Hours in the tomb during which it can be destroyed, after which it rises again.</summary>
    public int TombHours { get; set; }

    public string? TombTextId { get; set; }

    /// <summary>All must hold for interacting at the tomb to destroy it.</summary>
    public List<AdventureCondition> DestroyConditions { get; set; } = new();

    public List<AdventureAction> DestroyActions { get; set; } = new();
}

public sealed class AntagonistAttack
{
    public string Id { get; set; } = "";
    public string EncounterId { get; set; } = "";
    public string? TextId { get; set; }
}

/// <summary>Runtime state of one <see cref="ActiveAntagonist"/>.</summary>
public sealed class AntagonistState
{
    public AntagonistStatus Status { get; set; } = AntagonistStatus.Active;
    public string LocationId { get; set; } = "";
    public string? KnownPartyLocationId { get; set; }
    public string? GoalId { get; set; }
    public int TombTurnsRemaining { get; set; }
    public int RetreatTurnsRemaining { get; set; }

    /// <summary>A retreat or tomb timer does not count the turns up to this one.</summary>
    public int? StatusSinceTurn { get; set; }

    /// <summary>Elapsed turn of the attack being prepared.</summary>
    public int? PlannedAttackTurn { get; set; }

    /// <summary>Ids of the attacks already made.</summary>
    public HashSet<string> UsedAbilities { get; set; } = new();
}
