using Adnd.Core.Characters;

namespace Adnd.Core.Items;

/// <summary>
/// Torches, candles and lanterns held in the off hand. They need a Tinder Box to be lit, burn while lit as game time passes,
/// and a lantern burns oil: a flask of oil fills it for BurnMinutes. Torches and candles are used up.
/// </summary>
public static class LightSources
{
    public const string TinderBox = "Tinder Box";
    public const string OilFlask = "Oil, flask of";

    public static bool IsLightSource(Item? item) => Upgrade(item) && item!.BurnMinutes > 0;

    // Name, burn minutes, light radius, fuel: what a light looks like when it was saved before these fields existed.
    private static readonly (string Name, int Minutes, int Radius, string Fuel)[] KnownLights =
    {
        ("Torch", 60, 14, ""),
        ("Candle, tallow", 120, 6, ""),
        ("Candle, wax", 240, 6, ""),
        ("Lantern, hooded", 240, 70, OilFlask),
        ("Lantern, bullseye", 240, 100, OilFlask),
    };

    /// <summary>Gives an old saved torch, candle or lantern its burn data; returns false for a null item.</summary>
    private static bool Upgrade(Item? item)
    {
        if (item == null)
            return false;
        if (item.Type != ItemType.Misc)
            return true;

        foreach (var (name, minutes, radius, fuel) in KnownLights)
            if (string.Equals(item.Name, name, StringComparison.OrdinalIgnoreCase))
            {
                item.LightRadius = radius;
                if (item.BurnMinutes > 0)
                    break;
                item.BurnMinutes = minutes;
                item.FuelItem = fuel;
                if (item.StackSize < 2 && fuel.Length == 0) item.StackSize = 20;
                break;
            }

        return true;
    }

    public static bool IsFuel(Item? item) => item != null && item.Name.StartsWith(OilFlask, StringComparison.OrdinalIgnoreCase);

    // Bought in quantities: the shop asks how many.
    public static bool IsBoughtInQuantity(Item? item) =>
        item != null && ((IsLightSource(item) && string.IsNullOrEmpty(item.FuelItem)) || IsFuel(item));

    public static bool IsTinderBox(Item? item) =>
        item != null && item.Name.StartsWith(TinderBox, StringComparison.OrdinalIgnoreCase);

    /// <summary>Using a Tinder Box lights the light in the off hand (one that is not lit yet).</summary>
    public static bool CanUseTinderBox(Character c, Item? item) =>
        IsTinderBox(item) && Held(c) is { IsLit: false };

    /// <summary>
    /// Inventory entries as shown to the player: identical untouched items that stack (StackSize above 1) share
    /// one entry of at most StackSize units. Index is the first unit's place in the pack.
    /// </summary>
    public static List<(int Index, int Units)> StackedEntries(Character c)
    {
        var entries = new List<(int Index, int Units)>();
        var open = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (var i = 0; i < c.Inventory.Count; i++)
        {
            var it = c.Inventory[i];
            var stacks = it.StackSize > 1 && it.Quantity == 0 && !it.IsLit && it.BurnMinutesLeft == null && it.IsIdentified;
            if (stacks && open.TryGetValue(it.Name, out var at) && entries[at].Units < it.StackSize)
            {
                entries[at] = (entries[at].Index, entries[at].Units + 1);
                continue;
            }

            if (stacks)
                open[it.Name] = entries.Count;
            entries.Add((i, 1));
        }

        return entries;
    }

    public static bool HasTinderBox(Character c) =>
        c.Inventory.Any(i => i.Name.StartsWith(TinderBox, StringComparison.OrdinalIgnoreCase));

    public static Item? Held(Character c) =>
        c.Equipment.TryGetValue(EquipmentSlot.OffHand, out var item) && IsLightSource(item) ? item : null;

    public static bool CanToggle(Character c)
    {
        var held = Held(c);
        return held != null && (held.IsLit || HasTinderBox(c));
    }

    /// <summary>Minutes of light left in the item (a lantern with no oil in it has none).</summary>
    public static double MinutesLeft(Item item) =>
        item.BurnMinutesLeft ?? (string.IsNullOrEmpty(item.FuelItem) ? item.BurnMinutes : 0);

    public static string Describe(Item item)
    {
        var left = MinutesLeft(item);
        var text = string.IsNullOrEmpty(item.FuelItem)
            ? $"burns {FormatMinutes(left)}{(item.BurnMinutesLeft.HasValue ? " left" : "")}"
            : $"burns oil, {(left > 0 ? FormatMinutes(left) + " of oil left" : "no oil in it")}";
        return item.IsLit ? $"lit, {text}" : text;
    }

    public static string FormatMinutes(double minutes)
    {
        var m = (int)Math.Ceiling(Math.Max(0, minutes));
        return m >= 60 ? $"{m / 60}h {m % 60:00}m" : $"{m} min";
    }

    /// <summary>Lights or puts out the light held in the off hand.</summary>
    public static string Toggle(Character c)
    {
        var held = Held(c);
        if (held == null)
            return $"{c.Name} holds nothing that gives light.";

        if (held.IsLit)
        {
            held.IsLit = false;
            return $"{c.Name} puts out the {held.Name}.";
        }

        if (!HasTinderBox(c))
            return $"{c.Name} needs a Tinder Box to light the {held.Name}.";

        if (!string.IsNullOrEmpty(held.FuelItem) && MinutesLeft(held) <= 0 && !Refuel(c, held))
            return $"{c.Name} has no flask of oil for the {held.Name}.";

        held.IsLit = true;
        return $"{c.Name} lights the {held.Name}.";
    }

    private static bool Refuel(Character c, Item lantern)
    {
        var flask = c.Inventory.FirstOrDefault(IsFuel);
        if (flask == null)
            return false;

        c.Inventory.Remove(flask);
        lantern.BurnMinutesLeft = MinutesLeft(lantern) + lantern.BurnMinutes;
        return true;
    }

    /// <summary>Burns the lit light for the game minutes that passed; returns what happened (ran out, refilled).</summary>
    public static List<string> Burn(Character c, double minutes)
    {
        var messages = new List<string>();
        var held = Held(c);
        if (held == null || !held.IsLit || minutes <= 0)
            return messages;

        var left = MinutesLeft(held) - minutes;
        held.BurnMinutesLeft = left;
        if (left > 0)
            return messages;

        if (!string.IsNullOrEmpty(held.FuelItem))
        {
            held.BurnMinutesLeft = 0;
            if (Refuel(c, held))
            {
                held.BurnMinutesLeft = System.Math.Min((double)held.BurnMinutes, (held.BurnMinutesLeft ?? 0) + left);
                messages.Add($"{c.Name} refills the {held.Name} with a flask of oil.");
            }
            else
            {
                held.IsLit = false;
                messages.Add($"The {held.Name} of {c.Name} runs out of oil and goes dark.");
            }

            return messages;
        }

        EquipmentManager.Unequip(c, EquipmentSlot.OffHand);
        c.Inventory.Remove(held);
        messages.Add($"The {held.Name} of {c.Name} burns out.");
        return messages;
    }
}
