using Xunit;
using Adnd.Core.Monsters;
using Adnd.Core.Config;
using System.Text.Json;

namespace Adnd.Tests;

public class OutdoorEncounterTableTests
{
    [Theory]
    [InlineData("2.0", 2, 2)]
    [InlineData("02-03", 2, 3)]
    [InlineData("00", 100, 100)]
    [InlineData("98-00", 98, 100)]
    public void ParsesRanges(string text, int low, int high)
    {
        Assert.True(OutdoorEncounterTable.TryParseRange(text, out var l, out var h));
        Assert.Equal((low, high), (l, h));
    }

    [Theory]
    [InlineData("")]
    [InlineData("–")]
    [InlineData(null)]
    public void BlankCellsHaveNoEntry(string? text) =>
        Assert.False(OutdoorEncounterTable.TryParseRange(text, out _, out _));

    [Fact]
    public void LooksUpCreatureByTerrainAndRoll()
    {
        var table = OutdoorEncounterTable.FromRows(
            new[] { "Plain", "Forest" },
            new (string, IReadOnlyList<string>)[]
            {
                ("Wolf", new[] { "01-10", "–" }),
                ("Bear", new[] { "11-20", "5.0" })
            });

        Assert.Equal("Wolf", table.Lookup("Plain", 10));
        Assert.Equal("Bear", table.Lookup("plain", 11));
        Assert.Equal("Bear", table.Lookup("Forest", 5));
        Assert.Null(table.Lookup("Forest", 10));
        Assert.Null(table.Lookup("Desert", 10));
    }

    [Theory]
    [InlineData("plain", 20)]
    [InlineData("Forest", 30)]
    [InlineData("Desert", 15)]
    [InlineData("unknown", 8)]
    public void DefaultChanceDependsOnTerrain(string terrain, int expected) =>
        Assert.Equal(expected, OutdoorEncounterChance.ForTerrain(terrain, new GameRules().EldoriaOutdoorEncounterChance));

    [Theory]
    [InlineData(0, 0)]
    [InlineData(42, 42)]
    [InlineData(100, 100)]
    [InlineData(-1, 0)]
    [InlineData(101, 100)]
    public void ConfiguredChanceOverridesTerrainAndIsBounded(int configured, int expected)
    {
        Assert.Equal(expected, OutdoorEncounterChance.ForTerrain("Forest", configured));
        Assert.Equal(expected, OutdoorEncounterChance.ForTerrain("Desert", configured));
    }

    [Fact]
    public void OutdoorChancePersistsAndOldSettingsKeepTerrainDefaults()
    {
        var saved = JsonSerializer.Serialize(new GameRules { EldoriaOutdoorEncounterChance = 42 });
        Assert.Equal(42, JsonSerializer.Deserialize<GameRules>(saved)!.EldoriaOutdoorEncounterChance);
        Assert.Null(JsonSerializer.Deserialize<GameRules>("{}")!.EldoriaOutdoorEncounterChance);
    }
}
