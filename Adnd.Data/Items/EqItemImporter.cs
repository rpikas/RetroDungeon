using System;
using System.Linq;
using Adnd.Core.Config;
using Adnd.Core.Items;

namespace Adnd.Data.Items;

public static class EqItemImporter
{
    public static Item Convert(EqItemJsonModel eq, GameRules rules)
    {
        var slots = eq.Slot.ToUpperInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var isWeapon = eq.Dmg > 0 && eq.Delay > 0 && eq.Skill.Length > 0 && !slots.Contains("AMMO");
        var item = new Item
        {
            Name = eq.Name,
            Status = ItemStatus.Implemented,
            Type = ItemType.Misc,
            Weight = EqItemConversion.Weight(eq.Wt, rules.EqItemWeightFactor),
            Cost = EqItemConversion.CostGold(eq.ValueCopper),
            IsShopBuyable = false,
            AllowedClasses = EqItemConversion.Classes(eq.Classes),
            Rarity = RarityType.Common,
            Description = eq.Description,
            Source = nameof(Sources.EQ),
            Version = "EQ"
        };
        if (item.AllowedClasses.Count == 0)
            item.AllowedClasses = Enum.GetValues<Adnd.Core.Characters.CharacterClass>().ToList();

        if (isWeapon)
        {
            var isRange = slots.Contains("RANGE") && !slots.Contains("PRIMARY");
            var twoHanded = eq.Skill.StartsWith("2H", StringComparison.OrdinalIgnoreCase);
            item.Type = ItemType.Weapon;
            item.Slot = isRange ? EquipmentSlot.Range : EquipmentSlot.MainHand;
            item.IsTwoHanded = twoHanded;
            item.Damage = EqItemConversion.Damage(eq.Dmg, eq.Delay, rules.EqItemDamageFactor, 8);
            item.DamageVsLarge = EqItemConversion.Damage(eq.Dmg, eq.Delay, rules.EqItemDamageFactor, 12);
            item.DamageType = eq.Skill.Contains("Slash", StringComparison.OrdinalIgnoreCase) ? "Slashing"
                : eq.Skill.Contains("Pierc", StringComparison.OrdinalIgnoreCase) || eq.Skill.Contains("Archery", StringComparison.OrdinalIgnoreCase) ? "Piercing"
                : "Blunt";
            item.SpeedFactor = EqItemConversion.SpeedFactor(eq.Delay, rules.EqItemDamageFactor);
            item.WeaponLength = eq.Size.ToUpperInvariant() switch { "SMALL" => "Short", "LARGE" => "Long", _ => "Medium" };
            if (isRange)
            {
                item.RequiresAmmo = true;
                item.AmmoType = "Arrow";
                item.FireRate = "1";
                item.Range = $"{eq.Range}/{eq.Range * 2}/{eq.Range * 3}";
            }
        }
        else if (eq.AC > 0 || slots.Length > 0 && !slots.Contains("AMMO") && !slots.Contains("PRIMARY"))
        {
            var slot = slots.FirstOrDefault() switch
            {
                "HEAD" or "FACE" => EquipmentSlot.Head,
                "CHEST" => EquipmentSlot.Body,
                "HANDS" => EquipmentSlot.Hands,
                "FEET" => EquipmentSlot.Feet,
                "WAIST" => EquipmentSlot.Belt,
                "NECK" => EquipmentSlot.Neck,
                "BACK" => EquipmentSlot.Back,
                _ => (EquipmentSlot?)null // arms, legs, wrists and shoulders have no AD&D slot; the piece is only loot to sell
            };
            if (slot != null)
            {
                item.Type = ItemType.Armor;
                item.Slot = slot;
                item.ArmorClassBonus = EqItemConversion.ArmorBonus(eq.AC, rules.EqItemACFactor);
            }
        }

        item.EqOriginal = new EqItemOriginalStats(eq.Slot, eq.Skill, eq.Delay, eq.Dmg, eq.AC, eq.Wt, eq.ValueCopper,
            rules.EqItemDamageFactor, rules.EqItemWeightFactor, rules.EqItemACFactor);
        return item;
    }
}
