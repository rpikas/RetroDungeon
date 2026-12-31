using System.Text.Json;
using Adnd.Core.Config;
using Adnd.Core.Monsters;
using Adnd.Data.Monsters;
using Xunit;

namespace Adnd.Tests;

public class NorthwatchRoadEncounterTests
{
    [Theory]
    [InlineData(true, false, false, true, 1, true)]
    [InlineData(true, false, false, true, 15, true)]
    [InlineData(true, false, false, true, 16, false)]
    [InlineData(false, false, false, true, 1, false)]
    [InlineData(true, true, false, true, 1, false)]
    [InlineData(true, false, true, true, 1, false)]
    [InlineData(true, false, false, false, 1, false)]
    public void VillagersAreRareAndLimitedToTheAdndRoad(bool road, bool dungeon, bool lair, bool adnd, int roll, bool expected) =>
        Assert.Equal(expected, NorthwatchRoadEncounter.IsVillagerEncounter(road, dungeon, lair, adnd, roll));

    [Fact]
    public void GroupSizeCanReachBothSpecifiedBounds()
    {
        Assert.Equal(3, NorthwatchRoadEncounter.RollGroupSize(new BoundaryRandom(false)));
        Assert.Equal(10, NorthwatchRoadEncounter.RollGroupSize(new BoundaryRandom(true)));
    }

    [Fact]
    public void SuppliedStatsSurviveImport()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "BarovianVillager.json")))
            dir = dir.Parent;
        Assert.NotNull(dir);
        var path = Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "BarovianVillager.json");
        var data = JsonSerializer.Deserialize<MonsterJsonModel>(File.ReadAllText(path))!;
        var villager = MonsterImporter.Convert(data);

        Assert.Equal(NorthwatchRoadEncounter.VillagerName, villager.Name);
        Assert.Equal(Sources.Adnd, villager.Source);
        Assert.Equal("Rare", villager.Frequency);
        Assert.Equal((3, 10), (villager.NumberOfAppearancesMin, villager.NumberOfAppearancesMax));
        Assert.Equal((10, 12, 2, 8, 90), (villager.ArmorClass, villager.Movement.Walk, villager.HitDice, villager.HitDiceType, villager.InLairPercent));
        Assert.Equal(("B", "M", "Neutral Good", "Average", "Standard"), (villager.TreasureType, villager.IndividualTreasure, villager.Alignment, villager.Intelligence, villager.MagicResistance));
        Assert.Equal(MonsterSize.Medium, villager.Size);
        var attack = Assert.Single(villager.Attacks);
        Assert.Equal((1, "1d6"), (attack.NumberOfAttacks, attack.Damage));
        Assert.Empty(villager.SpecialAttacks);
        Assert.Empty(villager.SpecialDefenses);
    }

    private sealed class BoundaryRandom(bool maximum) : Random
    {
        public override int Next(int minValue, int maxValue) => maximum ? maxValue - 1 : minValue;
    }
}
