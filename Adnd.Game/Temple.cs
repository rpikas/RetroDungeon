// What the Church of Chant charges, and what happens when it tries.
//
// Lifted out of TempleMenu so the console and the tabletop share ONE implementation. This is the line the
// tavern's own notes draw and it matters most here: laying figures out on a table is housekeeping and may be
// duplicated freely, but raising the dead is a rule -- a system shock roll against Constitution, a point of
// Constitution burned on success, Dead becoming Ashes and Ashes becoming Lost on failure. Two implementations
// of that would eventually disagree, and the disagreement would be about whether somebody's character is gone
// forever. So the table decides WHO and WHO PAYS, and this decides what happens.

using System;
using System.Collections.Generic;
using System.Linq;
using Adnd.Core.Characters;
using Adnd.Core.Config;
using Adnd.Core.Wizardry;
using Adnd.Data.Characters;

namespace Adnd.Game;

public static class Temple
{
    /// <summary>Per character who needs it, paid out of that character's own purse.</summary>
    public const int HealCostPerHp = 15;
    public const int CurePoisonCost = 1000;
    public const int CureParalysisCost = 200;
    public const int CureDiseaseCost = 700;
    public const int CureFeeblemindCost = 3000;
    public const int RestorePetrificationCost = 3000;

    public const int RaiseDeadBaseCost = 1000;
    public const int RaiseDeadCostPerLevel = 500;

    public static bool HealsHitPoints(Character c) => WizardryRules.TempleHealsHitPoints(c);

    /// <summary>The Wizardry temple only cures Paralyzed and Stoned; poison and disease are not treated.</summary>
    private static bool TreatsExtraAilments(Character c) => WizardryRules.TempleTreatsExtraAilments(c);

    public static bool NeedsHealing(Character c) =>
        (HealsHitPoints(c) && c.CurrentHitPoints < c.MaxHitPoints)
        || (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Poisoned))
        || c.HasStatus(CharacterStatus.Paralyzed)
        || c.HasStatus(CharacterStatus.Petrified)
        || (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Diseased))
        || (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Feeblemind));

    public static int CostToHeal(Character c)
    {
        var cost = 0;

        if (HealsHitPoints(c) && c.CurrentHitPoints < c.MaxHitPoints)
            cost += (c.MaxHitPoints - c.CurrentHitPoints) * HealCostPerHp;

        if (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Poisoned))
            cost += CurePoisonCost;

        if (c.HasStatus(CharacterStatus.Paralyzed))
            cost += c.Ruleset == Ruleset.Wizardry ? WizardryRules.TempleCost(CharacterStatus.Paralyzed, c.Level) : CureParalysisCost;

        if (c.HasStatus(CharacterStatus.Petrified))
            cost += c.Ruleset == Ruleset.Wizardry ? WizardryRules.TempleCost(CharacterStatus.Petrified, c.Level) : RestorePetrificationCost;

        if (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Diseased))
            cost += CureDiseaseCost;

        if (TreatsExtraAilments(c) && c.HasStatus(CharacterStatus.Feeblemind))
            cost += CureFeeblemindCost;

        return cost;
    }

    /// <summary>
    /// Whether the temple will attempt a raise. Ashes still count -- expensively, and at the risk of Lost --
    /// while Lost is beyond help, which is the whole point of Lost.
    /// </summary>
    public static bool CanBeRaised(Character c) =>
        (c.HasStatus(CharacterStatus.Dead) || c.HasStatus(CharacterStatus.Ashes) || c.CurrentHitPoints <= 0)
        && !c.HasStatus(CharacterStatus.Lost)
        && !c.MummyRotRaiseExpired;

    /// <summary>Raise Dead: 1000 gp plus 500 gp per level of the target. Resurrection (from ashes) costs twice that.</summary>
    public static int CostToRaise(Character c)
    {
        if (c.Ruleset == Ruleset.Wizardry)
            return WizardryRules.TempleCost(c.HasStatus(CharacterStatus.Ashes) ? CharacterStatus.Ashes : CharacterStatus.Dead, c.Level);

        var raiseDead = RaiseDeadBaseCost + RaiseDeadCostPerLevel * Math.Max(1, c.Level);
        return c.HasStatus(CharacterStatus.Ashes) ? raiseDead * 2 : raiseDead;
    }

    public static int CostToRestore(Character c) => RestorationRules.CostFor(c);

    /// <summary>Temple clerics are assumed to be level 15, so a level drained up to 15 days ago can be restored.</summary>
    public static bool CanBeRestored(Character c) =>
        !c.HasStatus(CharacterStatus.Dead)
        && !c.HasStatus(CharacterStatus.Ashes)
        && !c.HasStatus(CharacterStatus.Lost)
        && RestorationRules.CanBenefit(c, RestorationRules.TempleClericLevel);

    /// <summary>Casts Restoration for <paramref name="target"/>, charging <paramref name="payer"/>.</summary>
    public static List<string> Restore(Character target, Character payer, CharacterRepository repo)
    {
        var events = new List<string>();
        var cost = CostToRestore(target);
        if (payer.GoldPieces < cost)
        {
            events.Add($"{payer.Name} does not have enough gold ({cost} gp needed).");
            return events;
        }

        payer.GoldPieces -= cost;
        events.AddRange(RestorationRules.Apply(target, null, RestorationRules.TempleClericLevel));
        events.Add($"{payer.Name} paid {cost} gp.");
        Save(target, payer, repo);
        return events;
    }

    /// <summary>
    /// Heals one character out of their own gold. Returns false when they cannot pay, so the caller can say so
    /// rather than silently doing nothing.
    /// </summary>
    public static bool Heal(Character c, CharacterRepository repo) => Heal(c, c, repo);

    /// <summary>
    /// Heals <paramref name="target"/>, charging <paramref name="payer"/>.
    /// Returns false when the fee cannot be paid.
    /// </summary>
    public static bool Heal(Character target, Character payer, CharacterRepository repo)
    {
        var cost = CostToHeal(target);
        if (cost <= 0 || payer.GoldPieces < cost)
            return false;

        payer.GoldPieces -= cost;
        ApplyHealing(target);
        Save(target, payer, repo);
        return true;
    }

    /// <summary>
    /// Heals <paramref name="target"/>, charging the party members in order until the full fee is covered.
    /// Returns false when the party cannot cover the fee.
    /// </summary>
    public static bool HealShared(Character target, IEnumerable<Character> partyMembers, CharacterRepository repo, out List<string> paymentLines)
    {
        paymentLines = new List<string>();
        var cost = CostToHeal(target);
        if (cost <= 0)
            return false;

        var payers = partyMembers
            .Where(c => c.GoldPieces > 0)
            .ToList();

        if (payers.Sum(p => p.GoldPieces) < cost)
            return false;

        var remaining = cost;
        var contributors = new List<Character>();
        foreach (var payer in payers)
        {
            if (remaining <= 0)
                break;

            var contribution = (int)Math.Min(payer.GoldPieces, (long)remaining);
            if (contribution <= 0)
                continue;

            payer.GoldPieces -= contribution;
            remaining -= contribution;
            contributors.Add(payer);
            paymentLines.Add($"{payer.Name} paid {contribution} gp toward {target.Name}'s healing.");
        }

        ApplyHealing(target);
        Save(target, contributors, repo);
        return true;
    }

    private static void ApplyWizardryTempleAging(Character target)
    {
        var roll = Random.Shared.Next(0, 52);
        var weeks = WizardryRules.TempleAgingWeeks(roll);
        Adnd.Core.Diagnostics.RuleApplicationInfo.Publish("Temple", "Aging",
            $"Temple treatment ages {target.Name}",
            "RANDOM MOD 52 + 1 weeks.", "0", "51", roll.ToString(), $"Ages {weeks} weeks.");
        target.AdvanceAgeByDays(weeks * WizardryRules.DaysPerWeek);
    }

    private static void ApplyHealing(Character target)
    {
        if (target.Ruleset == Ruleset.Wizardry)
            ApplyWizardryTempleAging(target);

        if (HealsHitPoints(target))
            target.CurrentHitPoints = target.MaxHitPoints;
        target.ClearParalysis();
        target.RemoveStatus(CharacterStatus.Petrified);
        if (!TreatsExtraAilments(target))
            return;

        target.RemoveStatus(CharacterStatus.Poisoned);
        target.CureDiseaseAndRestoreConstitution();
        target.RemoveStatus(CharacterStatus.Feeblemind);
    }

    /// <summary>
    /// Attempts a raise, taking the fee from <paramref name="payer"/>, and returns what happened line by line
    /// so either surface can show it.
    ///
    /// The fee is charged whether or not it works, because that is what the console has always done and it is
    /// the harsher, more Wizardry answer: the temple prays either way.
    /// </summary>
    public static List<string> Raise(Character target, Character payer, CharacterRepository repo)
    {
        var events = new List<string>();
        var cost = CostToRaise(target);

        if (payer.GoldPieces < cost)
        {
            events.Add($"{payer.Name} does not have enough gold.");
            return events;
        }

        if (target.MummyRotRaiseExpired)
        {
            events.Add($"{target.Name} cannot be raised: mummy rot passed the 6-turn revival window.");
            return events;
        }

        if (target.MummyRotRaiseWindowRoundsRemaining > 0 && target.MummyRotRaiseRequiresCureDisease)
        {
            events.Add($"{target.Name} cannot be raised: Cure Disease must be performed first (within 6 turns of mummy-inflicted death).");
            return events;
        }

        var fromAshes = target.HasStatus(CharacterStatus.Ashes);
        payer.GoldPieces -= cost;

        if (target.Ruleset == Ruleset.Wizardry)
        {
            ResolveWizardryRaise(target, fromAshes, cost, events);
            events.Add($"{payer.Name} paid {cost} gp.");
            Save(target, payer, repo);
            return events;
        }

        // Constitution 0 means there is nothing left to shock. Lost immediately, and the fee still paid.
        if (target.Abilities.Constitution <= 0)
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.AddStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = 0;

            events.Add($"{target.Name} has Constitution 0 and is automatically Lost.");
            events.Add($"{payer.Name} paid {cost} gp.");
            Save(target, payer, repo);
            return events;
        }

        var chance = SystemShockSurvivalChance(target.Abilities.Constitution);
        var roll = Random.Shared.Next(1, 101);
        events.Add($"System Shock roll for {target.Name}: {roll} (needs {chance} or less)");
        PublishRaiseRoll(target, fromAshes, cost, chance, roll);

        if (roll <= chance)
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.RemoveStatus(CharacterStatus.Lost);

            if (target.CurrentHitPoints <= 0)
                target.CurrentHitPoints = 1;

            target.Abilities.Constitution = Math.Max(0, target.Abilities.Constitution - 1);
            target.ClearMummyRotDeathCurse();

            events.Add($"{target.Name} has been raised.");
            events.Add($"{target.Name} loses 1 Constitution (now {target.Abilities.Constitution}).");
        }
        else if (fromAshes)
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.AddStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = 0;

            events.Add($"Revival failed. {target.Name} is now Lost and can never be revived again.");
        }
        else
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.AddStatus(CharacterStatus.Ashes);
            target.CurrentHitPoints = 0;

            events.Add($"Raise Dead failed. {target.Name} is now ashes.");
        }

        events.Add($"{payer.Name} paid {cost} gp.");
        Save(target, payer, repo);
        return events;
    }

    /// <summary>
    /// Attempts a raise, charging the party members in order until the full fee is covered.
    /// Returns event lines describing both payment and raise outcome.
    /// </summary>
    public static List<string> RaiseShared(Character target, IEnumerable<Character> partyMembers, CharacterRepository repo)
    {
        var events = new List<string>();
        var cost = CostToRaise(target);
        var payers = partyMembers
            .Where(c => c.GoldPieces > 0)
            .ToList();

        if (payers.Sum(p => p.GoldPieces) < cost)
        {
            events.Add($"The party does not have enough gold to cover {cost} gp.");
            return events;
        }

        if (target.MummyRotRaiseExpired)
        {
            events.Add($"{target.Name} cannot be raised: mummy rot passed the 6-turn revival window.");
            return events;
        }

        if (target.MummyRotRaiseWindowRoundsRemaining > 0 && target.MummyRotRaiseRequiresCureDisease)
        {
            events.Add($"{target.Name} cannot be raised: Cure Disease must be performed first (within 6 turns of mummy-inflicted death).");
            return events;
        }

        var remainingCost = cost;
        var contributors = new List<Character>();
        foreach (var payer in payers)
        {
            if (remainingCost <= 0)
                break;

            var contribution = (int)Math.Min(payer.GoldPieces, remainingCost);
            if (contribution <= 0)
                continue;

            payer.GoldPieces -= contribution;
            remainingCost -= contribution;
            contributors.Add(payer);
            events.Add($"{payer.Name} paid {contribution} gp.");
        }

        var fromAshes = target.HasStatus(CharacterStatus.Ashes);

        if (target.Ruleset == Ruleset.Wizardry)
        {
            ResolveWizardryRaise(target, fromAshes, cost, events);
            Save(target, contributors, repo);
            return events;
        }

        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.AddStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = 0;

            events.Add($"{target.Name} has Constitution 0 and is automatically Lost.");
            Save(target, contributors, repo);
            return events;
        }

        var chance = SystemShockSurvivalChance(target.Abilities.Constitution);
        var roll = Random.Shared.Next(1, 101);
        events.Add($"System Shock roll for {target.Name}: {roll} (needs {chance} or less)");
        PublishRaiseRoll(target, fromAshes, cost, chance, roll);

        if (roll <= chance)
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.RemoveStatus(CharacterStatus.Lost);

            if (target.CurrentHitPoints <= 0)
                target.CurrentHitPoints = 1;

            target.Abilities.Constitution = Math.Max(0, target.Abilities.Constitution - 1);
            target.ClearMummyRotDeathCurse();

            events.Add($"{target.Name} has been raised.");
            events.Add($"{target.Name} loses 1 Constitution (now {target.Abilities.Constitution}).");
        }
        else if (fromAshes)
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.RemoveStatus(CharacterStatus.Ashes);
            target.AddStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = 0;

            events.Add($"Revival failed. {target.Name} is now Lost and can never be revived again.");
        }
        else
        {
            target.RemoveStatus(CharacterStatus.Dead);
            target.AddStatus(CharacterStatus.Ashes);
            target.CurrentHitPoints = 0;

            events.Add($"Raise Dead failed. {target.Name} is now ashes.");
        }

        Save(target, contributors, repo);
        return events;
    }

    /// <summary>
    /// Original Temple of Radiant Cant: Dead returns with 1 HP on RANDOM MOD 100 &lt;= 50 + 3 x Vitality, otherwise
    /// turns to Ashes; Ashes return with full HP on a roll &lt;= 40 + 3 x Vitality, otherwise Lost. No attribute
    /// loss. Chance and roll go to the rule log only.
    /// </summary>
    private static void ResolveWizardryRaise(Character target, bool fromAshes, int cost, List<string> events)
    {
        var what = fromAshes ? "Resurrection" : "Raise Dead";
        var chance = WizardryRules.TempleRaiseChancePercent(target.Abilities.Constitution, fromAshes);
        var roll = Random.Shared.Next(0, 100);
        var success = WizardryRules.TempleRaiseSucceeds(chance, roll);

        Adnd.Core.Diagnostics.RuleApplicationInfo.Publish("Temple", what,
            $"{what} for {target.Name} ({cost} gp): Vitality {target.Abilities.Constitution}",
            $"Succeeds on {chance} or less on 0-99.", "0", "99", roll.ToString(),
            success ? (fromAshes ? "Raised with full HP." : "Raised with 1 HP.")
                    : fromAshes ? "Failed: Lost forever." : "Failed: turned to ashes.");

        target.RemoveStatus(CharacterStatus.Dead);
        target.RemoveStatus(CharacterStatus.Ashes);
        if (success)
        {
            target.RemoveStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = fromAshes ? target.MaxHitPoints : 1;
            target.ClearMummyRotDeathCurse();
            events.Add($"{target.Name} has been raised.");
        }
        else if (fromAshes)
        {
            target.AddStatus(CharacterStatus.Lost);
            target.CurrentHitPoints = 0;
            events.Add($"Revival failed. {target.Name} is now Lost and can never be revived again.");
        }
        else
        {
            target.AddStatus(CharacterStatus.Ashes);
            target.CurrentHitPoints = 0;
            events.Add($"Raise Dead failed. {target.Name} is now ashes.");
        }

        ApplyWizardryTempleAging(target);
    }

    /// <summary>Saves both, and only once when one character is both target and payer.</summary>
    private static void Save(Character target, Character payer, CharacterRepository repo)
    {
        repo.Save(target);
        if (!string.Equals(target.Name, payer.Name, StringComparison.OrdinalIgnoreCase))
            repo.Save(payer);
    }

    private static void Save(Character target, IEnumerable<Character> payers, CharacterRepository repo)
    {
        repo.Save(target);

        var saved = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { target.Name };
        foreach (var payer in payers)
        {
            if (payer == null)
                continue;

            if (saved.Add(payer.Name))
                repo.Save(payer);
        }
    }

    private static void PublishRaiseRoll(Character target, bool fromAshes, int cost, int chance, int roll)
    {
        var what = fromAshes ? "Resurrection" : "Raise Dead";
        Adnd.Core.Diagnostics.RuleApplicationInfo.Publish("Temple", what,
            $"{what} for {target.Name} ({cost} gp): system shock survival, Constitution {target.Abilities.Constitution}",
            $"Succeeds on {chance} or less on 1d100.", "1", "100", roll.ToString(),
            roll <= chance ? "Raised; loses 1 Constitution." : fromAshes ? "Failed: Lost forever." : "Failed: turned to ashes.");
    }

    /// <summary>Not the 1e table; the game's own curve, kept exactly as it was when this moved here.</summary>
    public static int SystemShockSurvivalChance(int constitution)
    {
        return constitution switch
        {
            <= 1 => 30,
            <= 3 => 35,
            <= 5 => 40,
            <= 7 => 45,
            <= 9 => 50,
            <= 11 => 55,
            <= 13 => 60,
            <= 15 => 65,
            16 => 70,
            17 => 75,
            18 => 80,
            19 => 85,
            20 => 90,
            21 => 95,
            22 => 97,
            23 => 98,
            24 => 99,
            _ => 100
        };
    }
}
