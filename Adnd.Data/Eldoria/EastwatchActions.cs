using Adnd.Core.Characters;
using Adnd.Core.Items;
using PartyState = Adnd.Data.Party.Party;

namespace Adnd.Data.Eldoria;

public static class EastwatchActions
{
    public const string KeyName = "Eastwatch Castle Key";
    private const string KeySource = "Eldoria:Eastwatch";
    // Must match the landmark coordinates in Eldoria/web/castlelayout.js.
    private const double CastleX = 320, CastleZ = 75, Wall = 48;
    private const CharacterStatus UnableToAct = CharacterStatus.Dead | CharacterStatus.Ashes |
        CharacterStatus.Lost | CharacterStatus.Out | CharacterStatus.Paralyzed |
        CharacterStatus.Petrified | CharacterStatus.Asleep | CharacterStatus.Swallowed;

    public static string Search(PartyState party, IReadOnlyList<Character> members, double x, double z, bool outdoors,
        out Character? finder)
    {
        finder = null;
        if (!outdoors)
            return "There is nothing to search for here.";
        var dx = Math.Abs(x - CastleX);
        var dz = Math.Abs(z - CastleZ);
        if (!double.IsFinite(x) || !double.IsFinite(z) || Math.Max(dx, dz) <= Wall || Math.Max(dx, dz) > 75)
            return "The party searches the area but finds nothing.";
        if (party.EastwatchGateOpen)
            return "The Eastwatch Castle gates are already open.";
        var holder = members.FirstOrDefault(c => c.Inventory.Any(IsKey));
        if (holder != null)
            return $"{holder.Name} already carries the Eastwatch Castle Key. Camp outside the gates and choose Use castle key.";

        var key = new Item
        {
            Name = KeyName,
            Type = ItemType.Misc,
            Weight = 1,
            Source = KeySource,
            IsShopBuyable = false,
            Description = "A heavy iron key for the gates of Eastwatch Castle."
        };
        finder = members.FirstOrDefault(c => CanAct(c) && c.CanCarry(key));
        if (finder == null)
            return "No one able to search can carry the key.";
        finder.Inventory.Add(key);
        party.EastwatchKeyFound = true;
        return $"{finder.Name} finds the Eastwatch Castle Key.";
    }

    public static string UseKey(PartyState party, IReadOnlyList<Character> members, double x, double z, bool outdoors)
    {
        var gateX = CastleX - Wall;
        if (!outdoors || !double.IsFinite(x) || !double.IsFinite(z) ||
            x < gateX - 15 || x > gateX || Math.Abs(z - CastleZ) > 9)
            return "The party must camp outside the Eastwatch Castle gates to use the key.";
        if (party.EastwatchGateOpen)
            return "The Eastwatch Castle gates are already open.";
        var holder = members.FirstOrDefault(c => CanAct(c) && c.Inventory.Any(IsKey));
        if (holder == null)
            return "No able party member has the Eastwatch Castle Key.";
        party.EastwatchGateOpen = true;
        return $"{holder.Name} uses the Eastwatch Castle Key. The gates open.";
    }

    private static bool CanAct(Character c) => c.CurrentHitPoints > 0 && (c.Status & UnableToAct) == 0;
    private static bool IsKey(Item item) => item.Name == KeyName && item.Source == KeySource;
}
