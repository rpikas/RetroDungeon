using System;

namespace Adnd.Core.Characters;

/// <summary>Builds fantasy-sounding character names (at most 15 characters) from race flavoured syllables.</summary>
public static class FantasyNameGenerator
{
    private static readonly Random Rng = new();

    private record Parts(string[] Start, string[] Middle, string[] MaleEnd, string[] FemaleEnd);

    private static readonly Parts Human = new(
        new[] { "Al", "Bran", "Cael", "Dor", "Edr", "Gar", "Hal", "Ior", "Kael", "Lor", "Mar", "Ner", "Os", "Rod", "Sev", "Tar", "Ulf", "Wyn" },
        new[] { "a", "e", "i", "o", "an", "en", "ar", "or", "ad", "ric" },
        new[] { "dric", "mund", "gar", "wen", "thor", "ian", "ben", "las", "dan", "win" },
        new[] { "wyn", "ella", "ia", "ara", "ina", "lyn", "eth", "wen", "ora", "isa" });

    private static readonly Parts Elf = new(
        new[] { "Ael", "Cal", "Elen", "Fae", "Gal", "Ilia", "Lae", "Mir", "Nym", "Syl", "Thal", "Vae", "Eri", "Aran" },
        new[] { "a", "e", "i", "ia", "ae", "ith", "il", "an", "ia" },
        new[] { "dil", "rion", "thas", "wen", "lor", "mir", "doril", "ith", "ar" },
        new[] { "wen", "lia", "riel", "thea", "nara", "iel", "ysse", "ael", "wyn" });

    private static readonly Parts Dwarf = new(
        new[] { "Bor", "Dur", "Grim", "Thor", "Bal", "Dain", "Kaz", "Mor", "Nor", "Rurik", "Thrain", "Gim", "Bruen", "Dwal" },
        new[] { "i", "a", "o", "in", "ar", "ur", "grim", "dun" },
        new[] { "in", "li", "ek", "dar", "grim", "bek", "rik", "din", "or" },
        new[] { "ga", "da", "hild", "ra", "ni", "tha", "ild", "run", "dis" });

    private static readonly Parts Small = new(
        new[] { "Bil", "Pip", "Fro", "Mer", "Sam", "Tob", "Rosa", "Lob", "Wil", "Ned", "Fiz", "Nim", "Gim", "Tink" },
        new[] { "o", "i", "a", "e", "ob", "il", "wick", "do" },
        new[] { "bo", "ry", "do", "mus", "by", "ric", "bin", "ble", "go" },
        new[] { "la", "ie", "ra", "bell", "wyn", "ly", "elle", "ina", "dy" });

    private static readonly Parts Orc = new(
        new[] { "Gru", "Mog", "Ug", "Thok", "Zug", "Kra", "Dro", "Ghaz", "Bol", "Ruk", "Skar", "Gor", "Naz", "Urz" },
        new[] { "a", "u", "o", "ak", "ug", "gor", "ul" },
        new[] { "k", "gash", "nak", "dar", "mok", "thar", "zog", "rok", "bash" },
        new[] { "ka", "gra", "sha", "za", "ga", "ra", "ush", "tha", "rga" });

    public static string Generate(Race race, Gender gender)
    {
        var parts = race switch
        {
            Race.Elf or Race.HalfElf => Elf,
            Race.Dwarf => Dwarf,
            Race.Halfling or Race.Gnome => Small,
            Race.HalfOrc => Orc,
            _ => Human
        };
        var ends = gender == Gender.Female ? parts.FemaleEnd : parts.MaleEnd;

        for (var attempt = 0; attempt < 20; attempt++)
        {
            var name = Pick(parts.Start);
            if (Rng.Next(3) == 0)
                name += Pick(parts.Middle);
            name += Pick(ends);
            name = Tidy(name);
            if (name.Length is >= 4 and <= 15)
                return name;
        }

        return "Aldric";
    }

    private static string Pick(string[] list) => list[Rng.Next(list.Length)];

    // Avoid doubled-up vowels or triple letters where syllables meet.
    private static string Tidy(string n)
    {
        var sb = new System.Text.StringBuilder();
        foreach (var ch in n.ToLowerInvariant())
        {
            var len = sb.Length;
            if (len >= 2 && sb[len - 1] == ch && sb[len - 2] == ch)
                continue;
            if (len >= 1 && sb[len - 1] == ch && "aeiou".IndexOf(ch) >= 0)
                continue;
            sb.Append(ch);
        }

        return char.ToUpperInvariant(sb[0]) + sb.ToString(1, sb.Length - 1);
    }
}
