using System;
using System.Collections.Generic;
using System.Linq;
using Adnd.Core.Characters;
using Adnd.Core.Items;
using Adnd.Core.Spells;
using Adnd.Core.Spells.Casting;
using Adnd.Data.Characters;
using Adnd.Data.Party;
using Adnd.Data.Spells;

namespace Adnd.Game;

/// <summary>Data and actions behind Eldoria's character dialog: sheet, inventory/equip and spells.</summary>
internal sealed class EldoriaCharacterSheet
{
    private readonly CharacterRepository _characters;
    private readonly PartyRepository _party;
    private readonly SpellRepository _spells = new("Data/Spells");
    private readonly CharacterSavingThrowService _saves = new();
    private SpellCastingService? _casting;

    public EldoriaCharacterSheet(CharacterRepository characters, PartyRepository party)
    {
        _characters = characters;
        _party = party;
    }

    private static bool IsWiz(Character c) => c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry;

    private static List<string> StatusList(Character c)
    {
        var list = new List<string>();
        foreach (var (flag, text) in new[]
                 {
                     (CharacterStatus.Dead, "Dead"), (CharacterStatus.Poisoned, "Poisoned"), (CharacterStatus.Diseased, "Diseased"),
                     (CharacterStatus.Paralyzed, "Paralyzed"), (CharacterStatus.Petrified, "Petrified"), (CharacterStatus.Asleep, "Asleep"),
                     (CharacterStatus.Ashes, "Ashes"), (CharacterStatus.Lost, "Lost"), (CharacterStatus.Out, "Out"),
                     (CharacterStatus.Invisible, "Invisible"), (CharacterStatus.Blind, "Blind"), (CharacterStatus.Feeblemind, "Feeblemind"),
                     (CharacterStatus.Slowed, "Slowed")
                 })
            if (c.HasStatus(flag)) list.Add(text);
        return list;
    }

    private static bool CanEquipType(Item it) =>
        it.Type == ItemType.Weapon || it.Type == ItemType.Shield || it.Slot.HasValue
        || (it.Type == ItemType.Misc && it.Quantity > 0 && !string.IsNullOrWhiteSpace(it.AmmoType));

    private static IEnumerable<EquipmentSlot> Slots() =>
        Enum.GetValues<EquipmentSlot>().Where(EquipmentManager.IsSlotAvailable);

    private List<(Spell Spell, bool Known, bool Castable)> SpellsFor(Character c, SpellcastingState state)
    {
        var auto = CampCharacterInspectForm.IsAutoMemorizedClass(state.SpellClass);
        var maxUnlocked = 0;
        for (var i = state.SlotsPerDay.Count - 1; i >= 0; i--)
            if (state.SlotsPerDay[i] > 0) { maxUnlocked = i + 1; break; }

        var list = new List<(Spell, bool, bool)>();
        foreach (var s in _spells.LoadByClass(state.SpellClass).OrderBy(s => s.Level).ThenBy(s => s.Name))
        {
            var known = auto ? s.Level <= maxUnlocked : state.KnownSpellIds.Contains(s.Id);
            if (!known) continue;
            var idx = s.Level - 1;
            var hasSlot = idx >= 0 && idx < state.SlotsPerDay.Count && state.SlotsPerDay[idx] > 0
                          && (idx < state.SlotsUsed.Count ? state.SlotsUsed[idx] : 0) < state.SlotsPerDay[idx];
            var context = s.CastContext is SpellCastContext.Both or SpellCastContext.Exploration;
            list.Add((s, true, hasSlot && context));
        }
        return list;
    }

    public object Build(Character c, IReadOnlyList<ActiveBuff>? buffs = null)
    {
        c.EnsureClassProgressions();
        c.RefreshRingProtectionEffects();
        c.RefreshRingWizardryEffects();
        var wiz = IsWiz(c);
        var str = c.Abilities.Strength == 18 && c.ExceptionalStrengthPercentile.HasValue
            ? $"18/{c.ExceptionalStrengthPercentile.Value:00}" : c.Abilities.Strength.ToString();
        var abilities = new[]
        {
            new { label = "STR", full = "Strength", value = str, tip = AbilityTip(c, "STR") },
            new { label = wiz ? "IQ" : "INT", full = wiz ? "Intelligence" : "Intelligence", value = c.Abilities.Intelligence.ToString(), tip = AbilityTip(c, "INT") },
            new { label = wiz ? "PIE" : "WIS", full = wiz ? "Piety" : "Wisdom", value = c.Abilities.Wisdom.ToString(), tip = AbilityTip(c, "WIS") },
            new { label = wiz ? "AGI" : "DEX", full = wiz ? "Agility" : "Dexterity", value = c.Abilities.Dexterity.ToString(), tip = AbilityTip(c, "DEX") },
            new { label = wiz ? "VIT" : "CON", full = wiz ? "Vitality" : "Constitution", value = c.Abilities.Constitution.ToString(), tip = AbilityTip(c, "CON") },
            new { label = wiz ? "LUK" : "CHA", full = wiz ? "Luck" : "Charisma", value = c.Abilities.Charisma.ToString(), tip = AbilityTip(c, "CHA") }
        };

        var equipment = Slots().Select(slot =>
        {
            c.Equipment.TryGetValue(slot, out var it);
            return new
            {
                slot = slot.ToString(),
                item = it?.DisplayName,
                cursed = it?.IsCursed == true,
                light = slot == EquipmentSlot.OffHand && LightSources.IsLightSource(it)
                    ? new { lit = it!.IsLit, can = LightSources.CanToggle(c) } : null,
                info = it == null ? "" : ItemInfo(it)
            };
        }).ToList();

        var inventory = LightSources.StackedEntries(c).Select(entry =>
        {
            var (i, units) = entry;
            var it = c.Inventory[i];
            var usable = CanEquipType(it)
                         && EquipmentManager.MeetsClassRequirement(c, it) && EquipmentManager.MeetsAlignmentRequirement(c, it);
            var slots = usable
                ? Slots().Where(s => CampCharacterInspectForm.FitsSlot(it, s)).Select(s => s.ToString()).ToList()
                : new List<string>();
            return new
            {
                i,
                name = it.DisplayName,
                type = it.Type.ToString(),
                qty = it.Quantity > 0 ? it.Quantity : units,
                weight = it.Weight * units,
                canLight = LightSources.CanUseTinderBox(c, it),
                info = ItemInfo(it),
                cursed = it.IsCursed,
                stack = LightSources.IsLightSource(it) || LightSources.IsFuel(it),
                versatile = it.IsVersatileWeapon,
                canEquip = slots.Count > 0,
                restricted = CanEquipType(it) && !usable,
                slots
            };
        }).ToList();

        var spellClasses = (c.Spellcasting ?? new List<SpellcastingState>()).Select(state => new
        {
            cls = SpellClassLabel(c, state.SpellClass),
            auto = CampCharacterInspectForm.IsAutoMemorizedClass(state.SpellClass),
            perDay = state.SlotsPerDay,
            used = state.SlotsUsed,
            spells = SpellsFor(c, state).Select(x => new
            {
                id = x.Spell.Id,
                name = x.Spell.Name,
                level = x.Spell.Level,
                desc = string.IsNullOrWhiteSpace(x.Spell.EffectDescription) ? x.Spell.Description : x.Spell.Description + "\n" + x.Spell.EffectDescription,
                range = x.Spell.RangeType.ToString(),
                castable = x.Castable,
                prepared = state.PreparedSpells.FirstOrDefault(p => p.SpellId == x.Spell.Id)?.Count ?? 0
            }).ToList()
        }).ToList();

        var thac0Str = -c.Thac0StrengthModifier;
        var thac0Item = -c.Thac0ItemModifier;
        string Save(SaveThrowType t) => _saves.GetSaveTarget(c, t, logLuck: false).ToString();

        return new
        {
            name = c.Name,
            classes = string.Join("/", c.Classes.Select(k => $"{k.ToDisplayString()} {c.GetClassLevel(k)}")),
            race = c.Race.ToDisplayString(),
            gender = c.Gender.ToString(),
            alignment = c.AlignmentDisplayName,
            age = c.Age,
            hp = c.CurrentHitPoints,
            maxHp = c.MaxHitPoints,
            ac = c.ArmorClass,
            acTip = AcTip(c, buffs ?? Array.Empty<ActiveBuff>()),
            xp = c.Experience,
            xpNext = CampCharacterInspectForm.GetXpToNextLevelDisplay(c),
            gold = c.GoldPieces,
            status = StatusList(c),
            weight = c.CurrentCarryWeight,
            maxWeight = c.MaxCarryWeight,
            abilities,
            equipment,
            inventory,
            spellClasses,
            lost = spellClasses.Any(sc => sc.spells.Any(s => IsLocateObject(s.id)))
                ? LostCharacters(c).Select(o => new { name = o.Name, level = o.DungeonLevel, cell = $"({o.DungeonCellX},{o.DungeonCellY})" }).ToList()
                : null,
            wizardry = wiz,
            detail = new
            {
                saves = new[]
                {
                    new { name = "Paralyzation / Poison / Death", value = Save(SaveThrowType.ParalyzationPoisonDeath) },
                    new { name = "Petrification / Polymorph", value = Save(SaveThrowType.PetrificationPolymorph) },
                    new { name = "Rod / Staff / Wand", value = Save(SaveThrowType.RodStaffWand) },
                    new { name = "Breath Weapon", value = Save(SaveThrowType.BreathWeapon) },
                    new { name = "Spell", value = Save(SaveThrowType.Spell) }
                },
                thac0 = c.Thac0,
                thac0Calc = $"{c.Thac0} {Signed(thac0Str)} {Signed(thac0Item)} = {c.Thac0 + thac0Str + thac0Item}",
                attacks = c.NumberOfAttacks.ToString(),
                damage = c.DamageTotalDisplay,
                baseDamage = c.Damage,
                move = c.Move,
                proficiencies = c.GetWeaponProficienciesDisplay(),
                languages = wiz ? "" : c.GetKnownLanguagesDisplay(),
                dual = c.IsDualClassed && c.DualClass.HasValue && c.DualClassOriginalClass.HasValue
                    ? $"{c.DualClass.Value.ToDisplayString()} (was {c.DualClassOriginalClass.Value.ToDisplayString()} L{c.DualClassOriginalLevel})"
                    : ""
            }
        };
    }

    // Shows how the current Armor Class adds up: base, Dexterity, worn items, and other effects (rings, spells, monk).
    private static string AcTip(Character c, IReadOnlyList<ActiveBuff> buffs)
    {
        var dex = c.DexterityArmorClassModifier;
        var items = c.Equipment.Values.Where(i => i != null && i.ArmorClassBonus != 0).Select(i => i!).Distinct().ToList();
        var itemSum = items.Sum(i => i.ArmorClassBonus);
        var shield = buffs.FirstOrDefault(b => b.Kind == "shield" && c.ArmorClass == 2 && b.RestoreAc > 2);
        var withoutShield = shield?.RestoreAc ?? c.ArmorClass;
        var spellAcBuffs = buffs.Where(b => b.Kind is "bless" or "barkskin" && b.RestoreAc > 0).ToList();
        var spellAc = spellAcBuffs.Sum(b => b.RestoreAc);
        var other = withoutShield - dex + itemSum + spellAc;
        var lines = new List<string>
        {
            $"Armor Class {c.ArmorClass} (lower is better)",
            $"Base: {other} (10 unarmored; monks start lower; rings of protection, spells and temporary effects included)"
        };
        if (dex != 0) lines.Add($"Dexterity {c.Abilities.Dexterity}: {Signed(dex)}");
        foreach (var i in items) lines.Add($"{i.DisplayName}: {Signed(-i.ArmorClassBonus)}");
        foreach (var b in spellAcBuffs) lines.Add($"{b.Label} (time left {FormatLeft(b.SecondsLeft)}): {Signed(-b.RestoreAc)}");
        lines.Add($"= {other} {Signed(dex)} {Signed(-itemSum)}{(spellAc != 0 ? $" {Signed(-spellAc)}" : "")} = {withoutShield}");
        if (shield != null)
            lines.Add($"{shield.Label} spell (time left {FormatLeft(shield.SecondsLeft)}): Armor Class is set to 2, so {withoutShield} becomes {c.ArmorClass}. It goes back to {withoutShield} when the spell ends.");
        foreach (var b in buffs.Where(b => b.Kind == "protevil"))
            lines.Add($"{b.Label} (time left {FormatLeft(b.SecondsLeft)}): +2 Armor Class and +2 saves against evil attackers only, so not in the number above.");
        return string.Join("\n", lines);
    }

    private static string FormatLeft(double seconds)
    {
        var s = (int)Math.Max(0, Math.Ceiling(seconds));
        return s >= 3600 ? $"{s / 3600}h {s % 3600 / 60:00}m" : $"{s / 60}:{s % 60:00}";
    }

    /// <summary>A camp spell that is running on a character (sent by the page with the time left in game seconds).</summary>
    public sealed record ActiveBuff(string Kind, string Label, double SecondsLeft, int RestoreAc);

    private static string Signed(int v) => v >= 0 ? $"+{v}" : v.ToString();

    // Explains what the score does, using the AD&D ability tables the game applies.
    private static string AbilityTip(Character c, string which)
    {
        var a = c.Abilities;
        if (IsWiz(c))
            return which switch
            {
                "STR" => "Strength: adds to melee damage and to-hit.",
                "INT" => "Intelligence (IQ): lets Mages learn spells; also needed by Bishops and Samurai.",
                "WIS" => "Piety: lets Priests (and Bishops/Lords) learn spells.",
                "DEX" => "Agility: sets initiative order in combat and helps avoid traps.",
                "CON" => "Vitality: hit points gained per level and survival of resurrection.",
                _ => "Luck: improves saving throws and trap avoidance."
            };

        switch (which)
        {
            case "STR":
            {
                var ex = c.ExceptionalStrengthPercentile;
                var thit = c.Thac0StrengthModifier;
                var text = $"Strength {a.Strength}{(a.Strength == 18 && ex.HasValue ? $"/{ex.Value:00}" : "")}. Bonus now: "
                           + $"{Signed(thit)} to hit (THAC0 {Signed(-thit)}), {Signed(c.DamageStrengthModifier)} damage, "
                           + $"{Signed(AbilitiesTables.StrengthWeightAllowanceModifier(a.Strength, ex))} lb extra carried, "
                           + $"open doors {AbilitiesTables.StrengthOpenDoors(a.Strength, ex)} in 6, bend bars/lift gates {AbilitiesTables.StrengthBendBars(a.Strength, ex)}%.";
                return c.HasMonkClass() ? text + " Monks get no Strength bonus to hit or damage." : text;
            }
            case "INT":
                return $"Intelligence {a.Intelligence}: languages known, and for Magic-Users a {AbilitiesTables.IntelligenceChanceToLearn(a.Intelligence)}% chance to learn each spell, "
                       + $"{AbilitiesTables.IntelligenceMinimumSpells(a.Intelligence)}-{AbilitiesTables.IntelligenceMaximumSpells(a.Intelligence)} spells per level.";
            case "WIS":
            {
                var b = AbilitiesTables.WisdomBonus(a.Wisdom);
                return $"Wisdom {a.Wisdom}. Bonus now: bonus spells per day (levels 1-4) {b}, spell failure {AbilitiesTables.WisdomSpellFailure(a.Wisdom)}%, "
                       + $"save vs mental attacks {Signed(AbilitiesTables.WisdomMagicAttackAdjustment(a.Wisdom))}. Matters for Clerics and Druids.";
            }
            case "DEX":
                return $"Dexterity {a.Dexterity}. Bonus now: {Signed(AbilitiesTables.DexterityAttackingAdjustment(a.Dexterity))} to hit with missiles (THAC0 {Signed(-AbilitiesTables.DexterityAttackingAdjustment(a.Dexterity))}), "
                       + $"{Signed(AbilitiesTables.DexterityACModifier(a.Dexterity))} to Armor Class (negative is better), "
                       + $"{Signed(AbilitiesTables.DexterityReactionAdjustment(a.Dexterity))} reaction/initiative. Also thief skills and two-weapon fighting.";
            case "CON":
            {
                var fighter = c.Classes.Any(k => k is CharacterClass.Fighter or CharacterClass.Paladin or CharacterClass.Ranger);
                return $"Constitution {a.Constitution}. Bonus now: {Signed(AbilitiesTables.ConstitutionHpBonus(a.Constitution, fighter))} hit points per level, "
                       + $"system shock survival {AbilitiesTables.ConstitutionSystemShock(a.Constitution)}%, resurrection survival {AbilitiesTables.ConstitutionResurrectionSurvival(a.Constitution)}%.";
            }
            default:
                return $"Charisma {a.Charisma}. Bonus now: {Signed(AbilitiesTables.CharismaReactionBonus(a.Charisma))} reactions of others, "
                       + $"max henchmen {AbilitiesTables.CharismaMaxHenchmen(a.Charisma)}, loyalty {Signed(AbilitiesTables.CharismaLoyaltyBonus(a.Charisma))}.";
        }
    }

    private static string SpellClassLabel(Character c, SpellClass cls)
    {
        if (c.WizardryClass is not null)
        {
            if (cls == SpellClass.MagicUser) return "Mage";
            if (cls == SpellClass.Cleric) return "Priest";
        }
        return cls.ToString();
    }

    private static string ItemInfo(Item it)
    {
        var parts = new List<string>();
        if (!string.IsNullOrWhiteSpace(it.Damage)) parts.Add($"Dmg {it.Damage}");
        if (it.MagicBonus != 0) parts.Add(Signed(it.MagicBonus));
        if (it.ArmorClassBonus != 0) parts.Add($"AC {Signed(it.ArmorClassBonus)}");
        if (it.Quantity > 0 && it.Type == ItemType.Misc) parts.Add($"x{it.Quantity}");
        if (it.IsTwoHanded) parts.Add("two-handed");
        if (it.IsCursed) parts.Add("cursed");
        if (LightSources.IsLightSource(it)) parts.Add(LightSources.Describe(it));
        return string.Join(" · ", parts);
    }

    public string Equip(Character c, int index, string slotName, bool twoHanded)
    {
        if (c.HasStatus(CharacterStatus.Petrified)) return $"{c.Name} is petrified.";
        if (index < 0 || index >= c.Inventory.Count || !Enum.TryParse<EquipmentSlot>(slotName, out var slot))
            return "Nothing to equip.";

        var item = c.Inventory[index];
        if (!EquipmentManager.MeetsClassRequirement(c, item) || !EquipmentManager.MeetsAlignmentRequirement(c, item))
            return $"{c.Name} cannot use {item.DisplayName}.";
        if (!CampCharacterInspectForm.FitsSlot(item, slot))
            return $"{item.DisplayName} does not fit the {slot} slot.";

        if (item.IsVersatileWeapon)
            item.IsTwoHanded = twoHanded && slot == EquipmentSlot.MainHand;

        var original = item.Slot;
        item.Slot = slot;
        var ok = EquipmentManager.Equip(c, item);
        item.Slot = original;

        if (!ok)
        {
            if (item.IsVersatileWeapon) item.IsTwoHanded = false;
            return $"{c.Name} cannot equip {item.DisplayName} there.";
        }

        c.RefreshRingProtectionEffects();
        c.RefreshRingWizardryEffects();
        _characters.Save(c);
        return $"{c.Name} equips {item.DisplayName} ({slot}).";
    }

    public string Unequip(Character c, string slotName)
    {
        if (!Enum.TryParse<EquipmentSlot>(slotName, out var slot) || !c.Equipment.TryGetValue(slot, out var item) || item == null)
            return "Nothing to unequip.";
        if (item.IsCursed)
            return $"{item.Name} is cursed and cannot be removed until Remove Curse is cast.";
        if (!EquipmentManager.Unequip(c, slot))
            return $"{c.Name} cannot unequip {item.DisplayName}.";

        c.RefreshRingProtectionEffects();
        c.RefreshRingWizardryEffects();
        _characters.Save(c);
        return $"{c.Name} removes {item.DisplayName}.";
    }

    private static readonly HashSet<string> CampOnlySpells = new() { "wiz_kandi", "wiz_malor" };
    private static bool IsLocateObject(string id) => id is "locate_object" or "locate_object_magic_user";

    /// <summary>Characters left OUT in the dungeon (not in the party): the ones Locate Object can find the belongings of.</summary>
    private List<Character> LostCharacters(Character caster)
    {
        var inParty = new HashSet<string>(_party.Load().Members, StringComparer.OrdinalIgnoreCase) { caster.Name };
        return _characters.GetAll()
            .Where(o => o.HasStatus(CharacterStatus.Out) && !inParty.Contains(o.Name))
            .OrderBy(o => o.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    /// <summary>A spell cast at camp that lasts a while: Eldoria shows its effect and a countdown until it ends.</summary>
    public sealed record CampBuff(string Name, string Kind, string Label, double Seconds, int RestoreAc);

    /// <summary>One round outside combat is one minute (AD&amp;D 1st edition: 10 rounds make a turn).</summary>
    public const double SecondsPerRound = 60;

    /// <summary>The lasting effects of the last successful <see cref="Cast"/> (Bless covers the whole party).</summary>
    public IReadOnlyList<CampBuff> LastBuffs { get; private set; } = Array.Empty<CampBuff>();

    private static int ClassLevelOrTotal(Character c, CharacterClass cls) =>
        Math.Max(1, c.Classes.Contains(cls) ? c.GetClassLevel(cls) : c.Level);

    private static (string Kind, int Rounds) DurationFor(Spell spell, Character caster) =>
        spell.Id switch
        {
            "shield_spell" or "shield_spell_illusionist" =>
                ("shield", 5 * ClassLevelOrTotal(caster, spell.SpellClass == SpellClass.Illusionist ? CharacterClass.Illusionist : CharacterClass.MagicUser)),
            "protection_from_evil" or "protection_from_evil_magic_user" =>
                ("protevil", spell.SpellClass == SpellClass.Cleric
                    ? 3 * ClassLevelOrTotal(caster, CharacterClass.Cleric)
                    : 2 * ClassLevelOrTotal(caster, CharacterClass.MagicUser)),
            "resist_cold" => ("rescold", 10 * Math.Max(1, caster.Level)),
            "bless" => ("bless", 6 + ClassLevelOrTotal(caster, CharacterClass.Cleric)),
            "barkskin" => ("barkskin", 4 + Math.Max(1, caster.Level)),
            "strength" => ("strength", 60 * ClassLevelOrTotal(caster, CharacterClass.MagicUser)),
            "haste" => ("haste", 3 + ClassLevelOrTotal(caster, CharacterClass.MagicUser)),
            "mirror_image" or "mirror_image_illusionist" => ("mirror", 2 * Math.Max(1, caster.Level)),
            _ => ("", 0)
        };

    private sealed record Snapshot(int Ac, int Str, int Move);

    /// <summary>The value that takes a spell's effect away again: AC for Shield, AC points for Bless/Barkskin, STR points for Strength, the old move for Haste.</summary>
    private static int UndoValue(string kind, Snapshot before, Character after) => kind switch
    {
        "shield" => before.Ac,
        "bless" or "barkskin" => Math.Max(0, before.Ac - after.ArmorClass),
        "strength" => Math.Max(0, after.Abilities.Strength - before.Str),
        "haste" => before.Move,
        _ => 0
    };

    /// <summary>Ends a camp spell when its time is up (the page counts the time down). The effect on the character goes back.</summary>
    public void ExpireBuff(Character c, string kind, int restoreAc)
    {
        if (!ExpireBuffInMemory(c, kind, restoreAc)) return;
        _characters.Save(c);
    }

    private static bool ExpireBuffInMemory(Character c, string kind, int restoreAc)
    {
        switch (kind)
        {
            case "shield":
                if (c.ArmorClass == 2 && restoreAc > 2) c.ArmorClass = restoreAc;
                break;
            case "protevil": c.ClearProtectionFromEvil(); break;
            case "rescold": c.ClearResistCold(); break;
            case "bless" or "barkskin": c.ArmorClass += Math.Max(0, restoreAc); break;
            case "strength":
                c.Abilities.Strength = Math.Max(1, c.Abilities.Strength - Math.Max(0, restoreAc));
                c.TemporaryStrengthBonus = 0;
                break;
            case "haste":
                if (restoreAc > 0 && c.Move == restoreAc * 2) c.Move = restoreAc;
                break;
            default: return false;
        }
        return true;
    }

    public string Cast(Character c, List<Character> members, string spellId, string? targetName,
        IReadOnlyList<(string Name, string Kind, int Undo)>? active = null)
    {
        LastBuffs = Array.Empty<CampBuff>();
        if (c.HasStatus(CharacterStatus.Paralyzed)) return $"{c.Name} is paralyzed and cannot cast spells.";
        if (c.HasStatus(CharacterStatus.Petrified)) return $"{c.Name} is petrified and cannot cast spells.";
        if (c.HasStatus(CharacterStatus.Dead)) return $"{c.Name} is dead.";

        var spell = _spells.LoadAll().FirstOrDefault(s => s.Id == spellId);
        var state = spell == null ? null
            : c.Spellcasting?.FirstOrDefault(s => s.SpellClass == spell.SpellClass && SpellsFor(c, s).Any(x => x.Spell.Id == spellId && x.Castable));
        if (spell == null || state == null) return "That spell cannot be cast now.";
        if (CampOnlySpells.Contains(spell.Id)) return "Cast this spell from the camp screen (it needs extra choices).";

        var targets = new List<SpellCastTarget>();
        string? locateReport = null;
        if (IsLocateObject(spell.Id))
        {
            var lost = LostCharacters(c);
            if (lost.Count == 0) return "No character has been left in the dungeon.";
            var found = lost.FirstOrDefault(o => string.Equals(o.Name, targetName, StringComparison.OrdinalIgnoreCase));
            if (found == null) return "Choose whose belongings to find.";
            locateReport = $"{found.Name}'s belongings are on dungeon level {found.DungeonLevel} at ({found.DungeonCellX},{found.DungeonCellY}).";
        }

        var buffTarget = c;
        if (spell.RangeType == SpellRangeType.Self || spell.Id == "dispel_magic")
            targets.Add(SpellCastTarget.Ally(c));
        else if (spell.RangeType == SpellRangeType.Ally)
        {
            var t = members.FirstOrDefault(m => string.Equals(m.Name, targetName, StringComparison.OrdinalIgnoreCase));
            if (t == null) return "Choose a party member as the target.";
            targets.Add(SpellCastTarget.Ally(t));
            buffTarget = t;
        }
        else
            return "Enemy-target spells require combat.";

        var (kind, rounds) = DurationFor(spell, c);
        if (kind == "haste" && active?.Any(a => a.Kind == "haste" && string.Equals(a.Name, buffTarget.Name, StringComparison.OrdinalIgnoreCase)) == true)
            return $"{buffTarget.Name} is already hasted.";

        if (c.BreakRingInaudibilityForSpeaking())
            _characters.Save(c);

        var before = new Dictionary<string, Snapshot>(StringComparer.OrdinalIgnoreCase);
        foreach (var m in members.Append(c))
            before.TryAdd(m.Name, new Snapshot(m.ArmorClass, m.Abilities.Strength, m.Move));
        _casting ??= CampCharacterInspectForm.BuildSpellCastingService(_spells);
        var result = _casting.Cast(new SpellCastRequest
        {
            Caster = c,
            SpellId = spell.Id,
            Context = SpellUseContext.Exploration,
            Targets = targets,
            PartyTargets = members,
            LocateReport = locateReport,
            MonsterTargets = new List<Adnd.Core.Combat.Sessions.MonsterInstance>()
        });

        if (result.Success)
        {
            if (rounds > 0)
            {
                var affected = kind == "bless"
                    ? members.Where(m => before.TryGetValue(m.Name, out var b) && m.ArmorClass < b.Ac).ToList()
                    : new List<Character> { buffTarget };
                var seconds = rounds * SecondsPerRound;
                var started = affected.Select(m => new CampBuff(m.Name, kind, spell.Name, seconds, UndoValue(kind, before[m.Name], m))).ToList();
                // A recast stacks on the old effect for a moment; take the old one away so only the new one remains.
                foreach (var m in affected)
                    if (kind is "bless" or "barkskin" or "strength")
                        foreach (var old in active?.Where(a => a.Kind == kind && string.Equals(a.Name, m.Name, StringComparison.OrdinalIgnoreCase)) ?? [])
                            ExpireBuffInMemory(m, kind, old.Undo);
                LastBuffs = started;
            }
            var party = _party.Load();
            party.ApplyLightSpellResult(result);
            _party.Save(party);
            foreach (var m in members) _characters.Save(m);
            _characters.Save(c);
        }

        var text = string.Join("\n", result.Events);
        return string.IsNullOrWhiteSpace(text) ? (result.Error ?? (result.Success ? "Done." : "The spell fails.")) : text;
    }
}
