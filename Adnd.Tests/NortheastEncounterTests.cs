using System.Text.Json;
using Adnd.Core.Config;
using Adnd.Core.Monsters;
using Adnd.Data.Monsters;
using Adnd.Data.Encounters.Factories;
using Xunit;

namespace Adnd.Tests;

public class NortheastEncounterTests
{
    [Theory]
    [InlineData(true, false, false, true, 1, true)]
    [InlineData(true, false, false, true, 50, true)]
    [InlineData(true, false, false, true, 51, false)]
    [InlineData(false, false, false, true, 1, false)]
    [InlineData(true, true, false, true, 1, false)]
    [InlineData(true, false, true, true, 1, false)]
    [InlineData(true, false, false, false, 1, false)]
    public void TravelersAreCommonAndLimitedToAdndNortheast(bool northeast, bool dungeon, bool lair, bool adnd, int roll, bool expected) =>
        Assert.Equal(expected, NortheastEncounter.IsTravelerEncounter(northeast, dungeon, lair, adnd, roll));

    [Fact]
    public void GroupSizeCanReachBothSpecifiedBounds()
    {
        Assert.Equal(3, NortheastEncounter.RollGroupSize(new BoundaryRandom(false)));
        Assert.Equal(30, NortheastEncounter.RollGroupSize(new BoundaryRandom(true)));
    }

    [Fact]
    public void SpecifiedGroupSizeSurvivesMonsterFactory()
    {
        var template = MonsterImporter.Convert(new MonsterJsonModel { Name = NortheastEncounter.TravelerName, HitDice = 5, HitDiceType = 8 });
        var group = new EncounterMonsterFactory().CreateGroup(template.Name, 30, "default", null, template, respectEncounterSizeLimit: false);
        Assert.Equal(30, group.Count);
    }

    [Fact]
    public void SuppliedStatsSurviveImport()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "Gypsy.json")))
            dir = dir.Parent;
        Assert.NotNull(dir);
        var path = Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "Gypsy.json");
        var data = JsonSerializer.Deserialize<MonsterJsonModel>(File.ReadAllText(path))!;
        var traveler = MonsterImporter.Convert(data);

        Assert.Equal(NortheastEncounter.TravelerName, traveler.Name);
        Assert.Equal(Sources.Adnd, traveler.Source);
        Assert.Equal("Common", traveler.Frequency);
        Assert.Equal((3, 30), (traveler.NumberOfAppearancesMin, traveler.NumberOfAppearancesMax));
        Assert.Equal((6, 12, 5, 8, 10), (traveler.ArmorClass, traveler.Movement.Walk, traveler.HitDice, traveler.HitDiceType, traveler.InLairPercent));
        Assert.Equal(("A", "M", "Neutral Evil", "High", "Standard"), (traveler.TreasureType, traveler.IndividualTreasure, traveler.Alignment, traveler.Intelligence, traveler.MagicResistance));
        Assert.Equal(MonsterSize.Medium, traveler.Size);
        var attack = Assert.Single(traveler.Attacks);
        Assert.Equal((1, "1d8"), (attack.NumberOfAttacks, attack.Damage));
        Assert.Empty(traveler.SpecialAttacks);
        Assert.Empty(traveler.SpecialDefenses);
    }

    private sealed class BoundaryRandom(bool maximum) : Random
    {
        public override int Next(int minValue, int maxValue) => maximum ? maxValue - 1 : minValue;
    }
}
