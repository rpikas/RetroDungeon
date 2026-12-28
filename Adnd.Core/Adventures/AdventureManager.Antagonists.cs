using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;

namespace Adnd.Core.Adventures;

// Antagonists: their reports and attacks as time passes, meeting them, and their tombs.
public sealed partial class AdventureManager
{
    private const int NoonHour = 12;

    public AntagonistController ControllerOf(string antagonistId)
    {
        var antagonist = Definition.Antagonists.Single(a => a.Id == antagonistId);
        var state = AntagonistOf(State, antagonistId);
        if (state.LocationId == "")
            state.LocationId = antagonist.StartingLocationId;
        return new AntagonistController(antagonist, state, _dice);
    }

    private IEnumerable<AntagonistController> Controllers
        => Definition.Antagonists.Select(a => ControllerOf(a.Id));

    /// <summary>
    /// Goes through every turn not yet seen by the antagonists. False when an attack drove the party back.
    /// </summary>
    private bool RunAntagonists(int turnsBefore)
    {
        var held = true;
        for (var turn = (State.AntagonistTurn ?? turnsBefore) + 1; turn <= State.ElapsedTurns; turn++)
        {
            State.AntagonistTurn = turn;
            var phase = PhaseAt(turn);
            foreach (var controller in Controllers)
            {
                controller.AdvanceTurn(turn);
                if (phase is { } check)
                    controller.TryLearnPartyLocation(check, turn, State.CurrentLocationId);

                // One fight at a time: a due attack waits if there has just been one.
                if (_fought || State.Status != AdventureStatus.InProgress)
                    continue;

                if (controller.TryAntagonistAction(turn) is not { } attack)
                    continue;

                if (attack.TextId != null)
                    _host.ShowText(Text(attack.TextId));
                held &= Fight(attack.EncounterId, wandering: true);
            }
        }

        return held;
    }

    private DayPhase? PhaseAt(int turn)
    {
        var time = (int)(((Definition.Time.StartingHour * TurnsPerHour) + (long)turn) % TurnsPerDay);
        if (time % TurnsPerHour != 0)
            return null;

        var hour = time / TurnsPerHour;
        if (hour == Definition.Time.SunriseHour) return DayPhase.Dawn;
        if (hour == NoonHour) return DayPhase.Noon;
        if (hour == Definition.Time.SunsetHour) return DayPhase.Dusk;
        return hour == 0 ? DayPhase.Midnight : null;
    }

    /// <summary>False when the party met an antagonist here and did not hold its ground.</summary>
    private bool MeetAntagonists()
    {
        var here = State.CurrentLocationId;
        foreach (var controller in Controllers.ToList())
        {
            var antagonist = controller.Antagonist;
            if (controller.State.Status == AntagonistStatus.InTomb && antagonist.TombLocationId == here)
            {
                if (antagonist.TombTextId != null)
                    _host.ShowText(Text(antagonist.TombTextId));
            }
            else if (controller.State.Status == AntagonistStatus.Active
                     && controller.State.LocationId == here
                     && antagonist.EncounterId != null)
            {
                var held = Fight(antagonist.EncounterId, wandering: true);

                // The move here is only counted after arrival, so it must not shorten a timer the fight started.
                if (controller.State.Status != AntagonistStatus.Active)
                    controller.State.StatusSinceTurn = State.ElapsedTurns;
                if (!held)
                    return false;
            }

            if (State.CurrentLocationId != here)
                break;
        }

        return true;
    }

    private bool DestroyInTombs()
    {
        var destroyed = false;
        foreach (var controller in Controllers.ToList())
        {
            var antagonist = controller.Antagonist;
            if (controller.State.Status != AntagonistStatus.InTomb
                || antagonist.TombLocationId != State.CurrentLocationId
                || !antagonist.DestroyConditions.All(Holds))
            {
                continue;
            }

            controller.SetStatus(AntagonistStatus.Destroyed);
            destroyed = true;
            foreach (var action in antagonist.DestroyActions)
            {
                if (!Apply(action))
                    break;
            }
        }

        return destroyed;
    }

    /// <summary>What a fight with an antagonist in it does to the antagonist.</summary>
    private void AfterAntagonistFight(string antagonistId, EncounterResult result)
    {
        var controller = ControllerOf(antagonistId);
        if (result.Outcome == CombatOutcome.Victory)
        {
            controller.OnDefeatedInCombat();
        }
        else if (result.Withdrawal == EnemyWithdrawal.Wounded && controller.TryRetreat()
                 && controller.PickRetreatForm() is { } textId)
        {
            _host.ShowText(Text(textId));
        }
    }

    private IReadOnlyList<Character> FightersFor(AdventureEncounter encounter)
    {
        if (!encounter.SinglePartyMember)
            return _host.Party;

        var able = _host.Party
            .Where(c => !c.HasStatus(CharacterStatus.Out) && !c.HasStatus(CharacterStatus.Dead)
                        && !c.HasStatus(CharacterStatus.Ashes) && !c.HasStatus(CharacterStatus.Lost))
            .ToList();
        return able.Count == 0 ? _host.Party : [able[_dice.Roll(able.Count) - 1]];
    }
}
