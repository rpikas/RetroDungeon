namespace Adnd.Core.Monsters;

public static class NorthwatchRoadEncounter
{
    public const string VillagerName = "Barovian Villager";
    public const int RareWeight = 15;

    public static bool IsVillagerEncounter(bool onRoad, bool dungeon, bool lair, bool adndRules, int roll) =>
        onRoad && !dungeon && !lair && adndRules && roll >= 1 && roll <= RareWeight;

    public static int RollGroupSize(Random random) => random.Next(3, 11);
}
