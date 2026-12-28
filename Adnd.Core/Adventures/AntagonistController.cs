using Adnd.Core.Dices;
using Adnd.Core.Diagnostics;

namespace Adnd.Core.Adventures;

/// <summary>
/// Decides what one antagonist knows and does, and moves it between active, retreating, in its tomb and
/// destroyed. It changes only the antagonist's state; fights and story text are the manager's business.
/// </summary>
public sealed class AntagonistController
{
    private readonly IDice _dice;

    public ActiveAntagonist Antagonist { get; }
    public AntagonistState State { get; }

    public AntagonistController(ActiveAntagonist antagonist, AntagonistState state, IDice dice)
    {
        Antagonist = antagonist;
        State = state;
        _dice = dice;
    }

    public void SetStatus(AntagonistStatus status)
    {
        State.Status = status;
        State.StatusSinceTurn = null;
        State.RetreatTurnsRemaining = status == AntagonistStatus.Retreating ? Antagonist.RetreatTurns : 0;
        State.TombTurnsRemaining = status == AntagonistStatus.InTomb
            ? Antagonist.TombHours * AdventureManager.TurnsPerHour
            : 0;
        if (status != AntagonistStatus.Active)
            State.PlannedAttackTurn = null;
    }

    /// <summary>One turn goes by: a retreat ends, or one that was not destroyed in time rises again.</summary>
    public void AdvanceTurn(int turn)
    {
        if (turn <= State.StatusSinceTurn)
            return;

        var waiting = State.Status switch
        {
            AntagonistStatus.Retreating => --State.RetreatTurnsRemaining,
            AntagonistStatus.InTomb => --State.TombTurnsRemaining,
            _ => 1
        };
        if (waiting > 0)
            return;

        SetStatus(AntagonistStatus.Active);
        RuleApplicationInfo.Publish($"{Antagonist.Name} is active again.");
    }

    /// <summary>
    /// The report of a check phase. When it tells where the party is, an attack is planned if one is left.
    /// </summary>
    public bool TryLearnPartyLocation(DayPhase phase, int turn, string partyLocationId)
    {
        if (State.Status != AntagonistStatus.Active || !Antagonist.CheckPhases.Contains(phase))
            return false;

        var roll = _dice.Roll(100);
        var learned = roll <= Antagonist.KnowledgeCheckChancePercent;
        State.KnownPartyLocationId = learned ? partyLocationId : null;
        RuleApplicationInfo.Publish(
            $"{Antagonist.Name}, {phase} report: d100 = {roll} vs {Antagonist.KnowledgeCheckChancePercent}% -> "
            + (learned ? "knows where the party is." : "learns nothing."));

        if (learned && State.PlannedAttackTurn == null && AttacksLeft.Any() && Antagonist.AttackWithinTurns > 0)
            State.PlannedAttackTurn = turn + _dice.Roll(Antagonist.AttackWithinTurns);
        return learned;
    }

    /// <summary>The attack to make now, if one is due. It is used up by this call.</summary>
    public AntagonistAttack? TryAntagonistAction(int turn)
    {
        if (State.Status != AntagonistStatus.Active || !(State.PlannedAttackTurn <= turn))
            return null;

        State.PlannedAttackTurn = null;
        var left = AttacksLeft.ToList();
        if (left.Count == 0)
            return null;

        var attack = left[_dice.Roll(left.Count) - 1];
        State.UsedAbilities.Add(attack.Id);
        return attack;
    }

    /// <summary>Reduced to no hit points: to the tomb, or gone for good if it has none.</summary>
    public void OnDefeatedInCombat()
        => SetStatus(Antagonist.TombHours > 0 ? AntagonistStatus.InTomb : AntagonistStatus.Destroyed);

    public bool TryRetreat()
    {
        if (State.Status != AntagonistStatus.Active || Antagonist.RetreatTurns <= 0)
            return false;

        SetStatus(AntagonistStatus.Retreating);
        return true;
    }

    /// <summary>The text for the form it flees in, if the data names any.</summary>
    public string? PickRetreatForm()
        => Antagonist.RetreatForms.Count == 0
            ? null
            : Antagonist.RetreatForms[_dice.Roll(Antagonist.RetreatForms.Count) - 1];

    private IEnumerable<AntagonistAttack> AttacksLeft
        => Antagonist.Attacks.Where(a => !State.UsedAbilities.Contains(a.Id));
}
