namespace Adnd.Core.Characters;

/// <summary>How a character looks in Eldoria. Purely cosmetic; null on a character means "pick for me".</summary>
public class CharacterAppearance
{
    public string FaceShape { get; set; } = "Average";
    public string HairStyle { get; set; } = "";
    public string HairColor { get; set; } = "";
    public string EyeColor { get; set; } = "Brown";
    public string SkinTone { get; set; } = "Natural";
    public string Beard { get; set; } = "None";
    public string Tattoo { get; set; } = "None";

    /// <summary>The air about the character: Holy, Evil, Sneaky, Smart or Plain.</summary>
    public string Demeanor { get; set; } = "Plain";

    /// <summary>"Auto" keeps the class colour; otherwise a name from <see cref="AppearanceOptions.Palette"/>.</summary>
    public string ClothColor { get; set; } = "Auto";
    public string ArmorColor { get; set; } = "Auto";

    /// <summary>"Auto" keeps the class hat; otherwise one of <see cref="AppearanceOptions.Hats"/>.</summary>
    public string Hat { get; set; } = "Auto";
    public string HatColor { get; set; } = "Auto";
    public List<string> Piercings { get; set; } = new();

    /// <summary>-3..+3 steps of about 3% height.</summary>
    public int HeightStep { get; set; }

    /// <summary>-3..+3 steps of about 5% weight.</summary>
    public int WeightStep { get; set; }
}

/// <summary>What can be chosen for a given race, class and gender, plus the body that STR/CON and the sliders give.</summary>
public static class AppearanceOptions
{
    public static readonly string[] FaceShapes = { "Average", "Narrow", "Broad", "Round", "Angular" };
    public static readonly string[] EyeColors = { "Brown", "Blue", "Green", "Grey", "Hazel", "Amber", "Violet" };
    public static readonly string[] SkinTones = { "Pale", "Light", "Natural", "Tanned", "Dark" };
    public static readonly string[] Palette = { "Auto", "Red", "Crimson", "Orange", "Gold", "Green", "Forest", "Teal", "Blue", "Navy", "Purple", "Pink", "Brown", "White", "Grey", "Black" };
    public static readonly string[] Hats = { "Auto", "None", "Cap", "Wide-brim", "Feather", "Wizard", "Hood", "Turban", "Beret", "Circlet" };

    /// <summary>The demeanor a class naturally projects (Plain when it has none).</summary>
    public static string ClassDemeanor(IEnumerable<CharacterClass> classes)
    {
        var cls = classes.ToHashSet();
        if (cls.Contains(CharacterClass.Paladin) || cls.Contains(CharacterClass.Cleric)) return "Holy";
        if (cls.Contains(CharacterClass.Assassin)) return "Evil";
        if (cls.Contains(CharacterClass.Thief)) return "Sneaky";
        if (cls.Contains(CharacterClass.MagicUser) || cls.Contains(CharacterClass.Illusionist)) return "Smart";
        return "Plain";
    }

    public static IReadOnlyList<string> Demeanors(IEnumerable<CharacterClass> classes)
    {
        var d = ClassDemeanor(classes);
        return d == "Plain" ? new[] { "Plain" } : new[] { d, "Plain" };
    }

    /// <summary>Face shapes that suit the demeanor first; any shape stays selectable.</summary>
    private static string[] FacesFor(string demeanor) => demeanor switch
    {
        "Holy" => new[] { "Average", "Round", "Broad" },
        "Evil" => new[] { "Angular", "Narrow" },
        "Sneaky" => new[] { "Narrow", "Angular" },
        "Smart" => new[] { "Average", "Narrow", "Angular" },
        _ => FaceShapes
    };

    public static IReadOnlyList<string> HairColors(Race race) => race switch
    {
        Race.HalfOrc => new[] { "Black", "Dark brown", "Brown", "Grey" },
        Race.Elf => new[] { "Black", "Brown", "Blond", "Silver", "White", "Auburn" },
        Race.Dwarf or Race.Gnome => new[] { "Black", "Dark brown", "Brown", "Auburn", "Red", "Blond", "Grey", "White" },
        _ => new[] { "Black", "Dark brown", "Brown", "Auburn", "Red", "Blond", "Grey", "White" }
    };

    public static IReadOnlyList<string> EyeColorsFor(Race race) => race switch
    {
        Race.Elf => EyeColors,
        Race.HalfElf => EyeColors.Where(e => e != "Violet").ToList(),
        Race.HalfOrc => new[] { "Brown", "Amber", "Grey" },
        _ => EyeColors.Where(e => e != "Violet" && e != "Amber").ToList()
    };

    public static IReadOnlyList<string> HairStyles(Race race, Gender gender, IEnumerable<CharacterClass> classes)
    {
        var cls = classes.ToHashSet();
        var list = gender == Gender.Female
            ? new List<string> { "Long", "Braided", "Ponytail", "Bun", "Short", "Pixie", "Curly" }
            : new List<string> { "Short", "Cropped", "Long", "Ponytail", "Curly", "Swept", "Bald" };

        if (race == Race.HalfOrc)
            list.Add("Mohawk");
        if (cls.Contains(CharacterClass.Monk))
        {
            list.Add("Shaved");
            list.Add("Topknot");
        }
        if (cls.Contains(CharacterClass.Ranger) || cls.Contains(CharacterClass.Druid))
            list.Add("Wild");
        if (race == Race.Elf || race == Race.HalfElf)
            list.Remove("Mohawk");
        return list;
    }

    public static IReadOnlyList<string> Beards(Race race, Gender gender)
    {
        if (gender == Gender.Female)
            return new[] { "None" };

        return race switch
        {
            Race.Elf => new[] { "None", "Stubble" },
            Race.Halfling => new[] { "None", "Sideburns", "Stubble", "Moustache" },
            Race.Dwarf => new[] { "Braided", "Forked", "Long", "Full", "Short", "Goatee", "Moustache", "None" },
            Race.Gnome => new[] { "Full", "Long", "Goatee", "Short", "Moustache", "Braided", "None" },
            Race.HalfOrc => new[] { "None", "Stubble", "Goatee", "Moustache", "Full" },
            _ => new[] { "None", "Stubble", "Moustache", "Goatee", "Short", "Full", "Long", "Sideburns" }
        };
    }

    public static string DefaultBeard(Race race, Gender gender) =>
        gender == Gender.Male && (race == Race.Dwarf || race == Race.Gnome) ? "Braided" : "None";

    public static IReadOnlyList<string> Tattoos(Race race, IEnumerable<CharacterClass> classes)
    {
        var cls = classes.ToHashSet();
        var list = new List<string> { "None", "Tribal stripes", "Cheek spiral", "Brow rune", "Neck vine", "War paint" };
        if (cls.Contains(CharacterClass.MagicUser) || cls.Contains(CharacterClass.Illusionist))
            list.Add("Arcane rune");
        if (cls.Contains(CharacterClass.Cleric) || cls.Contains(CharacterClass.Paladin))
            list.Add("Holy sign");
        if (cls.Contains(CharacterClass.Monk))
            list.Add("Forehead mark");
        if (cls.Contains(CharacterClass.Druid) || cls.Contains(CharacterClass.Ranger))
            list.Add("Woad leaves");
        if (cls.Contains(CharacterClass.Assassin))
        {
            list.Add("Skull mark");
            list.Add("Scar");
        }
        if (cls.Contains(CharacterClass.Thief))
        {
            list.Add("Mask paint");
            list.Add("Scar");
        }
        return list;
    }

    public static IReadOnlyList<string> Piercings(Race race)
    {
        var list = new List<string> { "Ear stud", "Ear hoop", "Eyebrow ring", "Nose ring", "Lip ring" };
        if (race == Race.Elf || race == Race.HalfElf)
            list.Add("Ear cuff");
        if (race == Race.HalfOrc)
            list.Add("Tusk ring");
        return list;
    }

    /// <summary>Make a legal appearance for a character without one, or fix one whose choices no longer apply.</summary>
    public static CharacterAppearance Normalize(Character c, CharacterAppearance? a = null)
    {
        a ??= new CharacterAppearance();
        if (!Palette.Contains(a.ClothColor)) a.ClothColor = "Auto";
        if (!Palette.Contains(a.ArmorColor)) a.ArmorColor = "Auto";
        if (!Palette.Contains(a.HatColor)) a.HatColor = "Auto";
        if (!Hats.Contains(a.Hat)) a.Hat = "Auto";
        if (!Demeanors(c.Classes).Contains(a.Demeanor)) a.Demeanor = ClassDemeanor(c.Classes);
        var hair = HairStyles(c.Race, c.Gender, c.Classes);
        if (!hair.Contains(a.HairStyle)) a.HairStyle = hair[0];
        var colors = HairColors(c.Race);
        if (!colors.Contains(a.HairColor)) a.HairColor = colors[0];
        var eyes = EyeColorsFor(c.Race);
        if (!eyes.Contains(a.EyeColor)) a.EyeColor = eyes[0];
        var beards = Beards(c.Race, c.Gender);
        if (!beards.Contains(a.Beard)) a.Beard = DefaultBeard(c.Race, c.Gender);
        if (!Tattoos(c.Race, c.Classes).Contains(a.Tattoo)) a.Tattoo = "None";
        var pierce = Piercings(c.Race);
        a.Piercings = a.Piercings.Where(pierce.Contains).Distinct().ToList();
        a.HeightStep = Math.Clamp(a.HeightStep, -3, 3);
        a.WeightStep = Math.Clamp(a.WeightStep, -3, 3);
        return a;
    }

    public static string BuildName(Character c)
    {
        var avg = (c.Abilities.Strength + c.Abilities.Constitution) / 2.0;
        return avg switch
        {
            < 7 => "Frail",
            < 10 => "Slight",
            < 13 => "Average",
            < 15 => "Sturdy",
            < 17 => "Powerful",
            _ => "Mighty"
        };
    }

    // Body type follows STR and CON: 0.88 (frail) to 1.12 (mighty) in girth.
    public static double Girth(Character c)
    {
        var avg = (c.Abilities.Strength + c.Abilities.Constitution) / 2.0;
        var t = Math.Clamp((avg - 3) / 15.0, 0, 1);
        return 0.88 + t * 0.24;
    }

    /// <summary>The chosen looks, or a stable random set (seeded by name) for characters that never designed theirs.</summary>
    public static CharacterAppearance Effective(Character c) => c.Appearance ?? Random(c);

    public static CharacterAppearance Random(Character c, bool stable = true)
    {
        var seed = 17;
        foreach (var ch in c.Name ?? "") seed = unchecked(seed * 31 + ch);
        seed = unchecked(seed * 31 + (int)c.Race * 7 + (int)c.Gender);
        var r = stable ? new System.Random(seed) : new System.Random();
        string Pick(IReadOnlyList<string> l) => l[r.Next(l.Count)];

        var a = new CharacterAppearance
        {
            Demeanor = ClassDemeanor(c.Classes),
            FaceShape = Pick(FacesFor(ClassDemeanor(c.Classes))),
            SkinTone = r.Next(4) == 0 ? SkinTones[r.Next(SkinTones.Length)] : "Natural",
            HeightStep = r.Next(-2, 3),
            WeightStep = r.Next(-2, 3)
        };
        a.HairStyle = Pick(HairStyles(c.Race, c.Gender, c.Classes).Where(s => s != "Bald" && s != "Shaved" || r.Next(8) == 0).DefaultIfEmpty("Short").ToList());
        a.HairColor = Pick(HairColors(c.Race));
        a.EyeColor = Pick(EyeColorsFor(c.Race));
        var beards = Beards(c.Race, c.Gender);
        a.Beard = beards.Count > 1 && (c.Race is Race.Dwarf or Race.Gnome || r.Next(2) == 0) ? Pick(beards.Where(b => b != "None").ToList()) : DefaultBeard(c.Race, c.Gender);
        if (Adnd.Core.Config.GameRulesProvider.Current.TattooAndPiercings && (a.Demeanor is "Evil" or "Sneaky" ? r.Next(2) == 0 : r.Next(5) == 0))
            a.Tattoo = Pick(Tattoos(c.Race, c.Classes).Where(t => t != "None").ToList());
        if (Adnd.Core.Config.GameRulesProvider.Current.TattooAndPiercings && r.Next(4) == 0)
            a.Piercings.Add(Pick(Piercings(c.Race)));
        return Normalize(c, a);
    }

    public static double HeightScale(Character c) => 1 + Effective(c).HeightStep * 0.03;

    public static double WidthScale(Character c) => Girth(c) * (1 + Effective(c).WeightStep * 0.05);

    private static (double Inches, double Pounds) Base(Race race, Gender gender)
    {
        var (m, f) = race switch
        {
            Race.Dwarf => ((48.0, 150.0), (46.0, 120.0)),
            Race.Gnome => ((42.0, 90.0), (40.0, 80.0)),
            Race.Halfling => ((36.0, 60.0), (34.0, 55.0)),
            Race.Elf => ((64.0, 120.0), (60.0, 100.0)),
            Race.HalfElf => ((66.0, 150.0), (62.0, 120.0)),
            Race.HalfOrc => ((72.0, 190.0), (68.0, 160.0)),
            _ => ((68.0, 165.0), (63.0, 130.0))
        };
        return gender == Gender.Female ? f : m;
    }

    public static string DescribeBody(Character c)
    {
        var (inches, pounds) = Base(c.Race, c.Gender);
        var h = inches * HeightScale(c);
        var wt = pounds * Girth(c) * (1 + Effective(c).WeightStep * 0.05) * HeightScale(c);
        var total = (int)Math.Round(h);
        var cm = (int)Math.Round(h * 2.54);
        return $"{BuildName(c)} build, {total / 12}'{total % 12}\" ({cm} cm), {(int)Math.Round(wt)} lb";
    }
}
