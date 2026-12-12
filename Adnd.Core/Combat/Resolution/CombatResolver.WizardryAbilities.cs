using Adnd.Core.Characters;
using Adnd.Core.Combat.Events;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Diagnostics;
using Adnd.Core.Monsters;
using System.Text.RegularExpressions;

namespace Adnd.Core.Combat.Resolution;

// Special abilities of Wizardry-source monsters: Run, Help, LvlDrain, Decapitate and "Breath Attack (X)".
public sealed partial class CombatResolver
{
    private const string WizardryHelpGroupPrefix = "help-";
    private const int WizardryDecapitateChancePercentPerHitDie = 2;
    private const int WizardryAutokillChancePercent = 2;
    private const int WizardryDemoralizedRunChancePercent = 65;

    private readonly HashSet<string> _wizardryHelpCalled = new(StringComparer.OrdinalIgnoreCase);

    // "May Run Away": only monsters with the Run ability ever flee. Once the monsters are demoralized
    // (party total level > sum of monster level * healthy monsters over all groups) they have a 65% chance per turn.
    private bool TryResolveWizardryRun(CombatSession session, MonsterInstance monster, List<CombatEvent> events)
    {
        if (!HasSpecialAbility(monster, "Run") || monster.MaxHitPoints <= 0)
            return false;

        if (!session.AreMonstersDemoralized())
            return false;

        var roll = _dice.Roll(100);
        if (roll > WizardryDemoralizedRunChancePercent)
            return false;

        monster.HasFled = true;
        monster.CurrentHitPoints = 0;
        events.Add(new CombatEvent($"{monster.DisplayName} runs away!"));
        return true;
    }

    // A monster whose chosen victim wears an item with the WEPVSTY3[6] trait loses its spell, breath or call for help.
    private bool WizardryActionBlockedByVictim(MonsterInstance monster, List<CombatEvent> events)
    {
        if (!_wizardryPlannedVictim.TryGetValue(monster, out var victim)
            || !Adnd.Core.Wizardry.WizardryRules.ProtectsAgainstMonsterSpecials(victim))
            return false;

        events.Add(new CombatEvent($"{victim.Name}'s protection makes {monster.DisplayName}'s attempt fail."));
        return true;
    }

    // "Reinforcements": once per combat a monster has a 25% chance on its turn to call 1d4 of its own kind.
    // Reinforcements themselves cannot call for more help.
    private bool TryResolveWizardryHelp(CombatSession session, MonsterInstance monster, List<CombatEvent> events)
    {
        if (!HasSpecialAbility(monster, "Help"))
            return false;

        // YELLHELP: a group rolls once per round, only with fewer than 5 alive.
        var alive = session.Monsters.Count(m => m.IsAlive && string.Equals(m.GroupId, monster.GroupId, StringComparison.OrdinalIgnoreCase));
        if (!Adnd.Core.Wizardry.WizardryRules.MonsterMayCallHelp(alive))
            return false;

        if (!_wizardryHelpCalled.Add($"{monster.GroupId}|{session.RoundNumber}"))
            return false;

        var roll = _dice.Roll(100) - 1;
        if (!Adnd.Core.Wizardry.WizardryRules.MonsterCallsHelp(roll))
            return false;

        if (WizardryActionBlockedByVictim(monster, events))
            return true;

        var heardRoll = _dice.Roll(200) - 1;
        var heard = Adnd.Core.Wizardry.WizardryRules.HelpIsHeard(monster.InstanceHitDice, heardRoll);
        RuleApplicationInfo.Publish($"Wizardry help: {monster.DisplayName} - roll {heardRoll} (0-199) vs 10 x level {monster.InstanceHitDice} = {10 * Math.Max(0, monster.InstanceHitDice)}: {(heard ? "heard" : "not heard")}.");
        if (!heard)
            return true;

        var count = Math.Min(_dice.Roll(4), Adnd.Core.Wizardry.WizardryRules.MaxMonstersPerGroup - alive);
        if (count <= 0)
            return true;

        for (var i = 1; i <= count; i++)
            session.Monsters.Add(new MonsterInstance(monster.Template, alive + i, monster.GroupId));

        RuleApplicationInfo.Publish("Wizardry", "Reinforcements", $"{monster.DisplayName} calls for help",
            "A group with the Help ability and fewer than 5 alive has a 75% chance per round to call 1d4 monsters of its own kind.",
            "1", "4", count.ToString(), $"{count} reinforcement(s) arrive.");
        events.Add(new CombatEvent($"{monster.DisplayName} calls for help! {count} {monster.Name}(s) join the fight."));
        return true;
    }

    private void TryApplyWizardryLevelDrain(MonsterInstance monster, Character target, List<CombatEvent> events)
    {
        var levels = GetWizardryLevelDrainAmount(monster);
        if (levels <= 0)
            return;

        var drained = 0;
        int oldLevel = target.Level, newLevel = target.Level;
        for (var i = 0; i < levels; i++)
        {
            if (!TryDrainOneLevel(target, out var from, out var to))
                break;

            if (drained == 0)
                oldLevel = from;
            newLevel = to;
            drained++;
        }

        events.Add(new CombatEvent(drained > 0
            ? $"{monster.DisplayName} drains {drained} level(s) from {target.Name} ({oldLevel}->{newLevel})!"
            : $"{target.Name} cannot lose further levels to {monster.DisplayName}."));
    }

    // "LvlDrain" description: "Drains N experience level(s)."
    private static int GetWizardryLevelDrainAmount(MonsterInstance monster)
    {
        foreach (var ability in monster.Template.SpecialAbilities)
        {
            if (!string.Equals(ability.Name?.Trim(), "LvlDrain", StringComparison.OrdinalIgnoreCase))
                continue;

            var m = Regex.Match(ability.Description ?? string.Empty, @"(\d+)");
            return m.Success && int.TryParse(m.Groups[1].Value, out var levels) ? Math.Max(1, levels) : 1;
        }

        return 0;
    }

    // A hitting Wizardry Ninja has 2% per level (max 50%) to decapitate; the monster avoids it when (level + 10) >= 0..34.
    private bool TryApplyWizardryNinjaCritical(Character ninja, MonsterInstance target, List<CombatEvent> events)
    {
        if (!Adnd.Core.Wizardry.WizardryIdentification.IsNinja(ninja) || !target.IsAlive)
            return false;

        var chancePercent = Adnd.Core.Wizardry.WizardryRules.NinjaCriticalChancePercent(ninja.Level);
        var roll = _dice.Roll(100);
        var triggered = roll <= chancePercent;
        RuleApplicationInfo.Publish("Wizardry", "Ninja critical",
            $"{ninja.Name} critical chance vs {target.DisplayName}",
            "A Ninja hit has a 2% x level chance (max 50%) to decapitate; the critical is an instant kill, not extra damage.",
            "1", "100", roll.ToString(),
            triggered ? $"Rolled {roll} <= {chancePercent}%: critical." : $"Rolled {roll} > {chancePercent}%: normal hit.");
        if (!triggered)
            return false;

        var monsterLevel = Math.Max(0, target.InstanceHitDice);
        var resistRoll = _dice.Roll(35) - 1;
        var avoided = Adnd.Core.Wizardry.WizardryRules.MonsterAvoidsNinjaCritical(monsterLevel, resistRoll);
        RuleApplicationInfo.Publish("Wizardry", "Ninja critical",
            $"{target.DisplayName} resists the critical",
            "The monster avoids the critical when (monster level + 10) is at least a roll of 0-34.",
            "0", "34", resistRoll.ToString(),
            avoided ? $"{monsterLevel} + 10 >= {resistRoll}: avoided." : $"{monsterLevel} + 10 < {resistRoll}: decapitated.");
        if (avoided)
        {
            events.Add(new CombatEvent($"{ninja.Name} scores a critical hit on {target.DisplayName}, but it avoids the killing blow."));
            return false;
        }

        target.CurrentHitPoints = 0;
        events.Add(new CombatEvent($"{ninja.Name} decapitates {target.DisplayName}!"));
        return true;
    }

    private void TryApplyWizardryDecapitate(MonsterInstance monster, Character target, List<CombatEvent> events)
    {
        if (!HasSpecialAbility(monster, "Decapitate") || !IsAlive(target))
            return;

        var chancePercent = Math.Max(1, monster.Template.HitDice) * WizardryDecapitateChancePercentPerHitDie;
        var roll = _dice.Roll(100);
        var attempted = roll <= chancePercent;
        RuleApplicationInfo.Publish("Wizardry", "Decapitate",
            $"{monster.DisplayName} decapitate chance vs {target.Name}",
            $"Decapitate chance is {WizardryDecapitateChancePercentPerHitDie}% per hit die: {Math.Max(1, monster.Template.HitDice)} HD = {chancePercent}%.",
            "1", "100", roll.ToString(),
            attempted ? $"Rolled {roll} <= {chancePercent}%: decapitation attempt." : $"Rolled {roll} > {chancePercent}%: no attempt.");
        if (!attempted)
            return;

        var saveTarget = ApplyUniversalPotionInvulnerabilitySaveBonus(
            target,
            _savingThrowService.GetSaveTarget(target, SaveThrowType.ParalyzationPoisonDeath));
        var saveRoll = _dice.Roll(20);
        var failed = saveRoll < saveTarget;

        RuleApplicationInfo.Publish("Wizardry", "Decapitate",
            $"{monster.DisplayName} attempts to decapitate {target.Name}",
            $"A hit can be a decapitation attempt ({WizardryDecapitateChancePercentPerHitDie}% per hit die); failing a save vs Death kills instantly.",
            "1", "20", saveRoll.ToString(),
            $"Save target {saveTarget}. {(failed ? "Failed save: decapitated." : "Successful save.")}");

        if (!failed)
        {
            events.Add(new CombatEvent($"{monster.DisplayName} tries to decapitate {target.Name}, but {target.Name} ducks (save {saveRoll} vs {saveTarget})."));
            return;
        }

        var beforeHp = target.CurrentHitPoints;
        target.CurrentHitPoints = 0;
        target.AddStatus(CharacterStatus.Dead);
        events.Add(new CombatEvent($"{monster.DisplayName} decapitates {target.Name}! (save {saveRoll} vs {saveTarget}). HP {beforeHp}->0."));
    }

    private void TryApplyWizardryAutokill(MonsterInstance monster, Character target, List<CombatEvent> events)
    {
        if (!HasSpecialAbility(monster, "Autokill") || !IsAlive(target))
            return;

        var roll = _dice.Roll(100);
        var attempted = roll <= WizardryAutokillChancePercent;
        RuleApplicationInfo.Publish("Wizardry", "Autokill",
            $"{monster.DisplayName} autokill chance vs {target.Name}",
            $"Autokill chance is {WizardryAutokillChancePercent}% per hit.",
            "1", "100", roll.ToString(),
            attempted ? $"Rolled {roll} <= {WizardryAutokillChancePercent}%: autokill attempt." : $"Rolled {roll} > {WizardryAutokillChancePercent}%: no attempt.");
        if (!attempted)
            return;

        var saveTarget = ApplyUniversalPotionInvulnerabilitySaveBonus(
            target,
            _savingThrowService.GetSaveTarget(target, SaveThrowType.ParalyzationPoisonDeath));
        var saveRoll = _dice.Roll(20);
        var failed = saveRoll < saveTarget;

        RuleApplicationInfo.Publish("Wizardry", "Autokill",
            $"{monster.DisplayName} attempts an autokill on {target.Name}",
            "Failing a save vs Death kills instantly.",
            "1", "20", saveRoll.ToString(),
            $"Save target {saveTarget}. {(failed ? "Failed save: killed." : "Successful save.")}");

        if (!failed)
        {
            events.Add(new CombatEvent($"{monster.DisplayName} strikes at a vital spot of {target.Name}, but {target.Name} survives (save {saveRoll} vs {saveTarget})."));
            return;
        }

        var beforeHp = target.CurrentHitPoints;
        target.CurrentHitPoints = 0;
        target.AddStatus(CharacterStatus.Dead);
        events.Add(new CombatEvent($"{monster.DisplayName} kills {target.Name} instantly! (save {saveRoll} vs {saveTarget}). HP {beforeHp}->0."));
    }

    // "Breath Attack (Fire|Cold|Poison|Petrify)": 60% chance per turn (BREATHES); deals half the monster's current HP to the whole
    // party (save vs Breath for half). Petrify breath turns characters to stone on a failed save vs Petrification.
    private bool TryResolveWizardryBreathAttack(CombatSession session, MonsterInstance monster, List<CombatEvent> events)
    {
        var element = GetWizardryBreathElement(monster);
        if (element == null || !Adnd.Core.Wizardry.WizardryRules.MonsterBreathes(_dice.Roll(100) - 1))
            return false;

        if (WizardryActionBlockedByVictim(monster, events))
            return true;

        var party = session.ExposedParty.Where(IsAlive).ToList();
        if (party.Count == 0)
            return false;

        var baseDamage = Math.Max(1, monster.CurrentHitPoints / 2);
        events.Add(new CombatEvent($"{monster.DisplayName} breathes {element.ToLowerInvariant()} ({baseDamage} damage)!"));

        foreach (var target in party)
        {
            if (element.Equals("Petrify", StringComparison.OrdinalIgnoreCase))
            {
                ApplyWizardryPetrifyBreath(monster, target, events);
                continue;
            }

            var saveTarget = ApplyUniversalPotionInvulnerabilitySaveBonus(
                target,
                _savingThrowService.GetSaveTarget(target, SaveThrowType.BreathWeapon));
            var damage = baseDamage;
            if (element.Equals("Fire", StringComparison.OrdinalIgnoreCase))
            {
                var fireSaveBonus = GetFireResistanceSaveBonus(target);
                if (fireSaveBonus > 0)
                    saveTarget = Math.Max(1, saveTarget - fireSaveBonus);
                damage = ApplyFireProtectionDamageReduction(target, damage, 0, isMagicalFire: true, isNormalFire: false);
            }
            else if (element.Equals("Cold", StringComparison.OrdinalIgnoreCase))
            {
                damage = ApplyColdResistanceDamageReduction(target, damage, isMagicalCold: true, isNormalCold: false);
            }

            if (damage <= 0)
            {
                events.Add(new CombatEvent($"{target.Name} is protected from {monster.DisplayName}'s {element.ToLowerInvariant()} breath."));
                continue;
            }

            var saveRoll = _dice.Roll(20);
            var saved = saveRoll >= saveTarget;
            if (saved)
                damage /= 2;

            var before = target.CurrentHitPoints;
            target.CurrentHitPoints = Math.Max(0, before - damage);
            var actual = before - target.CurrentHitPoints;
            WakeCharacterIfAsleepAfterDamage(target, actual, events);
            if (element.Equals("Fire", StringComparison.OrdinalIgnoreCase))
                TryBurnAwayWebsFromFireDamage(target, "fire breath", session, events);

            events.Add(new CombatEvent(saved
                ? $"{target.Name} succeeds breath save ({saveRoll} vs {saveTarget}) and takes half damage: {actual}. HP {before}->{target.CurrentHitPoints}."
                : $"{target.Name} fails breath save ({saveRoll} vs {saveTarget}) and takes {actual} damage. HP {before}->{target.CurrentHitPoints}."));

            if (target.CurrentHitPoints <= 0)
            {
                target.AddStatus(CharacterStatus.Dead);
                events.Add(new CombatEvent($"{target.Name} is slain!"));
            }
        }

        return true;
    }

    private void ApplyWizardryPetrifyBreath(MonsterInstance monster, Character target, List<CombatEvent> events)
    {
        if (target.HasStatus(CharacterStatus.Petrified))
            return;

        var saveTarget = _savingThrowService.GetSaveTarget(target, SaveThrowType.PetrificationPolymorph);
        var saveRoll = _dice.Roll(20);
        if (saveRoll >= saveTarget)
        {
            events.Add(new CombatEvent($"{target.Name} resists the petrifying breath (save {saveRoll} vs {saveTarget})."));
            return;
        }

        target.AddStatus(CharacterStatus.Petrified);
        events.Add(new CombatEvent($"{target.Name} is turned to stone by {monster.DisplayName}'s breath! (save {saveRoll} vs {saveTarget})"));
    }

    // "Breath Attack (Fire)" -> "Fire"
    private static string? GetWizardryBreathElement(MonsterInstance monster)
    {
        foreach (var name in GetMonsterAbilityNames(monster))
        {
            var m = Regex.Match(name, @"^Breath Attack\s*\((?<element>[^)]+)\)$", RegexOptions.IgnoreCase);
            if (m.Success)
                return m.Groups["element"].Value.Trim();
        }

        return null;
    }
}
