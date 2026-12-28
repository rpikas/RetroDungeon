namespace Adnd.Core.Combat.Sessions;

public enum CombatOutcome
{
    InProgress,
    Victory,
    Defeat,
    Escaped
}

/// <summary>Why the enemy, rather than the party, ended a fight that is <see cref="CombatOutcome.Escaped"/>.</summary>
public enum EnemyWithdrawal
{
    None,
    RoundLimit,
    Wounded
}
