namespace Adnd.Core.Monsters;

public static class OutdoorEncounterChance
{
    private static readonly Dictionary<string, int> TerrainChances = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Plain"] = 20, ["Scrub"] = 20, ["Forest"] = 30, ["Rough"] = 25,
        ["Desert"] = 15, ["Hills"] = 25, ["Mountains"] = 25, ["Marsh"] = 30
    };

    public static int ForTerrain(string terrain, int? overridePercent) =>
        overridePercent.HasValue
            ? Math.Clamp(overridePercent.Value, 0, 100)
            : TerrainChances.GetValueOrDefault(terrain, 8);
}
