using Adnd.Core.Adventures;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Data.Adventures;
using Adnd.Data.Characters;
using Adnd.Data.Party;
using Adnd.Game.Combat;

namespace Adnd.Game.Adventures;

/// <summary>
/// Connects <see cref="AdventureManager"/> to the game: the party, combat, the adventure's own save file and
/// whatever screen shows the story. Every location change goes through here to the manager.
/// </summary>
public sealed class AdventureBridge : IAdventureHost
{
    private readonly string _adventureId;
    private readonly Action<string, string> _narrate;
    private readonly AdventureRepository _repository = new();
    private readonly PartyRepository _partyRepository = new("Data/Party");
    private readonly CharacterRepository _characterRepository = new("Data/Characters");
    private readonly List<string> _narrative = new();
    private CombatCoordinator? _combat;
    private AdventureManager? _manager;
    private List<Character> _party = new();
    private int _gold;

    /// <param name="narrate">Shows a titled piece of story text and returns once the player has read it.</param>
    public AdventureBridge(string adventureId, Action<string, string> narrate)
    {
        _adventureId = adventureId;
        _narrate = narrate;
    }

    public IReadOnlyList<Character> Party => _party;

    public AdventureManager Manager
        => _manager ?? throw new InvalidOperationException("The adventure has not been opened.");

    /// <summary>True once a fight has sent the party back to town.</summary>
    public bool LeaveRequested { get; private set; }

    /// <summary>
    /// Loads the adventure where it was left, or starts it. False when nobody in the party can travel.
    /// </summary>
    public bool Open()
    {
        var definition = _repository.LoadDefinition(_adventureId);
        var saved = _repository.LoadState(_adventureId, definition);
        var state = saved ?? AdventureState.CreateNew(definition, Random.Shared.Next());
        _manager = new AdventureManager(definition, state, this);
        LeaveRequested = false;

        if (!RefreshParty())
            return false;

        if (saved == null)
        {
            _manager.Begin();
            Save();
            Flush();
        }
        else if (_manager.EnsureFortune())
        {
            Save();
        }

        return true;
    }

    /// <summary>Reads the party again; false when nobody can go on.</summary>
    public bool RefreshParty()
    {
        var roster = _characterRepository.GetAll().ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);
        _party = _partyRepository.Load().Members
            .Select(name => roster.GetValueOrDefault(name))
            .OfType<Character>()
            .Where(c => !c.HasStatus(CharacterStatus.Out))
            .ToList();
        return _party.Any(CanAct);
    }

    public void MoveTo(string locationId) => Run(() => Manager.MoveTo(locationId));

    public void Search() => Run(() =>
    {
        if (!Manager.Search())
            ShowText("You find nothing.");
    });

    public void Interact() => Run(() =>
    {
        if (!Manager.Interact())
            ShowText("Nothing happens.");
    });

    public void Talk(string npcId) => Run(() =>
    {
        if (!Manager.Talk(npcId))
            ShowText("There is no answer.");
    });

    public void Wait() => Run(Manager.Wait);

    public void ShowText(string text) => _narrative.Add(text);

    public void AwardGold(int amount) => _gold += amount;

    public EncounterResult RunEncounter(
        AdventureEncounter encounter,
        IReadOnlyList<(string MonsterId, int Count)> groups,
        IReadOnlyList<Character> fighters)
    {
        Flush();
        _combat ??= new CombatCoordinator();
        _combat.CannotRun = encounter.CannotRun;
        (_combat.AreaToHitModifier, _combat.AreaArmorClassModifier) = Manager.FortuneModifiers;
        _combat.MaxRounds = encounter.MaxRounds;
        _combat.WithdrawAtHitPointPercent = encounter.WithdrawAtHitPointPercent;
        var names = fighters.Select(f => f.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        RefreshParty();
        var outcome = _combat.StartEncounterWithGroupCounts(
            TermConsole.Host!,
            groups.Select(g => (g.MonsterId, g.Count)).ToList(),
            _party.Where(c => names.Contains(c.Name)).ToList(),
            _characterRepository,
            encounter.DungeonLevel,
            dungeonDay: _partyRepository.Load().DungeonDaysElapsed);

        var exit = _combat.RequestedExit;
        _combat.RequestedExit = EncounterExit.None;
        _combat.MalorDestination = null;
        if (exit == EncounterExit.QuitGame)
        {
            RuleApplicationInfoRuntime.Stop();
            Environment.Exit(0);
        }

        if (exit == EncounterExit.TeleportToTown)
            LeaveRequested = true;

        return new EncounterResult(outcome, _combat.Withdrawal);
    }

    private void Run(Action command)
    {
        command();
        // Saved before the story is read, so that closing the window on it loses nothing. Apart from gold
        // found, only the adventure's own file is written here; the game saves party and characters itself.
        Save();
        ShareGold();
        Flush();
    }

    // Paid after the state that records the treasure as taken is saved, so it cannot be taken twice.
    private void ShareGold()
    {
        if (_gold == 0)
            return;

        RefreshParty();
        var takers = _party.Where(CanAct).ToList();
        for (var i = 0; i < takers.Count; i++)
        {
            takers[i].GoldPieces += (_gold / takers.Count) + (i < _gold % takers.Count ? 1 : 0);
            _characterRepository.Save(takers[i]);
        }

        _gold = 0;
    }

    private void Save() => _repository.SaveState(_adventureId, Manager.State, Manager.Definition);

    private void Flush()
    {
        if (_narrative.Count == 0)
            return;

        var text = string.Join("\n\n", _narrative);
        _narrative.Clear();
        _narrate(Manager.CurrentLocation.Name, text);
    }

    private static bool CanAct(Character character)
        => !character.HasStatus(CharacterStatus.Dead)
           && !character.HasStatus(CharacterStatus.Ashes)
           && !character.HasStatus(CharacterStatus.Lost);
}
