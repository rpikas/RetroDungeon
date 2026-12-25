namespace Adnd.Core.Monsters;

/// <summary>The unconverted EverQuest stat block of a monster plus the factors used for the conversion. The EQ JSON files are never modified by the conversion, so reverting means loading these (or the JSON) again.</summary>
public record EqOriginalStats(int LevelMin, int LevelMax, int ArmorClass, int HitPointsMin, int HitPointsMax,
    IReadOnlyList<(string Name, int DamageMin, int DamageMax)> Attacks, double LevelFactor, double ACFactor, double DamageFactor)
{
    public Uri? WikiUrl { get; init; }
}

/// <summary>Converts EverQuest monster statistics to AD&D using the EqLevelFactor, EqACFactor and EqDamageFactor settings.</summary>
public static class EqConversion
{
    /// <summary>Hit dice = level x factor. The fraction becomes extra hit points (half a d8, 4.5 per die).</summary>
    public static (int HitDice, int ExtraHitPoints) HitDice(double level, double levelFactor)
    {
        var dice = Math.Max(0.0, level * levelFactor);
        var whole = (int)Math.Floor(dice);
        var extra = (int)Math.Round((dice - whole) * 4.5);
        if (whole == 0)
            return (1, Math.Max(0, extra - 4));
        return (whole, extra);
    }

    /// <summary>AD&D armor class = 10 - EQ AC / factor, i.e. every "factor" EQ armor points are worth one AD&D armor class step.</summary>
    public static int ArmorClass(double eqArmorClass, double acFactor)
        => (int)Math.Round(10 - eqArmorClass / Math.Max(0.0001, acFactor), MidpointRounding.AwayFromZero);

    /// <summary>Scales an EQ damage range and returns it as AD&D dice, for example 1-20 at 0.3 becomes "1d6".</summary>
    public static string Damage(int eqMin, int eqMax, double damageFactor)
    {
        var min = Math.Max(1, (int)Math.Round(eqMin * damageFactor, MidpointRounding.AwayFromZero));
        var max = Math.Max(min, (int)Math.Round(eqMax * damageFactor, MidpointRounding.AwayFromZero));
        var sides = max - min + 1;
        var bonus = min - 1;
        if (sides == 1)
            return min.ToString();
        return bonus == 0 ? $"1d{sides}" : $"1d{sides}+{bonus}";
    }
}
