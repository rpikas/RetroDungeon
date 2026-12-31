using System.Text.Json;
using Adnd.Core.Characters;
using Adnd.Core.Items;
using Adnd.Data.Eldoria;
using Adnd.Data.Characters;
using Adnd.Data.Party;
using Xunit;

namespace Adnd.Tests;

public sealed class EastwatchActionsTests
{
    private static Character Hero(string name = "Hero") => new()
    {
        Name = name,
        CurrentHitPoints = 10,
        Abilities = new AbilityScores { Strength = 12 }
    };

    [Fact]
    public void Search_outside_gives_one_key_to_an_able_member()
    {
        var party = new Party();
        var down = Hero("Down");
        down.Status = CharacterStatus.Paralyzed;
        var hero = Hero();

        var message = EastwatchActions.Search(party, [down, hero], 260, 75, true, out var finder);
        Assert.Same(hero, finder);
        Assert.Contains("Hero", message);
        Assert.Single(hero.Inventory, i => i.Name == EastwatchActions.KeyName);
        Assert.True(party.EastwatchKeyFound);

        var repeated = EastwatchActions.Search(party, [down, hero], 260, 75, true, out finder);
        Assert.Null(finder);
        Assert.Single(hero.Inventory);
        Assert.Contains("Hero already carries", repeated);
        Assert.Contains("Use castle key", repeated);
    }

    [Theory]
    [InlineData(0, 0, true)]
    [InlineData(320, 75, true)]
    [InlineData(260, 75, false)]
    public void Search_elsewhere_does_not_grant_the_key(double x, double z, bool outdoors)
    {
        var party = new Party();
        var hero = Hero();
        EastwatchActions.Search(party, [hero], x, z, outdoors, out var finder);
        Assert.Null(finder);
        Assert.Empty(hero.Inventory);
        Assert.False(party.EastwatchKeyFound);
    }

    [Fact]
    public void Search_does_not_consume_the_find_when_nobody_can_carry_it()
    {
        var party = new Party();
        var hero = Hero();
        hero.Inventory.Add(new Item { Weight = 100000 });
        EastwatchActions.Search(party, [hero], 260, 75, true, out var finder);
        Assert.Null(finder);
        Assert.False(party.EastwatchKeyFound);
    }

    [Fact]
    public void Lost_key_can_be_found_again_before_the_gate_is_opened()
    {
        var party = new Party();
        var hero = Hero();
        EastwatchActions.Search(party, [hero], 260, 75, true, out _);
        hero.Inventory.Clear();
        EastwatchActions.Search(party, [hero], 260, 75, true, out var finder);
        Assert.Same(hero, finder);
        Assert.Single(hero.Inventory);
    }

    [Fact]
    public void Gate_requires_the_key_an_able_holder_and_the_outside_gate_location()
    {
        var party = new Party();
        var hero = Hero();
        EastwatchActions.UseKey(party, [hero], 265, 75, true);
        Assert.False(party.EastwatchGateOpen);

        EastwatchActions.Search(party, [hero], 260, 75, true, out _);
        EastwatchActions.UseKey(party, [hero], 250, 75, true);
        EastwatchActions.UseKey(party, [hero], 265, 75, false);
        EastwatchActions.UseKey(party, [hero], 280, 75, true);
        Assert.False(party.EastwatchGateOpen);

        hero.Status = CharacterStatus.Asleep;
        EastwatchActions.UseKey(party, [hero], 265, 75, true);
        Assert.False(party.EastwatchGateOpen);
        hero.Status = CharacterStatus.None;
        Assert.Contains("gates open", EastwatchActions.UseKey(party, [hero], 265, 75, true));
        Assert.True(party.EastwatchGateOpen);
        Assert.Single(hero.Inventory, i => i.Name == EastwatchActions.KeyName);
    }

    [Fact]
    public void Key_and_gate_state_survive_serialization()
    {
        var party = new Party();
        var hero = Hero();
        EastwatchActions.Search(party, [hero], 260, 75, true, out _);
        var savedHero = JsonSerializer.Deserialize<Character>(JsonSerializer.Serialize(hero))!;
        var savedParty = JsonSerializer.Deserialize<Party>(JsonSerializer.Serialize(party))!;
        EastwatchActions.UseKey(savedParty, [savedHero], 265, 75, true);
        var reloaded = JsonSerializer.Deserialize<Party>(JsonSerializer.Serialize(savedParty))!;

        Assert.True(reloaded.EastwatchKeyFound);
        Assert.True(reloaded.EastwatchGateOpen);
        Assert.Single(savedHero.Inventory, i => i.Name == EastwatchActions.KeyName);
    }

    [Fact]
    public void Key_and_open_gate_survive_repository_reload()
    {
        var root = Path.Combine(Path.GetTempPath(), "eastwatch-test-" + Guid.NewGuid());
        try
        {
            var characters = new CharacterRepository(Path.Combine(root, "characters"));
            var parties = new PartyRepository(Path.Combine(root, "party"));
            var hero = Hero();
            var party = new Party();
            EastwatchActions.Search(party, [hero], 260, 75, true, out _);
            characters.Save(hero);
            parties.Save(party);

            var loadedHero = Assert.Single(characters.GetAll());
            var loadedParty = parties.Load();
            EastwatchActions.UseKey(loadedParty, [loadedHero], 265, 75, true);
            parties.Save(loadedParty);

            Assert.True(new PartyRepository(Path.Combine(root, "party")).Load().EastwatchGateOpen);
            Assert.Single(new CharacterRepository(Path.Combine(root, "characters")).GetAll().Single().Inventory,
                i => i.Name == EastwatchActions.KeyName);
        }
        finally
        {
            if (Directory.Exists(root)) Directory.Delete(root, true);
        }
    }
}
