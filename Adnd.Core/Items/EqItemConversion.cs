using Adnd.Core.Characters;

namespace Adnd.Core.Items;

/// <summary>The unconverted EverQuest stat block of an item plus the factors used for the conversion. The EQ JSON files are never modified, so reverting means loading them again.</summary>
public record EqItemOriginalStats(string Slot, string Skill, int Delay, int Damage, int ArmorClass, double Weight, int ValueCopper,
    double DamageFactor, double WeightFactor, double ACFactor);

/// <summary>A named EverQuest item a monster can drop, with its chance in percent.</summary>
public record EqDrop(string Item, double Chance);

/// <summary>An EverQuest loot table: it is rolled Rolls times; each roll hits with Chance percent and then picks one entry by its Weight percent (weights under 100 leave room for no item).</summary>
public record EqDropTable(string Name, double Chance, int Rolls, IReadOnlyList<EqDrop> Items);

/// <summary>An inclusive coin range an EverQuest monster drops, one value rolled per kill.</summary>
public record EqCoinRange(int Min, int Max);

/// <summary>The coins an EverQuest monster can drop (EQ and AD&amp;D coins map one to one).</summary>
public record EqCoins(EqCoinRange Platinum, EqCoinRange Gold, EqCoinRange Silver, EqCoinRange Copper);

/// <summary>Converts EverQuest item statistics to AD&D using the EqItemDamageFactor, EqItemWeightFactor and EqItemACFactor settings.</summary>
public static class EqItemConversion
{
    /// <summary>Number of d8 = DMG / Atk Delay x factor, so with factor 7 the Rusty Long Sword (5/35) is 1d8 and a 2/7 ratio is 2d8.</summary>
    public static int DamageDice(int dmg, int delay, double factor)
    {
        if (dmg <= 0 || delay <= 0)
            return 0;
        return Math.Max(1, (int)Math.Round((double)dmg / delay * factor, MidpointRounding.AwayFromZero));
    }

    public static string Damage(int dmg, int delay, double factor, int sides = 8)
    {
        var dice = DamageDice(dmg, delay, factor);
        return dice == 0 ? "" : $"{dice}d{sides}";
    }

    /// <summary>The weapon speed factor follows the same scale as the damage: delay / factor (35 / 7 = 5, like a long sword).</summary>
    public static int SpeedFactor(int delay, double factor)
        => delay <= 0 ? 0 : Math.Max(1, (int)Math.Round(delay / Math.Max(0.0001, factor), MidpointRounding.AwayFromZero));

    /// <summary>AD&D weight (tenths of a pound) = EQ WT x factor, so 7.5 becomes 60 with factor 8.</summary>
    public static int Weight(double wt, double factor)
        => wt <= 0 ? 0 : Math.Max(1, (int)Math.Round(wt * factor, MidpointRounding.AwayFromZero));

    public static int ArmorBonus(int armorClass, double factor)
        => armorClass <= 0 ? 0 : (int)Math.Round(armorClass / Math.Max(0.0001, factor), MidpointRounding.AwayFromZero);

    /// <summary>EQ gold = 100 copper, so one AD&D gold piece is worth 100 EQ copper.</summary>
    public static int CostGold(int valueCopper) => valueCopper <= 0 ? 0 : Math.Max(1, (int)Math.Round(valueCopper / 100.0, MidpointRounding.AwayFromZero));

    /// <summary>Maps the EQ class abbreviations (WAR PAL ...) to AD&D classes. Classes without a counterpart (SHD, BER) are left out.</summary>
    public static List<CharacterClass> Classes(IEnumerable<string> eqClasses)
    {
        var result = new HashSet<CharacterClass>();
        foreach (var c in eqClasses)
        {
            switch (c.Trim().ToUpperInvariant())
            {
                case "ALL": return Enum.GetValues<CharacterClass>().ToList();
                case "WAR": result.Add(CharacterClass.Fighter); break;
                case "PAL": result.Add(CharacterClass.Paladin); break;
                case "RNG": result.Add(CharacterClass.Ranger); break;
                case "CLR": result.Add(CharacterClass.Cleric); break;
                case "DRU": result.Add(CharacterClass.Druid); break;
                case "MNK": result.Add(CharacterClass.Monk); break;
                case "BRD": result.Add(CharacterClass.Bard); break;
                case "ROG": result.Add(CharacterClass.Thief); result.Add(CharacterClass.Assassin); break;
                case "SHM": result.Add(CharacterClass.Cleric); break;
                case "BST": result.Add(CharacterClass.Ranger); break;
                case "NEC": case "WIZ": case "MAG": result.Add(CharacterClass.MagicUser); break;
                case "ENC": result.Add(CharacterClass.Illusionist); break;
            }
        }
        return result.ToList();
    }
}
