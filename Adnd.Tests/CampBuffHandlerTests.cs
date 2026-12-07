using Adnd.Core.Characters;
using Adnd.Core.Spells;
using Adnd.Core.Spells.Casting;
using Adnd.Core.Spells.Casting.Handlers;
using Xunit;

namespace Adnd.Tests;

public class CampBuffHandlerTests
{
    private static (SpellCastResult Result, Character Target) Cast(ISpellEffectHandler handler, string id, SpellUseContext context)
    {
        var caster = new Character { Name = "Caster", Level = 5, ArmorClass = 8, CurrentHitPoints = 10, MaxHitPoints = 10, Move = 12 };
        caster.Classes.Add(CharacterClass.Cleric);
        var result = handler.Resolve(new SpellCastRequest
        {
            Caster = caster,
            SpellId = id,
            Context = context,
            Spell = new Spell { Id = id, Name = id },
            Targets = { SpellCastTarget.Ally(caster) },
            PartyTargets = new List<Character> { caster },
            Rng = new Random(1)
        });
        return (result, caster);
    }

    [Fact]
    public void Barkskin_AtCamp_ImprovesArmorClassByOne()
    {
        var (result, c) = Cast(new BarkskinHandler(), "barkskin", SpellUseContext.Exploration);
        Assert.True(result.Success);
        Assert.Equal(7, c.ArmorClass);
    }

    [Fact]
    public void Bless_AtCamp_ImprovesPartyArmorClassByOne()
    {
        var (result, c) = Cast(new BlessHandler(), "bless", SpellUseContext.Exploration);
        Assert.True(result.Success);
        Assert.Equal(7, c.ArmorClass);
    }

    [Fact]
    public void Strength_AtCamp_RaisesStrength()
    {
        var caster = new Character { Name = "Caster", Level = 5 };
        caster.Abilities.Strength = 10;
        var result = new StrengthHandler().Resolve(new SpellCastRequest
        {
            Caster = caster,
            Context = SpellUseContext.Exploration,
            Spell = new Spell { Id = "strength", Name = "Strength" },
            Targets = { SpellCastTarget.Ally(caster) },
            PartyTargets = new List<Character> { caster },
            Rng = new Random(1)
        });
        Assert.True(result.Success);
        Assert.True(caster.Abilities.Strength > 10);
        Assert.Equal(caster.Abilities.Strength - 10, caster.TemporaryStrengthBonus);
    }

    [Fact]
    public void Haste_AtCamp_DoublesMove()
    {
        var (result, c) = Cast(new HasteHandler(), "haste", SpellUseContext.Exploration);
        Assert.True(result.Success);
        Assert.Equal(24, c.Move);
    }

    [Fact]
    public void Invisibility10Radius_MakesWholePartyInvisible()
    {
        var a = new Character { Name = "A", CurrentHitPoints = 5, MaxHitPoints = 5, ArmorClass = 8 };
        var b = new Character { Name = "B", CurrentHitPoints = 5, MaxHitPoints = 5, ArmorClass = 8 };
        var result = new InvisibilityHandler().Resolve(new SpellCastRequest
        {
            Caster = a,
            SpellId = "invisibility_10_radius",
            Context = SpellUseContext.Exploration,
            Spell = new Spell { Id = "invisibility_10_radius", Name = "Invisibility, 10' Radius" },
            Targets = { SpellCastTarget.Ally(a) },
            PartyTargets = new List<Character> { a, b }
        });
        Assert.True(result.Success);
        Assert.True(a.HasStatus(CharacterStatus.Invisible) && b.HasStatus(CharacterStatus.Invisible));
    }

    [Fact]
    public void ExistingArcaneCasters_GetInvisibility10Radius()
    {
        var dir = AppContext.BaseDirectory;
        while (dir != null && !Directory.Exists(Path.Combine(dir, "Adnd.Data", "Spells")))
            dir = Path.GetDirectoryName(dir);
        var repo = new Adnd.Data.Spells.SpellRepository(Path.Combine(dir!, "Adnd.Data", "Spells"));

        var illusionist = new SpellcastingState { SpellClass = SpellClass.Illusionist, SlotsPerDay = new List<int> { 2, 2, 1 } };
        var mage = new SpellcastingState { SpellClass = SpellClass.MagicUser, SlotsPerDay = new List<int> { 3, 2, 1 } };
        var mage4 = new SpellcastingState { SpellClass = SpellClass.MagicUser, SlotsPerDay = new List<int> { 3, 2, 2, 1 } };
        foreach (var s in new[] { illusionist, mage, mage4 })
            Adnd.Data.Characters.CharacterRepository.AddNewlyIntroducedArcaneSpells(s, repo);

        Assert.Contains("invisibility_10_radius", illusionist.KnownSpellIds);
        Assert.DoesNotContain("invisibility_10_radius_mu", mage.KnownSpellIds);
        Assert.Contains("invisibility_10_radius_mu", mage4.KnownSpellIds);
    }

    [Fact]
    public void MirrorImage_AtCamp_Succeeds()
        => Assert.True(Cast(new MirrorImageHandler(), "mirror_image", SpellUseContext.Exploration).Result.Success);

    [Fact]
    public void CombatOnlyEffects_StillFailWithoutCombatSession()
        => Assert.False(Cast(new BarkskinHandler(), "barkskin", SpellUseContext.Combat).Result.Success);
}
