using Adnd.Core.Characters;
using Adnd.Core.Combat.Events;
using Adnd.Core.Diagnostics;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Spells;
using Adnd.Core.Wizardry;

namespace Adnd.Core.Combat.Resolution;

public sealed partial class CombatResolver
{
    private static readonly WizardryEffectKind[] MonsterUsableWizardryEffects =
    [
        WizardryEffectKind.Damage,
        WizardryEffectKind.Heal,
        WizardryEffectKind.Sleep,
        WizardryEffectKind.Kill,
        WizardryEffectKind.Silence
    ];

    private readonly Dictionary<(string GroupId, SpellClass School), int> _wizardryMonsterSpellLevelLoss = new();

    private int WizardryMonsterSpellLevel(MonsterInstance monster, SpellClass school, MonsterSpellTradition tradition)
    {
        var level = 0;
        for (var l = 1; l <= 7; l++)
        {
            if (HasSpellTierAbility(monster, l, tradition))
                level = l;
        }

        _wizardryMonsterSpellLevelLoss.TryGetValue((monster.GroupId, school), out var lost);
        return Math.Max(0, level - lost);
    }

    /// <summary>
    /// Wizardry monsters cast like the original: 75% for mage spells, then 75% for priest spells; the level may drop
    /// (29% per step above 1), a 2/3 chance picks the stronger variant, and the group may lose a spell level afterwards.
    /// </summary>
    private bool TryResolveWizardryMonsterSpell(MonsterInstance monster, CombatSession session, List<CombatEvent> events)
    {
        Spell? spell = null;
        foreach (var (school, tradition) in new[] { (SpellClass.MagicUser, MonsterSpellTradition.MagicUser), (SpellClass.Cleric, MonsterSpellTradition.Cleric) })
        {
            var groupLevel = WizardryMonsterSpellLevel(monster, school, tradition);
            if (groupLevel <= 0 || !WizardryRules.MonsterCastsSpell(_dice.Roll(100) - 1))
                continue;

            var level = WizardryRules.LowerMonsterSpellLevel(groupLevel, () => _dice.Roll(100) - 1);
            var strong = _dice.Roll(100) - 1 > 33;
            var name = school == SpellClass.MagicUser
                ? WizardryRules.MonsterMageSpell(level, strong)
                : WizardryRules.MonsterPriestSpell(level, strong);
            spell = WizardrySpells.ForSchool(school).First(s => s.Name == name);

            var alive = session.GetAliveMonstersByGroup(monster.GroupId).Count();
            if (WizardryRules.MonsterLosesSpellSlot(alive, _dice.Roll(alive + 2) - 1))
                _wizardryMonsterSpellLevelLoss[(monster.GroupId, school)] =
                    _wizardryMonsterSpellLevelLoss.GetValueOrDefault((monster.GroupId, school)) + 1;
            break;
        }

        if (spell == null)
            return false;

        if (WizardryActionBlockedByVictim(monster, events))
            return true;

        var effect = WizardrySpells.GetEffect(spell.Id);
        var targets = GetSpellAffectablePartyTargets(monster, session, events, spell.Name);
        if (targets.Count == 0)
            return true;

        if (!effect.Group)
            targets = new List<Character> { targets[_dice.Roll(targets.Count) - 1] };

        events.Add(new CombatEvent($"{monster.DisplayName} casts {spell.Name}!"));
        foreach (var target in targets)
            ApplyWizardrySpellToCharacter(spell, effect, target, session, events);

        return true;
    }

    private void ApplyWizardrySpellToCharacter(Spell spell, WizardrySpellEffect effect, Character target, CombatSession session, List<CombatEvent> events)
    {
        var saveTarget = _savingThrowService.GetSaveTarget(target, SaveThrowType.Spell);
        var saveRoll = _dice.Roll(20);
        var saved = saveRoll >= saveTarget;
        var saveText = $"(save {saveRoll} vs {saveTarget})";

        switch (effect.Kind)
        {
            case WizardryEffectKind.Damage:
            {
                var damage = RollWizardryDice(effect);
                if (saved)
                    damage /= 2;

                var before = target.CurrentHitPoints;
                target.CurrentHitPoints = Math.Max(0, target.CurrentHitPoints - damage);
                var actual = before - target.CurrentHitPoints;
                WakeCharacterIfAsleepAfterDamage(target, actual, events);
                events.Add(new CombatEvent($"{target.Name} takes {actual} damage {saveText}{(saved ? ", half for a successful save" : string.Empty)}."));
                if (target.CurrentHitPoints <= 0)
                {
                    target.AddStatus(CharacterStatus.Dead);
                    events.Add(new CombatEvent($"{target.Name} is slain!"));
                }

                break;
            }
            case WizardryEffectKind.Sleep:
            {
                if (WizardryStatusResisted(spell, target, WizardryRules.SleepResistChance(target.Level)))
                {
                    events.Add(new CombatEvent($"{target.Name} resists {spell.Name}."));
                    break;
                }

                var rounds = _dice.Roll(3) + 1;
                target.AddStatus(CharacterStatus.Asleep);
                session.SetPartyAsleep(target.Name, rounds);
                events.Add(new CombatEvent($"{target.Name} falls asleep."));
                break;
            }
            case WizardryEffectKind.Kill:
            case WizardryEffectKind.KillSave:
                if (WizardryStatusResisted(spell, target, WizardryRules.SlainResistChance(spell.Name, target.Level)))
                {
                    events.Add(new CombatEvent($"{target.Name} resists {spell.Name}."));
                    break;
                }

                target.CurrentHitPoints = 0;
                target.AddStatus(CharacterStatus.Dead);
                events.Add(new CombatEvent($"{target.Name} is slain by {spell.Name}!"));
                break;
            case WizardryEffectKind.ReduceToD8:
            {
                if (saved)
                {
                    events.Add(new CombatEvent($"{target.Name} resists {spell.Name} {saveText}."));
                    break;
                }

                var reducedTo = _dice.Roll(8);
                if (target.CurrentHitPoints > reducedTo)
                    target.CurrentHitPoints = reducedTo;
                events.Add(new CombatEvent($"{target.Name} is reduced to {target.CurrentHitPoints} HP by {spell.Name} {saveText}."));
                break;
            }
            case WizardryEffectKind.Silence:
            {
                var skill = WizardryRules.SpellLuckSkillFromSaveTarget(saveTarget);
                if (WizardryStatusResisted(spell, target, WizardryRules.SilenceResistChance(true, target.Level, skill)))
                {
                    events.Add(new CombatEvent($"{target.Name} resists {spell.Name}."));
                    break;
                }

                session.SetPartySilenced(target.Name, _dice.Roll(4) + 1);
                events.Add(new CombatEvent($"{target.Name} is silenced and cannot cast spells."));
                break;
            }
        }
    }

    // ISISNOT: the chance and roll go to the rule log only; the caller shows just the outcome.
    private bool WizardryStatusResisted(Spell spell, Character target, int chance)
    {
        var roll = _dice.Roll(100) - 1;
        var resisted = WizardryRules.StatusSpellResisted(chance, roll);
        RuleApplicationInfo.Publish($"Wizardry {spell.Name} on {target.Name}: resist chance {chance}%, roll {roll} - {(resisted ? "resists" : "affected")}.");
        return resisted;
    }
    private int RollWizardryDice(WizardrySpellEffect effect)
    {
        var total = 0;
        for (var i = 0; i < effect.Dice; i++)
            total += _dice.Roll(effect.Sides);
        return total;
    }
}
