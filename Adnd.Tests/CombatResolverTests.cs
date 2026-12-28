using Adnd.Core.Characters;
using Adnd.Core.Combat.Actions;
using Adnd.Core.Combat.Resolution;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Dices;
using Adnd.Core.Monsters;
using Xunit;

namespace Adnd.Tests;

public class CombatResolverTests
{
    private sealed class FixedDice(bool max) : IDice
    {
        public int Roll(int sides) => max ? sides : 1;
        public int RollMany(int sides, int count) => Roll(sides) * count;
        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => max ? numberOfTries : 0;
    }

    private static Character Fighter() => new()
    {
        Name = "Hero",
        Level = 5,
        MaxHitPoints = 40,
        CurrentHitPoints = 40,
        ArmorClass = 10,
        Damage = "1d8",
    };

    private static MonsterInstance Brute(int hitDice = 2, string damage = "1d6", int armorClass = 10)
    {
        var template = new Monster
        {
            Name = "Brute",
            HitDice = hitDice,
            ArmorClass = armorClass,
            THAC0 = 20,
            Attacks = [new MonsterAttack { Name = "Claw", NumberOfAttacks = 1, Damage = damage }],
        };
        return new MonsterInstance(template, 0);
    }

    private static Dictionary<string, CombatActionType> Fight(Character c) =>
        new() { [c.Name] = CombatActionType.Fight };

    [Fact]
    public void ResolveRound_AdvancesRoundNumberAndReportsEvents()
    {
        var hero = Fighter();
        var session = new CombatSession([hero], [Brute(hitDice: 30)]);
        var resolver = new CombatResolver(new FixedDice(max: true));

        var events = resolver.ResolveRound(session, Fight(hero));

        Assert.NotEmpty(events);
        Assert.Equal(2, session.RoundNumber);
    }

    [Fact]
    public void ResolveRound_PartyWithMaxRolls_DamagesMonster()
    {
        var hero = Fighter();
        var brute = Brute(hitDice: 30);
        var session = new CombatSession([hero], [brute]);
        var resolver = new CombatResolver(new FixedDice(max: true));

        resolver.ResolveRound(session, Fight(hero));

        Assert.True(brute.CurrentHitPoints < brute.MaxHitPoints);
    }

    [Fact]
    public void ResolveRound_MonsterWithMaxRolls_DamagesPartyMember()
    {
        var hero = Fighter();
        var session = new CombatSession([hero], [Brute(hitDice: 30, damage: "1d6")]);
        var resolver = new CombatResolver(new FixedDice(max: true));

        resolver.ResolveRound(session, Fight(hero));

        Assert.True(hero.CurrentHitPoints < hero.MaxHitPoints);
    }

    [Fact]
    public void WizardryMonsterPoison_PoisonsInsteadOfKilling()
    {
        var hero = Fighter();
        hero.Ruleset = Adnd.Core.Config.Ruleset.Wizardry;
        var monster = Brute(hitDice: 30);
        monster.Template.THAC0 = 0;
        monster.Template.SpecialAbilities.Add(new MonsterSpecialAbility { Name = "Poison spit" });
        var session = new CombatSession([hero], [monster]);
        var resolver = new CombatResolver(new ConstantDice(2));

        resolver.ResolveRound(session, Fight(hero));

        Assert.True(hero.HasStatus(CharacterStatus.Poisoned));
        Assert.False(hero.HasStatus(CharacterStatus.Dead));
    }

    [Theory]
    [InlineData(0, 0, true, true)]
    [InlineData(-20, -20, false, false)]
    public void ResolveRound_AreaModifiersChangeWhoHits(int toHit, int armorClass, bool heroHits, bool bruteHits)
    {
        var hero = Fighter();
        var brute = Brute(hitDice: 30);
        var session = new CombatSession([hero], [brute])
        {
            AreaToHitModifier = toHit,
            AreaArmorClassModifier = armorClass
        };

        new CombatResolver(new ConstantDice(10)).ResolveRound(session, Fight(hero));

        Assert.Equal(heroHits, brute.CurrentHitPoints < brute.MaxHitPoints);
        Assert.Equal(bruteHits, hero.CurrentHitPoints < hero.MaxHitPoints);
    }

    [Theory]
    [InlineData(5, 0, EnemyWithdrawal.None)]
    [InlineData(1, 0, EnemyWithdrawal.RoundLimit)]
    [InlineData(0, 99, EnemyWithdrawal.Wounded)]
    public void ResolveRound_EnemyCanLeaveByItself(int maxRounds, int withdrawPercent, EnemyWithdrawal expected)
    {
        var hero = Fighter();
        var brute = Brute(hitDice: 30);
        var session = new CombatSession([hero], [brute])
        {
            MaxRounds = maxRounds,
            WithdrawAtHitPointPercent = withdrawPercent
        };

        new CombatResolver(new FixedDice(max: true)).ResolveRound(session, Fight(hero));

        Assert.Equal(expected, session.Withdrawal);
        Assert.Equal(
            expected == EnemyWithdrawal.None ? CombatOutcome.InProgress : CombatOutcome.Escaped, session.Outcome);
    }

    private sealed class ConstantDice(int value) : IDice
    {
        public int Roll(int sides) => Math.Min(value, sides);
        public int RollMany(int sides, int count) => Roll(sides) * count;
        public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry) => 0;
    }

    [Fact]
    public void TimeStop_CasterActsAndMonstersDoNot()
    {
        var hero = Fighter();
        var brute = Brute(hitDice: 30);
        var session = new CombatSession([hero], [brute]);
        session.StartTimeStop(hero.Name, 2);
        var resolver = new CombatResolver(new FixedDice(max: true));

        resolver.ResolveRound(session, Fight(hero));

        Assert.Equal(hero.MaxHitPoints, hero.CurrentHitPoints);
    }
}
