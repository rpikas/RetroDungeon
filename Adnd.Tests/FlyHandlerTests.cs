using Adnd.Core.Characters;
using Adnd.Core.Spells;
using Adnd.Core.Spells.Casting;
using Adnd.Core.Spells.Casting.Handlers;
using Xunit;

namespace Adnd.Tests;

public class FlyHandlerTests
{
    private static SpellCastResult Cast(int level, SpellUseContext context, int seed)
    {
        var caster = new Character { Name = "Mage", Level = level };
        caster.Classes.Add(CharacterClass.MagicUser);
        return new FlyHandler().Resolve(new SpellCastRequest
        {
            Caster = caster,
            SpellId = "fly",
            Context = context,
            Spell = new Spell { Id = "fly", Name = "Fly" },
            Rng = new Random(seed)
        });
    }

    [Fact]
    public void Duration_Is1d6TurnsPlusOneTurnPerLevel()
    {
        var turns = Enumerable.Range(0, 200).Select(seed => Cast(5, SpellUseContext.Exploration, seed).FlyTurns).ToList();
        Assert.All(turns, t => Assert.InRange(t, 6, 11));
        Assert.Equal(6, turns.Min());
        Assert.Equal(11, turns.Max());
    }

    [Fact]
    public void CannotBeCastInCombat()
        => Assert.False(Cast(5, SpellUseContext.Combat, 1).Success);

    [Theory]
    [InlineData(2, 0)]
    [InlineData(3, 1)]
    [InlineData(8, 2)]
    [InlineData(30, 10)]
    [InlineData(200, 20)]
    public void Fall_Deals1d6PerThreeMetersMax20d6(double meters, int dice)
        => Assert.Equal(dice, FlyHandler.FallDice(meters));
}
