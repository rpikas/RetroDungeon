using Adnd.Core.Dices;

namespace Adnd.Core.Adventures;

/// <summary>
/// Dice whose results depend only on the state's seed and draw count, so the same state always rolls the
/// same numbers, also after save and reload. Uses SplitMix64, which is stable across .NET versions.
/// </summary>
public sealed class AdventureDice : IDice
{
    private readonly AdventureState _state;

    public AdventureDice(AdventureState state)
    {
        _state = state;
    }

    public int Roll(int sides)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(sides, 1);
        return (int)(Next() % (ulong)sides) + 1;
    }

    public int RollMany(int sides, int count)
    {
        var sum = 0;
        for (var i = 0; i < count; i++)
            sum += Roll(sides);
        return sum;
    }

    public int GetNumberOfSuccesses(int numberOfTries, float probabilityEachTry)
    {
        var successes = 0;
        for (var i = 0; i < numberOfTries; i++)
        {
            if ((Next() >> 11) * (1.0 / (1UL << 53)) < probabilityEachTry)
                successes++;
        }

        return successes;
    }

    private ulong Next()
    {
        unchecked
        {
            var z = (ulong)_state.RandomSeed + (ulong)++_state.RandomDraws * 0x9E3779B97F4A7C15UL;
            z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9UL;
            z = (z ^ (z >> 27)) * 0x94D049BB133111EBUL;
            return z ^ (z >> 31);
        }
    }
}
