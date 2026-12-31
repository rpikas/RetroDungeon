using System.Text.Json;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Actions;
using Adnd.Core.Combat.Resolution;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Config;
using Adnd.Core.Dices;
using Adnd.Core.Items;
using Adnd.Core.Monsters;
using Adnd.Data.Monsters;
using Xunit;

namespace Adnd.Tests;

public class NorthwatchNightEncounterTests
{
    [Theory]
    [InlineData(true, true, false, false, true, 1, true)]
    [InlineData(true, true, false, false, true, 4, true)]
    [InlineData(true, true, false, false, true, 5, false)]
    [InlineData(false, true, false, false, true, 1, false)]
    [InlineData(true, false, false, false, true, 1, false)]
    [InlineData(true, true, true, false, true, 1, false)]
    [InlineData(true, true, false, true, true, 1, false)]
    [InlineData(true, true, false, false, false, 1, false)]
    public void ZombiesAreVeryRareAndOnlyNearNorthwatchAtNight(bool near, bool night, bool dungeon, bool lair, bool adnd, int roll, bool expected) =>
        Assert.Equal(expected, NorthwatchNightEncounter.IsZombieEncounter(near, night, dungeon, lair, adnd, roll));

    [Fact]
    public void GroupSizeCanReachBothSpecifiedBounds()
    {
        Assert.Equal(1, NorthwatchNightEncounter.RollGroupSize(new BoundaryRandom(false)));
        Assert.Equal(10, NorthwatchNightEncounter.RollGroupSize(new BoundaryRandom(true)));
    }

    [Fact]
    public void SuppliedStatsSurviveImport()
    {
        var zombie = Zombie().Template;
        Assert.Equal(Sources.Adnd, zombie.Source);
        Assert.Equal(MonsterType.Undead, zombie.Type);
        Assert.Equal("Very Rare", zombie.Frequency);
        Assert.Equal((1, 10), (zombie.NumberOfAppearancesMin, zombie.NumberOfAppearancesMax));
        Assert.Equal((8, 9, 4, 8, 80), (zombie.ArmorClass, zombie.Movement.Walk, zombie.HitDice, zombie.HitDiceType, zombie.InLairPercent));
        Assert.Equal(("Nil", "Non-", "Neutral", "Standard"), (zombie.TreasureType, zombie.Intelligence, zombie.Alignment, zombie.MagicResistance));
        Assert.Equal(MonsterSize.Medium, zombie.Size);
        Assert.Equal("1d8", Assert.Single(zombie.Attacks).Damage);
    }

    [Fact]
    public void IndividualHitsSeverAtFiveAndAllPartsShareHealth()
    {
        var zombie = Zombie();
        zombie.CurrentHitPoints = 100;
        _ = new CombatSession([], [zombie]);
        zombie.CurrentHitPoints -= 4;
        zombie.CurrentHitPoints -= 4;
        Assert.Equal(0, zombie.SeveredLimbCount);
        for (var i = 0; i < 5; i++) zombie.CurrentHitPoints -= 5;
        Assert.Equal(4, zombie.SeveredLimbCount);
        Assert.Equal(67, zombie.CurrentHitPoints);
        zombie.CurrentHitPoints = 0;
        Assert.False(zombie.IsAlive);
        Assert.Equal(0, zombie.SeveredLimbCount);
    }

    [Fact]
    public void SeveredLimbsMakeAdditionalAttacks()
    {
        var hero = new Character { Name = "Hero", Level = 5, MaxHitPoints = 200, CurrentHitPoints = 200, ArmorClass = 10 };
        var zombie = Zombie();
        zombie.CurrentHitPoints = 100;
        var session = new CombatSession([hero], [zombie]) { RoundNumber = 2 };
        zombie.CurrentHitPoints -= 5;
        zombie.CurrentHitPoints -= 5;
        var events = new CombatResolver(new MaxDice()).ResolveRound(session, new Dictionary<string, CombatActionType> { [hero.Name] = CombatActionType.Parry });
        Assert.Equal(2, events.Count(e => e.Message.Contains("with Severed limb")));
        Assert.Contains(events, e => e.Message.Contains("with Slam"));
    }

    [Fact]
    public void WeaponHitSeversAndReportsALimb()
    {
        var hero = new Character { Name = "Hero", Level = 1, MaxHitPoints = 100, CurrentHitPoints = 100, ArmorClass = 10 };
        hero.Equipment[EquipmentSlot.MainHand] = new Item { Name = "Sword", Type = ItemType.Weapon, Damage = "1d8" };
        var zombie = Zombie();
        zombie.CurrentHitPoints = 100;
        var session = new CombatSession([hero], [zombie]) { MonstersSurprisedRound1 = true };
        var events = new CombatResolver(new MaxDice()).ResolveRound(session, new Dictionary<string, CombatActionType> { [hero.Name] = CombatActionType.Fight });
        Assert.Equal(1, zombie.SeveredLimbCount);
        Assert.Contains(events, e => e.Message.Contains("A limb is severed"));
    }

    [Fact]
    public void ClericTurnsStrahdZombieAsMummyNotOrdinaryZombie()
    {
        var cleric = new Character { Name = "Cleric", Level = 1, Ruleset = Ruleset.ADND, MaxHitPoints = 100, CurrentHitPoints = 100 };
        cleric.Classes.Add(CharacterClass.Cleric);
        var zombie = Zombie();
        var session = new CombatSession([cleric], [zombie]) { MonstersSurprisedRound1 = true };
        var events = new CombatResolver(new MaxDice()).ResolveRound(session, new Dictionary<string, CombatActionType> { [cleric.Name] = CombatActionType.DispellUndead });
        Assert.False(zombie.HasStatus(MonsterStatus.TurnedUndead));
        Assert.Contains(events, e => e.Message.Contains("resists the turning attempt"));
    }

    private static MonsterInstance Zombie()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "Adnd.Data", "Monsters", "StrahdZombie.json")))
            dir = dir.Parent;
        Assert.NotNull(dir);
        var path = Path.Combine(dir!.FullName, "Adnd.Data", "Monsters", "StrahdZombie.json");
        var data = JsonSerializer.Deserialize<MonsterJsonModel>(File.ReadAllText(path))!;
        var template = MonsterImporter.Convert(data);
        template.THAC0 = 1;
        return new MonsterInstance(template, 1);
    }

    private sealed class BoundaryRandom(bool maximum) : Random
    {
        public override int Next(int minValue, int maxValue) => maximum ? maxValue - 1 : minValue;
    }

    private sealed class MaxDice : IDice
    {
        public int Roll(int sides) => sides;
        public int RollMany(int sides, int count) => sides * count;
        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => numberOfTries;
    }
}
