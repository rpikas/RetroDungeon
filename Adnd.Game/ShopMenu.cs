using System;
using System.Linq;
using Adnd.Data.Items;
using Adnd.Data.Party;
using Adnd.Data.Characters;
using Adnd.Core.Characters;
using Adnd.Core.Items;
using Adnd.Core.Wizardry;

namespace Adnd.Game;

public class ShopMenu
{
    private readonly ItemRepository _itemRepo = new("Data/Items");
    private readonly PartyRepository _partyRepo = new("Data/Party");
    private readonly CharacterRepository _charRepo = new("Data/Characters");

    private readonly Adnd.Game.Viewer.TabletopViewerBridge _viewer = new();
    private Adnd.Game.Viewer.ShopSession? _session;

    /// <summary>
    /// The table's view of the shop. Held on the menu rather than made per call, because Show() calls itself to
    /// page the console's list and a fresh session each time would throw away which page the TABLE was on.
    /// </summary>
    private Adnd.Game.Viewer.ShopSession Session =>
        _session ??= new Adnd.Game.Viewer.ShopSession(_itemRepo, _charRepo, _partyRepo);

    /// <summary>
    /// What is on the shelves right now, for the hub to draw while the party is merely standing outside.
    ///
    /// The same list the shop itself publishes, from the same session, so the goods do not change the moment
    /// somebody walks in -- which is exactly the kind of difference two separate lists would eventually grow.
    /// </summary>
    public System.Collections.Generic.List<object> DisplayWares() => Session.Wares();

    private void PublishShop()
    {
        if (!_viewer.Enabled)
            return;

        _viewer.PublishTown("Shop", Session.Members(), Session.Prompt(), Session.Wares());
    }

    /// <summary>Says what just happened on both surfaces, and waits to be acknowledged on either.</summary>
    private void Report()
    {
        var events = Session.TakeEvents();
        if (events.Count == 0)
            return;

        foreach (var line in events)
            Console.WriteLine(line);

        var text = string.Join(Environment.NewLine, events);
        // The counter stays laid out while the message is up: what just changed hands is the thing worth seeing.
        _viewer.PublishTown("Shop", Session.Members(), Adnd.Game.Viewer.ViewerMessage.Prompt(text), Session.Wares());

        while (true)
        {
            var (_, command) = AwaitChoice();
            if (command == null || command == "continue" || command == "back")
                return;
        }
    }

    /// <summary>A key at the console or a click on the table, whichever comes first.</summary>
    private (ConsoleKey Key, string? Command) AwaitChoice()
    {
        while (true)
        {
            if (Console.KeyAvailable) return (Console.ReadKey(true).Key, null);

            var command = _viewer.TryTakeCommandAsync().GetAwaiter().GetResult();
            if (command != null) return (default, command);

            System.Threading.Thread.Sleep(60);
        }
    }

    private Character? GetCurrentShopper(Adnd.Data.Party.Party party)
    {
        if (party == null) return null;
        if (party.Members == null || party.Members.Count == 0) return null;

        // Load roster into dictionary for fast lookup by name
        var roster = _charRepo.GetAll().ToDictionary(c => c.Name, c => c);

        if (party.CurrentShopperIndex >= 0 && party.CurrentShopperIndex < party.Members.Count)
        {
            var name = party.Members[party.CurrentShopperIndex];
            if (roster.TryGetValue(name, out var c))
                return c;
        }

        // Fallback to first available party member resolved from roster
        foreach (var name in party.Members)
            if (roster.TryGetValue(name, out var c))
                return c;

        return null;
    }

    private System.Collections.Generic.List<Character> ResolvePartyCharacters(Adnd.Data.Party.Party party)
    {
        var list = new System.Collections.Generic.List<Character>();
        var roster = _charRepo.GetAll().ToDictionary(c => c.Name, c => c);
        foreach (var name in party.Members)
            if (roster.TryGetValue(name, out var c))
                list.Add(c);
        return list;
    }

    public void Show(int startIndex, int numberOfItems=15,bool selectShopper=true)// default to 15 items shown in shop, used when entering shop
    {
        // If entering shop and there are at least two party members,
        // always ask which member should enter the shop.
        var initialParty = _partyRepo.Load();
        if ((initialParty.Members.Count >= 2) && (startIndex == 0) && selectShopper && !SelectShopper())
            return;

        var filter = ShopFilter.None;

        while (true)
        {
            Console.Clear();
            Console.WriteLine("=== SHOP ===\n");


            var party = _partyRepo.Load();
            var shopper = GetCurrentShopper(party);
            // One page can hold at most 26 rows, because a row is named by a single letter A-Z and
            // every letter has to mean exactly one visible item. The old limit of 48 needed a
            // second, lower-case range to label the overflow, which made 'a' and 'A' different
            // items on the same screen. Paging reaches the rest.
            if (numberOfItems > 26) numberOfItems = 26;
            // Fit the page to the window: everything except the item rows takes about 22 lines.
            if (TermConsole.VisibleRows > 0)
                numberOfItems = Math.Clamp(TermConsole.VisibleRows - 22, 5, 26);

            if (shopper != null)
                Console.WriteLine($"Shopper: {shopper.Name} - GP: {shopper.GoldPieces}\n");
            else
                Console.WriteLine("No party members.\n");

            var items = Shop.Stock(_itemRepo, filter);

            Console.WriteLine(filter == ShopFilter.None
                ? "Items available for purchase:\n"
                : $"Items available for purchase (filter: {filter.Label()}):\n");

            // The options go in a left column (under the picture when there is one) and the item rows get the text area.
            var sideMenu = TermConsole.Host != null;
            var withPicture = TermConsole.CityPicture != null;
            if (sideMenu && TermConsole.VisibleRows > 0)
                numberOfItems = Math.Clamp(TermConsole.VisibleRows - 8, 5, 26);

            for (int i = startIndex; ((i < items.Count) && (i < startIndex + numberOfItems)); i++)
          //      for (int i = 0; (i < items.Count && i < numberOfItems); i++)
                {
                    var it = items[i];
                    var notEquipableTag = shopper != null && !Shop.IsUsableBy(shopper, it) ? " - (Not Usable)" : string.Empty;
                    var stockText = GetStockDisplay(it);
                    var label = GetShopLabel(i - startIndex);
                    var statText = Shop.FormatBoltacItemStat(it);
                    var statSegment = string.IsNullOrWhiteSpace(statText) ? string.Empty : $" - {statText}";
                    var stockSegment = withPicture ? string.Empty : $" - Stock: {stockText}";
                    Console.WriteLine($"{label}. {it.Name}{notEquipableTag}{statSegment} - Cost: {Shop.FormatCost(it)}{stockSegment}");
            }

            var menu = new List<string> { "B)uy Items", "S)ell Items", "E)quip Items", "U)nequip Items" };
            if (Adnd.Core.Config.GameRulesProvider.Current.Rules == Adnd.Core.Config.Ruleset.Wizardry)
                menu.Add("A)ppraise Items");
            menu.Add("R)emove curse");
            menu.Add("P)ool Gold");
            menu.Add("C)hoose a Different Shopper");
            if (startIndex + numberOfItems < items.Count) menu.Add("N)ext items in shop");
            if (startIndex > 0) menu.Add("G)o to previous items in shop");
            menu.Add("I)nitial items in shop");
            menu.Add("F)ilter items in shop");
            menu.Add("L↵eave");
            if (_viewer.Enabled)
                menu.Add("(or trade from the table)");

            if (sideMenu)
                TermConsole.SideLines = menu.ToArray();
            else
            {
                Console.WriteLine();
                foreach (var line in menu) Console.WriteLine(line);
            }

            PublishShop();

            // Both surfaces live at once, as in the maze, a fight and the temple. The console keeps its own way
            // out, so a viewer that has been closed cannot trap the party at the counter.
            var (key, command) = AwaitChoice();

            if (command != null)
            {
                if (command == "back") break;

                if (Session.Apply(command))
                {
                    PublishShop();
                    Report();
                }

                continue;
            }

            if (key == ConsoleKey.B) BuyItems(startIndex, numberOfItems, filter);
            else if (key == ConsoleKey.S) SellItems();
            else if (key == ConsoleKey.E) EquipItems(equip: true);
            else if (key == ConsoleKey.U) EquipItems(equip: false);
            else if (key == ConsoleKey.A && Adnd.Core.Config.GameRulesProvider.Current.Rules == Adnd.Core.Config.Ruleset.Wizardry) IdentifyItems();
            else if (key == ConsoleKey.R) UncurseItems();
            else if (key == ConsoleKey.P) PoolGoldToCurrentShopper();
            else if (key == ConsoleKey.C) SelectShopper();
            else if (key == ConsoleKey.N)
            {
                startIndex = Math.Min(items.Count - 1, startIndex + numberOfItems);
                continue;
            }
            else if ((key == ConsoleKey.G) && (startIndex > 0))
            {
                startIndex = Math.Max(0, startIndex - numberOfItems);
                continue;
            }
            else if (key == ConsoleKey.I)
            {
                startIndex = 0;
                continue;
            }
            else if (key == ConsoleKey.F)
            {
                filter = ChooseFilter(filter);
                startIndex = 0;
                continue;
            }
            else if (key == ConsoleKey.L || key == ConsoleKey.Escape || key == ConsoleKey.Enter) break;

        }
    }

    private void UncurseItems()
    {
        var party = _partyRepo.Load();
        var shopper = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).FirstOrDefault();
        if (shopper == null)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        var wizardry = Adnd.Core.Config.GameRulesProvider.Current.Rules == Adnd.Core.Config.Ruleset.Wizardry;
        var cursed = shopper.Equipment.Values.Where(i => i != null && i.IsCursed).Select(i => i!)
            .Concat(wizardry ? shopper.Inventory.Where(i => i.IsCursed) : Enumerable.Empty<Item>())
            .Distinct().ToList();

        Console.Clear();
        Console.WriteLine($"=== REMOVE CURSE ===\nShopper: {shopper.Name} - Gold: {shopper.GoldPieces} gp\n");
        if (cursed.Count == 0)
        {
            Console.WriteLine(wizardry ? "** THAT IS NOT A CURSED ITEM **" : "No equipped item is cursed.");
            Console.ReadKey(true);
            return;
        }

        for (int i = 0; i < cursed.Count; i++)
            Console.WriteLine($"{i + 1}. {cursed[i].DisplayName} (uncurse for {WizardryIdentification.ShopUncurseCost(cursed[i])} gp)");

        Console.Write("\nChoose # (Enter to leave): ");
        if (!int.TryParse((Console.ReadLine() ?? string.Empty).Trim(), out var idx) || idx < 1 || idx > cursed.Count)
            return;

        var item = cursed[idx - 1];
        var cost = WizardryIdentification.ShopUncurseCost(item);
        if (shopper.GoldPieces < cost)
        {
            Console.WriteLine($"{shopper.Name} cannot afford {cost} gp.");
            Console.ReadKey(true);
            return;
        }

        shopper.GoldPieces -= cost;
        EquipmentManager.RemoveCurse(item);
        if (wizardry)
        {
            // The original uncurse takes the cursed item out of the pack altogether.
            foreach (var kv in shopper.Equipment.Where(e => ReferenceEquals(e.Value, item)).ToList())
                EquipmentManager.Unequip(shopper, kv.Key);
            shopper.Inventory.Remove(item);
            _charRepo.Save(shopper);
            Console.WriteLine($"\nThe curse is lifted and {item.Name} is taken away (paid {cost} gp).");
            Console.ReadKey(true);
            return;
        }

        _charRepo.Save(shopper);
        Console.WriteLine($"\nThe curse on {item.Name} is lifted (paid {cost} gp). It can be unequipped now.");
        Console.ReadKey(true);
    }

    private void IdentifyItems()
    {
        var party = _partyRepo.Load();
        var shopper = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).FirstOrDefault();
        if (shopper == null)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        var unknown = shopper.Equipment.Values.Where(i => i != null && !i.IsIdentified).Select(i => i!)
            .Concat(shopper.Inventory.Where(i => !i.IsIdentified)).ToList();

        Console.Clear();
        Console.WriteLine($"=== APPRAISE ITEMS ===\nShopper: {shopper.Name} - Gold: {shopper.GoldPieces} gp\n");
        if (unknown.Count == 0)
        {
            Console.WriteLine("No unidentified items.");
            Console.ReadKey(true);
            return;
        }

        for (int i = 0; i < unknown.Count; i++)
            Console.WriteLine($"{i + 1}. {unknown[i].DisplayName} (identify for {WizardryIdentification.ShopIdentifyCost(unknown[i])} gp)");

        Console.Write("\nChoose # (Enter to leave): ");
        if (!int.TryParse((Console.ReadLine() ?? string.Empty).Trim(), out var idx) || idx < 1 || idx > unknown.Count)
            return;

        var item = unknown[idx - 1];
        var cost = WizardryIdentification.ShopIdentifyCost(item);
        if (shopper.GoldPieces < cost)
        {
            Console.WriteLine($"{shopper.Name} cannot afford {cost} gp.");
            Console.ReadKey(true);
            return;
        }

        shopper.GoldPieces -= cost;
        item.IsIdentified = true;
        _charRepo.Save(shopper);
        Console.WriteLine($"\nIdentified: {item.Name} (paid {cost} gp).");
        Console.ReadKey(true);
    }

    private void PoolGoldToCurrentShopper()
    {
        var party = _partyRepo.Load();
        var shopper = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).FirstOrDefault();

        if (shopper == null)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        var members = ResolvePartyCharacters(party);
        if (members.Count == 0)
        {
            Console.WriteLine("No resolved party members.");
            Console.ReadKey(true);
            return;
        }

        long pooled = 0;
        foreach (var member in members)
        {
            if (string.Equals(member.Name, shopper.Name, StringComparison.OrdinalIgnoreCase))
                continue;

            pooled += member.GoldPieces;
            member.GoldPieces = 0;
            _charRepo.Save(member);
        }

        shopper.GoldPieces += pooled;
        _charRepo.Save(shopper);

    }


    private static ShopFilter ChooseFilter(ShopFilter current)
    {
        Console.WriteLine("\nFilter items:");
        Console.WriteLine("N) No filter");
        Console.WriteLine("A) Armor and shields");
        Console.WriteLine("W) Weapons");
        Console.WriteLine("O) Other");
        Console.Write("Choose: ");
        var previousClickHandler = Console.ClickHandler;
        Console.ClickHandler = (text, _) =>
        {
            var line = text.Trim();
            if (line.Length >= 2 && line[1] == ')' && "NAWO".Contains(char.ToUpperInvariant(line[0])))
            {
                Console.EnqueueText(line[0].ToString());
                return true;
            }

            return false;
        };
        try
        {
            return Console.ReadKey(true).Key switch
            {
                ConsoleKey.N => ShopFilter.None,
                ConsoleKey.A => ShopFilter.ArmorAndShields,
                ConsoleKey.W => ShopFilter.Weapons,
                ConsoleKey.O => ShopFilter.Other,
                _ => current
            };
        }
        finally
        {
            Console.ClickHandler = previousClickHandler;
        }
    }

    private void BuyItems(int startIndex, int numberOfItems, ShopFilter filter)
    {
        var items = Shop.Stock(_itemRepo, filter);
        var party = _partyRepo.Load();

        if (party.Members.Count == 0)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        var buyer = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).First();

        string? note = null;
        while (true)
        {
            Console.Clear();
            Console.WriteLine($"=== BUY ITEMS ===\nShopper: {buyer.Name} - Money: {Shop.FormatMoney(buyer)}\n");
            if (note != null)
                Console.WriteLine($"{note}\nYou can keep buying: choose another item below.\n");

            for (int i = startIndex; ((i < items.Count) && (i < startIndex + numberOfItems)); i++)
            {
                var it = items[i];
                var notEquipableTag = !Shop.IsUsableBy(buyer, it) ? " (Not Usable)" : string.Empty;
                var stockText = GetStockDisplay(it);
                var label = GetShopLabel(i - startIndex);
                Console.WriteLine($"{label}. {it.Name}{notEquipableTag} ({Shop.FormatCost(it)}) - Stock: {stockText}");
            }

            var hasNext = startIndex + numberOfItems < items.Count;
            var hasPrev = startIndex > 0;
            Console.WriteLine();
            Console.WriteLine("A-Z buy that item");
            if (hasNext) Console.WriteLine("> Next page");
            if (hasPrev) Console.WriteLine("< Previous page");
            Console.WriteLine("Enter Leave (without buying)");
            Console.Write("Choose: ");
            Console.ClickableLetters = true;
            var previousClickHandler = Console.ClickHandler;
            Console.ClickHandler = (text, _) =>
            {
                var line = text.Trim();
                if (line.StartsWith("> Next page", StringComparison.Ordinal)) Console.EnqueueText(">");
                else if (line.StartsWith("< Previous page", StringComparison.Ordinal)) Console.EnqueueText("<");
                else if (line.StartsWith("Enter Leave", StringComparison.Ordinal)) Console.EnqueueText("\r");
                else return false;
                return true;
            };
            try
            {
                var key = Console.ReadKey(true);
                if (key.Key is ConsoleKey.Enter or ConsoleKey.Escape)
                    return;

                if (hasNext && (key.KeyChar is '>' or '.' || key.Key is ConsoleKey.PageDown or ConsoleKey.RightArrow))
                {
                    startIndex += numberOfItems;
                    continue;
                }

                if (hasPrev && (key.KeyChar is '<' or ',' || key.Key is ConsoleKey.PageUp or ConsoleKey.LeftArrow))
                {
                    startIndex = Math.Max(0, startIndex - numberOfItems);
                    continue;
                }

                var ch = char.ToUpperInvariant(key.KeyChar);
                if (ch >= 'A' && ch <= 'Z' && ch - 'A' < numberOfItems && startIndex + (ch - 'A') < items.Count)
                {
                    note = BuyOne(items[startIndex + (ch - 'A')], buyer, party);
                    items = Shop.Stock(_itemRepo, filter);
                    party = _partyRepo.Load();
                    buyer = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).First();
                    continue;
                }
                note = "Invalid.";
            }
            finally
            {
                Console.ClickableLetters = false;
                Console.ClickHandler = previousClickHandler;
            }
        }
    }

    /// <summary>Tries to buy one item and returns the text to show about it.</summary>
    private string BuyOne(Item it, Character buyer, Party party)
    {
        var quantity = 1;
        if (LightSources.IsBoughtInQuantity(it))
        {
            Console.Write($"\nHow many {it.Name}? (1-99, Enter = 1): ");
            var raw = (Console.ReadLine() ?? string.Empty).Trim();
            if (raw.Length > 0 && !int.TryParse(raw, out quantity))
                return "Invalid quantity.";
            if (quantity < 1)
                return "Nothing bought.";
            quantity = Math.Min(quantity, 99);
        }

        var unusableConfirmed = false;
        if (Shop.NeedsUnusableConfirmation(buyer, it))
        {
            Console.Write($"\n{Shop.UnusableConfirmPrompt} ? ");
            var answer = Console.ReadKey(true).Key;
            if (answer != ConsoleKey.Y)
                return Shop.UnusableDeclined;
            unusableConfirmed = true;
        }

        var before = Shop.FormatMoney(buyer);
        var result = Shop.Buy(buyer, it, _itemRepo, _charRepo, _partyRepo, party, quantity, unusableConfirmed);
        return $"Money before: {before}{Environment.NewLine}{result}{Environment.NewLine}Money after: {Shop.FormatMoney(buyer)}";
    }

    /// <summary>
    /// Letter shown beside an item, counted from the top of the page rather than the top of the
    /// whole catalogue, so the first row on screen is always A. Only one page is ever visible, so
    /// there is nothing for a second lettering range to reach.
    /// </summary>
    private static string GetShopLabel(int indexOnPage)
    {
        if (indexOnPage >= 0 && indexOnPage < 26)
            return ((char)('A' + indexOnPage)).ToString();

        return "?";
    }

    /// <summary>
    /// Read a letter and turn it into an index into the full item list.
    ///
    /// Case-insensitive on purpose. The labels are printed as capitals, and typing the letter you
    /// can see without holding Shift used to mean something else entirely: 'a' was item 27, not
    /// item 1. On a short list that produced "Invalid" for every lowercase key, and on a longer one
    /// it silently bought an item from a page you were not looking at.
    ///
    /// The letter is relative to the page on display, so it selects the row beside it whatever page
    /// you are on.
    /// </summary>
    private static int? ReadShopLetterIndex(int startIndex, int pageSize, int count)
    {
        var key = Console.ReadKey(true);
        if (key.Key == ConsoleKey.Enter)
            return null;

        var ch = char.ToUpperInvariant(key.KeyChar);
        if (ch < 'A' || ch > 'Z')
            return null;

        var indexOnPage = ch - 'A';
        if (indexOnPage >= pageSize)
            return null;

        var idx = startIndex + indexOnPage;
        if (idx < 0 || idx >= count)
            return null;

        return idx;
    }

    /// <summary>Returns false when the player chose to leave instead of picking a shopper.</summary>
    private bool SelectShopper()
    {
        var party = _partyRepo.Load();
        if (party.Members.Count == 0)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return true;
        }

        Console.Clear();
        Console.WriteLine("Choose who will enter the shop:\n");

        // Build list of resolved party members (filter out not-found characters)
        var resolvedMembers = new System.Collections.Generic.List<Character>();
        foreach (var name in party.Members)
        {
            var ch = _charRepo.GetAll().FirstOrDefault(c => c.Name == name);
            if (ch != null)
                resolvedMembers.Add(ch);
        }

        if (resolvedMembers.Count == 0)
        {
            Console.WriteLine("No valid party members found.");
            Console.ReadKey(true);
            return true;
        }

        if (resolvedMembers.Count == 1)
        {
            party.CurrentShopperIndex = party.Members.IndexOf(resolvedMembers[0].Name);
            _partyRepo.Save(party);
            return true;
        }

        for (int i = 0; i < resolvedMembers.Count; i++)
        {
            var member = resolvedMembers[i];
            var cls = member.Classes != null && member.Classes.Count > 0
                ? string.Join("/", member.Classes.Select(cc => cc.ToDisplayString()))
                : member.Class.ToDisplayString();

            Console.WriteLine($"{i + 1}. {member.Name} ({cls}) - GP: {member.GoldPieces}");
        }

        Console.WriteLine("\nL↵eave");
        Console.Write("Choose # or L: ");
        Console.ClickableNumberDigits = 1;
        int? sel = null;
        try
        {
            while (true)
            {
                var keyInfo = Console.ReadKey(true);
                if (keyInfo.Key is ConsoleKey.L or ConsoleKey.Escape or ConsoleKey.Enter)
                    return false;

                if (keyInfo.KeyChar >= '1' && keyInfo.KeyChar <= '9' && keyInfo.KeyChar - '0' <= resolvedMembers.Count)
                {
                    sel = keyInfo.KeyChar - '0';
                    break;
                }
            }
        }
        finally
        {
            Console.ClickableNumberDigits = 0;
        }

        if (sel.HasValue)
        {
            // Find the index of the selected character in the original party.Members list
            var selectedChar = resolvedMembers[sel.Value - 1];
            party.CurrentShopperIndex = party.Members.IndexOf(selectedChar.Name);
            _partyRepo.Save(party);
            // No confirmation message; return directly to shop
        }
        else
        {
            Console.WriteLine("Invalid.");
            Console.ReadKey(true);
        }

        return true;
    }

    private void SellItems()
    {
        var party = _partyRepo.Load();
        var seller = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).FirstOrDefault();

        if (seller == null)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        if (seller.Inventory.Count == 0)
        {
            Console.WriteLine("Inventory empty.");
            Console.ReadKey(true);
            return;
        }

        Console.Clear();
        Console.WriteLine($"=== SELL ITEMS ===\nShopper: {seller.Name} - Gold: {seller.GoldPieces} gp\n");

        var entries = new System.Collections.Generic.List<(Item item, bool equipped, EquipmentSlot? slot)>();

        foreach (var kv in seller.Equipment)
        {
            if (kv.Value != null)
                entries.Add((kv.Value, true, kv.Key));
        }

        foreach (var it in seller.Inventory)
        {
            entries.Add((it, false, null));
        }

        if (entries.Count == 0)
        {
            Console.WriteLine("No items to sell.");
            Console.ReadKey(true);
            return;
        }

        for (int i = 0; i < entries.Count; i++)
        {
            var e = entries[i];
            var priceSp = Shop.SellPriceInSilverPieces(e.item);
            var priceText = Shop.FormatCostFromSilverPieces(priceSp);
            if (e.equipped)
                Console.WriteLine($"{i + 1}. [EQUIPPED:{e.slot}] {e.item.DisplayName} (sell {priceText})");
            else
                Console.WriteLine($"{i + 1}. {e.item.DisplayName} (sell {priceText})");
        }

        Console.WriteLine("A) Sell all unequipped items");
        Console.Write("\nChoose # or A: ");
        var raw = (Console.ReadLine() ?? string.Empty).Trim();

        if (string.Equals(raw, "A", StringComparison.OrdinalIgnoreCase))
        {
            var equippedSet = new HashSet<Item>(seller.Equipment.Values.Where(v => v != null)!);
            var toSell = seller.Inventory
                .Where(i => i != null && !equippedSet.Contains(i) && !Shop.RefusesCursedSale(i))
                .ToList();

            if (toSell.Count == 0)
            {
                Console.WriteLine("No unequipped items to sell.");
                Console.ReadKey(true);
                return;
            }

            var totalSp = toSell.Sum(Shop.SellPriceInSilverPieces);
            Console.WriteLine($"Sell {toSell.Count} items for {Shop.FormatCostFromSilverPieces(totalSp)}? (Y/N)");
            var confirmAll = Console.ReadKey(true).Key;
            if (confirmAll != ConsoleKey.Y)
            {
                Console.WriteLine("Sale cancelled.");
                Console.ReadKey(true);
                return;
            }

            foreach (var item in toSell)
            {
                seller.Inventory.Remove(item);
                Shop.AddSilverPieces(seller, Shop.SellPriceInSilverPieces(item));
                _itemRepo.TryAdjustStock(item.Name, +1);
            }

            Console.WriteLine($"Sold {toSell.Count} items for {Shop.FormatCostFromSilverPieces(totalSp)}.");
            Console.WriteLine($"Gold after: {Shop.FormatPurse(seller)}");
            _charRepo.Save(seller);
            _partyRepo.Save(party);
            Console.WriteLine();
            Console.WriteLine("Press any key to continue...");
            Console.ReadKey(true);
            return;
        }

        if (int.TryParse(raw, out int idx) && idx >= 1 && idx <= entries.Count)
        {
            var entry = entries[idx - 1];
            var it = entry.item;
            Console.WriteLine($"Gold before: {Shop.FormatPurse(seller)}");
            var sellPriceSp = Shop.SellPriceInSilverPieces(it);
            var sellPriceText = Shop.FormatCostFromSilverPieces(sellPriceSp);

            if (Shop.RefusesCursedSale(it))
            {
                Console.WriteLine(Shop.CursedSaleRefusal);
                Console.ReadKey(true);
                return;
            }

            if (entry.equipped && entry.slot.HasValue)
            {
                Console.WriteLine($"{it.Name} is currently equipped in {entry.slot}. Unequip to inventory and then sell? (Y/N)");
                var key = Console.ReadKey(true).Key;
                if (key != ConsoleKey.Y)
                {
                    Console.WriteLine("Sale cancelled.");
                    Console.ReadKey(true);
                    return;
                }

                var slot = entry.slot.Value;
                var equippedItem = seller.Equipment[slot];
                if (equippedItem == null)
                {
                    Console.WriteLine("Unexpected: item not found in equipment.");
                    Console.ReadKey(true);
                    return;
                }

                if (equippedItem.IsCursed)
                {
                    Console.WriteLine($"{equippedItem.Name} is cursed and cannot be taken off. Have the curse removed first.");
                    Console.ReadKey(true);
                    return;
                }

                EquipmentManager.Unequip(seller, slot);

                Console.WriteLine($"Unequipped {equippedItem.Name} to inventory. Sell for {sellPriceText}? (Y/N)");
                var key2 = Console.ReadKey(true).Key;
                if (key2 != ConsoleKey.Y)
                {
                    Console.WriteLine("Sale cancelled. Item remains in inventory.");
                    _charRepo.Save(seller);
                    _partyRepo.Save(party);
                    Console.ReadKey(true);
                    return;
                }

                seller.Inventory.Remove(equippedItem);
            }
            else
            {
                seller.Inventory.Remove(it);
            }

            Shop.AddSilverPieces(seller, sellPriceSp);
            _itemRepo.TryAdjustStock(it.Name, +1);
            Console.WriteLine($"Sold {it.Name} for {sellPriceText}.");
            Console.WriteLine($"Gold after: {Shop.FormatPurse(seller)}");
            _charRepo.Save(seller);
            _partyRepo.Save(party);
        }
        else Console.WriteLine("Invalid.");

        Console.WriteLine();
        Console.WriteLine("Press any key to continue...");
        Console.ReadKey(true);
    }

    private void EquipItems(bool equip)
    {
        var party = _partyRepo.Load();
        var c = GetCurrentShopper(party) ?? ResolvePartyCharacters(party).FirstOrDefault();

        if (c == null)
        {
            Console.WriteLine("No party members.");
            Console.ReadKey(true);
            return;
        }

        while (true)
        {
            Console.Clear();
            Console.WriteLine(equip ? "=== EQUIP ITEMS ===" : "=== UNEQUIP ITEMS ===");
            Console.WriteLine($"Shopper: {c.Name} - GP: {c.GoldPieces} gp\n");

            Console.WriteLine("Currently equipped:");
            foreach (var kv in c.Equipment.Where(e => Adnd.Core.Characters.EquipmentManager.IsSlotAvailable(e.Key)))
            {
                var slot = kv.Key;
                var it = kv.Value;
                if (it == null)
                    Console.WriteLine($" - {slot}: (empty)");
                else
                    Console.WriteLine($" - {slot}: {it.Name}");
            }

            if (equip)
            {
                // Equip goes straight to the inventory list; Enter there cancels and leaves.
                if (c.Inventory.Count == 0)
                {
                    Console.WriteLine("\nInventory empty.");
                    Console.WriteLine("\nL↵eave");
                    Console.ReadKey(true);
                    break;
                }

                if (!EquipmentHelper.PromptAndEquipItem(c, _charRepo))
                    break;

                continue;
            }

            // Unequip goes straight to the list of equipped items; Enter there cancels and leaves.
            var equipped = c.Equipment
                .Where(kv => kv.Value != null)
                .ToList();

            if (equipped.Count == 0)
            {
                Console.WriteLine("\nNo equipped items to unequip.");
                Console.WriteLine("\nL↵eave");
                Console.ReadKey(true);
                break;
            }

            Console.WriteLine("\nUnequip from:");
            for (int i = 0; i < equipped.Count; i++)
            {
                Console.WriteLine($"{i + 1}. {equipped[i].Key} ({equipped[i].Value!.Name})");
            }

            Console.Write("Choose # (Enter to leave): ");
            Console.ClickableNumberDigits = 1;
            int? sel;
            try { sel = InputHelper.ReadNumber(1, equipped.Count); }
            finally { Console.ClickableNumberDigits = 0; }
            if (!sel.HasValue)
                break;

            var slotToClear = equipped[sel.Value - 1].Key;
            if (equipped[sel.Value - 1].Value!.IsCursed)
            {
                Console.WriteLine("\nThat item is cursed and cannot be taken off until the curse is removed.");
                Console.ReadKey(true);
                continue;
            }

            if (EquipmentManager.Unequip(c, slotToClear))
                _charRepo.Save(c);
        }
    }

    /// <summary>See <see cref="Shop.IsEquipableBy"/> -- kept as a local name for the call sites here.</summary>
    private static bool IsEquipableBy(Character character, Item item) => Shop.IsEquipableBy(character, item);

    private static string GetStockDisplay(Item item) => Shop.StockDisplay(item);
}
