using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using Adnd.Data.Party;
using Adnd.Data.Items;
using Adnd.Core.Characters;
using Adnd.Core.Characters.Progression;
using Adnd.Core.Config;
using Adnd.Core.Items;

namespace Adnd.Data.Characters;

public class CharacterRepository
{
    private readonly string _folder;

    public CharacterRepository(string folder = "Data/Characters")
    {
        _folder = folder;
        Directory.CreateDirectory(_folder);
    }

    private (int Count, long LatestTicks) _rosterCacheSignature;
    private List<Character>? _rosterCache;

    /// <summary>
    /// The roster, reused until a character file changes. Meant for callers that run often (once per step)
    /// and write back whatever they change; everyone else should use <see cref="GetAll"/>.
    /// </summary>
    public IReadOnlyList<Character> GetAllCached()
    {
        var signature = FolderSignature.Compute(_folder);
        if (_rosterCache != null && _rosterCacheSignature == signature)
            return _rosterCache;

        var all = GetAll().ToList();
        _rosterCache = all;
        _rosterCacheSignature = FolderSignature.Compute(_folder);
        return all;
    }

    public IEnumerable<Character> GetAll()
    {
        var list = new List<Character>();
        var itemLookup = GetItemLookup();
        var spellRepo = new Adnd.Data.Spells.SpellRepository();

        foreach (var file in Directory.GetFiles(_folder, "*.json"))
        {
            var json = File.ReadAllText(file);
            var c = JsonSerializer.Deserialize<Character>(json);
            if (c != null)
            {
                if (c.HasStatus(CharacterStatus.Lost))
                {
                    // Lost characters are permanently removed from both roster and party.
                    Delete(c.Name);
                    continue;
                }

                c.EnsureClassProgressions();
                NormalizeDualClassDefaults(c);
                var classLevelCapsChanged = NormalizeClassLevelCaps(c);
                // Keep spell slots in sync with current class levels.
                // Older saved characters may have stale/short slot lists (e.g. missing 7th-level cleric slots).
                _ = new SpellProgressionService().RecalculateFromClassProgressions(c);
                SyncDivineKnownSpells(c, spellRepo);
                NormalizeAttackCadence(c);
                var proficiencyChanged = false;
                if (!GameRulesProvider.Current.PlayerSelectsWeaponProficiencies)
                    proficiencyChanged = WeaponProficiencyRules.EnsureAutoProficiencies(c);
                var abilityScoresChanged = NormalizeAbilityScoresByRaceGender(c);
                HydrateWeaponProperties(c, itemLookup);

                if (abilityScoresChanged || classLevelCapsChanged || proficiencyChanged)
                    Save(c);

                list.Add(c);
            }
        }

        return list;
    }

    private static readonly object ItemLookupLock = new();
    private static (int Count, long LatestTicks) _itemLookupSignature;
    private static Dictionary<string, Item>? _itemLookup;

    // Item templates are only read when hydrating, so one parsed copy is shared until the item files change.
    private static Dictionary<string, Item> GetItemLookup()
    {
        const string itemsFolder = "Data/Items";
        var signature = FolderSignature.Compute(itemsFolder);

        lock (ItemLookupLock)
        {
            if (_itemLookup != null && _itemLookupSignature == signature)
                return _itemLookup;
        }

        var lookup = new ItemRepository(itemsFolder)
            .LoadAll()
            .GroupBy(i => i.Name, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

        // LoadAll may regenerate scrolls.json, so take the signature after loading.
        var after = FolderSignature.Compute(itemsFolder);
        lock (ItemLookupLock)
        {
            _itemLookup = lookup;
            _itemLookupSignature = after;
        }

        return lookup;
    }

    private static readonly string[] NewlyIntroducedArcaneSpellIds = { "invisibility_10_radius", "invisibility_10_radius_mu" };

    // Spells added after a character was saved are granted when the character already has slots of that spell level.
    public static void AddNewlyIntroducedArcaneSpells(Adnd.Core.Spells.SpellcastingState state, Adnd.Data.Spells.SpellRepository spellRepo)
    {
        foreach (var spell in spellRepo.LoadByClass(state.SpellClass))
        {
            if (!NewlyIntroducedArcaneSpellIds.Contains(spell.Id, StringComparer.OrdinalIgnoreCase))
                continue;
            var hasSlots = spell.Level >= 1 && spell.Level <= state.SlotsPerDay.Count && state.SlotsPerDay[spell.Level - 1] > 0;
            if (hasSlots && !state.KnownSpellIds.Contains(spell.Id, StringComparer.OrdinalIgnoreCase))
                state.KnownSpellIds.Add(spell.Id);
        }
    }

    private static void SyncDivineKnownSpells(Character character, Adnd.Data.Spells.SpellRepository spellRepo)
    {
        foreach (var state in character.Spellcasting ?? new List<Adnd.Core.Spells.SpellcastingState>())
        {
            if (character.Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
            {
                // Wizardry characters only learn Wizardry spells; the AD&D "know every cleric spell" rule does not apply.
                Adnd.Core.Wizardry.WizardrySpellLearning.EnsureFirstSpellOfEachCircle(character);
                continue;
            }

            if (state.SpellClass is Adnd.Core.Spells.SpellClass.MagicUser or Adnd.Core.Spells.SpellClass.Illusionist)
            {
                AddNewlyIntroducedArcaneSpells(state, spellRepo);
                continue;
            }

            if (state.SpellClass is not (Adnd.Core.Spells.SpellClass.Cleric or Adnd.Core.Spells.SpellClass.Druid))
                continue;

            var maxLevel = 0;
            for (var i = state.SlotsPerDay.Count - 1; i >= 0; i--)
            {
                if (state.SlotsPerDay[i] > 0)
                {
                    maxLevel = i + 1;
                    break;
                }
            }

            var classSpells = spellRepo.LoadByClass(state.SpellClass);
            if (classSpells.Count == 0)
                continue;

            var shouldKnow = classSpells
                .Where(s => s.Level <= maxLevel)
                .Select(s => s.Id)
                .Distinct()
                .ToList();

            if (state.KnownSpellIds.Count != shouldKnow.Count || state.KnownSpellIds.Except(shouldKnow).Any())
                state.KnownSpellIds = shouldKnow;
        }
    }

    private static bool NormalizeClassLevelCaps(Character character)
    {
        character.EnsureClassProgressions();

        var changed = false;

        foreach (var progression in character.ClassProgressions)
        {
            var cappedLevel = RaceClassLevelLimits.ApplyCap(character, progression.Class, progression.Level);
            var normalized = Math.Max(1, cappedLevel);
            if (progression.Level != normalized)
            {
                progression.Level = normalized;
                changed = true;
            }
        }

        if (character.Classes != null && character.Classes.Count > 0)
        {
            var primary = Math.Max(1, character.GetClassLevel(character.Classes[0]));
            if (character.Level != primary)
            {
                character.Level = primary;
                changed = true;
            }
        }

        return changed;
    }

    private static bool NormalizeAbilityScoresByRaceGender(Character character)
    {
        if (character.Abilities == null)
        {
            character.Abilities = new AbilityScores();
            return true;
        }

        var before = character.Abilities;
        var clamped = RaceAbilityScoreLimits.ClampToLimits(before, character.Race, character.Gender);

        var changed = before.Strength != clamped.Strength
                      || before.Intelligence != clamped.Intelligence
                      || before.Wisdom != clamped.Wisdom
                      || before.Dexterity != clamped.Dexterity
                      || before.Constitution != clamped.Constitution
                      || before.Charisma != clamped.Charisma;

        if (changed)
            character.Abilities = clamped;

        return changed;
    }

    private static void NormalizeAttackCadence(Character character)
    {
        character.EnsureClassProgressions();

        if (character.Classes == null || character.Classes.Count == 0)
            return;

        var primary = character.Classes[0];
        var level = Math.Max(1, character.GetClassLevel(primary));

        if (primary is CharacterClass.Fighter or CharacterClass.Paladin or CharacterClass.Ranger)
        {
            if (level < 7)
                character.NumberOfAttacks = 1f;
            else if (level < 13)
                character.NumberOfAttacks = 1.5f;
            else
                character.NumberOfAttacks = 2f;

            return;
        }

        character.NumberOfAttacks = 1f;
    }

    private static void NormalizeDualClassDefaults(Character character)
    {
        if (!character.IsDualClassed)
        {
            // Persist-safe defaults for legacy saves that do not carry dual-class fields.
            character.DualClass = null;
            character.DualClassOriginalClass = null;
            character.DualClassOriginalLevel = 0;
            character.DualClassState = DualClassState.None;
            character.UsedOriginalClassFunctionThisAdventure = false;
            character.DualClassStartedAtExperience = Math.Max(0, character.DualClassStartedAtExperience);
            return;
        }

        character.DualClassStartedAtExperience = Math.Max(0, character.DualClassStartedAtExperience);
        character.DualClassOriginalLevel = Math.Max(0, character.DualClassOriginalLevel);

        // Adventure-scoped gate flag must not persist across loads.
        character.UsedOriginalClassFunctionThisAdventure = false;

        if (!character.DualClass.HasValue && character.Classes.Count > 0)
            character.DualClass = character.Classes[0];

        if (character.DualClassState == DualClassState.None)
        {
            if (character.DualClassOriginalLevel <= 0)
            {
                // Conservative default when old level is missing.
                character.DualClassState = DualClassState.TrainingNewClass;
            }
            else
            {
                var activeClass = character.Classes.Count > 0 ? character.Classes[0] : character.DualClass;
                var activeLevel = activeClass.HasValue ? character.GetClassLevel(activeClass.Value) : character.Level;
                character.DualClassState = activeLevel > character.DualClassOriginalLevel
                    ? DualClassState.SurpassedOriginal
                    : DualClassState.TrainingNewClass;
            }
        }

        if (character.DualClassState == DualClassState.SurpassedOriginal
            && character.DualClassOriginalClass.HasValue)
        {
            var originalClass = character.DualClassOriginalClass.Value;

            if (!character.Classes.Contains(originalClass))
                character.Classes.Add(originalClass);

            var originalProgression = character.ClassProgressions
                .FirstOrDefault(cp => cp.Class == originalClass);

            if (originalProgression == null)
            {
                character.ClassProgressions.Add(new ClassProgression
                {
                    Class = originalClass,
                    Level = Math.Max(1, character.DualClassOriginalLevel),
                    Experience = 0
                });
            }
            else if (originalProgression.Level < Math.Max(1, character.DualClassOriginalLevel))
            {
                originalProgression.Level = Math.Max(1, character.DualClassOriginalLevel);
            }
        }
    }

    private static void HydrateWeaponProperties(Character character, IReadOnlyDictionary<string, Item> itemLookup)
    {
        foreach (var item in character.Inventory)
            HydrateItem(item, itemLookup);

        foreach (var equipped in character.Equipment.Values)
            HydrateItem(equipped, itemLookup);
    }

    private static void HydrateItem(Item? item, IReadOnlyDictionary<string, Item> itemLookup)
    {
        if (item == null || item.Type != ItemType.Weapon)
            return;

        if (!itemLookup.TryGetValue(item.Name, out var template))
            return;

        item.IsTwoHanded |= template.IsTwoHanded;

        if (string.IsNullOrWhiteSpace(item.DamageVsLarge)
            && !string.IsNullOrWhiteSpace(template.DamageVsLarge))
        {
            item.DamageVsLarge = template.DamageVsLarge;
        }

        if (string.IsNullOrWhiteSpace(item.DamageType)
            && !string.IsNullOrWhiteSpace(template.DamageType))
        {
            item.DamageType = template.DamageType;
        }
    }

    public void Save(Character character)
    {
        if (character.HasStatus(CharacterStatus.Lost))
        {
            // Lost status means removed from active game state.
            Delete(character.Name);
            return;
        }

        string fileName = $"{SanitizeFileName(character.Name)}.json";
        string path = Path.Combine(_folder, fileName);

        var json = JsonSerializer.Serialize(character, new JsonSerializerOptions
        {
            WriteIndented = true
        });

        File.WriteAllText(path, json);
    }

    public void Delete(string name)
    {
        string fileName = $"{SanitizeFileName(name)}.json";
        string path = Path.Combine(_folder, fileName);

        if (File.Exists(path))
            File.Delete(path);

        // If the character was a member of the current party, remove them as well.
        try
        {
            var partyRepo = new PartyRepository();
            var party = partyRepo.Load();

            // Normalize and remove any party entries that refer to this character.
            // Party members may be stored as plain names or older JSON object fragments
            // (converter fallback). Attempt to extract a name in either case before comparing.
            int removed = 0;
            for (int i = party.Members.Count - 1; i >= 0; i--)
            {
                var member = party.Members[i];
                string memberName = member ?? string.Empty;

                // If the stored member looks like JSON, try to parse and extract Name
                if (memberName.TrimStart().StartsWith('{'))
                {
                    try
                    {
                        using var doc = System.Text.Json.JsonDocument.Parse(memberName);
                        var root = doc.RootElement;
                        if (root.TryGetProperty("Name", out var nameProp) && nameProp.ValueKind == System.Text.Json.JsonValueKind.String)
                            memberName = nameProp.GetString() ?? memberName;
                        else if (root.TryGetProperty("name", out var nameProp2) && nameProp2.ValueKind == System.Text.Json.JsonValueKind.String)
                            memberName = nameProp2.GetString() ?? memberName;
                    }
                    catch
                    {
                        // ignore parse errors and fall back to raw member text
                    }
                }

                // Compare both the raw names and their sanitized file-name forms to handle
                // any historical differences in how members were stored.
                bool match = string.Equals(memberName, name, StringComparison.OrdinalIgnoreCase)
                             || string.Equals(SanitizeFileName(memberName), SanitizeFileName(name), StringComparison.OrdinalIgnoreCase);

                if (match)
                {
                    party.Members.RemoveAt(i);
                    removed++;
                }
            }

            if (removed > 0)
                partyRepo.Save(party);
        }
        catch
        {
            // Swallow errors to avoid interfering with roster deletion.
        }
    }

    private static string SanitizeFileName(string name)
    {
        foreach (var c in Path.GetInvalidFileNameChars())
            name = name.Replace(c, '_');
        return name;
    }
}
