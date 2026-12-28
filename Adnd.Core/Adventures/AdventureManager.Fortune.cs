namespace Adnd.Core.Adventures;

// The card reading and what it changes.
public sealed partial class AdventureManager
{
    /// <summary>To-hit bonus and armor class change the cards give the party where it stands.</summary>
    public (int ToHit, int ArmorClass) FortuneModifiers
    {
        get
        {
            var suits = PlacedCards()
                .Where(c => c.Rank.LocationId == State.CurrentLocationId)
                .Select(c => c.Suit)
                .ToList();
            return (suits.Sum(s => s.ToHit), suits.Sum(s => s.ArmorClass));
        }
    }

    /// <summary>Gives a state from before the reading existed one, without telling the party.</summary>
    public bool EnsureFortune()
    {
        if (Definition.Fortune == null || State.FortuneConfiguration != null)
            return false;

        Assign(Definition, State, Definition.Fortune.Deal(_dice));
        return true;
    }

    /// <summary>Deals five new cards, which replace any earlier reading as a whole, and reads them out.</summary>
    public void ReadFortune()
    {
        var deck = Definition.Fortune
                   ?? throw new InvalidOperationException($"{Definition.Id} has no fortune deck.");

        Assign(Definition, State, deck.Deal(_dice));

        ShowFortuneText(deck.IntroTextId);
        foreach (var slot in deck.Slots)
        {
            var (rank, suit) = deck.Find(State.FortuneConfiguration![slot.Id])!.Value;
            var lines = new List<string> { $"The {rank.Rank} of {suit.Suit}." };
            if (slot.TextId != null)
                lines.Add(Text(slot.TextId));

            var meaning = slot.HasPlace
                ? rank.PlaceTextId
                : deck.Goals.Single(g => g.Id == rank.GoalId).TextId;
            if (meaning != null)
                lines.Add(Text(meaning));
            if (slot.HasPlace && suit.TextId != null)
                lines.Add(Text(suit.TextId));

            _host.ShowText(string.Join(" ", lines));
        }
    }

    internal static void Assign(
        AdventureDefinition definition, AdventureState state, Dictionary<string, string> cards)
    {
        var deck = definition.Fortune!;
        foreach (var slot in deck.Slots)
        {
            var rank = deck.Find(cards[slot.Id])!.Value.Rank;
            if (slot.AntagonistId != null)
                AntagonistOf(state, slot.AntagonistId).LocationId = rank.LocationId;
            if (slot.GoalForAntagonistId != null)
                AntagonistOf(state, slot.GoalForAntagonistId).GoalId = rank.GoalId;
        }

        state.FortuneConfiguration = cards;
    }

    private static AntagonistState AntagonistOf(AdventureState state, string id)
    {
        if (!state.Antagonists.TryGetValue(id, out var antagonist))
            state.Antagonists[id] = antagonist = new AntagonistState();
        return antagonist;
    }

    private IEnumerable<(FortuneSlot Slot, FortuneRank Rank, FortuneSuit Suit)> PlacedCards()
    {
        if (Definition.Fortune is not { } deck || State.FortuneConfiguration is not { } cards)
            yield break;

        foreach (var slot in deck.Slots.Where(s => s.HasPlace))
        {
            if (cards.TryGetValue(slot.Id, out var card) && deck.Find(card) is { } found)
                yield return (slot, found.Rank, found.Suit);
        }
    }

    // An item the party already has stays with it, wherever a new reading would put it.
    private bool TakeFortuneItems()
    {
        var items = PlacedCards()
            .Where(c => c.Slot.ItemId != null
                        && c.Rank.LocationId == State.CurrentLocationId
                        && !State.CollectedItems.Contains(c.Slot.ItemId))
            .Select(c => c.Slot.ItemId!)
            .ToList();
        foreach (var item in items)
        {
            State.CollectedItems.Add(item);
            _host.ShowText($"The party gains: {Text(item)}.");
        }

        return items.Count > 0;
    }

    private void ShowFortuneText(string? textId)
    {
        if (textId != null)
            _host.ShowText(Text(textId));
    }
}
