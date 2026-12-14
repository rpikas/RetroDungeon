using Adnd.Core.Spells;
using Adnd.Core.Config;

namespace Adnd.Core.Characters.Progression;

public sealed class LevelUpService
{
    private readonly SpellProgressionService _spellProgressionService = new();
    private readonly SpellLearningService _spellLearningService;

    public LevelUpService(SpellLearningService? spellLearningService = null)
    {
        _spellLearningService = spellLearningService ?? new SpellLearningService();
    }

    /// <summary>
    /// With <paramref name="awardLevels"/> false (Wizardry) the XP is stored but no level is gained;
    /// <see cref="ApplyPendingLevels"/> awards it later.
    /// </summary>
    public LevelUpResult ApplyExperienceAndAutoLevel(Character character, int gainedXp, List<Spell>? availableSpells = null, bool awardLevels = true, int maxLevels = int.MaxValue)
    {
        if (gainedXp < 0)
            gainedXp = 0;

        character.EnsureClassProgressions();

        var primaryClass = character.Classes.Count > 0 ? character.Classes[0] : character.Class;
        var primaryBefore = character.GetClassLevel(primaryClass);

        var result = new LevelUpResult
        {
            CharacterName = character.Name,
            OldLevel = primaryBefore,
            ExperienceBefore = character.Experience
        };

        if (character.Classes.Count <= 1)
        {
            var entry = character.ClassProgressions.First();
            entry.Experience += gainedXp;
            if (awardLevels)
                LevelSingleClass(character, entry, ref result, maxLevels);
            character.Level = Math.Max(1, entry.Level);
        }
        else
        {
            var eligible = character.ClassProgressions
                .Where(e => e.Level < RaceClassLevelLimits.GetMaxLevel(character, e.Class))
                .ToList();

            if (eligible.Count > 0)
            {
                var perClass = gainedXp / eligible.Count;
                var remainder = gainedXp % eligible.Count;

                for (int i = 0; i < eligible.Count; i++)
                {
                    var gain = perClass + (i < remainder ? 1 : 0);
                    eligible[i].Experience += gain;
                }
            }

            foreach (var entry in character.ClassProgressions)
            {
                var target = ExperienceTable.GetLevelForClass(character, entry.Class, entry.Experience);
                entry.Level = Math.Max(entry.Level, target);
            }

            var primaryEntry = character.ClassProgressions.First(e => e.Class == primaryClass);
            // Award HP strictly by primary-class level gain this call, independent of
            // any stale/desynced character.Level value.
            for (int newLevel = primaryBefore + 1; newLevel <= primaryEntry.Level; newLevel++)
            {
                character.Level = newLevel;
                var gain = HitPointProgression.RollHitPointGain(character, newLevel);
                result.HitPointsGained += gain;
                character.MaxHitPoints += gain;
                character.CurrentHitPoints += gain;
            }

            // Always synchronize persisted character level to primary class level.
            character.Level = Math.Max(1, primaryEntry.Level);

            ApplyBasicWarriorAttackProgression(character, primaryEntry.Level);
        }

        character.EnsureClassProgressions();
        result.NewLevel = character.GetClassLevel(primaryClass);
        result.ExperienceAfter = character.Experience;

        result.SpellSlotChanges = _spellProgressionService.RecalculateFromClassProgressions(character);

        if (character.Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
        {
            // Wizardry has no weapon proficiencies.
        }
        else if (GameRulesProvider.Current.PlayerSelectsWeaponProficiencies)
        {
            var gainedWeapons = WeaponProficiencyRules.GetLevelGainedWeapons(primaryClass, result.OldLevel, result.NewLevel);
            result.WeaponProficienciesGained = gainedWeapons.ToList();
        }
        else
        {
            WeaponProficiencyRules.EnsureAutoProficiencies(character);
        }

        character.RefreshMoveFromArmorAndClass();
        character.RefreshMonkProgressionStats();

        // Attempt to learn new spells for INT-based casters
        if (result.LeveledUp && character.Ruleset == Ruleset.Wizardry)
        {
            result.SpellsLearned = Wizardry.WizardrySpellLearning.LearnOnLevelUp(character, result.NewLevel - result.OldLevel);
            for (var i = 0; i < result.NewLevel - result.OldLevel && !character.HasStatus(CharacterStatus.Dead); i++)
                result.AttributeChanges.AddRange(Wizardry.WizardryAttributeChanges.Roll(character, GameRulesProvider.Current.WizardryPeekAge, Random.Shared));
            result.DiedFromVitality = character.HasStatus(CharacterStatus.Dead);
        }
        else if (result.LeveledUp && availableSpells != null && availableSpells.Count > 0)
        {
            // Wizardry-only spells (e.g. Dumapic) are not part of the AD&D spell lists.
            var adndSpells = availableSpells.Where(s => !WizardrySpells.IsWizardrySpellId(s.Id)).ToList();
            result.SpellsLearned = _spellLearningService.AttemptLearnSpellsOnLevelUp(character, result.OldLevel, result.NewLevel, adndSpells);
        }

        return result;
    }

    /// <summary>True when the stored experience already pays for a higher level than the character has.</summary>
    public static bool HasPendingLevels(Character character)
    {
        character.EnsureClassProgressions();
        var entry = character.ClassProgressions.FirstOrDefault();
        return entry != null && ExperienceTable.GetLevelForClass(character, entry.Class, entry.Experience) > entry.Level;
    }

    /// <summary>Awards every level the stored experience already pays for (the Wizardry inn).</summary>
    public LevelUpResult ApplyPendingLevels(Character character, List<Spell>? availableSpells = null)
        => ApplyExperienceAndAutoLevel(character, 0, availableSpells);

    /// <summary>Awards only the next pending level, so the caller can show each level on its own.</summary>
    public LevelUpResult ApplyNextPendingLevel(Character character, List<Spell>? availableSpells = null)
        => ApplyExperienceAndAutoLevel(character, 0, availableSpells, maxLevels: 1);

    private static void LevelSingleClass(Character character, ClassProgression entry, ref LevelUpResult result, int maxLevels = int.MaxValue)
    {
        var targetLevel = ExperienceTable.GetLevelForClass(character, entry.Class, entry.Experience);
        var awarded = 0;

        while (entry.Level < targetLevel && awarded < maxLevels)
        {
            awarded++;
            entry.Level++;
            character.Level = entry.Level;

            var gain = character.Ruleset == Ruleset.Wizardry && character.WizardryClass is { } wizClass
                ? Wizardry.WizardryRules.RollLevelUpMaxHitPoints(wizClass, character.Level, character.Abilities.Constitution, character.MaxHitPoints, Random.Shared) - character.MaxHitPoints
                : HitPointProgression.RollHitPointGain(character, character.Level);
            result.HitPointsGained += gain;
            character.MaxHitPoints += gain;
            character.CurrentHitPoints += gain;
        }

        character.Level = Math.Max(1, entry.Level);
        character.RefreshWizardryNinjaArmorClass();

        ApplyBasicWarriorAttackProgression(character, entry.Level);
    }
   
    private static void ApplyBasicWarriorAttackProgression(Character character, int effectiveLevel)
    {
        if (character.Classes.Count == 0)
            return;

        var primary = character.Classes[0];

        if (primary is CharacterClass.Fighter or CharacterClass.Paladin or CharacterClass.Ranger)
        {
            if (effectiveLevel < 7)
                character.NumberOfAttacks = 1f;
            else if (effectiveLevel < 13)
                character.NumberOfAttacks = 1.5f; // 3/2 attacks
            else
                character.NumberOfAttacks = 2f;

            return;
        }

        character.NumberOfAttacks = 1f;
    }

}
