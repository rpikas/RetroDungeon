using Adnd.Core.Characters;

namespace Adnd.Core.Spells.Casting.Handlers;

/// <summary>
/// Fly (Magic-User 3): the whole party can fly in Eldoria for 1d6 turns + 1 turn per caster level. The handler only
/// works out the duration; the caller stores it on the party (<see cref="SpellCastResult.FlyTurns"/>).
/// </summary>
public sealed class FlyHandler : ISpellEffectHandler
{
    /// <summary>Real seconds of flying that make up one turn of the spell.</summary>
    public const int SecondsPerTurn = 30;

    /// <summary>Dice of falling damage: 1d6 for every full 3 meters fallen, at most 20d6.</summary>
    public static int FallDice(double meters) => Math.Clamp((int)(meters / 3), 0, 20);

    public bool CanHandle(string spellId) => string.Equals(spellId, "fly", StringComparison.OrdinalIgnoreCase);

    public SpellCastResult Resolve(SpellCastRequest request)
    {
        var spell = request.Spell;
        if (spell == null)
            return SpellCastResult.Failure("Missing spell definition.");

        if (request.Context != SpellUseContext.Exploration)
            return SpellCastResult.Failure("Fly can only be cast outside combat.");

        var caster = request.Caster;
        var level = request.EffectiveCasterLevel
            ?? (caster.Classes.Contains(CharacterClass.MagicUser) ? caster.GetClassLevel(CharacterClass.MagicUser) : caster.Level);
        var roll = (request.Rng ?? Random.Shared).Next(1, 7);
        var turns = roll + Math.Max(1, level);

        var result = new SpellCastResult { Success = true, FlyTurns = turns };
        result.Events.Add($"{caster.Name} casts Fly (1d6={roll} + {Math.Max(1, level)} level). The whole party can fly for {turns} turns ({turns * SecondsPerTurn} seconds in Eldoria).");
        return result;
    }
}
