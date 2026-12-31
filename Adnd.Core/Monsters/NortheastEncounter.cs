namespace Adnd.Core.Monsters;

public static class NortheastEncounter
{
    public const string TravelerName = "Gypsy";
    public const int CommonWeight = 50;

    public static bool IsTravelerEncounter(bool northeast, bool dungeon, bool lair, bool adndRules, int roll) =>
        northeast && !dungeon && !lair && adndRules && roll >= 1 && roll <= CommonWeight;

    public static int RollGroupSize(Random random) => random.Next(3, 31);
}
