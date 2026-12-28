using System.Text.Json.Serialization;
using Adnd.Core.Dices;

namespace Adnd.Core.Adventures;

/// <summary>
/// A card deck that decides where things are in one playthrough. Every rank exists once in every suit, and
/// each slot gets one card.
/// </summary>
public sealed class FortuneDeck
{
    public string? IntroTextId { get; set; }
    public List<FortuneRank> Ranks { get; set; } = new();
    public List<FortuneSuit> Suits { get; set; } = new();
    public List<FortuneGoal> Goals { get; set; } = new();

    /// <summary>In the order the cards are dealt.</summary>
    public List<FortuneSlot> Slots { get; set; } = new();

    public static string Card(string rank, string suit) => $"{rank}-{suit}";

    /// <summary>Slot id to card, never the same card twice.</summary>
    public Dictionary<string, string> Deal(IDice dice)
    {
        var cards = Ranks.SelectMany(r => Suits.Select(s => Card(r.Rank, s.Suit))).ToList();
        var dealt = new Dictionary<string, string>();
        foreach (var slot in Slots)
        {
            var index = dice.Roll(cards.Count) - 1;
            dealt[slot.Id] = cards[index];
            cards.RemoveAt(index);
        }

        return dealt;
    }

    public (FortuneRank Rank, FortuneSuit Suit)? Find(string card)
    {
        foreach (var rank in Ranks)
        foreach (var suit in Suits)
        {
            if (Card(rank.Rank, suit.Suit) == card)
                return (rank, suit);
        }

        return null;
    }
}

public sealed class FortuneRank
{
    public string Rank { get; set; } = "";

    /// <summary>Where an item or antagonist slot with this rank ends up.</summary>
    public string LocationId { get; set; } = "";

    public string? PlaceTextId { get; set; }

    /// <summary>What a goal slot with this rank means.</summary>
    public string GoalId { get; set; } = "";
}

public sealed class FortuneSuit
{
    public string Suit { get; set; } = "";

    /// <summary>Added to the party's rolls to hit; positive is good.</summary>
    [JsonRequired] public int ToHit { get; set; }

    /// <summary>Added to the party's armor class; as in AD&amp;D, negative is good.</summary>
    [JsonRequired] public int ArmorClass { get; set; }

    public string? TextId { get; set; }
}

public sealed class FortuneGoal
{
    public string Id { get; set; } = "";
    public string? TextId { get; set; }
}

/// <summary>One card of the reading. Exactly one of the three targets is set.</summary>
public sealed class FortuneSlot
{
    public string Id { get; set; } = "";
    public string? TextId { get; set; }

    /// <summary>Item found by searching at the card's location.</summary>
    public string? ItemId { get; set; }

    /// <summary>Antagonist whose lair is the card's location.</summary>
    public string? AntagonistId { get; set; }

    /// <summary>Antagonist whose goal the card decides.</summary>
    public string? GoalForAntagonistId { get; set; }

    [JsonIgnore] public bool HasPlace => ItemId != null || AntagonistId != null;
}
