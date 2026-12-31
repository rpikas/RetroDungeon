namespace Adnd.Core.Monsters;

public static class NorthwatchNightEncounter
{
    public const string ZombieName = "Strahd Zombie";
    public const int VeryRareWeight = 4;

    public static bool IsZombieEncounter(bool nearCastle, bool night, bool dungeon, bool lair, bool adndRules, int roll) =>
        nearCastle && night && !dungeon && !lair && adndRules && roll >= 1 && roll <= VeryRareWeight;

    public static int RollGroupSize(Random random) => random.Next(1, 11);
}
