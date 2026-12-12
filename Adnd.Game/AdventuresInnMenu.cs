using System;
using System.Linq;
using Adnd.Core.Characters;
using Adnd.Core.Diagnostics;
using Adnd.Data.Characters;
using Adnd.Data.Party;

namespace Adnd.Game;

public sealed class AdventuresInnMenu
{
    private sealed record RoomOption(char Key, string Name, int CostPerWeek, int HealPerWeek);
    private enum PaymentMode
    {
        Individual,
        PooledPartyGold
    }

    private static readonly RoomOption[] AdndRooms =
    [
        new('A', "THE STABLES", 0, 7),
        new('B', "A COT", 10, 14),
        new('C', "ECONOMY ROOMS", 50, 42),
        new('D', "MERCHANT SUITES", 200, 140),
        new('E', "THE ROYAL SUITE", 500, 280)
    ];

    private static readonly RoomOption[] WizardryRooms = Adnd.Core.Wizardry.WizardryRules.InnRooms
        .Select((r, i) => new RoomOption((char)('A' + i), r.Name, r.FeePerWeek, r.HitPointsPerWeek))
        .ToArray();

    private static RoomOption[] Rooms =>
        Adnd.Core.Config.GameRulesProvider.Current.Rules == Adnd.Core.Config.Ruleset.Wizardry ? WizardryRooms : AdndRooms;

    private static void WriteRoomLines()
    {
        foreach (var r in Rooms)
        {
            var fee = r.CostPerWeek == 0 ? "(FREE!)" : $"{r.CostPerWeek} GP/WEEK";
            var heal = r.HealPerWeek == 0 ? "No healing." : $"Heals {r.HealPerWeek} HP per week.";
            Console.WriteLine($"{r.Key})  {r.Name} {fee} {heal}");
        }
    }

    private readonly PartyRepository _partyRepository = new("Data/Party");
    private readonly CharacterRepository _characterRepository = new("Data/Characters");

    public void Show()
    {
        while (true)
        {
            var party = _partyRepository.Load();
            var roster = _characterRepository.GetAll().ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);
            var members = party.Members
                .Where(name => roster.ContainsKey(name))
                .Select(name => roster[name])
                .ToList();

            Console.Clear();
            Console.WriteLine("=== ADVENTURES INN ===");

            if (members.Count == 0)
            {
                Console.WriteLine("No party members are available.");
                Console.WriteLine("Press any key...");
                Console.ReadKey(true);
                return;
            }

            Console.WriteLine("Who wants to rest?");
            for (int i = 0; i < members.Count; i++)
            {
                var c = members[i];
                var levelInfo = c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry
                    ? $"Lvl {c.Level}{(Adnd.Core.Characters.Progression.LevelUpService.HasPendingLevels(c) ? " (will gain a level!)" : "")}, "
                    : "";
                Console.WriteLine($"{i + 1}) {c.Name,-15} {levelInfo}HP {c.CurrentHitPoints}/{c.MaxHitPoints}, GP {c.GoldPieces}, Age {c.FormatAge()}");
            }

            Console.WriteLine("A)ll");
            Console.WriteLine("L↵eave the inn without resting");
            Console.Write("Choice: ");

            var whoKey = Console.ReadKey(true);
            var whoChar = char.ToUpperInvariant(whoKey.KeyChar);

            if (whoChar == 'L' || whoKey.Key == ConsoleKey.Escape || whoKey.Key == ConsoleKey.Enter)
                return;

            List<Character> selected;
            if (whoChar == 'A')
            {
                selected = members;
            }
            else if (char.IsDigit(whoChar))
            {
                var idx = (whoChar - '0') - 1;
                if (idx < 0 || idx >= members.Count)
                    continue;

                selected = [members[idx]];
            }
            else
            {
                continue;
            }

            var paymentMode = PaymentMode.Individual;
            var selectedIsSingleMember = selected.Count == 1;
            var selectedIsEntireParty = selected.Count == members.Count;

            RoomOption? room;
            if (selectedIsSingleMember)
            {
                (room, var pooled) = PromptRoom(allowPooling: members.Count > 1);
                if (room == null)
                    return;

                if (pooled)
                    paymentMode = PaymentMode.PooledPartyGold;
            }
            else if (selectedIsEntireParty)
            {
                room = PromptRoomOrSplitForWholeParty(members);
                if (room == null)
                    return;
            }
            else
            {
                (room, _) = PromptRoom(allowPooling: false);
                if (room == null)
                    return;
            }

            _leaveInn = false;
            ApplyRest(selected, members, room, paymentMode);

            if (_leaveInn)
                return;

            Console.WriteLine();
            Console.WriteLine("Rest completed. Press any key...");
            Console.ReadKey(true);
        }
    }

    private RoomOption? PromptRoomOrSplitForWholeParty(List<Character> members)
    {
        while (true)
        {
            Console.Clear();
            Console.WriteLine("=== ADVENTURES INN ===");
            Console.WriteLine("Choose room for the whole party:");
            WriteRoomLines();
            Console.WriteLine("S)plit gold among party members");
            Console.WriteLine("L↵eave the inn without resting.");
            Console.Write("Choice: ");

            var key = Console.ReadKey(true);
            var ch = char.ToUpperInvariant(key.KeyChar);
            if (ch == 'L' || key.Key == ConsoleKey.Escape || key.Key == ConsoleKey.Enter)
                return null;

            if (ch == 'S')
            {
                DistributeGoldEvenly(members);
                Console.WriteLine("Press any key...");
                Console.ReadKey(true);
                continue;
            }

            var room = Rooms.FirstOrDefault(r => r.Key == ch);
            if (room != null)
                return room;
        }
    }

    private static (RoomOption? Room, bool Pooled) PromptRoom(bool allowPooling)
    {
        var pooled = false;
        while (true)
        {
            Console.Clear();
            Console.WriteLine("=== ADVENTURES INN ===");
            Console.WriteLine("Choose room:");
            WriteRoomLines();
            if (allowPooling)
                Console.WriteLine($"P)ool gold (pay from party gold): {(pooled ? "ON" : "OFF")}");
            Console.WriteLine("L↵eave the inn without resting.");
            Console.Write("Room: ");

            var key = Console.ReadKey(true);
            var ch = char.ToUpperInvariant(key.KeyChar);
            if (ch == 'L' || key.Key == ConsoleKey.Escape || key.Key == ConsoleKey.Enter)
                return (null, false);

            if (allowPooling && ch == 'P')
            {
                pooled = !pooled;
                continue;
            }

            var room = Rooms.FirstOrDefault(r => r.Key == ch);
            if (room != null)
                return (room, pooled);
        }
    }

    private void ApplyRest(List<Character> selectedMembers, List<Character> partyMembers, RoomOption room, PaymentMode paymentMode)
    {
        foreach (var c in selectedMembers)
        {
            if (_leaveInn)
                return;

            var hpMissing = Math.Max(0, c.MaxHitPoints - c.CurrentHitPoints);
            var healPerWeek = room.HealPerWeek;
            var weeksNeeded = hpMissing <= 0 || healPerWeek <= 0 ? 0 : (int)Math.Ceiling(hpMissing / (double)healPerWeek);
            var totalCost = room.CostPerWeek * weeksNeeded;
            var usePooledPartyGold = paymentMode == PaymentMode.PooledPartyGold && selectedMembers.Count == 1;

            if (usePooledPartyGold)
            {
                var totalPartyGold = partyMembers.Sum(m => Math.Max(0, m.GoldPieces));
                if (totalCost > totalPartyGold)
                {
                    Console.WriteLine($"Party cannot afford {room.Name} for {c.Name}: needs {totalCost} gp, has {totalPartyGold} gp total.");
                    RuleApplicationInfo.Publish($"Adventures Inn: {c.Name} selected {room.Name} with pooled gold. Cost {totalCost} gp, but party could not afford it (has {totalPartyGold} gp total).");
                    continue;
                }

                var beforePartyGold = totalPartyGold;
                DeductGoldFromParty(partyMembers, totalCost);
                var afterPartyGold = partyMembers.Sum(m => Math.Max(0, m.GoldPieces));

                var beforeHp = c.CurrentHitPoints;
                var beforeAge = c.Age;
                var beforeAgeDays = c.AgeDays;

                c.CurrentHitPoints = Math.Min(c.MaxHitPoints, c.CurrentHitPoints + weeksNeeded * healPerWeek);

                var daysAgedPooled = weeksNeeded * 7;
                c.AdvanceAgeByDays(daysAgedPooled);
                GainPendingWizardryLevels(c);

                _characterRepository.Save(c);

                Console.WriteLine($"{c.Name}: {room.Name}, {weeksNeeded} week(s), cost {totalCost} gp (pooled), HP {beforeHp}->{c.CurrentHitPoints},                 age {c.FormatAge(beforeAge, beforeAgeDays)} -> {c.FormatAge()}.");

                RuleApplicationInfo.Publish(
                    $"Adventures Inn: {c.Name} selected {room.Name}. Cost {totalCost} gp pooled from party ({room.CostPerWeek} gp/week x {weeksNeeded} week(s)). " +
                    $"Healing rate {room.HealPerWeek} HP/week. HP {beforeHp}->{c.CurrentHitPoints}. Party GP {beforePartyGold}->{afterPartyGold}. " +
                                    $"Age advanced by {daysAgedPooled} day(s): {c.FormatAge(beforeAge, beforeAgeDays)} -> {c.FormatAge()}.");
                continue;
            }

            if (totalCost > c.GoldPieces)
            {
                Console.WriteLine($"{c.Name} cannot afford {room.Name}: needs {totalCost} gp, has {c.GoldPieces} gp.");
                RuleApplicationInfo.Publish($"Adventures Inn: {c.Name} selected {room.Name}. Cost {totalCost} gp, but could not afford it (has {c.GoldPieces} gp).");
                continue;
            }

            var beforeHpSelf = c.CurrentHitPoints;
            var beforeGoldSelf = c.GoldPieces;
            var beforeAgeSelf = c.Age;
            var beforeAgeDaysSelf = c.AgeDays;

            c.GoldPieces -= totalCost;
            c.CurrentHitPoints = Math.Min(c.MaxHitPoints, c.CurrentHitPoints + weeksNeeded * healPerWeek);

            var daysAged = weeksNeeded * 7;
            c.AdvanceAgeByDays(daysAged);
            GainPendingWizardryLevels(c);

            _characterRepository.Save(c);

            Console.WriteLine($"{c.Name}: {room.Name}, {weeksNeeded} week(s), cost {totalCost} gp, HP {beforeHpSelf}->{c.CurrentHitPoints},             age {c.FormatAge(beforeAgeSelf, beforeAgeDaysSelf)} -> {c.FormatAge()}.");

            RuleApplicationInfo.Publish(
                $"Adventures Inn: {c.Name} selected {room.Name}. Cost {totalCost} gp ({room.CostPerWeek} gp/week x {weeksNeeded} week(s)). " +
                $"Healing rate {room.HealPerWeek} HP/week. HP {beforeHpSelf}->{c.CurrentHitPoints}. GP {beforeGoldSelf}->{c.GoldPieces}. " +
                            $"Age advanced by {daysAged} day(s): {c.FormatAge(beforeAgeSelf, beforeAgeDaysSelf)} -> {c.FormatAge()}.");
        }
    }

    /// <summary>Wizardry characters only gain the levels their experience has earned when they rest at the inn.</summary>
    private bool _leaveInn;

    private void GainPendingWizardryLevels(Character c)
    {
        if (c.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
            return;

        var spells = new Adnd.Data.Spells.SpellRepository("Data/Spells").LoadAll();
        var service = new Adnd.Core.Characters.Progression.LevelUpService();

        // One dialog per level, so every level's stats and spells are seen.
        while (Adnd.Core.Characters.Progression.LevelUpService.HasPendingLevels(c) && !c.HasStatus(CharacterStatus.Dead))
        {
            var result = service.ApplyNextPendingLevel(c, spells);
            if (result.NewLevel <= result.OldLevel)
                return;

            var morePending = Adnd.Core.Characters.Progression.LevelUpService.HasPendingLevels(c) && !c.HasStatus(CharacterStatus.Dead);
            var gainAnother = ShowLevelUp(c, result, morePending);
            _characterRepository.Save(c);

            if (morePending && !gainAnother)
            {
                _leaveInn = true;
                return;
            }
        }
    }


    private static bool ShowLevelUp(Character c, Adnd.Core.Characters.Progression.LevelUpResult result, bool morePending)
    {
        Console.WriteLine();
        Console.WriteLine($"{c.Name.ToUpperInvariant()}:");
        Console.WriteLine($"YOU MADE THE NEXT LEVEL! YOU ARE NOW LEVEL {result.NewLevel}.");
        if (result.SpellsLearned.Count > 0)
        {
            Console.WriteLine("YOU LEARNED NEW SPELLS!!");
            Console.WriteLine(string.Join(", ", result.SpellsLearned));
        }
        foreach (var (attribute, delta) in result.AttributeChanges)
            Console.WriteLine($"YOU {(delta > 0 ? "GAINED" : "LOST")} {attribute}");
        Console.WriteLine($"YOU GAINED {result.HitPointsGained} HIT POINTS.");
        if (result.DiedFromVitality)
            Console.WriteLine("YOUR VITALITY IS GONE. YOU ARE DEAD.");
        Console.WriteLine();
        var gainAnother = false;
        if (morePending)
        {
            Console.WriteLine("↵ TO GAIN ANOTHER LEVEL");
            Console.WriteLine("L TO LEAVE THE INN");
            while (true)
            {
                var key = Console.ReadKey(true);
                if (key.Key == ConsoleKey.Enter)
                {
                    gainAnother = true;
                    break;
                }

                if (key.Key == ConsoleKey.L || key.Key == ConsoleKey.Escape)
                    break;
            }
        }
        else
        {
            Console.WriteLine("↵ TO LEAVE");
            Console.ReadKey(true);
        }

        var attributeText = result.AttributeChanges.Count == 0
            ? "no attribute changes"
            : string.Join(", ", result.AttributeChanges.Select(a => $"{(a.Delta > 0 ? "+" : "-")}1 {a.Attribute}"));
        RuleApplicationInfo.Publish($"Adventures Inn: {c.Name} rested and gained level {result.OldLevel}->{result.NewLevel} (HP +{result.HitPointsGained}); age {c.Age}, peek age {Adnd.Core.Config.GameRulesProvider.Current.WizardryPeekAge}; {attributeText}.");
        return gainAnother;
    }

    private void DistributeGoldEvenly(List<Character> partyMembers)
    {
        if (partyMembers.Count == 0)
            return;

        var totalGold = partyMembers.Sum(m => Math.Max(0, m.GoldPieces));
        var each = totalGold / partyMembers.Count;
        var remainder = totalGold % partyMembers.Count;

        for (int i = 0; i < partyMembers.Count; i++)
        {
            partyMembers[i].GoldPieces = each + (i < remainder ? 1 : 0);
            _characterRepository.Save(partyMembers[i]);
        }

        Console.WriteLine($"Party gold distributed evenly: total {totalGold} gp, each gets {each} gp{(remainder > 0 ? " (+1 gp to first members for remainder)" : string.Empty)}.");
        RuleApplicationInfo.Publish($"Adventures Inn: distributed party gold evenly. Total {totalGold} gp across {partyMembers.Count} member(s) => {each} gp each with {remainder} gp remainder distributed.");
    }

    private void DeductGoldFromParty(List<Character> partyMembers, int totalCost)
    {
        var remaining = Math.Max(0, totalCost);
        foreach (var member in partyMembers.OrderByDescending(m => m.GoldPieces))
        {
            if (remaining <= 0)
                break;

            var take = (int)Math.Min(Math.Max(0, member.GoldPieces), remaining);
            member.GoldPieces -= take;
            remaining -= take;
            _characterRepository.Save(member);
        }
    }
}
