using Adnd.Core.Config;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Items;
using Adnd.Core.Monsters;
using Adnd.Data.Encounters.Factories;
using Adnd.Data.Items;
using Adnd.Data.Monsters;
using Xunit;

namespace Adnd.Tests;

public class EqConversionTests
{
    [Fact]
    public void DefaultFactorsAreAsConfigured()
    {
        var rules = new GameRules();
        Assert.Equal(0.3, rules.EqLevelFactor);
        Assert.Equal(50, rules.EqACFactor);
        Assert.Equal(0.3, rules.EqDamageFactor);
    }

    [Fact]
    public void LevelBecomesHitDiceTimesFactor()
    {
        Assert.Equal((2, 2), EqConversion.HitDice(8, 0.3));   // 2.4 dice: 2 dice and a bit
        Assert.Equal((3, 0), EqConversion.HitDice(10, 0.3));
    }

    [Fact]
    public void ArmorClassIsTenMinusEqAcOverFactor() => Assert.Equal(8, EqConversion.ArmorClass(77, 50));

    [Theory]
    [InlineData(1, 20, "1d6")]
    [InlineData(10, 10, "3")]
    [InlineData(10, 20, "1d4+2")]
    public void DamageIsScaledToDice(int min, int max, string expected) => Assert.Equal(expected, EqConversion.Damage(min, max, 0.3));

    [Fact]
    public void ItemDamageIsRatioTimesFactorInD8()
    {
        Assert.Equal("1d8", EqItemConversion.Damage(5, 35, 7));   // 1/7
        Assert.Equal("2d8", EqItemConversion.Damage(10, 35, 7));  // 2/7
        Assert.Equal(5, EqItemConversion.SpeedFactor(35, 7));
    }

    [Fact]
    public void EqIsActiveOnlyInAdndEldoriaWhenEnabled()
    {
        var rules = new GameRules { InEldoria = true };
        Assert.True(rules.EqActive);
        rules.EqEnabled = false;
        Assert.False(rules.EqActive);
        rules.EqEnabled = true;
        rules.Rules = Ruleset.Wizardry;
        Assert.False(rules.EqActive);
        rules.Rules = Ruleset.ADND;
        rules.InEldoria = false;
        Assert.False(rules.EqActive);
    }

    [Fact]
    public void ItemWeightIsWtTimesFactor() => Assert.Equal(60, EqItemConversion.Weight(7.5, 8));

    [Fact]
    public void RustyLongSwordConvertsAndKeepsOriginal()
    {
        var item = EqItemImporter.Convert(new EqItemJsonModel
        {
            Name = "Rusty Long Sword", Slot = "PRIMARY SECONDARY", Skill = "1H Slashing", Delay = 35, Dmg = 5, Wt = 7.5,
            Classes = new() { "WAR", "ROG" }, ValueCopper = 190
        }, new GameRules());
        Assert.Equal("1d8", item.Damage);
        Assert.Equal(60, item.Weight);
        Assert.Equal("Slashing", item.DamageType);
        Assert.Equal(EquipmentSlot.MainHand, item.Slot);
        Assert.Equal(5, item.EqOriginal!.Damage);
        Assert.Equal(7.5, item.EqOriginal.Weight);
    }

    [Fact]
    public void EveryDropNamesAnEqItem()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-Blackburrow.json"))) dir = dir.Parent;
        var data = Path.Combine(dir!.FullName, "Adnd.Data");
        var options = new System.Text.Json.JsonSerializerOptions();
        var items = Directory.GetFiles(Path.Combine(data, "Items"), "EQ-Items-*.json")
            .SelectMany(f => System.Text.Json.JsonSerializer.Deserialize<EqItemFileModel>(File.ReadAllText(f), options)!.Items)
            .Select(i => EqItemImporter.Convert(i, new GameRules())).ToList();
        Assert.Contains(items, i => i.Name == "Rusty Long Sword" && i.Damage == "1d8" && i.Weight == 60);

        var monsters = Directory.GetFiles(Path.Combine(data, "Monsters"), "EQ-*.json")
            .SelectMany(f => System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(f), options)!.Monsters).ToList();
        Assert.Contains(monsters, m => m.Name == "Burly Gnoll" && m.DropTables.Count == 3);
        Assert.All(monsters, m => Assert.StartsWith("https://wiki.project1999.com/", m.WikiUrl));
        var names = items.Select(i => i.Name).ToHashSet();
        foreach (var name in monsters.SelectMany(m => m.Drops.Select(d => d.Item).Concat(m.DropTables.SelectMany(t => t.Items.Select(i => i.Item)))))
            Assert.Contains(name, names);
    }

    [Fact]
    public void EncounterLinkUsesTheRecordedWikiPageRatherThanTheDisplayName()
    {
        var mob = new EqMonsterJsonModel { Name = "Giant Rat", WikiUrl = "https://wiki.project1999.com/A_Giant_Rat" };
        var monster = EqMonsterImporter.Convert(mob, new GameRules());
        var encounter = new EncounterMonsterFactory().CreateGroup(mob.Name, 1, "default", null, monster);
        Assert.Equal(mob.WikiUrl, Assert.Single(encounter).Template.EqOriginal?.WikiUrl?.AbsoluteUri);
    }

    [Theory]
    [InlineData("")]
    [InlineData("file:///monster.html")]
    [InlineData("https://wiki.project1999.com.example.org/A_Gnoll")]
    public void EncounterLinkIgnoresMissingOrNonWikiPages(string url)
    {
        var monster = EqMonsterImporter.Convert(new EqMonsterJsonModel { Name = "Gnoll", WikiUrl = url }, new GameRules());
        Assert.Null(monster.EqOriginal?.WikiUrl);
    }

    [Fact]
    public void BurlyGnollConvertsFromTheStatBlock()
    {
        var gnoll = EqMonsterImporter.Convert(new EqMonsterJsonModel
        {
            Name = "Burly Gnoll", LevelMin = 7, LevelMax = 9, ArmorClass = 77,
            Attacks = { new EqAttackJson { Name = "Hit", DamageMin = 1, DamageMax = 20 } },
            Zones = { "Blackburrow" }
        }, new GameRules());
        Assert.Equal(Sources.EQ, gnoll.Source);
        Assert.Equal(2, gnoll.HitDice);
        Assert.Equal(8, gnoll.ArmorClass);
        Assert.Equal("1d6", gnoll.Attacks[0].Damage);
        Assert.Contains("Blackburrow", gnoll.Zones);
        Assert.Equal(77, gnoll.EqOriginal!.ArmorClass);
        Assert.Equal((1, 20), (gnoll.EqOriginal.Attacks[0].DamageMin, gnoll.EqOriginal.Attacks[0].DamageMax));
    }

    [Fact]
    public void BurlyGnollDropsCoinsAndWikiLootTables()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-Blackburrow.json"))) dir = dir.Parent;
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-Blackburrow.json")))!;
        var gnoll = EqMonsterImporter.Convert(file.Monsters.Single(m => m.Name == "Burly Gnoll"), new GameRules());
        Assert.Equal(new EqCoinRange(6, 18), gnoll.Coins!.Copper);
        Assert.Equal(new EqCoinRange(0, 12), gnoll.Coins.Silver);
        Assert.Equal(3, gnoll.DropTables.Count);
        Assert.Equal(4, gnoll.DropTables[1].Rolls);

        var items = Directory.GetFiles(Path.Combine(dir.FullName, "Adnd.Data", "Items"), "EQ-Items-*.json")
            .SelectMany(f => System.Text.Json.JsonSerializer.Deserialize<EqItemFileModel>(File.ReadAllText(f))!.Items).Select(i => i.Name).ToHashSet();
        Assert.All(gnoll.DropTables.SelectMany(t => t.Items), d => Assert.Contains(d.Item, items));

        var service = new Adnd.Core.Treasure.TreasureService(null!, new Random(1));
        var dropped = new List<string>();
        for (var i = 0; i < 400; i++)
        {
            var result = service.RollTreasureForEncounter(new[] { new MonsterInstance(gnoll, 0) });
            Assert.InRange(result.CopperPieces, 6, 18);
            Assert.InRange(result.SilverPieces, 0, 12);
            Assert.Equal(0, result.GoldPieces + result.PlatinumPieces);
            dropped.AddRange(result.MagicPlaceholders.Select(p => p.ResolvedName));
        }
        // Table 2 (55% x 4 rolls) is common; table 1 (25%) yields a weapon about once in four kills.
        Assert.True(dropped.Count(n => n is "Patch of Gnoll Fur" or "Blackburrow Gnoll Pelt" or "Short Beer") > 600);
        Assert.InRange(dropped.Count(n => n.StartsWith("Rusty") || n == "Worn Great Staff" || n == "Ruined Gnoll Chain Coif"), 60, 140);
    }

    [Fact]
    public void EqItemsCanBeSwitchedOffSeparatelyFromEqMonsters()
    {
        var rules = new GameRules { InEldoria = true, EqItemsEnabled = false };
        Assert.True(rules.EqActive);
        Assert.False(rules.EqItemsActive);
        rules.Rules = Ruleset.Wizardry;
        rules.EqItemsEnabled = true;
        Assert.False(rules.EqItemsActive);
    }

    [Fact]
    public void BlackburrowFileConvertsWithZonesAndLevels()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-Blackburrow.json"))) dir = dir.Parent;
        Assert.NotNull(dir);
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-Blackburrow.json")))!;
        var eq = file.Monsters.Select(m => EqMonsterImporter.Convert(m, new GameRules())).ToList();
        Assert.True(eq.Count >= 10);
        Assert.All(eq, m => Assert.Contains("Blackburrow", m.Zones));
        Assert.Contains(eq, m => m.Name == "Gnoll Commander" && m.EqLevel == 14);
        Assert.Contains(eq, m => m.Name == "Gnoll Pup");
    }

    [Fact]
    public void EverfrostFileConvertsWithItsZone()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-Everfrost.json"))) dir = dir.Parent;
        Assert.NotNull(dir);
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-Everfrost.json")))!;
        var eq = file.Monsters.Select(m => EqMonsterImporter.Convert(m, new GameRules())).ToList();
        Assert.True(eq.Count >= 7);
        Assert.All(eq, m => Assert.Contains("Everfrost Peaks", m.Zones));
        Assert.Contains(eq, m => m.Name == "Polar Bear");
    }

    [Fact]
    public void QeynosHillsFileConvertsWithItsZone()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-QeynosHills.json"))) dir = dir.Parent;
        Assert.NotNull(dir);
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-QeynosHills.json")))!;
        var eq = file.Monsters.Select(m => EqMonsterImporter.Convert(m, new GameRules())).ToList();
        Assert.True(eq.Count >= 15);
        Assert.All(eq, m => Assert.Contains("Qeynos Hills", m.Zones));
        Assert.Contains(eq, m => m.Name == "Gnoll Scout");
    }

    [Fact]
    public void KaranaFileConvertsWithWesternAndNorthernZones()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-Karana.json"))) dir = dir.Parent;
        Assert.NotNull(dir);
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-Karana.json")))!;
        var eq = file.Monsters.Select(m => EqMonsterImporter.Convert(m, new GameRules())).ToList();
        Assert.Contains(eq, m => m.Name == "Hill Giant" && m.Zones.Contains("Western Karana"));
        Assert.Contains(eq, m => m.Name == "Griffon" && m.Zones.Contains("Northern Karana"));
        Assert.All(eq, m => Assert.True(m.Zones.Contains("Western Karana") || m.Zones.Contains("Northern Karana")));
        Assert.Contains(eq, m => m.Name == "Hill Giant" && m.Zones.Contains("Eastern Karana"));
    }

    [Fact]
    public void EastKaranaFileHoldsOnlyEasternMonsters()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "EQ-EastKarana.json"))) dir = dir.Parent;
        Assert.NotNull(dir);
        var file = System.Text.Json.JsonSerializer.Deserialize<EqMonsterFileModel>(File.ReadAllText(Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "EQ-EastKarana.json")))!;
        var eq = file.Monsters.Select(m => EqMonsterImporter.Convert(m, new GameRules())).ToList();
        Assert.Contains(eq, m => m.Name == "Gnoll Reaver");
        Assert.All(eq, m => Assert.Contains("Eastern Karana", m.Zones));
    }
}
