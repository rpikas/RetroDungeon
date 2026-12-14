// What Boltac sells, what he pays, and what happens when a deal goes through.
//
// Lifted out of ShopMenu for the reason the temple's rules were: the console and the tabletop both trade here,
// and stock is the kind of thing two implementations get wrong in a way nobody notices until an item has been
// duplicated. Buying is not just "gold down, item up" -- it is a stock decrement that can fail, a carry-weight
// check that can refuse, and a COPY of the shop's item rather than the shop's own instance. Selling puts the
// item back on the shelf, which is why it goes through here too.

using System.Collections.Generic;
using System.Linq;
using Adnd.Core.Characters;
using Adnd.Core.Config;
using Adnd.Core.Items;
using Adnd.Core.Wizardry;
using Adnd.Data.Characters;
using Adnd.Data.Items;
using Adnd.Data.Party;

namespace Adnd.Game;

public static class Shop
{
    public static int CostInSilverPieces(Item item)
    {
        if (item == null)
            return 0;

        return item.CostSilverPieces > 0
            ? Math.Max(0, item.CostSilverPieces)
            : Math.Max(0, item.Cost * 10);
    }

    // The price in copper, the smallest coin, so something can cost less than 1 sp.
    public static int CostInCopperPieces(Item item)
    {
        if (item == null)
            return 0;

        return item.CostCopperPieces > 0 ? item.CostCopperPieces : CostInSilverPieces(item) * 10;
    }

    // Wizardry only has gold; silver is an AD&D coin.
    private static bool GoldOnly => GameRulesProvider.Current.Rules == Ruleset.Wizardry;

    public static string FormatPurse(Character c)
        => GoldOnly ? $"{c.GoldPieces} gp" : $"{c.GoldPieces} gp, {c.SilverPieces} sp";

    // Every coin the character holds, in gp/sp/cp, even when zero. Wizardry only has gold.
    public static string FormatMoney(Character c)
    {
        if (GoldOnly)
            return $"{c.GoldPieces} gp";

        var cp = ToCopperPieces(c);
        return $"{cp / 100} gp, {cp % 100 / 10} sp, {cp % 10} cp";
    }

    public static string FormatCostFromSilverPieces(int totalSp)
        => FormatCostFromCopperPieces(Math.Max(0, totalSp) * 10);

    public static string FormatCostFromCopperPieces(int totalCp)
    {
        totalCp = Math.Max(0, totalCp);
        if (GoldOnly)
            return $"{(totalCp + 50) / 100} gp";

        var gp = totalCp / 100;
        var sp = totalCp % 100 / 10;
        var cp = totalCp % 10;
        var parts = new List<string>();
        if (gp > 0) parts.Add($"{gp} gp");
        if (sp > 0) parts.Add($"{sp} sp");
        if (cp > 0) parts.Add($"{cp} cp");
        return parts.Count == 0 ? "0 sp" : string.Join(" ", parts);
    }

    public static string FormatCost(Item item)
        => FormatCostFromCopperPieces(CostInCopperPieces(item));

    public static string FormatBoltacItemStat(Item item)
    {
        if (item == null)
            return string.Empty;

        if (item.Type == ItemType.Weapon)
        {
            if (GameRulesProvider.Current.Rules != Ruleset.Wizardry
                && !string.IsNullOrWhiteSpace(item.DamageVsLarge)
                && !string.Equals(item.Damage, item.DamageVsLarge, StringComparison.OrdinalIgnoreCase))
            {
                return $"DMG {item.Damage} (L:{item.DamageVsLarge})";
            }

            return string.IsNullOrWhiteSpace(item.Damage)
                ? string.Empty
                : $"DMG {item.Damage}";
        }

        if (item.Type == ItemType.Armor || item.Type == ItemType.Shield)
        {
            return $"AC +{Math.Max(0, item.ArmorClassBonus)}";
        }

        return string.Empty;
    }

    /// <summary>
    /// What is on the shelves: buyable, and not sold out. The cap (formerly 52) is now raised to allow up to
    /// 9999 different items so both surfaces see the same shop rather than the table quietly stocking more
    /// than Boltac admits to.
    /// </summary>
    public static List<Item> Stock(ItemRepository items) =>
        SortForDisplay(FilterBoltacItemsBySource(
        items.LoadAll()
            .Where(i => i.IsShopBuyable || (i.StockQuantity.HasValue && i.StockQuantity.Value > 0))
            .Where(InStock)
            .Where(i => !IsCursedItem(i))
            .Take(9999)
            .ToList(),
        GameRulesProvider.Current.BoltacItemSourceFilter));

    // Cursed gear is never on the shelves: flagged items and negatively enchanted ones such as Short Sword -1.
    private static bool IsCursedItem(Item i) => i.IsCursed || System.Text.RegularExpressions.Regex.IsMatch(i.Name, @"\s-\d+$");

    /// <summary>Weapons, then armour (same slot together, lowest AC first), then the rest; plain items before magical ones.</summary>
    public static List<Item> SortForDisplay(List<Item> items) =>
        items
            .OrderBy(DisplayGroup)
            .ThenBy(i => IsArmorLike(i) ? ArmorSlotOrder(i) : 0)
            .ThenBy(IsMagical)
            .ThenBy(i => IsArmorLike(i) ? i.ArmorClassBonus : 0)
            .ThenBy(i => IsArmorLike(i) ? 0 : CostInCopperPieces(i))
            .ToList();

    private static bool IsArmorLike(Item i) => i.Type == ItemType.Armor || i.Type == ItemType.Shield;

    private static int DisplayGroup(Item i) => i.Type == ItemType.Weapon ? 0 : IsArmorLike(i) ? 1 : 2;

    private static int ArmorSlotOrder(Item i) => i.Slot switch
    {
        EquipmentSlot.Body => 0,
        EquipmentSlot.Head => 1,
        EquipmentSlot.Hands => 2,
        EquipmentSlot.OffHand => 3,
        _ => 4
    };

    /// <summary>A +/- in the name or a magic bonus marks magic; Wizardry has no plain item worth 1000 gp or more.</summary>
    public static bool IsMagical(Item i) =>
        i.MagicBonus != 0
        || System.Text.RegularExpressions.Regex.IsMatch(i.Name, @"[+-]\d")
        || (IsWizardrySource(i.Source) && !IsAdndSource(i.Source) && i.Cost >= 1000);

    public static List<Item> Stock(ItemRepository items, ShopFilter filter) =>
        Stock(items).Where(i => filter.Matches(i)).ToList();

    private static List<Item> FilterBoltacItemsBySource(List<Item> items, BoltacItemSourceOptions sourceFilter)
    {
        return sourceFilter switch
        {
            BoltacItemSourceOptions.OnlyAdnd => items
                .Where(i => IsAdndSource(i.Source))
                .ToList(),
            BoltacItemSourceOptions.OnlyWizardry => items
                .Where(i => IsWizardrySource(i.Source))
                .ToList(),
            BoltacItemSourceOptions.BothAdndAndWizardry => items
                .Where(i => IsAdndSource(i.Source) || IsWizardrySource(i.Source))
                .ToList(),
            _ => items
        };
    }

    // "WizardryAndAdnd" items belong to both shops.
    private static bool IsAdndSource(string? source) =>
        !IsWizardrySource(source)
        || source!.Contains("adnd", StringComparison.OrdinalIgnoreCase);

    private static bool IsWizardrySource(string? source) =>
        !string.IsNullOrWhiteSpace(source)
        && source.Contains("wizardry", StringComparison.OrdinalIgnoreCase);

    /// <summary>Boltac buys at half value, tracked in silver pieces. Wizardry pays only 1 gp for an unidentified item.</summary>
    public static int SellPriceInSilverPieces(Item item) =>
        GoldOnly
            ? WizardryIdentification.ShopSellPriceSilverPieces(item, CostInSilverPieces(item))
            : CostInSilverPieces(item) / 2;

    /// <summary>Wizardry Boltac never buys cursed items, in the pack or worn.</summary>
    public static bool RefusesCursedSale(Item item) => GoldOnly && !WizardryIdentification.ShopBuysItem(item);

    public const string CursedSaleRefusal = "** WE DO NOT BUY CURSED ITEMS **";

    /// <summary>Wizardry asks for confirmation before a class buys something it cannot use.</summary>
    public static bool NeedsUnusableConfirmation(Character buyer, Item item) => GoldOnly && !IsUsableBy(buyer, item);

    public const string UnusableConfirmPrompt = "UNUSABLE ITEM - CONFIRM BUY (Y/N)";
    public const string UnusableDeclined = "WE ALL MAKE MISTAKES";

    /// <summary>Legacy GP sell price, kept for compatibility.</summary>
    public static int SellPrice(Item item) => SellPriceInSilverPieces(item) / 10;

    public static string FormatSellPrice(Item item)
        => FormatCostFromSilverPieces(SellPriceInSilverPieces(item));

    /// <summary>Unlimited stock: null, or -1 as written in the item JSON.</summary>
    public static bool IsUnlimitedStock(Item item) => !item.StockQuantity.HasValue || item.StockQuantity.Value < 0;

    public static bool InStock(Item item) => IsUnlimitedStock(item) || item.StockQuantity!.Value > 0;

    /// <summary>Stock as the shop shows it: a number, or a dash for something he never runs out of.</summary>
    public static string StockDisplay(Item item) =>
        IsUnlimitedStock(item) ? "-" : item.StockQuantity!.Value.ToString();

    /// <summary>Whether the shopper's class may use the item at all; items with no class list (potions, scrolls...) are open to everyone.</summary>
    public static bool IsUsableBy(Character character, Item item) => EquipmentManager.MeetsClassRequirement(character, item);

    /// <summary>
    /// Whether this character could actually wear or wield it. A hint rather than a rule: anyone may BUY
    /// anything, which is how you outfit the fighter with the mage's gold.
    /// </summary>
    public static bool IsEquipableBy(Character character, Item item)
    {
        var canGoInSlot = item.Type == ItemType.Weapon
            || item.Type == ItemType.Shield
            || item.Slot.HasValue;

        if (!canGoInSlot)
            return false;

        if (!EquipmentManager.MeetsAlignmentRequirement(character, item))
            return false;

        return EquipmentManager.MeetsClassRequirement(character, item);
    }

    /// <summary>A copy of a shop item, so the shelf's own instance never ends up in somebody's pack.</summary>
    public static Item CopyOf(Item it) => new Item
    {
        Name = it.Name,
        Type = it.Type,
        Slot = it.Slot,
        Cost = it.Cost,
        CostSilverPieces = it.CostSilverPieces,
        CostCopperPieces = it.CostCopperPieces,
        Weight = it.Weight,
        ToHitBonus = it.ToHitBonus,
        Status = it.Status,
        IsShopBuyable = it.IsShopBuyable,
        StockQuantity = it.StockQuantity,
        ArmorClassBonus = it.ArmorClassBonus,
        Damage = it.Damage,
        DamageVsLarge = it.DamageVsLarge,
        IsTwoHanded = it.IsTwoHanded,
        Range = it.Range,
        FireRate = it.FireRate,
        RequiresAmmo = it.RequiresAmmo,
        AmmoType = it.AmmoType,
        Quantity = it.Quantity,
        StackSize = it.StackSize,
        BurnMinutes = it.BurnMinutes,
        LightRadius = it.LightRadius,
        FuelItem = it.FuelItem,
        SpecialAbilities = new List<string>(it.SpecialAbilities)
    };

    /// <summary>
    /// Sells <paramref name="shelfItem"/> to <paramref name="buyer"/>, or says why not.
    ///
    /// The stock decrement comes BEFORE the gold, deliberately: it is the step that can fail on someone else's
    /// account -- two shoppers, one last suit of plate -- and failing after taking the money would be worse
    /// than failing before.
    /// </summary>
    public static string Buy(Character buyer, Item shelfItem, ItemRepository items,
                             CharacterRepository characters, PartyRepository parties, Party party, int quantity = 1,
                             bool unusableConfirmed = false)
    {
        if (!unusableConfirmed && NeedsUnusableConfirmation(buyer, shelfItem))
            return UnusableConfirmPrompt;

        quantity = Math.Max(1, quantity);
        var bought = 0;
        var spentCp = 0;
        string? failure = null;

        for (; bought < quantity; bought++)
        {
            failure = BuyOneUnit(buyer, shelfItem, items, characters, parties, party);
            if (failure != null)
                break;
            spentCp += CostInCopperPieces(shelfItem);
        }

        if (bought == 0)
            return failure!;

        var what = bought == 1 ? shelfItem.Name : $"{bought} x {shelfItem.Name}";
        var text = $"{buyer.Name} buys {what} for {FormatCostFromCopperPieces(spentCp)}.";
        return failure == null ? text : $"{text} {failure}";
    }

    // Null when one unit was bought, otherwise why not.
    private static string? BuyOneUnit(Character buyer, Item shelfItem, ItemRepository items,
                                      CharacterRepository characters, PartyRepository parties, Party party)
    {
        if (!InStock(shelfItem))
            return GoldOnly ? "YOU BOUGHT THE LAST ONE" : $"{shelfItem.Name} is out of stock.";

        var priceCp = CostInCopperPieces(shelfItem);
        var availableCp = ToCopperPieces(buyer);
        var purchased = CopyOf(shelfItem);

        // The original checks the 8-item limit before the price.
        if (GoldOnly && !buyer.CanCarry(purchased))
            return WizardryIdentification.ShopCannotCarryMessage;

        if (availableCp < priceCp)
            return GoldOnly
                ? "YOU CANNOT AFFORD IT"
                : $"{buyer.Name} cannot afford {shelfItem.Name} ({FormatCostFromCopperPieces(priceCp)}).";

        if (!buyer.CanCarry(purchased))
            return buyer.CannotCarryMessage;

        if (!items.TryAdjustStock(shelfItem.Name, -1))
            return $"Boltac cannot find another {shelfItem.Name}.";

        SubtractCopperPieces(buyer, priceCp);
        purchased.IsIdentified = true;
        purchased.IsCursed = false;
        buyer.TryReceiveItem(purchased);
        characters.Save(buyer);
        parties.Save(party);

        return null;
    }

    public static int TotalCopperPieces(Character c) => (int)Math.Min(ToCopperPieces(c), int.MaxValue);

    private static long ToCopperPieces(Character c)
    {
        checked
        {
            return c.CopperPieces
                   + c.SilverPieces * 10L
                   + (c.ElectrumPieces * 50L)
                   + (c.GoldPieces * 100)
                   + (c.PlatinumPieces * 500L);
        }
    }

    // Keeps the shop accounting in gp/sp/cp.
    private static void SetCopperPieces(Character c, long totalCp)
    {
        c.GoldPieces = totalCp / 100;
        c.SilverPieces = (int)(totalCp % 100 / 10);
        c.CopperPieces = (int)(totalCp % 10);
        c.PlatinumPieces = 0;
        c.ElectrumPieces = 0;
    }

    private static void SubtractCopperPieces(Character c, int costCp)
        => SetCopperPieces(c, Math.Max(0, ToCopperPieces(c) - Math.Max(0, costCp)));

    private static long ToSilverPieces(Character c)
    {
        checked
        {
            return c.CopperPieces / 10
                   + c.SilverPieces
                   + (c.ElectrumPieces * 5L)
                   + (c.GoldPieces * 10)
                   + (c.PlatinumPieces * 50L);
        }
    }

    /// <summary>
    /// Buys an item back off a character, unequipping it first when it is being worn.
    ///
    /// The console asks twice before selling something equipped, which is right for a numbered list where 3 and
    /// 4 are next to each other. From the table the item was named on the button that was pressed, so the click
    /// IS the confirmation -- but the label has to say it is equipped, and it does.
    /// </summary>
    public static string Sell(Character seller, Item item, EquipmentSlot? equippedIn, ItemRepository items,
                             CharacterRepository characters, PartyRepository parties, Party party)
    {
        var priceSp = SellPriceInSilverPieces(item);

        if (RefusesCursedSale(item))
            return CursedSaleRefusal;

        if (equippedIn.HasValue)
        {
            var equipped = seller.Equipment[equippedIn.Value];
            if (equipped == null)
                return $"{item.Name} is not in {equippedIn.Value} after all.";

            if (equipped.IsCursed)
                return $"{equipped.Name} is cursed and cannot be taken off. Have the curse removed first.";

            EquipmentManager.Unequip(seller, equippedIn.Value);
            seller.Inventory.Remove(equipped);
        }
        else if (!seller.Inventory.Remove(item))
        {
            return $"{seller.Name} no longer has {item.Name}.";
        }

        AddSilverPieces(seller, priceSp);
        items.TryAdjustStock(item.Name, +1);
        characters.Save(seller);
        parties.Save(party);

        return $"{seller.Name} sells {item.Name} for {FormatCostFromSilverPieces(priceSp)}.";
    }

    public static int TotalSilverPieces(Character c) => (int)Math.Min(ToSilverPieces(c), int.MaxValue);

    public static void AddSilverPieces(Character c, int amountSp)
        => SetCopperPieces(c, checked(ToCopperPieces(c) + Math.Max(0, amountSp) * 10));
}
