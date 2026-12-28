using System.Text.RegularExpressions;
using Adnd.Core.Dices;

namespace Adnd.Core.Adventures;

/// <summary>A count written as "3", "2d6", "d4+1" or "3d6-2".</summary>
public sealed partial record DiceExpression(int Count, int Sides, int Modifier)
{
    [GeneratedRegex(@"^\s*(?:(?<count>\d{1,3})?[dD](?<sides>\d{1,4})(?<mod>[+-]\d{1,4})?|(?<flat>\d{1,4}))\s*$")]
    private static partial Regex Pattern();

    public static bool TryParse(string? text, out DiceExpression? expression)
    {
        expression = null;
        var match = Pattern().Match(text ?? string.Empty);
        if (!match.Success)
            return false;

        if (match.Groups["flat"].Success)
        {
            expression = new DiceExpression(0, 0, int.Parse(match.Groups["flat"].Value));
            return true;
        }

        var count = match.Groups["count"].Success ? int.Parse(match.Groups["count"].Value) : 1;
        var sides = int.Parse(match.Groups["sides"].Value);
        if (count < 1 || sides < 1)
            return false;

        var modifier = match.Groups["mod"].Success ? int.Parse(match.Groups["mod"].Value) : 0;
        expression = new DiceExpression(count, sides, modifier);
        return true;
    }

    public int Roll(IDice dice)
        => Math.Max(0, (Count == 0 ? 0 : dice.RollMany(Sides, Count)) + Modifier);
}
