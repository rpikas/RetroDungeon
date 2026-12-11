using System.Linq;
using Adnd.Core.Characters;
using Adnd.Core.Items;
using Xunit;

namespace Adnd.Tests;

public class StackingAndTinderBoxTests
{
    private static Item Torch() => new() { Name = "Torch", Type = ItemType.Misc, Slot = EquipmentSlot.OffHand, BurnMinutes = 60, StackSize = 20 };

    [Fact]
    public void StackSizeDefaultsToOne() => Assert.Equal(1, new Item().StackSize);

    [Fact]
    public void StacksAreCappedAtStackSize()
    {
        var c = new Character { Name = "Bubba" };
        for (var i = 0; i < 25; i++) c.Inventory.Add(Torch());
        c.Inventory.Add(new Item { Name = "Dagger", Type = ItemType.Weapon });

        var entries = LightSources.StackedEntries(c);

        Assert.Equal(new[] { 20, 5, 1 }, entries.Select(e => e.Units).ToArray());
    }

    [Fact]
    public void OldSavedTorchWithoutBurnDataStillWorksAsALight()
    {
        var c = new Character { Name = "Gimli" };
        var torch = new Item { Name = "Torch", Type = ItemType.Misc, Slot = EquipmentSlot.OffHand };
        c.Inventory.Add(new Item { Name = "Tinder Box", Type = ItemType.Misc });
        c.Inventory.Add(torch);
        Assert.True(EquipmentManager.Equip(c, torch));

        Assert.NotNull(LightSources.Held(c));
        Assert.Contains("lights", LightSources.Toggle(c));
        Assert.True(torch.IsLit);
    }

    [Fact]
    public void TinderBoxCanBeUsedOnlyWhileAnUnlitLightIsHeld()
    {
        var c = new Character { Name = "Bubba" };
        var box = new Item { Name = "Tinder Box", Type = ItemType.Misc };
        var torch = Torch();
        c.Inventory.Add(box);
        c.Inventory.Add(torch);
        Assert.False(LightSources.CanUseTinderBox(c, box));

        Assert.True(EquipmentManager.Equip(c, torch));
        Assert.True(LightSources.CanUseTinderBox(c, box));

        LightSources.Toggle(c);
        Assert.True(torch.IsLit);
        Assert.False(LightSources.CanUseTinderBox(c, box));
    }
}
