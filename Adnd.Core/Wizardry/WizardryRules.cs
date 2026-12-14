using Adnd.Core.Characters;

namespace Adnd.Core.Wizardry;

public enum WizardryClass
{
    Fighter,
    Mage,
    Priest,
    Thief,
    Bishop,
    Samurai,
    Lord,
    Ninja
}

public enum WizardryAlignment
{
    Good,
    Neutral,
    Evil
}

public readonly record struct WizardryStats(int Strength, int Iq, int Piety, int Vitality, int Agility, int Luck)
{
    public int Total => Strength + Iq + Piety + Vitality + Agility + Luck;
}

/// <summary>Wizardry character data: race base stats, class requirements, XP tables and creation rolls.</summary>
public static class WizardryRules
{
    public const int MaxStat = 18;

    /// <summary>What a spell school is called on screen: Wizardry says Mage and Priest, AD&amp;D Magic-User and Cleric.</summary>
    public static string SpellSchoolName(Adnd.Core.Spells.SpellClass spellClass, bool wizardry) =>
        wizardry && spellClass == Adnd.Core.Spells.SpellClass.MagicUser ? "Mage"
        : wizardry && spellClass == Adnd.Core.Spells.SpellClass.Cleric ? "Priest"
        : spellClass.ToString();
    // Level 1 characters always start with 8 HP whatever the class; hit dice apply from level 2.
    public const int StartingHitPoints = 8;
    public const int MinStartingAge = 14;
    public const int StartingAgeSpread = 4;
    public const int StartingGoldBase = 89;
    public const int StartingGoldDie = 100;

    public static readonly Race[] Races = { Race.Human, Race.Elf, Race.Dwarf, Race.Gnome, Race.Halfling };

    // Halfling is the Wizardry hobbit.
    public static string RaceName(Race race) => race == Race.Halfling ? "Hobbit" : race.ToString();

    public static WizardryStats RaceBaseStats(Race race) => race switch
    {
        Race.Human => new WizardryStats(8, 8, 5, 8, 8, 9),
        Race.Elf => new WizardryStats(7, 10, 10, 6, 9, 6),
        Race.Dwarf => new WizardryStats(10, 7, 10, 10, 5, 6),
        Race.Gnome => new WizardryStats(7, 7, 10, 8, 10, 7),
        Race.Halfling => new WizardryStats(5, 7, 7, 6, 10, 12),
        _ => throw new ArgumentOutOfRangeException(nameof(race), race, "Not a Wizardry race.")
    };

    // 0 means no minimum for that stat.
    public static WizardryStats ClassMinimums(WizardryClass cls) => cls switch
    {
        WizardryClass.Priest => new WizardryStats(0, 0, 11, 0, 0, 0),
        WizardryClass.Fighter => new WizardryStats(11, 0, 0, 0, 0, 0),
        WizardryClass.Lord => new WizardryStats(15, 12, 12, 15, 14, 15),
        WizardryClass.Mage => new WizardryStats(0, 11, 0, 0, 0, 0),
        WizardryClass.Ninja => new WizardryStats(17, 17, 17, 17, 17, 17),
        WizardryClass.Samurai => new WizardryStats(15, 11, 10, 14, 10, 0),
        WizardryClass.Thief => new WizardryStats(0, 0, 0, 0, 11, 0),
        WizardryClass.Bishop => new WizardryStats(0, 12, 12, 0, 0, 0),
        _ => throw new ArgumentOutOfRangeException(nameof(cls))
    };

    public static bool AlignmentAllowed(WizardryClass cls, WizardryAlignment alignment) => cls switch
    {
        WizardryClass.Priest or WizardryClass.Bishop => alignment != WizardryAlignment.Neutral,
        WizardryClass.Lord => alignment == WizardryAlignment.Good,
        WizardryClass.Ninja => alignment == WizardryAlignment.Evil,
        WizardryClass.Samurai => alignment != WizardryAlignment.Evil,
        WizardryClass.Thief => alignment != WizardryAlignment.Good,
        _ => true
    };

    public static bool MeetsStatRequirements(WizardryClass cls, WizardryStats stats)
    {
        var min = ClassMinimums(cls);
        return stats.Strength >= min.Strength
            && stats.Iq >= min.Iq
            && stats.Piety >= min.Piety
            && stats.Vitality >= min.Vitality
            && stats.Agility >= min.Agility
            && stats.Luck >= min.Luck;
    }

    public static string AlignmentText(WizardryClass cls) => cls switch
    {
        WizardryClass.Priest or WizardryClass.Bishop => "Good or Evil",
        WizardryClass.Lord => "Good",
        WizardryClass.Ninja => "Evil",
        WizardryClass.Samurai => "Good or Neutral",
        WizardryClass.Thief => "Neutral or Evil",
        _ => "Any"
    };

    public static bool MeetsRequirements(WizardryClass cls, WizardryStats stats, WizardryAlignment alignment)
        => MeetsStatRequirements(cls, stats) && AlignmentAllowed(cls, alignment);

    /// <summary>Luck's bonus to every saving throw (lowers the number needed): Luck 3-4 = -1, 5-14 = 0, 15-16 = +1, 17 = +2, 18 = +3.</summary>
    public static int SaveLuckBonus(int luck) => luck switch
    {
        <= 4 => -1,
        <= 14 => 0,
        <= 16 => 1,
        17 => 2,
        _ => 3
    };

    /// <summary>Lord and Ninja can only be reached through Change Class, so new characters never get them.</summary>
    public static IEnumerable<WizardryClass> EligibleClasses(WizardryStats stats, WizardryAlignment alignment, bool classChange = false)
        => Enum.GetValues<WizardryClass>()
            .Where(c => (classChange || c is not (WizardryClass.Ninja or WizardryClass.Lord)) && MeetsRequirements(c, stats, alignment));

    // XP needed to advance from level 1..12 to the next level; index 0 is level 1.
    private static readonly Dictionary<WizardryClass, int[]> XpToAdvance = new()
    {
        [WizardryClass.Priest] = new[] { 1050, 1810, 3120, 5379, 9274, 15989, 27567, 47529, 81946, 141286, 243596, 419993 },
        [WizardryClass.Fighter] = new[] { 1000, 1724, 2972, 5124, 8834, 15231, 26260, 45275, 78060, 134586, 232044, 400075 },
        [WizardryClass.Lord] = new[] { 1300, 2280, 4000, 7017, 12310, 21596, 37887, 66468, 116610, 204578, 358908, 629663 },
        [WizardryClass.Mage] = new[] { 1100, 1896, 3268, 5634, 9713, 16746, 28872, 49779, 85825, 147974, 255127, 439874 },
        [WizardryClass.Ninja] = new[] { 1450, 2543, 4461, 7826, 13729, 24085, 42254, 74129, 130050, 228157, 400275, 702236 },
        [WizardryClass.Samurai] = new[] { 1200, 2105, 3677, 6477, 11363, 19935, 34973, 61356, 107642, 188845, 331307, 581240 },
        [WizardryClass.Thief] = new[] { 900, 1551, 2674, 4610, 7948, 13703, 23625, 40732, 70227, 121081, 208760, 359931 },
        [WizardryClass.Bishop] = new[] { 1200, 2105, 3677, 6477, 11363, 19935, 34973, 61356, 107642, 188845, 331307, 581240 }
    };

    // XP needed for every level from 13 onward.
    private static readonly Dictionary<WizardryClass, int> XpPerLevelBeyond12 = new()
    {
        [WizardryClass.Priest] = 304132,
        [WizardryClass.Fighter] = 289709,
        [WizardryClass.Lord] = 475008,
        [WizardryClass.Mage] = 318529,
        [WizardryClass.Ninja] = 529756,
        [WizardryClass.Samurai] = 428479,
        [WizardryClass.Thief] = 260639,
        [WizardryClass.Bishop] = 428479
    };

    /// <summary>XP the character must earn while at <paramref name="level"/> to reach the next level.</summary>
    public static int XpToNextLevel(WizardryClass cls, int level)
    {
        if (level < 1)
            level = 1;

        var table = XpToAdvance[cls];
        return level <= table.Length ? table[level - 1] : XpPerLevelBeyond12[cls];
    }

    /// <summary>Total XP at which a character of the class reaches <paramref name="level"/>.</summary>
    public static long TotalXpForLevel(WizardryClass cls, int level)
    {
        long total = 0;
        for (var l = 1; l < level; l++)
            total += XpToNextLevel(cls, l);

        return total;
    }

    public static int LevelForXp(WizardryClass cls, long xp)
    {
        var level = 1;
        while (xp >= TotalXpForLevel(cls, level + 1))
            level++;

        return level;
    }

    public static int HitDieSides(WizardryClass cls) => cls switch
    {
        WizardryClass.Fighter or WizardryClass.Lord => 10,
        WizardryClass.Priest or WizardryClass.Samurai => 8,
        WizardryClass.Thief or WizardryClass.Bishop or WizardryClass.Ninja => 6,
        _ => 4
    };

    /// <summary>Hit dice rolled when re-rolling max HP at the given level; samurai roll one extra.</summary>
    public static int HitDiceAtLevel(WizardryClass cls, int level) => cls == WizardryClass.Samurai ? level + 1 : level;

    /// <summary>Per-die hit point modifier from vitality.</summary>
    public static int VitalityHitPointModifier(int vitality) => vitality switch
    {
        <= 3 => -2,
        4 or 5 => -1,
        16 => 1,
        17 => 2,
        >= 18 => 3,
        _ => 0
    };

    /// <summary>Re-rolls the whole HP total for the level; the new max HP is the roll if higher than the current max, else current + 1.</summary>
    public static int RollLevelUpMaxHitPoints(WizardryClass cls, int level, int vitality, int currentMax, Random random)
    {
        var sides = HitDieSides(cls);
        var modifier = VitalityHitPointModifier(vitality);
        var total = 0;
        for (var i = 0; i < HitDiceAtLevel(cls, level); i++)
            total += Math.Max(1, random.Next(1, sides + 1) + modifier);

        return total > currentMax ? total : currentMax + 1;
    }

    /// <summary>Wizardry: parrying lowers the character's AC by 2 (10 percentage points fewer hits) for that round only.</summary>
    public const int ParryArmorClassBonus = 2;

    /// <summary>Wizardry: each round every conscious character has (IQ + Piety + Level)% to identify one monster group.</summary>
    public static int MonsterIdentifyChancePercent(Character c)
        => Math.Clamp(c.Abilities.Intelligence + c.Abilities.Wisdom + c.Level, 0, 100);

    /// <summary>Wizardry parties: Good and Evil cannot be in the same party; Neutral gets along with everyone.</summary>
    public static bool AlignmentsCanShareParty(WizardryAlignment a, WizardryAlignment b)
        => a == WizardryAlignment.Neutral || b == WizardryAlignment.Neutral || a == b;

    public static bool CanJoinParty(Character candidate, IEnumerable<Character> members)
    {
        if (candidate.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
            return true;

        var alignment = WizardryClassChange.AlignmentOf(candidate);
        return members.All(m => m.Ruleset != Adnd.Core.Config.Ruleset.Wizardry
            || AlignmentsCanShareParty(alignment, WizardryClassChange.AlignmentOf(m)));
    }

    /// <summary>A Wizardry Ninja critical hit chance after a successful hit: 2% per level, capped at 50%.</summary>
    public static int NinjaCriticalChancePercent(int ninjaLevel) => Math.Clamp(ninjaLevel * 2, 0, 50);

    /// <summary>Gold can never exceed 999,999,999,999 (or drop below 0) in Wizardry.</summary>
    public const long MaxGold = 999_999_999_999L;

    /// <summary>Longest text the original accepts in a typed entry (GETSTR).</summary>
    public const int MaxEnteredTextLength = 23;

    /// <summary>
    /// Original monster class used for the friendly-group roll: 0 fighter, 1 mage, 2 priest, 3 thief,
    /// 4 midget, 7 dragon. -1 means a class without its own value (default 50).
    /// RetroDungeon has no stored class, so it is derived from type, spells and name.
    /// </summary>
    public static int FriendlyMonsterClass(Adnd.Core.Monsters.Monster monster)
    {
        if (monster.Type == Adnd.Core.Monsters.MonsterType.Dragon)
            return 7;
        if (monster.Type != Adnd.Core.Monsters.MonsterType.Humanoid)
            return -1;

        bool HasAbility(string text) => monster.SpecialAbilities.Any(a => a.Name != null && a.Name.Contains(text, StringComparison.OrdinalIgnoreCase));
        var name = monster.Name ?? string.Empty;
        if (HasAbility("Mage spells"))
            return 1;
        if (HasAbility("Priest spells"))
            return 2;
        if (new[] { "Thief", "Ninja", "Rogue" }.Any(n => name.Contains(n, StringComparison.OrdinalIgnoreCase)))
            return 3;
        if (new[] { "Kobold", "Gnome", "Hobbit", "Dwarf", "Midget" }.Any(n => name.Contains(n, StringComparison.OrdinalIgnoreCase)))
            return 4;
        return 0;
    }

    /// <summary>Upper limit of the friendly roll for a monster class (the roll must be 50..limit).</summary>
    public static int FriendlyRollLimit(int monsterClass) => monsterClass switch
    {
        0 => 60,
        1 => 55,
        2 => 65,
        3 => 53,
        4 => 80,
        7 => 75,
        _ => 50
    };

    /// <summary>Original roll 0..99: the group is friendly when 50 &lt;= roll &lt;= limit of its class.</summary>
    public static bool IsFriendlyRoll(int roll0To99, int monsterClass)
        => roll0To99 >= 50 && roll0To99 <= FriendlyRollLimit(monsterClass);

    /// <summary>Original enemy group size limit: at most 4 + dungeon level, never above 9, never below 1.</summary>
    public static int CapEnemyGroupSize(int count, int? dungeonLevel)
    {
        var cap = dungeonLevel.HasValue ? Math.Min(9, 4 + Math.Max(0, dungeonLevel.Value)) : 9;
        return Math.Clamp(count, 1, cap);
    }

    /// <summary>
    /// Wizardry text entry: upper case only, characters from space to Z (digits, punctuation and capitals),
    /// at most <see cref="MaxEnteredTextLength"/> characters.
    /// </summary>
    public static string NormalizeEnteredText(string? text, int maxLength = MaxEnteredTextLength)
    {
        var kept = (text ?? string.Empty).ToUpperInvariant().Where(ch => ch >= 32 && ch <= 90);
        var result = new string(kept.ToArray());
        return result.Length > maxLength ? result[..maxLength] : result;
    }

    /// <summary>
    /// Original run chance (before the 0-99 roll): 38 - 3 x dungeon level, plus 20 - 5 x party size with fewer than 4
    /// members, plus 20 when the party is stronger than the enemy; always -1 (never succeeds) on level 10.
    /// </summary>
    public static int RunChance(int dungeonLevel, int partySize, bool partyStronger)
    {
        if (dungeonLevel >= 10)
            return -1;
        var chance = 38 - 3 * dungeonLevel;
        if (partySize < 4)
            chance += 20 - 5 * partySize;
        if (partyStronger)
            chance += 20;
        return chance;
    }

    /// <summary>The run fails when the 0-99 roll is above the run chance.</summary>
    public static bool RunSucceeds(int chance, int roll0To99) => roll0To99 <= chance;

    /// <summary>Agility modifier to a character's initiative roll.</summary>
    public static int AgilityInitiativeModifier(int agility) => agility switch
    {
        <= 3 => 3,
        4 or 5 => 2,
        6 or 7 => 1,
        15 => -1,
        16 => -2,
        17 => -3,
        >= 18 => -4,
        _ => 0,
    };

    /// <summary>Character initiative: 0-9 plus the agility modifier, kept within 1-10.</summary>
    public static int CharacterInitiative(int agility, int roll0To9, int bonus = 0) =>
        Math.Clamp(roll0To9 + AgilityInitiativeModifier(agility) - bonus, 1, 10);

    /// <summary>Monster initiative: 2-9.</summary>
    public static int MonsterInitiative(int roll0To7) => roll0To7 + 2;

    /// <summary>An unarmed Ninja (nothing equipped) gets level/3 off the initiative roll; lower acts earlier.</summary>
    public static int UnarmedNinjaInitiativeBonus(Character c) =>
        WizardryIdentification.IsNinja(c) && c.Equipment.Values.All(i => i == null) ? c.Level / 3 : 0;

    /// <summary>To-hit modifier (HPCALCMD): Priest, Fighter, Samurai, Lord and Ninja 2 + level DIV 3, others level DIV 5; Strength above 15 adds Strength - 15, below 6 subtracts 6 - Strength.</summary>
    public static int HitModifier(WizardryClass cls, int level, int strength)
    {
        var fighting = cls is WizardryClass.Priest or WizardryClass.Fighter or WizardryClass.Samurai or WizardryClass.Lord or WizardryClass.Ninja;
        var mod = fighting ? 2 + level / 3 : level / 5;
        if (strength > 15)
            mod += strength - 15;
        else if (strength < 6)
            mod -= 6 - strength;
        return mod;
    }

    /// <summary>Strength above 15 adds Strength - 15 to melee damage; low Strength never reduces it.</summary>
    public static int StrengthDamageBonus(int strength) => Math.Max(0, strength - 15);

    /// <summary>Unarmed damage is 2d2, or 2d8 for a Ninja.</summary>
    public static string UnarmedDamage(WizardryClass cls) => cls == WizardryClass.Ninja ? "2d8" : "2d2";

    /// <summary>An unarmed Ninja (nothing equipped) lowers his armour class by his level.</summary>
    public static int UnarmedNinjaArmorClassBonus(Character c) =>
        WizardryIdentification.IsNinja(c) && c.Equipment.Values.All(i => i == null) ? c.Level : 0;

    /// <summary>Monster mage spell by (possibly lowered) spell level; "strong" is the 2/3 variant. Dilto has no effect on a party, so Halito stands in.</summary>
    public static string MonsterMageSpell(int level, bool strong) => level switch
    {
        1 => strong ? "Katino" : "Halito",
        2 => "Halito",
        3 => strong ? "Molito" : "Mahalito",
        4 => strong ? "Dalto" : "Lahalito",
        5 => strong ? "Lahalito" : "Madalto",
        6 => "Madalto",
        _ => "Tiltowait",
    };

    /// <summary>Monster priest spell by (possibly lowered) spell level; "strong" is the 2/3 variant.</summary>
    public static string MonsterPriestSpell(int level, bool strong) => level switch
    {
        1 => "Badios",
        2 => "Montino",
        3 => strong ? "Badios" : "Badial",
        4 => "Badial",
        5 => strong ? "Badialma" : "Badi",
        6 => strong ? "Lorto" : "Mabadi",
        _ => "Mabadi",
    };

    /// <summary>The spell level drops by one while above 1 and a 0-99 roll is above 70.</summary>
    public static int LowerMonsterSpellLevel(int level, Func<int> roll0To99)
    {
        while (level > 1 && roll0To99() > 70)
            level--;
        return level;
    }

    /// <summary>A monster group has a 75% chance (0-99 roll below 75) to cast a spell type it knows.</summary>
    public static bool MonsterCastsSpell(int roll0To99) => roll0To99 < 75;

    /// <summary>Monster kinds an equipped Wizardry item is strong against (the original's WEPVSTY2 flags).</summary>
    private static readonly Dictionary<string, string[]> StrongAgainstKinds = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Dragon Slayer"] = ["dragon"],
        ["Were Slayer"] = ["were"],
        ["Mage Masher"] = ["mage"],
        ["Mace of Poison"] = ["insect"],
        ["Garb of Lords"] = ["were", "undead", "demon"],
    };

    private static readonly string[] InsectNames = ["Ant", "Beetle", "Spider", "Wasp", "Bee", "Fly", "Insect", "Scorpion", "Centipede", "Mantis", "Wyvern Fly"];

    /// <summary>Kinds a monster belongs to for the "strong against" check, derived from type, spells and name.</summary>
    public static HashSet<string> MonsterKinds(Adnd.Core.Monsters.Monster monster)
    {
        var kinds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var name = monster.Name ?? string.Empty;
        if (monster.Type == Adnd.Core.Monsters.MonsterType.Dragon)
            kinds.Add("dragon");
        if (monster.Type == Adnd.Core.Monsters.MonsterType.Undead)
            kinds.Add("undead");
        if (monster.Type is Adnd.Core.Monsters.MonsterType.Demon or Adnd.Core.Monsters.MonsterType.Devil)
            kinds.Add("demon");
        if (name.Contains("were", StringComparison.OrdinalIgnoreCase) || name.Contains("lycan", StringComparison.OrdinalIgnoreCase))
            kinds.Add("were");
        if (monster.SpecialAbilities.Any(a => a.Name != null && a.Name.Contains("Mage spells", StringComparison.OrdinalIgnoreCase)))
            kinds.Add("mage");
        if (InsectNames.Any(n => System.Text.RegularExpressions.Regex.IsMatch(name, $@"\b{n}", System.Text.RegularExpressions.RegexOptions.IgnoreCase)))
            kinds.Add("insect");
        return kinds;
    }

    /// <summary>The name of an equipped item that is strong against the monster, or null (CANATTCK).</summary>
    public static string? StrongItemAgainst(Character c, Adnd.Core.Monsters.Monster monster)
    {
        var kinds = MonsterKinds(monster);
        if (kinds.Count == 0)
            return null;

        foreach (var item in c.Equipment.Values)
        {
            if (item?.Name != null && StrongAgainstKinds.TryGetValue(item.Name, out var strong) && strong.Any(kinds.Contains))
                return item.Name;
        }

        return null;
    }

    /// <summary>Against an equipped item with the "protection vs mythical" trait (WEPVSTY3[6], Garb of Lords) a monster's spell, breath or call for help fails.</summary>
    public static bool ProtectsAgainstMonsterSpecials(Character c) =>
        c.Equipment.Values.Any(i => i?.Name != null && i.Name.Equals("Garb of Lords", StringComparison.OrdinalIgnoreCase));

    /// <summary>Against a character with an item strong against its class, a monster acts only on a 0-99 roll below 50.</summary>
    public static bool MonsterMayActAgainstStrongItem(int roll0To99) => roll0To99 < 50;

    /// <summary>Melee victim: a random living member's position taken mod 3, so only the front three are hit.</summary>
    public static int EnemyMeleeVictimIndex(int randomLivingIndex) => randomLivingIndex % 3;

    /// <summary>A monster (0-based position among the living in its group) melees if position &lt;= 4 - group number (1-4).</summary>
    public static bool MonsterInMeleeRange(int positionInGroup, int groupNumber) => positionInGroup <= 4 - groupNumber;

    /// <summary>Otherwise a 0-99 roll of at least 60 - 10 x group number still lets it attack.</summary>
    public static bool MonsterMeleeRollAllows(int groupNumber, int roll0To99) => roll0To99 >= 60 - 10 * groupNumber;

    /// <summary>Per-round chance (max 50%) that an Asleep (20x), Paralyzed (7x) or Afraid (10x) monster of the given level returns to normal.</summary>
    public static int MonsterStatusRecoveryChance(string status, int monsterLevel)
    {
        var factor = status switch { "Asleep" => 20, "Paralyzed" => 7, "Feared" => 10, _ => 0 };
        return Math.Min(50, factor * Math.Max(0, monsterLevel));
    }

    public static bool MonsterStatusRecovers(int chancePercent, int roll0To99) => roll0To99 <= chancePercent;

    // ISISNOT (COMBAT4): status spells are resisted when a 0-99 roll is below the chance.
    public static bool StatusSpellResisted(int chancePercent, int roll0To99) => roll0To99 < chancePercent;

    /// <summary>Hold: party 50 + 10 x level, monster 50 + 5 x level.</summary>
    public static int HoldResistChance(bool targetIsParty, int level) => targetIsParty ? 50 + 10 * level : 50 + 5 * level;

    /// <summary>Silence: party 100 - 5 x spell luck skill, monster 10 x level.</summary>
    public static int SilenceResistChance(bool targetIsParty, int level, int spellLuckSkill)
        => targetIsParty ? 100 - 5 * spellLuckSkill : 10 * level;

    /// <summary>Sleep: 20 x level.</summary>
    public static int SleepResistChance(int level) => 20 * level;

    /// <summary>Slain: Lakanito 6 x level, Badi 10 x level.</summary>
    public static int SlainResistChance(string spellName, int level) => (string.Equals(spellName, "Lakanito", StringComparison.OrdinalIgnoreCase) ? 6 : 10) * level;

    /// <summary>RetroDungeon has no luck skills; the d20 spell save target is turned into the equivalent skill (0-20).</summary>
    public static int SpellLuckSkillFromSaveTarget(int d20SaveTarget) => Math.Clamp(21 - d20SaveTarget, 0, 20);

    /// <summary>
    /// Malor cast in combat: random coordinates on the 20x20 floor, then the party rises one floor with 30% chance,
    /// again with 30% and so on, then the same again with 10% (each roll is 0-99; "below the chance" continues).
    /// </summary>
    public static (int X, int Y, int LevelsUp) CombatMalorDestination(Func<int> roll0To99, int mazeSize = 20)
    {
        var x = roll0To99() % mazeSize;
        var y = roll0To99() % mazeSize;
        var up = 0;
        while (roll0To99() < 30)
            up++;
        while (roll0To99() < 10)
            up++;
        return (x, y, up);
    }

    /// <summary>Per-round chance (max 50%) that an Asleep (10x) or Afraid (5x) character of the given level returns to normal.</summary>
    public static int PartyStatusRecoveryChance(string status, int characterLevel)
    {
        var factor = status switch { "Asleep" => 10, "Afraid" => 5, _ => 0 };
        return Math.Min(50, factor * Math.Max(0, characterLevel));
    }

    /// <summary>Original player hit formula: the harder to reach, the further back the monster group (1-4); 3 x group - 6.</summary>
    public static int PlayerHitGroupModifier(int groupNumber) => 3 * Math.Max(1, groupNumber) - 6;

    /// <summary>The d20 number needed to hit after the group modifier; always between 2 and 20 (a 5% to 95% chance).</summary>
    public static int PlayerHitNeeded(int neededBeforeGroup, int groupNumber) => Math.Clamp(neededBeforeGroup + PlayerHitGroupModifier(groupNumber), 2, 20);

    /// <summary>A monster with a breath attack breathes with a 60% chance (0-99 roll below 60) per turn.</summary>
    public static bool MonsterBreathes(int roll0To99) => roll0To99 < 60;

    /// <summary>A group with the Help ability may call for help only with fewer than 5 alive.</summary>
    public static bool MonsterMayCallHelp(int aliveInGroup) => aliveInGroup < 5;

    /// <summary>The call for help succeeds with a 75% chance (0-99 roll below 75).</summary>
    public static bool MonsterCallsHelp(int roll0To99) => roll0To99 < 75;

    /// <summary>A call for help is heard when a 0-199 roll is at most 10 x the monster level.</summary>
    public static bool HelpIsHeard(int monsterLevel, int roll0To199) => roll0To199 <= 10 * Math.Max(0, monsterLevel);

    public const int MaxMonstersPerGroup = 9;

    /// <summary>Dispell Undead chance in percent: 50 + 5 x character level - 10 x monster level; Lord -40, Bishop -20.</summary>
    public static int DispellChancePercent(int charLevel, int monsterLevel, bool isLord, bool isBishop) =>
        Math.Clamp(50 + 5 * charLevel - 10 * monsterLevel - (isLord ? 40 : 0) - (isBishop ? 20 : 0), 0, 100);

    /// <summary>After a cast the group loses one spell level with chance 1/(alive monsters + 2).</summary>
    public static bool MonsterLosesSpellSlot(int aliveInGroup, int roll0Based) => roll0Based % (aliveInGroup + 2) == 0;

    /// <summary>A monster avoids the Ninja critical when (monster level + 10) is at least a 0..34 roll.</summary>
    public static bool MonsterAvoidsNinjaCritical(int monsterLevel, int roll0To34) => monsterLevel + 10 >= roll0To34;

    /// <summary>Wizardry inn rooms (name, fee per week in gp, hit points healed per week).</summary>
    public static readonly (string Name, int FeePerWeek, int HitPointsPerWeek)[] InnRooms =
    [
        ("THE STABLES", 0, 0),
        ("BARRACKS", 10, 1),
        ("DOUBLE OCCUPANCY", 50, 3),
        ("PRIVATE ROOM", 200, 7),
        ("THE ROYAL SUITE", 500, 10)
    ];

    /// <summary>
    /// Wizardry party wipe (cemetery): gold is halved, every non-cursed item breaks when d21-1 exceeds Luck, and the body
    /// is lost for good when d50-1 is below the dungeon level. Returns true when the body is lost.
    /// </summary>
    public static bool ApplyPartyDeathPenalty(Character c, int dungeonLevel, Func<int, int> rollDie, out int itemsBroken)
    {
        c.GoldPieces /= 2;

        var luck = c.Abilities.Charisma;
        var broken = c.Inventory.Where(i => !i.IsCursed && rollDie(21) - 1 > luck).ToList();
        foreach (var item in broken)
        {
            c.Inventory.Remove(item);
            foreach (var slot in c.Equipment.Where(e => ReferenceEquals(e.Value, item)).Select(e => e.Key).ToList())
                c.Equipment[slot] = null;
        }
        itemsBroken = broken.Count;

        return rollDie(50) - 1 < dungeonLevel;
    }

    /// <summary>Wizardry: chance (percent) that a spell-casting item breaks after being used (Porfic ring 5, Manifo ring 10, Mahalito rod 10, Makanito ring 5).</summary>
    public static int ItemBreakChancePercent(string? itemName) => itemName switch
    {
        "Ring of Shielding" => 5,
        "Ring of Rigidity" => 10,
        "Rod of Flame" => 10,
        "Ring of Suffocation" => 5,
        _ => 0
    };

    /// <summary>Rolls the breakage chance after a successful use. A broken item is removed from the character. Returns true when it broke.</summary>
    public static bool TryBreakItemAfterUse(Character user, Adnd.Core.Items.Item item, Func<int, int> rollDie)
    {
        if (user.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
            return false;

        var chance = ItemBreakChancePercent(item.Name);
        if (chance <= 0 || rollDie(100) > chance)
            return false;

        user.Inventory.Remove(item);
        foreach (var slot in user.Equipment.Where(e => ReferenceEquals(e.Value, item)).Select(e => e.Key).ToList())
            user.Equipment[slot] = null;
        return true;
    }

    /// <summary>Bonus points to distribute at creation: 95% 5-9, 4.75% 15-19, 0.25% 25-29.</summary>
    public static int RollBonusPoints(Random random)
    {
        var tier = random.Next(10000);
        var bonus = tier < 9500 ? 0 : tier < 9975 ? 10 : 20;
        return random.Next(5, 10) + bonus;
    }

    /// <summary>Temple fee per character level: Paralyzed 100, Stoned 200, Dead 250, Ashes 500 (no doubling for ashes).</summary>
    public static int TempleCost(CharacterStatus status, int level)
    {
        var perLevel = status switch
        {
            CharacterStatus.Paralyzed => 100,
            CharacterStatus.Petrified => 200,
            CharacterStatus.Dead => 250,
            CharacterStatus.Ashes => 500,
            _ => 0
        };
        return perLevel * Math.Max(1, level);
    }

    /// <summary>The Wizardry temple never heals hit points (only status ailments and the dead); AD&D's does.</summary>
    public static bool TempleHealsHitPoints(Character c) => c.Ruleset != Adnd.Core.Config.Ruleset.Wizardry;

    /// <summary>The Wizardry temple only treats Paralyzed, Stoned, Dead and Ashes, never poison, disease or feeblemind.</summary>
    public static bool TempleTreatsExtraAilments(Character c) => c.Ruleset != Adnd.Core.Config.Ruleset.Wizardry;

    /// <summary>Di raise chance in percent: 4 x Vitality, at most 100.</summary>
    public static int DiRaiseChancePercent(int vitality) => Math.Min(100, 4 * vitality);

    /// <summary>Wizardry temple raise: Dead needs 50 + 3 x Vitality, Ashes 40 + 3 x Vitality (percent).</summary>
    public static int TempleRaiseChancePercent(int vitality, bool fromAshes) => (fromAshes ? 40 : 50) + 3 * vitality;

    /// <summary>The original fails when RANDOM MOD 100 is above the chance, so a roll of 0-99 at or below it succeeds.</summary>
    public static bool TempleRaiseSucceeds(int chancePercent, int roll0To99) => roll0To99 <= chancePercent;

    /// <summary>Every Wizardry temple treatment ages the character by RANDOM MOD 52 + 1 weeks.</summary>
    public static int TempleAgingWeeks(int roll0To51) => roll0To51 + 1;

    public const int DaysPerWeek = 7;

    public static int RollStartingGold(Random random) => random.Next(1, StartingGoldDie + 1) + StartingGoldBase;
}
