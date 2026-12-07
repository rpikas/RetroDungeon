using Adnd.Core.Characters;
using Adnd.Core.Items;
using Xunit;

namespace Adnd.Tests;

public class ArcaneRangedWeaponTests
{
    [Theory]
    [InlineData("Long Bow", "Arrow", EquipmentSlot.Range)]
    [InlineData("Arrows (Dozen)", "Arrow", EquipmentSlot.Ammo)]
    public void Illusionist_CannotEquipBowsOrArrows_EvenIfItemAllowsAll(string name, string ammo, EquipmentSlot slot)
    {
        var item = new Item
        {
            Name = name,
            Type = name.StartsWith("Arrows") ? ItemType.Misc : ItemType.Weapon,
            Slot = slot,
            AmmoType = ammo,
            AllowedClasses = System.Enum.GetValues<CharacterClass>().ToList()
        };
        var illusionist = new Character { Name = "I", Classes = new List<CharacterClass> { CharacterClass.Illusionist } };
        var fighter = new Character { Name = "F", Classes = new List<CharacterClass> { CharacterClass.Fighter } };

        Assert.False(EquipmentManager.MeetsClassRequirement(illusionist, item));
        Assert.True(EquipmentManager.MeetsClassRequirement(fighter, item));
    }
}
