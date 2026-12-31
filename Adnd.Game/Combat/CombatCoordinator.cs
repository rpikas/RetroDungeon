using Adnd.Core.Assassination;
using Adnd.Core.Characters;
using Adnd.Core.Characters.Progression;
using Adnd.Core.Combat.Actions;
using Adnd.Core.Combat.Events;
using Adnd.Core.Combat.Resolution;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Config;
using Adnd.Core.Diagnostics;
using Adnd.Core.Dices;
using Adnd.Core.Experience;
using Adnd.Core.Items;
using Adnd.Core.Monsters;
using Adnd.Core.Spells;
using Adnd.Core.Spells.Casting;
using Adnd.Core.Spells.Casting.Handlers;
using Adnd.Core.Treasure;
using Adnd.Core.Wizardry;
using Adnd.Data.Characters;
using Adnd.Data.Encounters.Factories;
using Adnd.Data.Items;
using Adnd.Data.Monsters;
using Adnd.Data.Party;
using Adnd.Data.Spells;
using Adnd.Data.Treasure;
using Adnd.Game.Viewer;
using System.Globalization;
using System.Drawing;
using System.Text;
using System.Text.Json;
using System.Runtime.InteropServices;
using System.Windows.Forms;


namespace Adnd.Game.Combat;

public sealed class CombatCoordinator
{
    private List<Monster>? _gateTemplates;
    private readonly Random _rng = new Random();//inte säker på att detta är rätt... egge ai sa åt mig att lägga till det för att fixa AssassinationService,
                                                //men jag är osäker på om det är korrekt. Det verkar som om AssassinationService redan har en Random-parameter i
                                                //TryAssassinate-metoden. Jag ska kolla upp det.

    private readonly EncounterMonsterFactory _monsterFactory = new();

    /// <summary>Puts every monster group created from now on in its lair, where it has one.</summary>
    public bool ForceMonstersInLair
    {
        get => _monsterFactory.ForceInLair;
        set => _monsterFactory.ForceInLair = value;
    }
    /// <summary>Set when the encounter was left through the close dialog (teleport to town or quit); the caller acts on it and clears it.</summary>
    public EncounterExit RequestedExit { get; set; }

    /// <summary>Set when the party cast Malor in combat (Wizardry); the maze moves the party there and clears it.</summary>
    public (int X, int Y, int LevelsUp)? MalorDestination { get; set; }

    /// <summary>When set, encounters started from now on cannot be run away from.</summary>
    public bool CannotRun { get; set; }

    /// <summary>Party to-hit and armor class changes from where the fight takes place (grouped encounters).</summary>
    public int AreaToHitModifier { get; set; }
    public int AreaArmorClassModifier { get; set; }

    /// <summary>When the enemy leaves a grouped encounter by itself; see <see cref="CombatSession"/>.</summary>
    public int MaxRounds { get; set; }
    public int WithdrawAtHitPointPercent { get; set; }

    /// <summary>Whether, and why, the enemy left the last grouped encounter.</summary>
    public EnemyWithdrawal Withdrawal { get; private set; }

    /// <summary>When set, the chest of the next Wizardry encounter holds exactly these items.</summary>
    public IReadOnlyList<string>? GuaranteedChestItems
    {
        get => _treasureService.GuaranteedWizardryChestItems;
        set => _treasureService.GuaranteedWizardryChestItems = value;
    }

    private readonly CombatResolver _combatResolver;
    private readonly CharacterSavingThrowService _savingThrowService = new();
    private readonly PartyRepository _partyRepository = new();
    private readonly LevelUpService _levelUpService = new();
    private readonly DualClassService _dualClassService = new();
    private readonly SpellRepository _spellRepository = new("Data/Spells");
    private readonly SpellCastingService _spellCastingService;
    private readonly TreasureService _treasureService;
    private readonly ChestTrapTableProvider _chestTrapTableProvider;
    private readonly ItemRepository _itemRepository = new("Data/Items");
    private readonly MonsterRepository _monsterRepository = new();
    private readonly Random _random = new();
    private readonly IDice _dice = new SystemDice();

    /// <summary>
    /// Raised when an encounter is set up, before the first round is fought. Observers only —
    /// combat does not wait on them and nothing they do changes its outcome.
    /// </summary>
    public event Action<CombatSession>? EncounterStarted;

    /// <summary>Raised once the player has chosen this round's actions, before they resolve.</summary>
    public event Action<CombatSession, IReadOnlyDictionary<string, CombatAction>>? ActionsChosen;

    /// <summary>
    /// Raised after a round resolves. Carries only the session: what changed is read by comparing
    /// it against the previous state, because <see cref="CombatEvent"/> is a display string and
    /// nothing structured can be recovered from it.
    /// </summary>
    public event Action<CombatSession>? RoundResolved;

    /// <summary>
    /// Raised with the narrated events of a round just before they are shown to the player.
    /// Handlers may block (for instance to play an animation); combat continues afterwards.
    /// </summary>
    public event Action<CombatSession, IReadOnlyList<Adnd.Core.Combat.Events.CombatEvent>>? RoundNarrated;

    /// <summary>
    /// Offered the text of the "Combat Round", "Combat Rewards" and "Combat Result" dialogs (title, text) before they
    /// are shown. Returns whether the dialog should still be shown; null (the default) always shows it.
    /// </summary>
    public Func<string, string, bool>? CombatTextFilter { get; set; }
    /// <summary>
    /// Raised when the open choice inside a fight changes -- a different character is up, or the legal
    /// actions differ. Forwarded straight from the encounter dialog, so whoever publishes snapshots
    /// never needs a reference to that dialog. Null means there is nothing left to ask.
    /// </summary>
    public event Action<CombatSession, ViewerPrompt?>? ViewerPromptChanged;

    public CombatCoordinator()
    {
        var spellRepo = new SpellRepository("Data/Spells");
        var resolver = new SpellResolver(new ISpellEffectHandler[]
        {
            new CureLightWoundsHandler(),
            new ResistColdHandler(),
            new BarkskinHandler(),
            new ProtectionFromEvilHandler(),
            new ProtectionFromFireHandler(),
            new ProtectionFromLightningHandler(),
            new CureSeriousWoundsHandler(),
            new CureCriticalWoundsHandler(),
            new RemoveParalysisHandler(),
            new CureBlindnessHandler(),
            new HealHandler(),
            new StoneToFleshHandler(),
            new NeutralizePoisonHandler(),
            new CureDiseaseHandler(),
            new RemoveCurseHandler(),
            new RaiseDeadHandler(),
            new ResurrectionHandler(),
            new RestorationHandler(),
            new HarmHandler(),
            new SpiritualHammerHandler(),
            new GlyphOfWardingHandler(),
            new FlameStrikeHandler(),
            new InsectPlagueHandler(),
            new SummonInsectsHandler(),
            new SnareHandler(),
            new ChantHandler(),
            new PrayerHandler(),
            new PyrotechnicsHandler(),
            new ProduceFlameHandler(),
            new CallLightningHandler(),
            new EntangleHandler(),
            new Silence15RadiusHandler(),
            new FindTrapsHandler(),
            new LocateObjectHandler(),
            new LightHandler(),
            new FlyHandler(),
            new FaerieFireHandler(),
            new CharmPersonOrMammalHandler(),
            new CharmPersonHandler(),
            new BladeBarrierHandler(),
            new MagicMissileHandler(),
            new ChromaticOrbHandler(),
            new ShockingGraspHandler(),
            new MelfsAcidArrowHandler(),
            new WebHandler(),
            // Handles both cleric and magic-user Hold Person spell IDs.
            new HoldPersonHandler(),
            new HoldMonsterHandler(),
            new BlinkHandler(),
            new WallOfStoneHandler(),
            new DispelMagicHandler(),
            new AnimalFriendshipHandler(),
            new TimeStopHandler(),
            new BlessHandler(),
            new SleepHandler(),
            new WizardrySpellHandler(),
            new StrengthHandler(),
            new HasteHandler(),
            new SlowHandler(),
            new MirrorImageHandler(),
            new InvisibilityHandler(),
            new ShieldSpellHandler(),
            new FireballHandler(),
            new WallOfFireHandler(),
            new WallOfThornsHandler(),
            new FeeblemindHandler(),
            new LightningBoltHandler(),
            new IceStormHandler(),
            new CloudkillHandler(),
            new ConeOfColdHandler(),
            new DisintegrateHandler(),
            new MazeHandler(),
            new DeathFogHandler(),
            new DelayedBlastFireballHandler(),
            new EarthquakeHandler(),
            new FireStormHandler(),
            new UnholyWordHandler(),
            new FingerOfDeathHandler(),
            new SlayLivingHandler(),
            new IncendiaryCloudHandler(),
            new MeteorSwarmHandler(),
            new PowerWordStunHandler(),
            new PowerWordKillHandler(),
            new WishHandler(WishPrompter.Instance),
            new ColorSprayHandler(),
            new FearHandler(),
            new TelekinesisHandler(),
            new ConfusionDruidHandler(),
            new ParalyzationHandler(),
            new PhantasmalForceHandler(),
            new PhantasmalKillerHandler(),
        });

        _spellCastingService = new SpellCastingService(resolver, spellRepo.LoadAll());
        _combatResolver = new CombatResolver(spellCastingService: _spellCastingService);
        _combatResolver.MonsterTemplateLookup = name =>
            (_gateTemplates ??= new MonsterRepository().GetAll().ToList())
                .FirstOrDefault(m => string.Equals(m.Name?.Trim(), name, StringComparison.OrdinalIgnoreCase));

        var treasureRepo = new TreasureTableRepository("Data/Treasure");
        _treasureService = new TreasureService(treasureRepo, _random);
        _chestTrapTableProvider = new ChestTrapTableProvider(Path.Combine("Data", "Treasure", "chest-traps.json"));
    }

    // AD&D only: a lone character meets a sixth of the monsters (rounded up, at least 1).
    public static int ScaleMonsterCountForSoloParty(int count, int partySize)
    {
        if (GameRulesProvider.Current.Rules != Ruleset.ADND || partySize != 1 || count <= 1)
            return count;
        var scaled = (count + 5) / 6;
        RuleApplicationInfo.Publish($"Solo party: number of monsters {count} / 6 rounded up = {scaled}.");
        return scaled;
    }

    public CombatOutcome StartEncounter(IWin32Window owner, string monsterName, int monsterCount, List<Character> party, CharacterRepository characterRepository, int? dungeonLevel = null, bool skipSurpriseRoll = false, List<int>? dragonHitPointsPerDieProfile = null, int? dungeonDay = null, Monster? selectedTemplate = null, bool preserveEncounterGroup = false)
    {
        var preserveGroup = preserveEncounterGroup && !party.Any(c => c.Ruleset == Ruleset.Wizardry);
        if (!preserveGroup)
            monsterCount = ScaleMonsterCountForSoloParty(monsterCount, party.Count);
        if (party.Any(c => c.Ruleset == Ruleset.Wizardry) && (dragonHitPointsPerDieProfile == null || dragonHitPointsPerDieProfile.Count == 0))
            monsterCount = Adnd.Core.Wizardry.WizardryRules.CapEnemyGroupSize(monsterCount, dungeonLevel);
        var monsters = dragonHitPointsPerDieProfile != null && dragonHitPointsPerDieProfile.Count > 0
            ? _monsterFactory.CreateGroupWithDragonHitPointsPerDie(monsterName, dragonHitPointsPerDieProfile, "default", dungeonLevel)
            : _monsterFactory.CreateGroup(monsterName, monsterCount, "default", dungeonLevel, selectedTemplate, respectEncounterSizeLimit: !preserveGroup);
        var session = new CombatSession(party, monsters)
        {
            DungeonDay = Math.Max(0, dungeonDay ?? 0),
            DungeonLevel = Math.Max(1, dungeonLevel ?? 1),
            CannotRun = CannotRun
        };
        ApplyEncounterSleepingMonsters(session);
        RestorePersistedRoundEffects(session);
        if (skipSurpriseRoll)
        {
            session.PartySurprisedRound1 = false;
            session.MonstersSurprisedRound1 = false;
            session.SurpriseResolved = true;
            session.SurpriseSummary = "No surprise";
        }
        else
        {
            ResolveEncounterSurprise(session);
        }
        EncounterStarted?.Invoke(session);

        if (!ConfirmAttackEncounterSleepingMonsters(owner, session))
            session.Outcome = CombatOutcome.Escaped;

        while (session.Outcome == CombatOutcome.InProgress)
        {
            if (session.IsPartyDefeated)
            {
                session.Outcome = CombatOutcome.Defeat;
                break;
            }

            var aliveMonsters = session.AliveMonsters.ToList();
            var hasMultipleGroups = session.GetDistinctGroupIds().Take(2).Count() > 1;
            var asleepMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Asleep));
            var heldMonstersLegacy = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Webbed));
            var entangledMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Entangled));
            var panickedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Panicked));
            var fearedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Feared));
            var turnedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.TurnedUndead));
            var blindedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Blinded));
            var confusedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Confused));
            var stunnedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Stunned));
            var slowedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Slowed));
            var paralyzedMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Paralyzed));
            var unconsciousMonsters = aliveMonsters.Count(m => m.HasStatus(MonsterStatus.Unconscious));
            var monsterTemplate = aliveMonsters.FirstOrDefault()?.Template;
            using var encounterForm = hasMultipleGroups
                ? new EncounterForm(session, dungeonLevel)
                : new EncounterForm(aliveMonsters.FirstOrDefault()?.ShownName ?? monsterName, aliveMonsters.Count, asleepMonsters, heldMonstersLegacy, entangledMonsters, panickedMonsters,
                    fearedMonsters, turnedMonsters, blindedMonsters, confusedMonsters, stunnedMonsters, slowedMonsters, paralyzedMonsters, unconsciousMonsters,
                    session.Party, session.RoundNumber, dungeonLevel, monsterTemplate, session);
            //    public EncounterForm(string monsterName, int monsterCount, int asleepMonsterCount, int heldMonsterCount, int entangledMonsterCount, int panickedMonsterCount,
            //    int fearedMonsterCount, int turnedMonsterCount, int blindedMonsterCount, int confusedMonsterCount, int stunnedMonsterCount, int slowedMonsterCount, int paralyzedMonsterCount,
            //    int unconsciousMonsterCount, List<Character> party, int roundNumber, int? dungeonLevel = null, Monster? monsterTemplate = null, CombatSession? session = null)

            encounterForm.ViewerPromptChanged += prompt => ViewerPromptChanged?.Invoke(session, prompt);
            var dialogResult = encounterForm.ShowDialog(owner);
            if (dialogResult != DialogResult.OK)
            {
                // Closing the dialog is a run attempt, resolved by the normal run rules.
                if (encounterForm.RequestedExit != EncounterExit.None)
                {
                    RequestedExit = encounterForm.RequestedExit;
                    session.Outcome = CombatOutcome.Escaped;
                    continue;
                }

                ResolveCloseAsRun(owner, session, characterRepository, dungeonLevel);
                continue;
            }

            ActionsChosen?.Invoke(session, encounterForm.SelectedActions);

            var roundEvents = _combatResolver.ResolveRound(session, encounterForm.SelectedActions);
            HandleRotGrubFlamePrompts(owner, session, roundEvents, characterRepository);
            HandleTelekinesisPrompts(owner, session, roundEvents);
            ApplyShriekReinforcements(session, roundEvents, dungeonLevel);
            RoundResolved?.Invoke(session);
            ShowRoundEvents(owner, roundEvents, session, encounterForm);
            RewardInsideEncounterForm(owner, session, characterRepository, dungeonLevel, encounterForm);

            MoveDeadPartyMembersToEnd(session.Party);
        }

        if (session.Outcome == CombatOutcome.Victory
)
        {
            ApplyVictoryRewards(owner, session, characterRepository, dungeonLevel);
        }

        RemoveTemporaryCombatEffects(session);

        foreach (var character in party)
            characterRepository.Save(character);

        MoveDeadPartyMembersToEnd(session.Party);
        ShowFinalOutcome(owner, session.Outcome, session);
        return session.Outcome;
    }

    public CombatOutcome StartEncounterWithGroupCounts(IWin32Window owner, List<(string name, int count)> groups, List<Character> party, CharacterRepository characterRepository, int? dungeonLevel = null, bool skipSurpriseRoll = false, int? dungeonDay = null)
    {
        var wizardryParty = party.Any(c => c.Ruleset == Ruleset.Wizardry);
        var normalized = groups
            .Where(g => !string.IsNullOrWhiteSpace(g.name))
            .Select(g => (g.name, wizardryParty
                ? Adnd.Core.Wizardry.WizardryRules.CapEnemyGroupSize(ScaleMonsterCountForSoloParty(g.count, party.Count), dungeonLevel)
                : Math.Max(1, ScaleMonsterCountForSoloParty(g.count, party.Count))))
            .ToList();

        if (normalized.Count == 0)
            return CombatOutcome.Escaped;

        var monsters = _monsterFactory.CreateMultipleGroups(normalized, dungeonLevel);
        var session = new CombatSession(party, monsters)
        {
            DungeonDay = Math.Max(0, dungeonDay ?? 0),
            DungeonLevel = Math.Max(1, dungeonLevel ?? 1),
            CannotRun = CannotRun,
            AreaToHitModifier = AreaToHitModifier,
            AreaArmorClassModifier = AreaArmorClassModifier,
            MaxRounds = MaxRounds,
            WithdrawAtHitPointPercent = WithdrawAtHitPointPercent
        };
        ApplyEncounterSleepingMonsters(session);
        RestorePersistedRoundEffects(session);
        if (skipSurpriseRoll)
        {
            session.PartySurprisedRound1 = false;
            session.MonstersSurprisedRound1 = false;
            session.SurpriseResolved = true;
            session.SurpriseSummary = "No surprise";
        }
        else
        {
            ResolveEncounterSurprise(session);
        }
        EncounterStarted?.Invoke(session);

        if (!ConfirmAttackEncounterSleepingMonsters(owner, session))
            session.Outcome = CombatOutcome.Escaped;

        
              while (session.Outcome == CombatOutcome.InProgress)
               {
                   if (session.IsPartyDefeated)
                   {
                       session.Outcome = CombatOutcome.Defeat;
                       break;
                   }

                   using var encounterForm = new EncounterForm(session, dungeonLevel);
                   encounterForm.ViewerPromptChanged += prompt => ViewerPromptChanged?.Invoke(session, prompt);
                   var dialogResult = encounterForm.ShowDialog(owner);
                   if (dialogResult != DialogResult.OK)
                   {
                       if (encounterForm.RequestedExit != EncounterExit.None)
                       {
                           RequestedExit = encounterForm.RequestedExit;
                           session.Outcome = CombatOutcome.Escaped;
                           continue;
                       }

                       ResolveCloseAsRun(owner, session, characterRepository, dungeonLevel);
                       continue;
                   }

                   ActionsChosen?.Invoke(session, encounterForm.SelectedActions);

                   var roundEvents = _combatResolver.ResolveRound(session, encounterForm.SelectedActions);
                   HandleRotGrubFlamePrompts(owner, session, roundEvents, characterRepository);
                   HandleTelekinesisPrompts(owner, session, roundEvents);
                   ApplyShriekReinforcements(session, roundEvents, dungeonLevel);
                   RoundResolved?.Invoke(session);
                   ShowRoundEvents(owner, roundEvents, session, encounterForm);
                   RewardInsideEncounterForm(owner, session, characterRepository, dungeonLevel, encounterForm);

                   MoveDeadPartyMembersToEnd(session.Party);
               }


        if (session.Outcome == CombatOutcome.Victory)
            ApplyVictoryRewards(owner, session, characterRepository, dungeonLevel);

        RemoveTemporaryCombatEffects(session);

        foreach (var character in party)
            characterRepository.Save(character);

        MoveDeadPartyMembersToEnd(session.Party);
        Withdrawal = session.Withdrawal;
        ShowFinalOutcome(owner, session.Outcome, session);
        return session.Outcome;
    }

    public CombatOutcome StartEncounterWithMultipleGroups(IWin32Window owner, string[] monsterNames, List<Character> party, CharacterRepository characterRepository, MonsterRepository monsterRepository, int? dungeonLevel = null, bool skipSurpriseRoll = false, int? dungeonDay = null)
    {
        var groups = new List<(string name, int count)>();
        foreach (var monsterName in monsterNames)
        {
            var monster = monsterRepository.GetAll().FirstOrDefault(m =>             string.Equals(m.Name, monsterName, StringComparison.OrdinalIgnoreCase));
            int count;
            if (monster != null)
            {
                count = _random.Next(monster.NumberOfAppearancesMin, monster.NumberOfAppearancesMax + 1);
            }
            else
            {
                count = _random.Next(1, 4); // Smaller groups when multiple
            }
            groups.Add((monsterName, ScaleMonsterCountForSoloParty(count, party.Count)));
        }

        var monsters = _monsterFactory.CreateMultipleGroups(groups, dungeonLevel);
        var session = new CombatSession(party, monsters)
        {
            DungeonDay = Math.Max(0, dungeonDay ?? 0),
            DungeonLevel = Math.Max(1, dungeonLevel ?? 1)
        };
        ApplyEncounterSleepingMonsters(session);
        RestorePersistedRoundEffects(session);
        if (skipSurpriseRoll)
        {
            session.PartySurprisedRound1 = false;
            session.MonstersSurprisedRound1 = false;
            session.SurpriseResolved = true;
            session.SurpriseSummary = "No surprise";
        }
        else
        {
            ResolveEncounterSurprise(session);
        }
        EncounterStarted?.Invoke(session);

        if (!ConfirmAttackEncounterSleepingMonsters(owner, session))
            session.Outcome = CombatOutcome.Escaped;

        while (session.Outcome == CombatOutcome.InProgress)
        {
            if (session.IsPartyDefeated)
            {
                session.Outcome = CombatOutcome.Defeat;
                break;
            }

            using var encounterForm = new EncounterForm(session, dungeonLevel);
            encounterForm.ViewerPromptChanged += prompt => ViewerPromptChanged?.Invoke(session, prompt);
            var dialogResult = encounterForm.ShowDialog(owner);
            if (dialogResult != DialogResult.OK)
            {
                if (encounterForm.RequestedExit != EncounterExit.None)
                {
                    RequestedExit = encounterForm.RequestedExit;
                    session.Outcome = CombatOutcome.Escaped;
                    continue;
                }

                ResolveCloseAsRun(owner, session, characterRepository, dungeonLevel);
                continue;
            }

            ActionsChosen?.Invoke(session, encounterForm.SelectedActions);

            var roundEvents = _combatResolver.ResolveRound(session, encounterForm.SelectedActions);
            HandleRotGrubFlamePrompts(owner, session, roundEvents, characterRepository);
            HandleTelekinesisPrompts(owner, session, roundEvents);
            ApplyShriekReinforcements(session, roundEvents, dungeonLevel);
            RoundResolved?.Invoke(session);
            ShowRoundEvents(owner, roundEvents, session, encounterForm);
            RewardInsideEncounterForm(owner, session, characterRepository, dungeonLevel, encounterForm);

            MoveDeadPartyMembersToEnd(session.Party);
        }

        if (session.Outcome == CombatOutcome.Victory)
        {
            ApplyVictoryRewards(owner, session, characterRepository, dungeonLevel);
        }

        RemoveTemporaryCombatEffects(session);

        foreach (var character in party)
            characterRepository.Save(character);

        MoveDeadPartyMembersToEnd(session.Party);
        ShowFinalOutcome(owner, session.Outcome, session);
        return session.Outcome;
    }

    private void ResolveEncounterSurprise(CombatSession session)
    {
        if (session.SurpriseResolved)
            return;
      
        var partyRoll = _dice.Roll(6);
        var partyThreshold = 2;
        var partySurprisesMonsters = partyRoll <= partyThreshold;

        var specialThreshold = GetMonsterSpecialSurpriseThreshold(session.Monsters);
        var monstersRollUsesD100 = specialThreshold.HasValue && specialThreshold.Value >= 95;

        var monstersRoll = monstersRollUsesD100 ? _dice.Roll(100) : _dice.Roll(6);
        /*
        var monsterThreshold = monstersRollUsesD100
            ? specialThreshold!.Value
            : Math.Max(2, specialThreshold ?? 2);
        */
        var monsterThreshold = monstersRollUsesD100
    ? specialThreshold!.Value
    : (specialThreshold ?? 2);

        var monstersSurpriseParty = monstersRoll <= monsterThreshold;
        /*
      if (partySurprisesMonsters && monstersSurpriseParty)
      {
          partySurprisesMonsters = false;
          monstersSurpriseParty = false;
      }
      */

        // --- NEW RULE: If one rolls 1 and the other rolls 2, the one with 2 wins surprise ---
        if (!monstersRollUsesD100) // only applies to d6 logic
        {
            bool partyLow = partyRoll == 1;
            bool monsterLow = monstersRoll == 1;
            bool partyMid = partyRoll == 2;
            bool monsterMid = monstersRoll == 2;

            if (partyLow && monsterMid)
            {
                // Monster wins surprise
                partySurprisesMonsters = false;
                monstersSurpriseParty = true;
            }
            else if (monsterLow && partyMid)
            {
                // Party wins surprise
                partySurprisesMonsters = true;
                monstersSurpriseParty = false;
            }
        }

        // Monsters that are never surprised (e.g. otyugh) cannot be surprised by the party.
        if (session.Monsters.Any(m => m.Template.SpecialDefenses.Any(d =>
                string.Equals(d?.Name?.Trim(), "Never Surprised", StringComparison.OrdinalIgnoreCase))))
            partySurprisesMonsters = false;

        // Original rule: if both surprise each other, cancel surprise
        if (partySurprisesMonsters && monstersSurpriseParty)
        {
            partySurprisesMonsters = false;
            monstersSurpriseParty = false;
        }

        session.PartySurprisedRound1 = monstersSurpriseParty;
        session.MonstersSurprisedRound1 = partySurprisesMonsters;
        session.SurpriseResolved = true;

        var monsterRollDice = monstersRollUsesD100 ? "1d100" : "1d6";
        RuleApplicationInfo.Publish(
            "DMG",
            "62",
            "Party surprise roll.",
            "",
    //        "Before round 1, party rolls 1d6. Monster side rolls 1d6, except special monsters may improve surprise chance. If both surprise each other, treat as no surprise.",
            "1",
            "6",
            partyRoll.ToString(),
            partySurprisesMonsters ? "Party surprises monsters." : "Party does not surprise monsters.");

        RuleApplicationInfo.Publish(
            "DMG",
            "62",
            "Encounter surprise roll.",
            "",
   //         $"Monster side roll uses {monsterRollDice}. Threshold is {monsterThreshold}. ",
            "1",
            monstersRollUsesD100 ? "100" : "6",
            monstersRoll.ToString(),
            monstersSurpriseParty ? "Monsters surprise party." : "Monsters do not surprise party.");

        if (session.PartySurprisedRound1 || session.MonstersSurprisedRound1)
        {
            session.SurpriseSummary = session.PartySurprisedRound1
                ? "Party surprised"
                : "Monsters surprised";
        }
        else
        {
            session.SurpriseSummary = "No surprise";
        }
    }

    private static int? GetMonsterSpecialSurpriseThreshold(IEnumerable<MonsterInstance> monsters)
    {
        var threshold = 0;

        foreach (var monster in monsters)
        {
            var name = monster.Template.Name?.Trim() ?? string.Empty;

            // Minotaur, Troll & Carnivorous Ape: Surprised only on a roll of 1
            if (name.Equals("Minotaur", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Ettin", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Troll", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Giant, Cloud", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Carnivorous Ape", StringComparison.OrdinalIgnoreCase))
            {
                threshold = Math.Max(threshold, 1);
                continue;
            }

            // Neo-otyugh: Never surprised
            if (name.Equals("Neo-Otyugh", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Neo Otyugh", StringComparison.OrdinalIgnoreCase))
            {
                threshold = int.MaxValue; // Kan aldrig uppnås
                continue;
            }

            if (name.Equals("Piercer", StringComparison.OrdinalIgnoreCase)
                || name.StartsWith("Piercer ", StringComparison.OrdinalIgnoreCase))
            {
                threshold = Math.Max(threshold, 95);
                continue;
            }

            else if (name.Equals("Bugbear", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Ghoul", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Gelatinous Cube", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Werewolve", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Su-Monster", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Su Monster", StringComparison.OrdinalIgnoreCase))
            {
                threshold = Math.Max(threshold, 3);
            }
            else if (name.Equals("Giant Spider", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Aerial Servant", StringComparison.OrdinalIgnoreCase)//Not implemented?
                || name.Equals("Crab, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented
                || name.Equals("Crocodile, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented?
                || name.Equals("Crocodile", StringComparison.OrdinalIgnoreCase)//Not implemented
                || name.Equals("Doppleganger", StringComparison.OrdinalIgnoreCase)
                                                                                  //Hafling only in woods
                || name.Equals("Frog, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented?
                || name.Equals("Pike, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented
                || name.Equals("Nomand", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Wererat", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Hell Hound", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Lurker Above", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Lycanthrope, Wererat", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Troglodyte", StringComparison.OrdinalIgnoreCase))
            {
                threshold = Math.Max(threshold, 4);
            }

            if (name.Equals("Xorn", StringComparison.OrdinalIgnoreCase)
                || name.Equals("Invisibel Stalker", StringComparison.OrdinalIgnoreCase)//Not implemented?
                || name.Equals("Lynx, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented?
                || name.Equals("Owl, Giant", StringComparison.OrdinalIgnoreCase)//Not implemented
                || name.Equals("Unicorn", StringComparison.OrdinalIgnoreCase)//Not implemented
                || name.Equals("Spider, Huge", StringComparison.OrdinalIgnoreCase))
            {
                threshold = Math.Max(threshold, 5);
            }
        }

        return threshold > 0 ? threshold : null;
    }



    private static void RestorePersistedRoundEffects(CombatSession session)
    {
        foreach (var c in session.Party)
        {
            var persistedRounds = c.TemporaryStrengthRoundsRemaining;
            var persistedBonus = c.TemporaryStrengthBonus;
            if (persistedRounds > 0 && persistedBonus > 0 && session.GetStrengthBuffRounds(c.Name) <= 0)
            {
                session.SetStrengthBuff(c.Name, persistedBonus, persistedRounds);
            }
        }
    }

    private void RemoveTemporaryCombatEffects(CombatSession session)
    {
        MalorDestination = session.WizardryMalorDestination;
        foreach (var message in session.SwallowingOutcomeMessages)
            RuleApplicationInfo.PublishLinked("MM", "PurpleWorm", message);
        foreach (var c in session.Party)
        {
            if (c.HasStatus(CharacterStatus.Asleep))
                c.RemoveStatus(CharacterStatus.Asleep);
        }

        session.AsleepPartyRounds.Clear();

        foreach (var name in session.BlessedPartyMembers)
        {
            var c = session.Party.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (c != null)
                c.ArmorClass += 1;
        }

        foreach (var name in session.InvisiblyBuffedPartyMembers)
        {
            var c = session.Party.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (c == null)
                continue;

            if (c.HasStatus(CharacterStatus.Invisible))
            {
                c.RemoveStatus(CharacterStatus.Invisible);
                c.ArmorClass += 4;
            }
        }

        foreach (var name in session.ImprovedInvisibilityRounds.Keys.ToList())
        {
            var c = session.Party.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (c == null)
                continue;

            if (c.HasStatus(CharacterStatus.Invisible))
            {
                c.RemoveStatus(CharacterStatus.Invisible);
                c.ArmorClass += 4;
            }
        }

        foreach (var name in session.StrengthBuffBonuses.Keys.ToList())
            session.ClearStrengthBuff(name);

        foreach (var name in session.BarkskinBonuses.Keys.ToList())
        {
            var c = session.Party.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (c == null)
                continue;

            var bonus = session.GetBarkskinBonus(name);
            if (bonus > 0)
                c.ArmorClass += bonus;

            session.ClearBarkskin(name);
        }

        foreach (var name in session.FaerieFiredPartyMembers.ToList())
        {
            var c = session.Party.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (c == null)
                continue;

            c.ArmorClass -= 2;
        }

        session.BlessedPartyMembers.Clear();
        session.InvisiblyBuffedPartyMembers.Clear();
        session.ImprovedInvisibilityRounds.Clear();
        session.BarkskinBonuses.Clear();
        session.BarkskinRounds.Clear();
        session.FaerieFiredPartyMembers.Clear();
        session.MirrorImageCounts.Clear();
        session.MirrorImageRounds.Clear();
    }
   
    private readonly HashSet<CombatSession> _rewardedSessions = new(ReferenceEqualityComparer.Instance);

    private void RewardInsideEncounterForm(IWin32Window owner, CombatSession session, CharacterRepository characterRepository, int? dungeonLevel, EncounterForm form)
    {
        if (session.Outcome == CombatOutcome.Victory && form.IsWizardryStyle)
            ApplyVictoryRewards(owner, session, characterRepository, dungeonLevel, form);
    }

    private void ApplyVictoryRewards(IWin32Window owner, CombatSession session, CharacterRepository characterRepository, int? dungeonLevel, EncounterForm? rewardForm = null)
    {
        // A nested alarm encounter rewards its own session first; each session may only be rewarded once.
        if (!_rewardedSessions.Add(session))
            return;

        var isWizardryEncounter = session.Monsters.Count > 0 && session.Monsters.All(m => m.Template.Source == Sources.Wizardry);
        // Monsters shared with AD&D are not Wizardry-only, so the rule set decides the XP rules too.
        var wizardryXpRules = isWizardryEncounter || GameRulesProvider.Current.Rules == Ruleset.Wizardry;

        var survivors = session.Party
            .Where(c => c.CurrentHitPoints > 0 && !c.HasStatus(CharacterStatus.Dead))
            .ToList();

        if (survivors.Count == 0)
            return;

        // --- NYTT: Gruppera monster ---
        var monsterGroups = session.Monsters
            .GroupBy(m => m.GroupId)
            .ToList();

        // --- NYTT: Beräkna XP per grupp ---
        var xpCalculator = new XpCalculator();
        var groupXpInfos = monsterGroups.Select(g =>
        {
            var monsters = g.ToList();
            var first = monsters.First().Template;

            var groupFledAfterTheft = session.NoXpMonsterGroupIds.Contains(g.Key);
            if (groupFledAfterTheft)
            {
                return new
                {
                    GroupId = g.Key,
                    MonsterName = first.Name,
                    Count = monsters.Count,
                    XPPerHP = 0,
                    TotalHP = monsters.Sum(m => m.MaxHitPoints),
                    TotalXP = 0,
                    NoXpReason = "Stole from party and fled"
                };
            }

            int xpPerHp = first.Source == Sources.Wizardry ? 0 : first.XPValuePerHitPoint;
            if (xpPerHp == 0 && first.Source != Sources.Wizardry)
                xpPerHp = xpCalculator.GetHpXp(first.HitDice, 1);
            int totalHp = monsters.Sum(m => m.MaxHitPoints);

            var noXpCount = monsters.Count(m => !session.MonsterGivesXp(m));
            int totalXp = monsters
                .Where(session.MonsterGivesXp)
                .Sum(m => CombatSession.GetMonsterXp(m, xpPerHp));

            return new
            {
                GroupId = g.Key,
                MonsterName = first.Name,
                Count = monsters.Count,
                XPPerHP = xpPerHp,
                TotalHP = totalHp,
                TotalXP = totalXp,
                NoXpReason = noXpCount > 0 ? "Dispelled or fled monsters give no XP" : string.Empty
            };
        }).ToList();

        // --- NYTT: Summera XP från alla grupper ---
        int totalMonsterXp = groupXpInfos.Sum(g => g.TotalXP);

        // --- Treasure ---
        var treasure = _treasureService.RollTreasureForEncounter(session.Monsters);
        var hasInLairTreasure = treasure.Lair.CopperPieces > 0
                               || treasure.Lair.SilverPieces > 0
                               || treasure.Lair.ElectrumPieces > 0
                               || treasure.Lair.GoldPieces > 0
                               || treasure.Lair.PlatinumPieces > 0
                               || treasure.Lair.Gems.Count > 0
                               || treasure.Lair.Jewelry.Count > 0
                               || treasure.Lair.Art.Count > 0
                               || treasure.Lair.MagicPlaceholders.Count > 0;

        var dungeonDepth = Math.Max(1, dungeonLevel ?? 1);
        var chestResolution = new LairChestResolutionResult { IncludeLairTreasure = true, TrapType = ChestTrapType.None };

        if (hasInLairTreasure)
        {
            var rolledTrap = _chestTrapTableProvider.RollTrap(dungeonDepth, _random, out var trapRollInfo);
            RuleApplicationInfo.Publish(trapRollInfo);
            _chestForm = rewardForm;
            try
            {
                chestResolution = ResolveLairChestInteraction(owner, session, survivors, dungeonDepth, rolledTrap, rewardForm);
            }
            finally
            {
                _chestForm = null;
            }
        }

        var effectiveTreasure = BuildEffectiveTreasure(treasure, chestResolution.IncludeLairTreasure);

        // The alarm fight starts only after this victory has been fully rewarded, so the chest view and its summary stay intact.
        void RunChestAlarm()
        {
            if (chestResolution.TriggeredAlarmEncounter)
                TriggerAlarmEncounter(owner, session, characterRepository, dungeonLevel);
        }

        // --- XP-fördelning ---
        var xpMultiplier = GameRulesProvider.Current.XpMultiplier;
        int xpEach = (int)Math.Round(totalMonsterXp * xpMultiplier / survivors.Count);
        int xpRemainder = totalMonsterXp % survivors.Count;
        int gemJewelryXpPool = Math.Max(0, effectiveTreasure.TotalGemValueGp + effectiveTreasure.TotalJewelryValueGp);
        int magicItemXpPool = Math.Max(0, effectiveTreasure.MagicPlaceholders.Sum(m => Math.Max(0, m.ExperienceValue) * Math.Max(1, m.Count)));
        // Wizardry has no XP for treasure and no prime requisite XP bonus.
        int goldXpPool = wizardryXpRules ? 0 : Math.Max(0, effectiveTreasure.GoldPieces) + gemJewelryXpPool + magicItemXpPool;
        int goldXpEach = goldXpPool / survivors.Count;
        int goldXpRemainder = goldXpPool % survivors.Count;


        var levelUpResults = new List<LevelUpResult>();
        var baseXpByCharacter = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var bonusXpByCharacter = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var goldXpByCharacter = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var dualClassXpBlockedByCharacter = new Dictionary<string, bool>(StringComparer.OrdinalIgnoreCase);
        var classLevelsBeforeByCharacter = new Dictionary<string, Dictionary<CharacterClass, int>>(StringComparer.OrdinalIgnoreCase);
        var allSpells = _spellRepository.LoadAll();

        for (int i = 0; i < survivors.Count; i++)
        {
            var survivor = survivors[i];
            classLevelsBeforeByCharacter[survivor.Name] = survivor.Classes
                .Distinct()
                .ToDictionary(cls => cls, cls => survivor.GetClassLevel(cls));

            var baseGain = xpEach + (i < xpRemainder ? 1 : 0);
            var goldXpGain = goldXpEach + (i < goldXpRemainder ? 1 : 0);
            var xpModifierPercent = XpBonusCalculator.GetXpModifier(survivor.Class, survivor.Abilities);
            var individualBonus = wizardryXpRules
                ? 0
                : (int)Math.Round(baseGain * (xpModifierPercent / 100.0), MidpointRounding.AwayFromZero);

            baseXpByCharacter[survivor.Name] = baseGain;
            bonusXpByCharacter[survivor.Name] = individualBonus;
            goldXpByCharacter[survivor.Name] = goldXpGain;

            var gain = baseGain + individualBonus + goldXpGain;
            if (gain < 0)
                gain = 0;

            var gatedGain = _dualClassService.ApplyAdventureXpGate(survivor, gain);
            var dualClassBlocked = gain > 0
                                   && gatedGain == 0
                                   && survivor.IsDualClassed
                                   && survivor.DualClassState == DualClassState.TrainingNewClass
                                   && survivor.UsedOriginalClassFunctionThisAdventure;
            dualClassXpBlockedByCharacter[survivor.Name] = dualClassBlocked;
            gain = gatedGain;

            var levelResult = _levelUpService.ApplyExperienceAndAutoLevel(survivor, gain, allSpells, awardLevels: survivor.Ruleset != Ruleset.Wizardry);
            if (GameRulesProvider.Current.PlayerSelectsWeaponProficiencies && levelResult.WeaponProficienciesGained.Count > 0)
            {
                var primaryClass = survivor.Classes.Count > 0 ? survivor.Classes[0] : survivor.Class;
                var selectedWeapons = PromptSelectWeaponProficienciesOnLevelUp(owner, session, survivor, primaryClass, levelResult.WeaponProficienciesGained.Count);
                levelResult.WeaponProficienciesGained = selectedWeapons;
            }

            if (survivor.IsBard())
            {
                var oldBardLevel = classLevelsBeforeByCharacter[survivor.Name].TryGetValue(CharacterClass.Bard, out var oldLevel)
                    ? oldLevel
                    : 0;
                ApplyBardProgressionOnLevelGain(owner, session, survivor, oldBardLevel, survivor.GetBardLevel());
            }

            _dualClassService.UpdateStateAfterLevelGain(survivor);
            _dualClassService.ResetAdventureFlag(survivor);
            levelUpResults.Add(levelResult);
        }

        var totalAwardedXp = levelUpResults.Sum(r => r.ExperienceAfter - r.ExperienceBefore);

        var coinsBefore = survivors.Select(c => (c.CopperPieces, c.SilverPieces, c.ElectrumPieces, (int)Math.Min(c.GoldPieces, int.MaxValue), c.PlatinumPieces)).ToArray();
        DistributeCoin(survivors, effectiveTreasure.CopperPieces, (c, amount) => c.CopperPieces += amount);
        DistributeCoin(survivors, effectiveTreasure.SilverPieces, (c, amount) => c.SilverPieces += amount);
        DistributeCoin(survivors, effectiveTreasure.ElectrumPieces, (c, amount) => c.ElectrumPieces += amount);
        DistributeCoin(survivors, effectiveTreasure.GoldPieces, (c, amount) => c.GoldPieces += amount);
        DistributeCoin(survivors, effectiveTreasure.PlatinumPieces, (c, amount) => c.PlatinumPieces += amount);

        var valuablesValueGp = effectiveTreasure.TotalGemValueGp + effectiveTreasure.TotalJewelryValueGp + effectiveTreasure.TotalArtValueGp;
        DistributeCoin(survivors, valuablesValueGp, (c, amount) => c.GoldPieces += amount);

        var magicAward = AwardMagicItemsFromPlaceholders(survivors, effectiveTreasure.MagicPlaceholders, dungeonLevel);
        if (hasInLairTreasure && chestResolution.IncludeLairTreasure)
            PlayChestLoot(survivors, coinsBefore, magicAward);
        // Legacy worn-equipment award path disabled.
        // WornEquipment is now generated by TreasureService via treasure token "WornEquipment".
        var wornEquipmentAward = new MagicAwardResult();
        var randomItemsAward = session.Monsters.Count > 0 && session.Monsters.All(m => m.Template.Source == Sources.Wizardry)
            ? new MagicAwardResult()
            : AwardRandomItemsAfterCombat(survivors, dungeonLevel);

        // --- Logg ---
        var sb = new StringBuilder();
        sb.AppendLine("Victory Rewards");
        sb.AppendLine();

        sb.AppendLine("Monster Groups Defeated:");
        foreach (var g in groupXpInfos)
        {
            if (g.Count == 1)
                sb.AppendLine($"{g.Count} {g.MonsterName}");
            else
                sb.AppendLine($"{g.GroupId}: {g.Count}x {g.MonsterName}");
            sb.AppendLine($"  Base XP per monster: {session.Monsters.First(m => m.GroupId == g.GroupId).Template.BaseXPValue}");
            sb.AppendLine($"  XP per HP: {g.XPPerHP}");
            sb.AppendLine($"  Total HP: {g.TotalHP}");
            sb.AppendLine($"  Total XP (group) before multiplier: {g.TotalXP}");
            sb.AppendLine($"  Total XP (group) after multiplier: {(int)Math.Round(g.TotalXP * xpMultiplier)}");
            if (!string.IsNullOrWhiteSpace(g.NoXpReason))
                sb.AppendLine($"  XP note: {g.NoXpReason}.");
            sb.AppendLine();
        }
        sb.AppendLine($"Total XP from all groups: {totalMonsterXp}");
        sb.AppendLine($"XP multiplier: x{xpMultiplier:0.##}");
        sb.AppendLine($"Treasure XP bonus: {goldXpPool} XP total (1 XP per GP value + magic-item XP; includes {effectiveTreasure.GoldPieces} from GP coins, {gemJewelryXpPool} from gem/jewelry value, {magicItemXpPool} from magic items), split {goldXpEach} each with {goldXpRemainder} remainder");
        sb.AppendLine($"Total awarded XP: {totalAwardedXp}");
        sb.AppendLine($"Survivors: {survivors.Count}");
        sb.AppendLine();
        sb.AppendLine("XP awards:");
        foreach (var r in levelUpResults)
        {
            var gain = r.ExperienceAfter - r.ExperienceBefore;
            var survivor = survivors.FirstOrDefault(s => string.Equals(s.Name, r.CharacterName, StringComparison.OrdinalIgnoreCase));
            var xpModifierPercent = survivor == null || wizardryXpRules ? 0 : XpBonusCalculator.GetXpModifier(survivor.Class, survivor.Abilities);
            baseXpByCharacter.TryGetValue(r.CharacterName, out var baseGain);
            bonusXpByCharacter.TryGetValue(r.CharacterName, out var bonusGain);
            goldXpByCharacter.TryGetValue(r.CharacterName, out var goldXpGain);
            dualClassXpBlockedByCharacter.TryGetValue(r.CharacterName, out var dualClassBlocked);

            if (survivor != null && survivor.Classes.Count > 1)
            {
                var classProgress = survivor.Classes
                    .Select(cls =>
                    {
                        var classLevel = survivor.GetClassLevel(cls);
                        var classXp = survivor.GetClassExperience(cls);
                        var maxLevel = RaceClassLevelLimits.GetMaxLevel(survivor, cls);
                        if (maxLevel != int.MaxValue && classLevel >= maxLevel)
                            return $"{cls.ToDisplayString()}: has {classXp} XP, max level {maxLevel} reached";

                        var nextThreshold = ExperienceTable.GetThresholdForLevel(survivor, cls, classLevel + 1);
                        var need = Math.Max(0, nextThreshold - classXp);
                        return $"{cls.ToDisplayString()}: has {classXp} XP, needs {need} XP";
                    });

                sb.AppendLine($"- {r.CharacterName}: +{gain} XP (combat {baseGain} + class bonus {bonusGain} [{xpModifierPercent:+#;-#;0}%] + treasure XP {goldXpGain}; total {r.ExperienceAfter}; {string.Join(" | ", classProgress)})");
            }
            else
            {
                var classForProgress = survivor?.Class ?? CharacterClass.Fighter;
                var maxLevel = survivor == null ? int.MaxValue : RaceClassLevelLimits.GetMaxLevel(survivor, classForProgress);
                if (maxLevel != int.MaxValue && r.NewLevel >= maxLevel)
                {
                    sb.AppendLine($"- {r.CharacterName}: +{gain} XP (combat {baseGain} + class bonus {bonusGain} [{xpModifierPercent:+#;-#;0}%] + treasure XP {goldXpGain}; total {r.ExperienceAfter}; max level {maxLevel} reached)");
                }
                else
                {
                    var nextLevelThreshold = survivor == null
                        ? ExperienceTable.GetThresholdForLevel(classForProgress, r.NewLevel + 1)
                        : ExperienceTable.GetThresholdForLevel(survivor, classForProgress, r.NewLevel + 1);
                    var xpToNextLevel = Math.Max(0, nextLevelThreshold - r.ExperienceAfter);
                    sb.AppendLine($"- {r.CharacterName}: +{gain} XP (combat {baseGain} + class bonus {bonusGain} [{xpModifierPercent:+#;-#;0}%] + treasure XP {goldXpGain}; total {r.ExperienceAfter}; need {xpToNextLevel} XP for next level)");
                }
            }

            if (dualClassBlocked)
                sb.AppendLine("    Dual-class rule: XP set to 0 (used original-class function before surpassing old class level).");
        }

        sb.AppendLine();
        sb.AppendLine("Treasure found:");
        sb.AppendLine(GameRulesProvider.Current.Rules == Ruleset.Wizardry
            ? $"- Coins: {effectiveTreasure.GoldPieces} gp"
            : $"- Coins: {effectiveTreasure.CopperPieces} cp, {effectiveTreasure.SilverPieces} sp, {effectiveTreasure.ElectrumPieces} ep, {effectiveTreasure.GoldPieces} gp, {effectiveTreasure.PlatinumPieces} pp");
        sb.AppendLine($"- XP from treasure: {goldXpPool} XP total (1 XP per GP value + magic-item XP; {effectiveTreasure.GoldPieces} from GP coins + {gemJewelryXpPool} from gem/jewelry value + {magicItemXpPool} from magic items)");

        if (effectiveTreasure.Gems.Count > 0)
            sb.AppendLine($"- Gems: {effectiveTreasure.Gems.Count} (total {effectiveTreasure.TotalGemValueGp} gp)");
        if (effectiveTreasure.Jewelry.Count > 0)
            sb.AppendLine($"- Jewelry: {effectiveTreasure.Jewelry.Count} (total {effectiveTreasure.TotalJewelryValueGp} gp)");
        if (effectiveTreasure.Art.Count > 0)
            sb.AppendLine($"- Art: {effectiveTreasure.Art.Count} (total {effectiveTreasure.TotalArtValueGp} gp)");

        if (hasInLairTreasure && !chestResolution.IncludeLairTreasure)
            sb.AppendLine("- In-lair chest treasure was left behind.");
        if (valuablesValueGp > 0)
            sb.AppendLine($"- Valuables value distributed as gp: {valuablesValueGp} gp");

        if (magicAward.AssignedItems.Count > 0)
        {
            sb.AppendLine("- Magic items awarded:");
            foreach (var assigned in magicAward.AssignedItems)
                sb.AppendLine($"    {assigned.ReceiverName}: {assigned.ItemName}");
        }

        if (magicAward.UnassignedItems.Count > 0)
        {
            sb.AppendLine("- Unclaimed magic items:");
            foreach (var unassigned in magicAward.UnassignedItems)
                sb.AppendLine($"    {unassigned}");
        }

        if (magicAward.UnresolvedWornEquipmentEntries.Count > 0)
        {
            sb.AppendLine("- Unresolved WornEquipment entries:");
            foreach (var unresolved in magicAward.UnresolvedWornEquipmentEntries)
                sb.AppendLine($"    {unresolved}");
        }

        if (wornEquipmentAward.AssignedItems.Count > 0)
        {
            sb.AppendLine("- Worn equipment magic items:");
            foreach (var assigned in wornEquipmentAward.AssignedItems)
                sb.AppendLine($"    {assigned.ReceiverName}: {assigned.ItemName}");
        }

        if (wornEquipmentAward.UnassignedItems.Count > 0)
        {
            sb.AppendLine("- Unclaimed worn equipment magic items:");
            foreach (var unassigned in wornEquipmentAward.UnassignedItems)
                sb.AppendLine($"    {unassigned}");
        }

        if (randomItemsAward.AssignedItems.Count > 0)
        {
            sb.AppendLine("- Random items found:");
            foreach (var assigned in randomItemsAward.AssignedItems)
                sb.AppendLine($"    {assigned.ReceiverName}: {assigned.ItemName}");
        }

        if (randomItemsAward.UnassignedItems.Count > 0)
        {
            sb.AppendLine("- Unclaimed random items:");
            foreach (var unassigned in randomItemsAward.UnassignedItems)
                sb.AppendLine($"    {unassigned}");
        }

        var leveled = levelUpResults
            .Select(r =>
            {
                var survivor = survivors.FirstOrDefault(s => string.Equals(s.Name, r.CharacterName, StringComparison.OrdinalIgnoreCase));
                if (survivor == null)
                    return new { Result = r, Survivor = (Character?)null, ClassChanges = new List<(CharacterClass Class, int OldLevel, int NewLevel)>() };

                var beforeLevels = classLevelsBeforeByCharacter.TryGetValue(r.CharacterName, out var map)
                    ? map
                    : new Dictionary<CharacterClass, int>();

                var classChanges = survivor.Classes
                    .Distinct()
                    .Select(cls =>
                    {
                        var oldLevel = beforeLevels.TryGetValue(cls, out var lvl) ? lvl : survivor.GetClassLevel(cls);
                        var newLevel = survivor.GetClassLevel(cls);
                        return (Class: cls, OldLevel: oldLevel, NewLevel: newLevel);
                    })
                    .Where(x => x.NewLevel > x.OldLevel)
                    .ToList();

                return new { Result = r, Survivor = survivor, ClassChanges = classChanges };
            })
            .Where(x => x.ClassChanges.Count > 0)
            .ToList();

        if (leveled.Count > 0)
        {
            sb.AppendLine();
            sb.AppendLine("Level ups:");

            foreach (var entry in leveled)
            {
                var r = entry.Result;
                if (entry.Survivor == null || entry.Survivor.Classes.Count <= 1)
                {
                    sb.AppendLine($"- {r.CharacterName}: L{r.OldLevel} -> L{r.NewLevel} (HP +{r.HitPointsGained})");
                }
                else
                {
                    var first = true;
                    foreach (var change in entry.ClassChanges)
                    {
                        var hpGain = first ? r.HitPointsGained : 0;
                        sb.AppendLine($"- {r.CharacterName}: {change.Class.ToDisplayString()} L{change.OldLevel} -> L{change.NewLevel} (HP +{hpGain})");
                        first = false;
                    }
                }

                foreach (var change in r.SpellSlotChanges)
                {
                    var oldSlots = change.OldSlots.Count == 0 ? "none" : string.Join(",", change.OldSlots);
                    var newSlots = change.NewSlots.Count == 0 ? "none" : string.Join(",", change.NewSlots);
                    sb.AppendLine($"    {change.SpellClass} slots: [{oldSlots}] -> [{newSlots}]");
                }

                if (r.SpellsLearned.Count > 0)
                {
                    sb.AppendLine($"    Spells learned: {string.Join(", ", r.SpellsLearned)}");
                }

                if (r.WeaponProficienciesGained.Count > 0)
                {
                    sb.AppendLine($"    Weapon proficiencies gained: {string.Join(", ", r.WeaponProficienciesGained)}");
                }

                if (entry.Survivor != null && entry.Survivor.IsBard())
                {
                    var bardLevel = entry.Survivor.GetBardLevel();
                    var bardProgress = BardRules.GetProgressForLevel(bardLevel);
                    sb.AppendLine($"    Bard college: {bardProgress.College}; charm {bardProgress.CharmPercentage}%; legend/lore & item knowledge {bardProgress.LegendLoreItemKnowledgePercentage}%; additional languages known {bardProgress.AdditionalLanguagesKnown}.");
                }
            }
        }

        // The compact in-form summary only exists inside the Wizardry-style encounter form; everything else
        // (AD&D, with or without a chest) keeps the full Combat Rewards dialog.
        if (!isWizardryEncounter || rewardForm is not { IsWizardryStyle: true })
        {
            _treasureFoundAnnounce = false;
            Say(owner, "Combat Rewards", sb.ToString(), session);
            RunChestAlarm();
            return;
        }

        RuleApplicationInfo.Publish($"Combat Rewards:\n{sb}");

        var summary = new List<string>();
        var announce = _treasureFoundAnnounce ? "Treasure found! " : string.Empty;
        var showPicture = !_treasureFoundAnnounce && effectiveTreasure.GoldPieces > 0;
        _treasureFoundAnnounce = false;
        if (showPicture && rewardForm != null)
            HoldTreasurePicture(rewardForm);
        var goldEach = survivors.Count > 0 ? effectiveTreasure.GoldPieces / survivors.Count : 0;
        var found = new List<string>();
        if (goldEach > 0)
            found.Add($"You found {goldEach} gold each.");
        var xpEachShown = levelUpResults.Count > 0 ? levelUpResults.Max(r => r.ExperienceAfter - r.ExperienceBefore) : 0;
        var itemParts = magicAward.AssignedItems.Select(a => $"{a.ReceiverName} found {AddArticle(a.ItemName)}").ToList();
        var xpText = $"You got {xpEachShown} xp each";
        summary.Add(announce + string.Join(" ", found.Append(itemParts.Count > 0
            ? $"{xpText} and {JoinWithAnd(itemParts)}."
            : $"{xpText}.")));
        foreach (var r in levelUpResults.Where(r => r.NewLevel > r.OldLevel))
            summary.Add($"{r.CharacterName} reached level {r.NewLevel}!");

        // Hold the final XP/gold line a few extra seconds (or until a key is pressed).
        rewardForm?.PlayResults(owner, summary, extraHoldOnLastLineMs: 4000);
        RunChestAlarm();
    }

    private static string AddArticle(string name)
        => name.Length > 0 && "AEIOUaeiou".Contains(name[0]) ? $"an {name}" : $"a {name}";

    private static string JoinWithAnd(IReadOnlyList<string> parts)
        => parts.Count <= 1 ? string.Concat(parts) : string.Join(", ", parts.Take(parts.Count - 1)) + " and " + parts[^1];

    private List<string> PromptSelectWeaponProficienciesOnLevelUp(
        IWin32Window owner,
        CombatSession session,
        Character character,
        CharacterClass primaryClass,
        int slotsToChoose)
    {
        var selected = new List<string>();
        if (slotsToChoose <= 0)
            return selected;

        var allOptions = WeaponProficiencyRules.GetAllSelectableWeaponsForClass(primaryClass)
            .Where(w => !string.IsNullOrWhiteSpace(w))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (allOptions.Count == 0)
            return selected;

        for (int pick = 0; pick < slotsToChoose; pick++)
        {
            var existing = new HashSet<string>(character.WeaponProficiencies ?? new List<string>(), StringComparer.OrdinalIgnoreCase);
            foreach (var s in selected)
                existing.Add(s);

            var options = allOptions
                .Where(w => !existing.Contains(w))
                .ToList();

            if (options.Count == 0)
                break;

            var chosen = PromptSelectWeaponProficiency(owner, session, character, primaryClass, options, pick + 1, slotsToChoose);
            if (string.IsNullOrWhiteSpace(chosen))
                chosen = options[0];

            if (WeaponProficiencyRules.AddProficiency(character, chosen))
            {
                RuleApplicationInfo.PublishLinked("PHB", "37WeaponProficiency", $"{character.Name} gained weapon proficiency: {chosen}.");
            }

            selected.Add(chosen);
        }

        return selected;
    }

    private void ApplyBardProgressionOnLevelGain(
        IWin32Window owner,
        CombatSession session,
        Character bard,
        int oldBardLevel,
        int newBardLevel)
    {
        if (newBardLevel <= oldBardLevel || newBardLevel <= 0)
            return;

        var oldKnown = BardRules.GetAdditionalLanguagesKnown(oldBardLevel);
        var newKnown = BardRules.GetAdditionalLanguagesKnown(newBardLevel);
        var gained = Math.Max(0, newKnown - oldKnown);
        if (gained <= 0)
            return;

        var selected = PromptSelectBardLanguagesOnLevelUp(owner, session, bard, gained);
        if (selected.Count == 0)
            return;

        bard.KnownLanguages ??= new List<string>();
        foreach (var lang in selected)
        {
            if (!bard.KnownLanguages.Contains(lang, StringComparer.OrdinalIgnoreCase))
                bard.KnownLanguages.Add(lang);
        }

        bard.KnownLanguages = bard.KnownLanguages
            .Where(l => !string.IsNullOrWhiteSpace(l))
            .Select(l => l.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(l => l, StringComparer.OrdinalIgnoreCase)
            .ToList();

        RuleApplicationInfo.PublishLinked(
            "PHB",
            "118BardTabeII",
            $"Bard language gain on level up: {bard.Name} L{oldBardLevel}->L{newBardLevel} gains {selected.Count} language(s): {string.Join(", ", selected)}.");
    }

    private List<string> PromptSelectBardLanguagesOnLevelUp(
        IWin32Window owner,
        CombatSession session,
        Character bard,
        int slotsToChoose)
    {
        var selected = new List<string>();
        if (slotsToChoose <= 0)
            return selected;

        for (int pick = 0; pick < slotsToChoose; pick++)
        {
            var alreadyKnown = new HashSet<string>(bard.KnownLanguages ?? new List<string>(), StringComparer.OrdinalIgnoreCase);
            foreach (var s in selected)
                alreadyKnown.Add(s);

            var options = LanguageRules.GetAdditionalLanguageChoices(bard, alreadyKnown)
                .Where(l => !string.IsNullOrWhiteSpace(l))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(l => l, StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (options.Count == 0)
                break;

            var chosen = PromptSelectBardLanguage(owner, session, bard, options, pick + 1, slotsToChoose);
            if (string.IsNullOrWhiteSpace(chosen))
                chosen = options[0];

            selected.Add(chosen);
        }

        return selected;
    }

    private string PromptSelectBardLanguage(
        IWin32Window owner,
        CombatSession session,
        Character bard,
        List<string> options,
        int pickNumber,
        int totalPicks)
    {
        if (options.Count == 0)
            return string.Empty;

        using var form = new Form
        {
            Text = "Bard Language",
            FormBorderStyle = FormBorderStyle.None,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            KeyPreview = true,
            ClientSize = new Size(900, 460),
        };

        var framePanel = new OldStyleFramePanel
        {
            Left = 4,
            Top = 4,
            Width = form.ClientSize.Width - 8,
            Height = form.ClientSize.Height - 8,
            BackColor = Color.Black
        };

        var titleLabel = new Label
        {
            Left = 0,
            Top = 12,
            Width = framePanel.ClientSize.Width,
            Height = 28,
            Text = "BARD LANGUAGE",
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 16f, FontStyle.Bold)
        };

        var lines = options
            .Take(26)
            .Select((w, i) => $"{(char)('A' + i)}) {w}")
            .ToList();

        var bardLevel = bard.GetBardLevel();
        var bardProgress = BardRules.GetProgressForLevel(bardLevel);
        var body = new Label
        {
            Left = 16,
            Top = 48,
            Width = framePanel.ClientSize.Width - 32,
            Height = framePanel.ClientSize.Height - 72,
            Text = $"{bard.Name} (Bard L{bardLevel}, {bardProgress.College}) reached a new level.{Environment.NewLine}"
                 + $"Select bard language {pickNumber} of {totalPicks}:{Environment.NewLine}{Environment.NewLine}"
                 + string.Join(Environment.NewLine, lines)
                 + Environment.NewLine + Environment.NewLine
                 + "B)ack",
            TextAlign = ContentAlignment.TopLeft,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 11f, FontStyle.Bold)
        };

        string chosen = string.Empty;
        form.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Escape || e.KeyCode == Keys.B)
            {
                form.DialogResult = DialogResult.Cancel;
                form.Close();
                return;
            }

            var keyValue = (int)e.KeyCode;
            if (keyValue >= (int)Keys.A && keyValue <= (int)Keys.Z)
            {
                var idx = keyValue - (int)Keys.A;
                if (idx >= 0 && idx < lines.Count)
                {
                    chosen = options[idx];
                    form.DialogResult = DialogResult.OK;
                    form.Close();
                }
            }
        };

        framePanel.Controls.Add(titleLabel);
        framePanel.Controls.Add(body);
        form.Controls.Add(framePanel);

        var result = form.ShowDialog(owner);

        if (result == DialogResult.OK && !string.IsNullOrWhiteSpace(chosen))
            return chosen;

        return string.Empty;
    }

    private string PromptSelectWeaponProficiency(
        IWin32Window owner,
        CombatSession session,
        Character character,
        CharacterClass primaryClass,
        List<string> options,
        int pickNumber,
        int totalPicks)
    {
        if (options.Count == 0)
            return string.Empty;

        using var form = new Form
        {
            Text = "Weapon Proficiency",
            FormBorderStyle = FormBorderStyle.None,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            KeyPreview = true,
            ClientSize = new Size(900, 460),
        };

        var framePanel = new OldStyleFramePanel
        {
            Left = 4,
            Top = 4,
            Width = form.ClientSize.Width - 8,
            Height = form.ClientSize.Height - 8,
            BackColor = Color.Black
        };

        var titleLabel = new Label
        {
            Left = 0,
            Top = 12,
            Width = framePanel.ClientSize.Width,
            Height = 28,
            Text = "WEAPON PROFICIENCY",
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 16f, FontStyle.Bold)
        };

        var lines = options
            .Take(26)
            .Select((w, i) => $"{(char)('A' + i)}) {w}")
            .ToList();

        var header = new Label
        {
            Left = 16,
            Top = 48,
            Width = framePanel.ClientSize.Width - 32,
            Height = 44,
            Text = $"{character.Name} ({primaryClass.ToDisplayString()}) reached a new level.{Environment.NewLine}"
                 + $"Select weapon proficiency {pickNumber} of {totalPicks} (click an option or press its letter):",
            TextAlign = ContentAlignment.TopLeft,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 11f, FontStyle.Bold)
        };

        var optionsPanel = new Panel
        {
            Left = 16,
            Top = 96,
            Width = framePanel.ClientSize.Width - 32,
            Height = framePanel.ClientSize.Height - 120,
            AutoScroll = true,
            BackColor = Color.Black
        };

        string chosen = string.Empty;
        void Choose(string value)
        {
            chosen = value;
            form.DialogResult = DialogResult.OK;
            form.Close();
        }

        var optionLabels = lines.Select((line, i) =>
        {
            var lbl = new Label
            {
                Left = 0,
                Top = i * 24,
                Width = optionsPanel.ClientSize.Width - 24,
                Height = 22,
                Text = line,
                TextAlign = ContentAlignment.MiddleLeft,
                BackColor = Color.Black,
                ForeColor = GameRulesProvider.Current.DefaultColor,
                Font = new Font("Consolas", 11f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            var value = options[i];
            lbl.MouseEnter += (_, _) => { lbl.BackColor = GameRulesProvider.Current.DefaultColor; lbl.ForeColor = Color.Black; };
            lbl.MouseLeave += (_, _) => { lbl.BackColor = Color.Black; lbl.ForeColor = GameRulesProvider.Current.DefaultColor; };
            lbl.Click += (_, _) => Choose(value);
            return lbl;
        }).ToList();

        var backLabel = new Label
        {
            Left = 0,
            Top = lines.Count * 24 + 12,
            Width = 120,
            Height = 22,
            Text = "B)ack",
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 11f, FontStyle.Bold),
            Cursor = Cursors.Hand
        };
        backLabel.Click += (_, _) =>
        {
            form.DialogResult = DialogResult.Cancel;
            form.Close();
        };
        optionsPanel.Controls.AddRange(optionLabels.ToArray());
        optionsPanel.Controls.Add(backLabel);

                form.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Escape || e.KeyCode == Keys.B)
            {
                form.DialogResult = DialogResult.Cancel;
                form.Close();
                return;
            }

            var keyValue = (int)e.KeyCode;
            if (keyValue >= (int)Keys.A && keyValue <= (int)Keys.Z)
            {
                var idx = keyValue - (int)Keys.A;
                if (idx >= 0 && idx < lines.Count)
                {
                    Choose(options[idx]);
                }
            }
        };

        framePanel.Controls.Add(titleLabel);
        framePanel.Controls.Add(header);
        framePanel.Controls.Add(optionsPanel);
        form.Controls.Add(framePanel);

        var result = form.ShowDialog(owner);

        if (result == DialogResult.OK && !string.IsNullOrWhiteSpace(chosen))
            return chosen;

        return string.Empty;
    }


    private MagicAwardResult AwardMagicItemsFromPlaceholders(List<Character> survivors, List<TreasureMagicPlaceholderResult> placeholders, int? dungeonLevel)
    {
        var result = new MagicAwardResult();
        if (survivors.Count == 0 || placeholders == null || placeholders.Count == 0)
            return result;

        var allItems = FilterItemsByDungeonLevelCostCap(_itemRepository.LoadAll().ToList(), dungeonLevel);
        var miscMagicNames = LoadItemNamesFromFile("MiscMagic.json");
        if (allItems.Count == 0)
            return result;

        var nextReceiverIndex = Random.Shared.Next(Math.Max(1, survivors.Count));

        foreach (var placeholder in placeholders)
        {
            if (string.Equals(placeholder.SourceTable, TreasureService.EqDropSourceTable, StringComparison.Ordinal))
            {
                var eqItem = _itemRepository.LoadAll().FirstOrDefault(i => string.Equals(i.Name, placeholder.ResolvedName, StringComparison.OrdinalIgnoreCase)
                    && string.Equals(i.Source, nameof(Adnd.Core.Config.Sources.EQ), StringComparison.OrdinalIgnoreCase));
                if (eqItem == null)
                {
                    result.UnassignedItems.Add(placeholder.ResolvedName + " (no matching EQ item defined)");
                    continue;
                }

                var eqClone = CloneItem(eqItem);
                if (!TryAssignItemToSurvivors(survivors, eqClone, result, ref nextReceiverIndex))
                    result.UnassignedItems.Add(eqClone.Name + " (no one can carry)");
                continue;
            }

            if (string.Equals(placeholder.SourceTable, WizardryTreasureTable.SourceTable, StringComparison.Ordinal))
            {
                var wizardryItem = FindWizardryTreasureItem(placeholder.ResolvedName);
                if (wizardryItem == null)
                {
                    result.UnassignedItems.Add(placeholder.ResolvedName + " (no matching item defined)");
                    continue;
                }

                var wizardryClone = CloneItem(wizardryItem);
                WizardryIdentification.MakeUnidentified(wizardryClone);
                if (!TryAssignItemToSurvivors(survivors, wizardryClone, result, ref nextReceiverIndex))
                    result.UnassignedItems.Add(wizardryClone.Name + " (no one can carry)");
                continue;
            }

            if (TryResolveSpecificItemsFromPlaceholder(placeholder, allItems, out var specificItems, out var specificResolutionIssue))
            {
                if (specificItems.Count == 0)
                {
                    var unresolved = specificResolutionIssue ?? $"{placeholder.Table} (no matching item defined)";
                    result.UnassignedItems.Add(unresolved);
                    result.UnresolvedWornEquipmentEntries.Add(unresolved);
                    continue;
                }

                foreach (var specificItem in specificItems)
                {
                    var cloned = CloneItem(specificItem);
                    if (!TryAssignItemToSurvivors(survivors, cloned, result, ref nextReceiverIndex))
                        result.UnassignedItems.Add(cloned.Name + " (no one can carry)");
                }

                continue;
            }

            var rolls = Math.Max(0, placeholder.Count);
            for (int i = 0; i < rolls; i++)
            {
                if (TryResolveConcreteRolledItem(placeholder, allItems, out var concreteRolledItem))
                {
                    var rolledConcreteItem = CloneItem(concreteRolledItem!);
                    if (!TryAssignItemToSurvivors(survivors, rolledConcreteItem, result, ref nextReceiverIndex))
                        result.UnassignedItems.Add(rolledConcreteItem.Name + " (no one can carry)");

                    continue;
                }

                if (TryResolveMiscMagicPlusPotionPlaceholder(
                    placeholder.Table,
                    allItems,
                    miscMagicNames,
                    out var comboItems,
                    out var comboRuleInfos,
                    out var comboIssue))
                {
                    foreach (var info in comboRuleInfos)
                        RuleApplicationInfo.Publish(info);

                    if (comboItems.Count == 0)
                    {
                        result.UnassignedItems.Add(comboIssue ?? $"{placeholder.Table} (no matching item defined)");
                        continue;
                    }

                    foreach (var comboItem in comboItems)
                    {
                        var rolledComboItem = CloneItem(comboItem);
                        if (!TryAssignItemToSurvivors(survivors, rolledComboItem, result, ref nextReceiverIndex))
                            result.UnassignedItems.Add(rolledComboItem.Name + " (no one can carry)");
                    }

                    continue;
                }

                var resolvedTable = ResolveAnyMagicTable(placeholder.Table, out var anyRollInfo);
                if (!string.IsNullOrWhiteSpace(anyRollInfo))
                    RuleApplicationInfo.Publish(anyRollInfo!);

                if (!string.IsNullOrWhiteSpace(anyRollInfo)
                    && TryRollFromResolvedAnySubtable(resolvedTable, allItems, out var subtableItem, out var subtableRollInfo))
                {
                    RuleApplicationInfo.Publish(subtableRollInfo!);

                    var rolledItem = CloneItem(subtableItem!);
                    if (!TryAssignItemToSurvivors(survivors, rolledItem, result, ref nextReceiverIndex))
                        result.UnassignedItems.Add(rolledItem.Name + " (no one can carry)");

                    continue;
                }

                var pool = GetItemPoolForMagicTable(allItems, resolvedTable, miscMagicNames);
                if (pool.Count == 0)
                {
                    result.UnassignedItems.Add($"{resolvedTable} (no matching item defined)");
                    continue;
                }

                var rolled = pool[_random.Next(pool.Count)];
                var item = CloneItem(rolled);

                var assigned = false;
                for (int attempt = 0; attempt < survivors.Count; attempt++)
                {
                    var idx = (nextReceiverIndex + attempt) % survivors.Count;
                    var receiver = survivors[idx];
                    if (!receiver.CanCarry(item))
                        continue;

                PreparePotionMetadataIfNeeded(item, receiver.Inventory);
                    receiver.Inventory.Add(item);
                    result.AssignedItems.Add(new AssignedMagicItem
                    {
                        ReceiverName = receiver.Name,
                    ItemName = GetInventoryDisplayNameForTreasureLog(item)
                    });

                    nextReceiverIndex = Random.Shared.Next(survivors.Count);
                    assigned = true;
                    break;
                }

                if (!assigned)
                result.UnassignedItems.Add(GetInventoryDisplayNameForTreasureLog(item) + " (no one can carry)");
            }
        }

        return result;
    }

    private Item? FindWizardryTreasureItem(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return null;

        var candidates = Enumerable.Range(1, WizardryTreasureTable.ItemCount)
            .Select(WizardryTreasureTable.GetItemNameCandidates)
            .FirstOrDefault(c => c.Contains(name, StringComparer.OrdinalIgnoreCase)) ?? new[] { name };

        var items = _itemRepository.LoadAll().ToList();
        foreach (var candidate in candidates)
        {
            var matches = items.Where(i => string.Equals(i.Name, candidate, StringComparison.OrdinalIgnoreCase)).ToList();
            if (matches.Count == 0)
                continue;

            return matches.FirstOrDefault(i => i.Source != null && i.Source.Contains("Wizardry", StringComparison.OrdinalIgnoreCase))
                   ?? matches[0];
        }

        return null;
    }

    private bool TryResolveConcreteRolledItem(TreasureMagicPlaceholderResult placeholder, List<Item> allItems, out Item? item)
    {
        item = null;
        if (placeholder == null || string.IsNullOrWhiteSpace(placeholder.ResolvedName))
            return false;

        if (string.IsNullOrWhiteSpace(placeholder.Table)
            || placeholder.Table.Contains("scroll", StringComparison.OrdinalIgnoreCase))
            return false;

        var resolved = placeholder.ResolvedName;
        var resolvedIndicatesHeavyCrossbow = resolved.Contains("Heavy Crossbow", StringComparison.OrdinalIgnoreCase);
        var parenIndex = resolved.IndexOf('(');
        if (parenIndex > 0)
            resolved = resolved[..parenIndex].Trim();

        var candidates = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            resolved,
            resolved.Replace("—", "-", StringComparison.Ordinal)
        };

        // Keep legacy spacing aliases while item JSON coverage is expanded.
        if (placeholder.Table.Contains("weapon", StringComparison.OrdinalIgnoreCase)
            || placeholder.Table.Contains("sword", StringComparison.OrdinalIgnoreCase)
            || placeholder.Table.Contains("armor", StringComparison.OrdinalIgnoreCase))
        {
            candidates.Add(resolved.Replace(" +", "+", StringComparison.Ordinal));
            candidates.Add(resolved.Replace("+ ", "+", StringComparison.Ordinal));
        }

        if (!resolved.StartsWith("Potion", StringComparison.OrdinalIgnoreCase)
            && placeholder.Table.Contains("potion", StringComparison.OrdinalIgnoreCase))
        {
            candidates.Add("Potion of " + resolved);
            if (resolved.StartsWith("Oil of ", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Potion of " + resolved);
            if (string.Equals(resolved, "Poison", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Potion of Poison");
            if (string.Equals(resolved, "Sweet Water", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Potion of Sweet Water");
            if (string.Equals(resolved, "Polymorph (self)", StringComparison.OrdinalIgnoreCase)
                || string.Equals(resolved, "Polymorph self", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Potion of Polymorph Self");
        }

        if (!resolved.StartsWith("Ring", StringComparison.OrdinalIgnoreCase)
            && placeholder.Table.Contains("ring", StringComparison.OrdinalIgnoreCase))
        {
            candidates.Add("Ring of " + resolved);

            if (resolved.Contains("Djinn", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Ring of " + resolved.Replace("Djinn", "Djinni", StringComparison.OrdinalIgnoreCase));
        }

        // Retain variant-name compatibility until all concrete names are normalized in data.
        if (placeholder.Table.Contains("weapon", StringComparison.OrdinalIgnoreCase))
        {
            if (resolved.StartsWith("Axe +", StringComparison.OrdinalIgnoreCase))
                candidates.Add(resolved.Replace("Axe", "Battle Axe", StringComparison.OrdinalIgnoreCase));

            if (resolved.StartsWith("Mace +", StringComparison.OrdinalIgnoreCase))
                candidates.Add(resolved.Replace("Mace +", "Mace+", StringComparison.OrdinalIgnoreCase));

            if (resolvedIndicatesHeavyCrossbow)
            {
                if (resolved.StartsWith("Crossbow of Speed", StringComparison.OrdinalIgnoreCase))
                    candidates.Add("Crossbow of Speed (Heavy Crossbow)");
                else if (resolved.StartsWith("Crossbow of Distance", StringComparison.OrdinalIgnoreCase))
                    candidates.Add("Crossbow of Distance (Heavy Crossbow)");
                else if (resolved.StartsWith("Crossbow of Accuracy, +3", StringComparison.OrdinalIgnoreCase))
                    candidates.Add("Crossbow of Accuracy, +3 (Heavy Crossbow)");
            }
        }

        if (placeholder.Table.Contains("sword", StringComparison.OrdinalIgnoreCase))
        {
            if (resolved.StartsWith("Sword", StringComparison.OrdinalIgnoreCase))
                candidates.Add(ResolveSwordLootForm(resolved));

            if (resolved.StartsWith("Sword, Vorpal Weapon", StringComparison.OrdinalIgnoreCase))
                candidates.Add("Vorpal Sword");
        }

        if (placeholder.Table.Contains("armor", StringComparison.OrdinalIgnoreCase)
            && resolved.StartsWith("Shield, large, +1, +4 vs. missiles", StringComparison.OrdinalIgnoreCase))
        {
            candidates.Add("Shield +1");
        }

        foreach (var candidate in candidates)
        {
            var exact = allItems.FirstOrDefault(i => string.Equals(i.Name, candidate, StringComparison.OrdinalIgnoreCase));
            if (exact != null)
            {
                item = exact;
                return true;
            }
        }

        var normalizedCandidates = candidates
            .Select(NormalizeMatchKey)
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        item = allItems.FirstOrDefault(i => normalizedCandidates.Contains(NormalizeMatchKey(i.Name), StringComparer.OrdinalIgnoreCase));
        return item != null;
    }

    private bool TryResolveSpecificItemsFromPlaceholder(
        TreasureMagicPlaceholderResult placeholder,
        List<Item> allItems,
        out List<Item> resolvedItems,
        out string? issue)
    {
        resolvedItems = new List<Item>();
        issue = null;

        if (!IsWornEquipmentPlaceholder(placeholder))
            return false;

        var descriptor = ExtractWornEquipmentDescriptor(placeholder.Table);
        if (string.IsNullOrWhiteSpace(descriptor))
        {
            issue = $"{placeholder.Table} (invalid worn-equipment descriptor)";
            return true;
        }

        var parts = descriptor
            .Split(" + ", StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);

        if (parts.Length == 0)
        {
            issue = $"{descriptor} (invalid worn-equipment bundle)";
            return true;
        }

        foreach (var part in parts)
        {
            if (TryResolveRandomSpellScrollsFromDescriptorPart(part, allItems, out var rolledScrolls, out var scrollIssue))
            {
                if (rolledScrolls.Count == 0)
                {
                    issue = scrollIssue ?? $"{part} (scroll generation failed)";
                    return true;
                }

                resolvedItems.AddRange(rolledScrolls);
                continue;
            }

            var matched = ResolveSpecificWornEquipmentItem(part, allItems);
            if (matched == null)
            {
                issue = $"{part} (from {descriptor}) (no matching item defined)";
                return true;
            }

            resolvedItems.Add(matched);
        }

        return true;
    }

    private bool TryResolveMiscMagicPlusPotionPlaceholder(
        string placeholderTable,
        List<Item> allItems,
        HashSet<string> miscMagicNames,
        out List<Item> resolvedItems,
        out List<string> ruleInfos,
        out string? issue)
    {
        resolvedItems = new List<Item>();
        ruleInfos = new List<string>();
        issue = null;

        if (!IsMiscMagicPlusPotionPlaceholder(placeholderTable))
            return false;

        var anyResolved = ResolveAnyMagicTable("Any", out var anyRollInfo);
        if (!string.IsNullOrWhiteSpace(anyRollInfo))
            ruleInfos.Add(anyRollInfo!);

        if (TryRollFromResolvedAnySubtable(anyResolved, allItems, out var subtableItem, out var subtableRollInfo))
        {
            if (!string.IsNullOrWhiteSpace(subtableRollInfo))
                ruleInfos.Add(subtableRollInfo!);

            if (subtableItem != null)
                resolvedItems.Add(subtableItem);
        }
        else
        {
            var anyPool = GetItemPoolForMagicTable(allItems, anyResolved, miscMagicNames);
            if (anyPool.Count == 0)
            {
                issue = $"{placeholderTable} => Any resolved to {anyResolved} (no matching item defined)";
                return true;
            }

            var anyItem = anyPool[_random.Next(anyPool.Count)];
            ruleInfos.Add($"Any-table item roll => {anyItem.Name} ({anyResolved}).");
            resolvedItems.Add(anyItem);
        }

        var potionPool = GetItemPoolForMagicTable(allItems, "Potion", miscMagicNames);
        if (potionPool.Count == 0)
        {
            issue = $"{placeholderTable} => bonus potion (A) has no matching item defined";
            return true;
        }

        var potion = potionPool[_random.Next(potionPool.Count)];
        ruleInfos.Add($"Bonus potion (A) roll => {potion.Name}.");
        resolvedItems.Add(potion);

        return true;
    }

    private static bool IsMiscMagicPlusPotionPlaceholder(string? table)
    {
        if (string.IsNullOrWhiteSpace(table))
            return false;

        var normalized = NormalizeMatchKey(table);
        return normalized is "miscellaneousmagicplus1potion"
            or "miscmagicplus1potion";
    }

    private bool TryResolveRandomSpellScrollsFromDescriptorPart(string descriptorPart, List<Item> allItems, out List<Item> items, out string? issue)
    {
        items = new List<Item>();
        issue = null;

        if (!TryParseRandomSpellScrollTemplate(descriptorPart, out var spellCount, out var primaryMinLevel, out var primaryMaxLevel, out var hasSecondaryRange, out var secondaryMinLevel, out var secondaryMaxLevel))
            return false;

        var allSpells = _spellRepository.LoadAll();

        // One class is rolled per scroll; all its spells come from that class.
        var classRoll = _random.Next(1, 101);
        var spellClass = ResolveScrollSpellClassByRoll(classRoll);
        RuleApplicationInfo.Publish($"Scroll class roll: 1d100={classRoll} => {spellClass}.");

        for (var i = 1; i <= spellCount; i++)
        {
            var (minLevel, maxLevel) = ResolveScrollLevelRangeForClass(
                spellClass,
                primaryMinLevel,
                primaryMaxLevel,
                hasSecondaryRange,
                secondaryMinLevel,
                secondaryMaxLevel);

            var levelRoll = _random.Next(minLevel, maxLevel + 1);
            var dieSize = maxLevel - minLevel + 1;
            var dieExpr = minLevel <= 1 ? $"1d{dieSize}" : $"1d{dieSize}+{minLevel - 1}";
            RuleApplicationInfo.Publish($"Scroll spell #{i} level roll: {dieExpr} => {levelRoll}.");

            var classSpellsInRange = allSpells
                .Where(s => s.SpellClass == spellClass)
                .Where(s => s.Level >= minLevel && s.Level <= maxLevel)
                .GroupBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();

            if (classSpellsInRange.Count == 0)
            {
                issue = $"Scroll template '{descriptorPart}' => no {spellClass} spells in level range {minLevel}-{maxLevel}";
                return true;
            }

            var spellPoolAtRolledLevel = classSpellsInRange
                .Where(s => s.Level == levelRoll)
                .ToList();

            Spell selectedSpell;
            if (spellPoolAtRolledLevel.Count > 0)
            {
                selectedSpell = spellPoolAtRolledLevel[_random.Next(spellPoolAtRolledLevel.Count)];
            }
            else
            {
                selectedSpell = classSpellsInRange[_random.Next(classSpellsInRange.Count)];
                RuleApplicationInfo.Publish($"Scroll spell #{i}: no {spellClass} spell at level {levelRoll}; fallback => {selectedSpell.Name} (L{selectedSpell.Level}).");
            }

            RuleApplicationInfo.Publish($"Scroll spell #{i} roll: {selectedSpell.Name} ({spellClass} L{selectedSpell.Level}).");

            items.Add(ResolveOrCreateConcreteSpellScrollItem(selectedSpell, allItems));
        }

        return true;
    }

    private Item ResolveOrCreateConcreteSpellScrollItem(Spell spell, List<Item> allItems)
    {
        var scrollName = $"Scroll of {spell.Name}";
        var resolved = allItems.FirstOrDefault(i => i.Type == ItemType.Scroll && string.Equals(i.Name, scrollName, StringComparison.OrdinalIgnoreCase));
        if (resolved != null)
            return resolved;

        return new Item
        {
            Name = scrollName,
            Type = ItemType.Scroll,
            Cost = 200 * Math.Max(1, spell.Level),
            Weight = 1,
            IsShopBuyable = false,
            AllowedClasses = new List<CharacterClass> { MapSpellClassToCharacterClass(spell.SpellClass) },
            SpecialAbilities = new List<string> { $"Casts {spell.Name.ToLowerInvariant()}" },
            Rarity = MapSpellLevelToRarity(spell.Level),
            Source = "Treasure generated",
            Version = "1e",
            Status = ItemStatus.Implemented
        };
    }

    private static bool TryParseRandomSpellScrollTemplate(
        string descriptorPart,
        out int spellCount,
        out int primaryMinLevel,
        out int primaryMaxLevel,
        out bool hasSecondaryRange,
        out int secondaryMinLevel,
        out int secondaryMaxLevel)
    {
        spellCount = 0;
        primaryMinLevel = 1;
        primaryMaxLevel = 1;
        hasSecondaryRange = false;
        secondaryMinLevel = 1;
        secondaryMaxLevel = 1;

        if (string.IsNullOrWhiteSpace(descriptorPart))
            return false;

        var pattern = @"^\s*Scroll\s+of\s+(?<count>\d+)\s+Spells?\s*\(\s*Levels?\s*(?<a>\d+)\s*-\s*(?<b>\d+)(?:\s*or\s*(?<c>\d+)\s*-\s*(?<d>\d+))?\s*\)\s*$";
        var match = System.Text.RegularExpressions.Regex.Match(descriptorPart, pattern, System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        if (!match.Success)
            return false;

        if (!int.TryParse(match.Groups["count"].Value, out spellCount) || spellCount <= 0)
            return false;
        if (!int.TryParse(match.Groups["a"].Value, out primaryMinLevel))
            return false;
        if (!int.TryParse(match.Groups["b"].Value, out primaryMaxLevel))
            return false;

        if (primaryMaxLevel < primaryMinLevel)
            (primaryMinLevel, primaryMaxLevel) = (primaryMaxLevel, primaryMinLevel);

        hasSecondaryRange = match.Groups["c"].Success && match.Groups["d"].Success;
        if (hasSecondaryRange)
        {
            if (!int.TryParse(match.Groups["c"].Value, out secondaryMinLevel))
                return false;
            if (!int.TryParse(match.Groups["d"].Value, out secondaryMaxLevel))
                return false;

            if (secondaryMaxLevel < secondaryMinLevel)
                (secondaryMinLevel, secondaryMaxLevel) = (secondaryMaxLevel, secondaryMinLevel);
        }

        return true;
    }

    private static (int minLevel, int maxLevel) ResolveScrollLevelRangeForClass(
        SpellClass spellClass,
        int primaryMinLevel,
        int primaryMaxLevel,
        bool hasSecondaryRange,
        int secondaryMinLevel,
        int secondaryMaxLevel)
    {
        if (!hasSecondaryRange)
            return (primaryMinLevel, primaryMaxLevel);

        return spellClass == SpellClass.MagicUser
            ? (primaryMinLevel, primaryMaxLevel)
            : (secondaryMinLevel, secondaryMaxLevel);
    }

    private static SpellClass ResolveScrollSpellClassByRoll(int roll)
    {
        return roll switch
        {
            <= 10 => SpellClass.Illusionist,
            <= 70 => SpellClass.MagicUser,
            <= 92 => SpellClass.Cleric,
            _ => SpellClass.Druid
        };
    }

    private static CharacterClass MapSpellClassToCharacterClass(SpellClass spellClass)
    {
        return spellClass switch
        {
            SpellClass.MagicUser => CharacterClass.MagicUser,
            SpellClass.Illusionist => CharacterClass.Illusionist,
            SpellClass.Cleric => CharacterClass.Cleric,
            SpellClass.Druid => CharacterClass.Druid,
            _ => CharacterClass.MagicUser
        };
    }

    private static RarityType MapSpellLevelToRarity(int level)
    {
        return level switch
        {
            <= 2 => RarityType.Common,
            <= 4 => RarityType.Uncommon,
            <= 6 => RarityType.Rare,
            <= 7 => RarityType.VeryRare,
            <= 8 => RarityType.Legendary,
            _ => RarityType.Unique
        };
    }

    private bool TryRollFromResolvedAnySubtable(string resolvedTable, List<Item> allItems, out Item? item, out string? rollInfo)
    {
        item = null;
        rollInfo = null;

        if (string.IsNullOrWhiteSpace(resolvedTable))
            return false;

        var key = resolvedTable.Trim().ToLowerInvariant();
        if (key is not "armor" and not "armour" and not "armor & shields" and not "armour & shields")
            return false;

        var roll = _random.Next(1, 101);
        var tableResultName = ResolveArmorAnySubtableName(roll);
        rollInfo = $"Armor & Shields table (F) d100 {roll:00} => {tableResultName}.";

        item = ResolveSpecificWornEquipmentItem(tableResultName, allItems);
        if (item != null)
            return true;

        // If exact canonical mapping is missing, allow caller to use the existing generic pool fallback.
        return false;
    }

    private static string ResolveArmorAnySubtableName(int roll)
    {
        return roll switch
        {
            <= 5 => "Chain Mail +1",
            <= 9 => "Chain Mail +2",
            <= 11 => "Chain Mail +3",
            <= 19 => "Leather Armor +1",
            <= 26 => "Plate Mail +1",
            <= 32 => "Plate Mail +2",
            <= 35 => "Plate Mail +3",
            <= 37 => "Plate Mail +4",
            <= 38 => "Plate Mail +5",
            <= 39 => "Plate Mail of Etherealness",
            <= 44 => "Plate Mail of Vulnerability",
            <= 50 => "Ring Mail +1",
            <= 53 => "Scale Mail +1",
            <= 60 => "Scale Mail +2",
            <= 65 => "Splint Mail +1",
            <= 68 => "Splint Mail +2",
            <= 69 => "Splint Mail +3",
            <= 75 => "Studded Leather +1",
            <= 84 => "Shield +1",
            <= 89 => "Shield +2",
            <= 93 => "Shield +3",
            <= 95 => "Shield +4",
            <= 96 => "Shield +5",
            <= 97 => "Shield, large, +1, +4 vs. missiles",
            _ => "Shield -1, missile attractor"
        };
    }

    private Item? ResolveSpecificWornEquipmentItem(string descriptorPart, List<Item> allItems)
    {
        if (string.IsNullOrWhiteSpace(descriptorPart))
            return null;

        var originalDescriptorPart = descriptorPart;

        static string NormalizeSwordNoSpecialLabel(string value)
        {
            return value
                .Replace(":", " ", StringComparison.Ordinal)
                .Replace("-", " ", StringComparison.Ordinal)
                .Replace("+", " +", StringComparison.Ordinal)
                .Replace("(", " ", StringComparison.Ordinal)
                .Replace(")", " ", StringComparison.Ordinal)
                .Replace("  ", " ", StringComparison.Ordinal)
                .Trim()
                .ToLowerInvariant();
        }

        var normalizedDescriptor = NormalizeSwordNoSpecialLabel(descriptorPart);
        if (normalizedDescriptor.Contains("sword")
            && normalizedDescriptor.Contains("+1")
            && normalizedDescriptor.Contains("no")
            && normalizedDescriptor.Contains("special")
            && normalizedDescriptor.Contains("abilities"))
        {
            descriptorPart = "Long Sword +1";
        }

        if (descriptorPart.StartsWith("Sword", StringComparison.OrdinalIgnoreCase))
        {
            descriptorPart = ResolveSwordLootForm(descriptorPart);
        }

        var exact = allItems.FirstOrDefault(i => string.Equals(i.Name, descriptorPart, StringComparison.OrdinalIgnoreCase));
        if (exact != null)
            return exact;

        if (descriptorPart.Contains(" or ", StringComparison.OrdinalIgnoreCase))
        {
            var options = descriptorPart
                .Split(" or ", StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);

            var candidates = options
                .Select(option => allItems.FirstOrDefault(i => string.Equals(i.Name, option, StringComparison.OrdinalIgnoreCase))
                                  ?? allItems.FirstOrDefault(i => string.Equals(NormalizeMatchKey(i.Name), NormalizeMatchKey(option), StringComparison.OrdinalIgnoreCase)))
                .Where(i => i != null)
                .Cast<Item>()
                .ToList();

            if (candidates.Count > 0)
                return candidates[_random.Next(candidates.Count)];

            return null;
        }

        var normalized = NormalizeMatchKey(descriptorPart);
        var resolved = allItems.FirstOrDefault(i => string.Equals(NormalizeMatchKey(i.Name), normalized, StringComparison.OrdinalIgnoreCase));
        if (resolved != null)
            return resolved;

        var normalizedOriginal = NormalizeMatchKey(originalDescriptorPart);
        return allItems.FirstOrDefault(i => string.Equals(NormalizeMatchKey(i.Name), normalizedOriginal, StringComparison.OrdinalIgnoreCase));
    }

    private void ApplyEncounterSleepingMonsters(CombatSession session)
    {
        if (session?.Monsters == null || session.Monsters.Count == 0)
            return;

        foreach (var monster in session.Monsters)
        {
            if (!monster.IsInLair)
                continue;

            var sleepChance = TryGetEncounterSleepingChance(monster);
            if (!sleepChance.HasValue || sleepChance.Value <= 0)
                continue;

            var roll = _random.Next(1, 101);
            var fallsAsleep = roll <= sleepChance.Value;
            if (!fallsAsleep)
                continue;

            monster.SetStatus(MonsterStatus.Asleep, 2);
            session.EncounterSleepingMonstersRound1.Add(monster.DisplayName);

            RuleApplicationInfo.PublishLinked(
                "MM",
                monster.Template.Name ?? monster.Name,
                $"{monster.DisplayName} has Sleeping {sleepChance.Value}% at encounter start. Rolled {roll} on 1d100 => asleep.");
        }

        if (session.EncounterSleepingMonstersRound1.Count > 0)
        {
            var sleepingList = string.Join(", ", session.EncounterSleepingMonstersRound1.OrderBy(x => x, StringComparer.OrdinalIgnoreCase));
            session.SurpriseSummary = string.IsNullOrWhiteSpace(session.SurpriseSummary)
                ? $"Sleeping monsters: {sleepingList}"
                : $"{session.SurpriseSummary}; Sleeping monsters: {sleepingList}";
        }
    }

    private static int? TryGetEncounterSleepingChance(MonsterInstance monster)
    {
        if (monster?.Template?.SpecialAbilities == null)
            return null;

        foreach (var ability in monster.Template.SpecialAbilities)
        {
            var name = ability?.Name?.Trim();
            if (string.IsNullOrWhiteSpace(name))
                continue;

            if (!name.StartsWith("Sleeping", StringComparison.OrdinalIgnoreCase))
                continue;

            var percentIndex = name.IndexOf('%');
            if (percentIndex < 0)
                continue;

            var digits = new string(name
                .Take(percentIndex)
                .Where(char.IsDigit)
                .ToArray());

            if (!int.TryParse(digits, NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsed))
                continue;

            return Math.Clamp(parsed, 0, 100);
        }

        return null;
    }

    private void ResolveCloseAsRun(IWin32Window owner, CombatSession session, CharacterRepository characterRepository, int? dungeonLevel)
    {
        var runActions = session.AliveParty.ToDictionary(
            m => m.Name,
            _ => CombatAction.OfType(CombatActionType.Run),
            StringComparer.OrdinalIgnoreCase);

        ActionsChosen?.Invoke(session, runActions);

        var roundEvents = _combatResolver.ResolveRound(session, runActions);
        HandleRotGrubFlamePrompts(owner, session, roundEvents, characterRepository);
        HandleTelekinesisPrompts(owner, session, roundEvents);
        ApplyShriekReinforcements(session, roundEvents, dungeonLevel);
        RoundResolved?.Invoke(session);

        MoveDeadPartyMembersToEnd(session.Party);
    }

    private bool ConfirmAttackEncounterSleepingMonsters(IWin32Window owner, CombatSession session)
    {
        EncounterBanner.Show(owner);

        var sleepingAlive = session.AliveMonsters
            .Where(m => session.EncounterSleepingMonstersRound1.Contains(m.DisplayName))
            .Select(m => m.DisplayName)
            .OrderBy(n => n, StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (sleepingAlive.Count == 0)
            return true;

        var names = string.Join(", ", sleepingAlive);
        var question = $"Sleeping monsters detected: {names}. Attack while they sleep?";
        var result = AskYesNoOnBoth(owner, session, "Sleeping Monsters", question);
        return result == DialogResult.Yes;
    }

    private string ResolveSwordLootForm(string descriptor)
    {
        var roll = _random.Next(1, 101);
        var swordType = roll switch
        {
            <= 70 => "Long Sword",
            <= 90 => "Broad Sword",
            <= 95 => "Short Sword",
            <= 99 => "Bastard Sword",
            _ => "Sword, Two-handed"
        };

        if (string.Equals(swordType, "Sword, Two-handed", StringComparison.OrdinalIgnoreCase))
            return descriptor.Replace("Sword", "Sword, Two-handed", StringComparison.OrdinalIgnoreCase);

        return descriptor.Replace("Sword", swordType, StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsWornEquipmentPlaceholder(TreasureMagicPlaceholderResult placeholder)
    {
        if (placeholder == null)
            return false;

        if (string.Equals(placeholder.SourceTable, "WornEquipment", StringComparison.OrdinalIgnoreCase))
            return true;

        return placeholder.Table.StartsWith("WornEquipment-", StringComparison.OrdinalIgnoreCase);
    }

    private static string ExtractWornEquipmentDescriptor(string table)
    {
        if (string.IsNullOrWhiteSpace(table))
            return string.Empty;

        var colon = table.IndexOf(':');
        if (colon < 0 || colon >= table.Length - 1)
            return table.Trim();

        return table[(colon + 1)..].Trim();
    }

    private MagicAwardResult AwardWornEquipmentMagicItems(CombatSession session, List<Character> survivors, int? dungeonLevel)
    {
        var result = new MagicAwardResult();
        if (session.Monsters.Count == 0 || survivors.Count == 0)
            return result;

        var allItems = FilterItemsByDungeonLevelCostCap(_itemRepository.LoadAll().ToList(), dungeonLevel);
        if (allItems.Count == 0)
            return result;

        var nextReceiverIndex = Random.Shared.Next(Math.Max(1, survivors.Count));

        foreach (var monster in session.Monsters)
        {
            if (!HasWornEquipmentTreasure(monster.Template.TreasureType))
                continue;

            if (!TryResolveWornEquipmentClass(monster.Template, out var monsterClass))
                continue;

            var level = ResolveWornEquipmentLevel(monster.Template);
            var chancePercent = Math.Clamp(level * 5, 0, 100);
            if (chancePercent <= 0)
                continue;

            var hasMiscWeapon = false;
            var miscWeaponIsEdged = false;

            RollWornEquipmentCategory("Armor", chancePercent, IsWornEquipmentArmor, false);
            RollWornEquipmentCategory("Shield", chancePercent, i => i.Type == ItemType.Shield, false);
            RollWornEquipmentCategory("Sword", chancePercent, IsWornEquipmentSword, false);
            RollWornEquipmentCategory("Miscellaneous Weapon", chancePercent, IsWornEquipmentMiscWeapon, true);
            RollWornEquipmentCategory("Potion", chancePercent, i => i.Type == ItemType.Potion, false);
            RollWornEquipmentCategory("Scroll", chancePercent, i => i.Type == ItemType.Scroll, false);
            RollWornEquipmentCategory("Ring", chancePercent, IsRingItem, false);
            RollWornEquipmentCategory("Miscellaneous Magic", chancePercent, IsMiscMagicItem, false);

            if (monsterClass == CharacterClass.Cleric && (!hasMiscWeapon || miscWeaponIsEdged))
            {
                RollWornEquipmentCategory("Wand/Staff/Rod", chancePercent, IsRodStaffWandItem, false, forceCategoryForCleric: true);
            }
            else if (monsterClass == CharacterClass.MagicUser)
            {
                RollWornEquipmentCategory("Wand/Staff/Rod", chancePercent, IsRodStaffWandItem, false);
            }

            void RollWornEquipmentCategory(string categoryName, int categoryChancePercent, Func<Item, bool> categoryFilter, bool isMiscWeaponCategory, bool forceCategoryForCleric = false)
            {
                if (!forceCategoryForCleric && !IsCategoryAllowed(monsterClass, categoryName))
                    return;

                var chanceRoll = _dice.Roll(100);
                if (chanceRoll > categoryChancePercent)
                    return;

                if (!TrySelectWornEquipmentItem(allItems, categoryFilter, monsterClass, out var selectedItem, out var rerollUsed))
                    return;

                if (isMiscWeaponCategory)
                {
                    hasMiscWeapon = selectedItem != null;
                    miscWeaponIsEdged = selectedItem != null && IsEdgedWeapon(selectedItem);
                }

                if (selectedItem == null)
                    return;

                if (!TryAssignItemToSurvivors(survivors, selectedItem, result, ref nextReceiverIndex))
                {
                    result.UnassignedItems.Add($"{selectedItem.Name} (from WornEquipment: {monster.Template.Name}, {categoryName})");
                }

                RuleApplicationInfo.Publish($"WornEquipment: {monster.DisplayName} {categoryName} roll {chanceRoll}/100 <= {categoryChancePercent}%: yes. Item: {selectedItem.Name}{(rerollUsed ? " (rerolled once)" : string.Empty)}.");
            }
        }

        return result;
    }

    private MagicAwardResult AwardRandomItemsAfterCombat(List<Character> survivors, int? dungeonLevel)
    {
        var result = new MagicAwardResult();

        if (survivors.Count == 0)
            return result;

        var gameRules = GameRulesProvider.Current;
        var numberOfItems = _dice.GetNumberOfSuccesses(
            gameRules.NumberOfItemsThatCouldBeFound, 
            gameRules.ProbabilityFindingEachItem);

        if (numberOfItems <= 0)
            return result;

        var allItems = FilterItemsByDungeonLevelCostCap(_itemRepository.LoadAll().Where(i => i.IsShopBuyable).ToList(), dungeonLevel);
        if (allItems.Count == 0)
            return result;

        var nextReceiverIndex = Random.Shared.Next(Math.Max(1, survivors.Count));

        for (int i = 0; i < numberOfItems; i++)
        {
            var randomItem = SelectItemByRarityWeight(allItems);
            var item = CloneItem(randomItem);

            var assigned = false;
            for (int attempt = 0; attempt < survivors.Count; attempt++)
            {
                var idx = (nextReceiverIndex + attempt) % survivors.Count;
                var receiver = survivors[idx];
                if (!receiver.CanCarry(item))
                    continue;

                    PreparePotionMetadataIfNeeded(item, receiver.Inventory);
                receiver.Inventory.Add(item);
                result.AssignedItems.Add(new AssignedMagicItem
                {
                    ReceiverName = receiver.Name,
                        ItemName = GetInventoryDisplayNameForTreasureLog(item)
                });

                nextReceiverIndex = Random.Shared.Next(survivors.Count);
                assigned = true;
                break;
            }

            if (!assigned)
                result.UnassignedItems.Add(item.Name + " (no one can carry)");
        }

        return result;
    }

    private Item SelectItemByRarityWeight(List<Item> items)
    {
        var rarityWeights = new Dictionary<RarityType, int>
        {
            { RarityType.Common, 58 },
            { RarityType.Uncommon, 25 },
            { RarityType.Rare, 10 },
            { RarityType.VeryRare, 4 },
            { RarityType.Legendary, 2 },
            { RarityType.Unique, 1 }
        };

        // Calculate total weight
        var totalWeight = 0;
        var itemWeights = new List<(Item item, int weight)>();

        foreach (var item in items)
        {
            var weight = rarityWeights.ContainsKey(item.Rarity) ? rarityWeights[item.Rarity] : rarityWeights[RarityType.Common];
            itemWeights.Add((item, weight));
            totalWeight += weight;
        }

        // Select random item based on weight
        var randomValue = _random.Next(totalWeight);
        var cumulativeWeight = 0;

        foreach (var (item, weight) in itemWeights)
        {
            cumulativeWeight += weight;
            if (randomValue < cumulativeWeight)
                return item;
        }

        // Fallback (should never reach here)
        return items[_random.Next(items.Count)];
    }

    private static List<Item> FilterItemsByDungeonLevelCostCap(List<Item> items, int? dungeonLevel)
    {
        return items;
    }

    private static int? GetMaxFoundItemCostForDungeonLevel(int? dungeonLevel)
    {
        if (!dungeonLevel.HasValue)
            return null;

        return dungeonLevel.Value switch
        {
            <= 1 => 2000,
            2 => 3000,
            3 => 5000,
            4 => 10000,
            5 => 11000,
            6 => 14000,
            7 => 20000,
            8 => 40000,
            9 => 100000,
            _ => null
        };
    }

    private static List<Item> GetItemPoolForMagicTable(List<Item> allItems, string table, HashSet<string> miscMagicNames)
    {
        if (string.IsNullOrWhiteSpace(table))
            return new List<Item>();

        var key = table.Trim().ToLowerInvariant();
        var pool = key switch
        {
            "potion" => allItems.Where(i => i.Type == ItemType.Potion).ToList(),
            "scroll" => allItems.Where(i => i.Type == ItemType.Scroll).ToList(),
            "ring" => allItems.Where(IsRingItem).ToList(),
            "rods, staves & wands" => allItems.Where(IsRodStaffWandItem).ToList(),
            "rods staves wands" => allItems.Where(IsRodStaffWandItem).ToList(),
            "rods/staves/wands" => allItems.Where(IsRodStaffWandItem).ToList(),
            "miscmagic" => allItems.Where(i => miscMagicNames.Contains(i.Name)).ToList(),
            "misc magic" => allItems.Where(i => miscMagicNames.Contains(i.Name)).ToList(),
            "weapon" => allItems.Where(i => i.Type == ItemType.Weapon).ToList(),
            "armor" => allItems.Where(i => i.Type == ItemType.Armor || i.Type == ItemType.Shield).ToList(),
            "magicitem" => allItems.Where(i => i.Type == ItemType.MagicItem).ToList(),
            _ => allItems.Where(i => i.Type == ItemType.MagicItem && i.Name.Contains(table, StringComparison.OrdinalIgnoreCase)).ToList()
        };

        if (pool.Count > 0)
            return pool;

        var normalizedTable = NormalizeMatchKey(table);
        if (normalizedTable.EndsWith("s", StringComparison.Ordinal) && normalizedTable.Length > 1)
            normalizedTable = normalizedTable[..^1];

        return allItems
            .Where(i => i.Type == ItemType.MagicItem)
            .Where(i => NormalizeMatchKey(i.Name).Contains(normalizedTable, StringComparison.OrdinalIgnoreCase))
            .ToList();
    }

    private static string NormalizeMatchKey(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return new string(value
            .Where(char.IsLetterOrDigit)
            .Select(char.ToLowerInvariant)
            .ToArray());
    }

    private static HashSet<string> LoadItemNamesFromFile(string fileName)
    {
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var path = Path.Combine("Data", "Items", fileName);
        if (!File.Exists(path))
            return names;

        var json = File.ReadAllText(path);
        var grouped = JsonSerializer.Deserialize<ItemCategoryJsonModel>(json);
        if (grouped?.Items != null)
        {
            foreach (var item in grouped.Items)
            {
                if (!string.IsNullOrWhiteSpace(item.Name))
                    names.Add(item.Name);
            }
        }

        return names;
    }

    private string ResolveAnyMagicTable(string table, out string? anyRollInfo)
    {
        anyRollInfo = null;
        if (!string.Equals(table?.Trim(), "Any", StringComparison.OrdinalIgnoreCase))
            return table;

        var roll = _random.Next(1, 101);
        var resolved = roll switch
        {
            <= 20 => "Potion",
            <= 35 => "Scroll",
            <= 40 => "Ring",
            <= 45 => "Rods, Staves & Wands",
            <= 60 => "Misc Magic",
            <= 75 => "Armor",
            _ => "Weapon"
        };

        anyRollInfo = $"Magic table Any: rolled {roll} on 1d100 => {resolved}.";
        return resolved;
    }

    private static bool IsRingItem(Item item)
    {
        if (item == null)
            return false;

        if (item.Slot == EquipmentSlot.Ring1 || item.Slot == EquipmentSlot.Ring2)
            return true;

        return item.Name.StartsWith("Ring", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsWornEquipmentArmor(Item item)
    {
        return item.Type == ItemType.Armor;
    }

    private static bool IsWornEquipmentSword(Item item)
    {
        return item.Type == ItemType.Weapon
               && item.Name.Contains("Sword", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsWornEquipmentMiscWeapon(Item item)
    {
        return item.Type == ItemType.Weapon
               && !item.Name.Contains("Sword", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsRodStaffWandItem(Item item)
    {
        if (item == null)
            return false;

        var name = item.Name ?? string.Empty;
        return name.StartsWith("Rod", StringComparison.OrdinalIgnoreCase)
               || name.StartsWith("Staff", StringComparison.OrdinalIgnoreCase)
               || name.StartsWith("Wand", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsMiscMagicItem(Item item)
    {
        if (item == null || item.Type != ItemType.MagicItem)
            return false;

        return !IsRingItem(item) && !IsRodStaffWandItem(item);
    }

    private static bool HasWornEquipmentTreasure(string? treasureType)
    {
        if (string.IsNullOrWhiteSpace(treasureType))
            return false;

        return treasureType
            .Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(t => t.Trim())
            .Select(t =>
            {
                var idx = t.IndexOf('(');
                return idx > 0 ? t[..idx].Trim() : t;
            })
            .Any(t => string.Equals(t, "WornEquipment", StringComparison.OrdinalIgnoreCase));
    }

    private static int ResolveWornEquipmentLevel(Monster monster)
    {
        if (monster.HitDice > 0)
            return monster.HitDice;

        var name = monster.Name ?? string.Empty;
        var digits = new string(name.Where(char.IsDigit).ToArray());
        if (int.TryParse(digits, out var parsed) && parsed > 0)
            return parsed;

        return 1;
    }

    private static bool TryResolveWornEquipmentClass(Monster monster, out CharacterClass characterClass)
    {
        var text = string.Join(" ", new[]
        {
            monster.Name,
            string.Join(" ", monster.SpecialAbilities.Select(a => a.Name))
        }).ToLowerInvariant();

        if (text.Contains("bard") || text.Contains("assassin") || text.Contains("monk") || text.Contains("thief"))
        {
            characterClass = CharacterClass.Thief;
            return true;
        }

        if (text.Contains("druid") || text.Contains("cleric") || text.Contains("priest"))
        {
            characterClass = CharacterClass.Cleric;
            return true;
        }

        if (text.Contains("illusionist") || text.Contains("magic-user") || text.Contains("magic user") || text.Contains("mage"))
        {
            characterClass = CharacterClass.MagicUser;
            return true;
        }

        if (text.Contains("ranger") || text.Contains("paladin") || text.Contains("fighter"))
        {
            characterClass = CharacterClass.Fighter;
            return true;
        }

        // Default fallback for WornEquipment when no class marker is found.
        characterClass = CharacterClass.Fighter;
        return true;

    }

    private static bool IsCategoryAllowed(CharacterClass cls, string categoryName)
    {
        var key = categoryName.Trim().ToLowerInvariant();
        return cls switch
        {
            CharacterClass.Fighter => key is "armor" or "shield" or "sword" or "miscellaneous weapon" or "potion",
            CharacterClass.MagicUser => key is "scroll" or "ring" or "wand/staff/rod" or "miscellaneous magic",
            CharacterClass.Cleric => key is "armor" or "shield" or "miscellaneous weapon" or "potion" or "scroll" or "miscellaneous magic",
            CharacterClass.Thief => key is "shield" or "sword" or "miscellaneous weapon" or "potion" or "ring" or "miscellaneous magic",
            _ => false
        };
    }

    private static bool TrySelectWornEquipmentItem(List<Item> allItems, Func<Item, bool> categoryFilter, CharacterClass ownerClass, out Item? selected, out bool rerollUsed)
    {
        selected = null;
        rerollUsed = false;

        var categoryPool = allItems
            .Where(categoryFilter)
            .Where(IsMagicalForWornEquipment)
            .ToList();

        if (categoryPool.Count == 0)
            return false;

        selected = PickRandom(categoryPool);
        if (selected == null)
            return false;

        if (!IsWornEquipmentItemUsableBy(ownerClass, selected))
        {
            rerollUsed = true;
            var firstPick = selected;
            var rerollPool = categoryPool
                .Where(i => !ReferenceEquals(i, firstPick))
                .ToList();

            selected = PickRandom(rerollPool);
            if (selected == null || !IsWornEquipmentItemUsableBy(ownerClass, selected))
            {
                selected = null;
                return false;
            }
        }

        selected = CloneItem(selected);
        return true;
    }

    private static bool IsMagicalForWornEquipment(Item item)
    {
        return item.Type is ItemType.Potion or ItemType.Scroll or ItemType.MagicItem
               || IsRingItem(item)
               || IsRodStaffWandItem(item)
               || item.MagicBonus != 0
               || item.ToHitBonus != 0
               || item.ArmorClassBonus != 0
               || item.SpecialAbilities.Count > 0
               || item.IsCursed;
    }

    private static bool IsWornEquipmentItemUsableBy(CharacterClass ownerClass, Item item)
    {
        if (item.IsCursed)
            return false;

        if (item.AllowedClasses == null || item.AllowedClasses.Count == 0)
            return true;

        return item.AllowedClasses.Contains(ownerClass);
    }

    private static bool IsEdgedWeapon(Item item)
    {
        var damageType = item.DamageType?.Trim();
        if (string.IsNullOrWhiteSpace(damageType))
            return false;

        return damageType.Equals("Slashing", StringComparison.OrdinalIgnoreCase)
               || damageType.Equals("Piercing", StringComparison.OrdinalIgnoreCase);
    }

    private static Item? PickRandom(List<Item> pool)
    {
        if (pool.Count == 0)
            return null;

        return pool[Random.Shared.Next(pool.Count)];
    }

    private static bool TryAssignItemToSurvivors(List<Character> survivors, Item item, MagicAwardResult result, ref int nextReceiverIndex)
    {
        for (int attempt = 0; attempt < survivors.Count; attempt++)
        {
            var idx = (nextReceiverIndex + attempt) % survivors.Count;
            var receiver = survivors[idx];
            if (!receiver.CanCarry(item))
                continue;

            PreparePotionMetadataIfNeeded(item, receiver.Inventory);

            receiver.Inventory.Add(item);
            result.AssignedItems.Add(new AssignedMagicItem
            {
                ReceiverName = receiver.Name,
                ItemName = GetInventoryDisplayNameForTreasureLog(item)
            });

            nextReceiverIndex = Random.Shared.Next(survivors.Count);
            return true;
        }

        return false;
    }

    private static Item CloneItem(Item source)
    {
        return new Item
        {
            Name = source.Name,
            IsCursed = source.IsCursed,
            IsIdentified = source.IsIdentified,
            UnknownName = source.UnknownName,
            Type = source.Type,
            Slot = source.Slot,
            Cost = source.Cost,
            Weight = source.Weight,
            ToHitBonus = source.ToHitBonus,
            Status = source.Status,
            IsShopBuyable = source.IsShopBuyable,
            StockQuantity = source.StockQuantity,
            ArmorClassBonus = source.ArmorClassBonus,
            Damage = source.Damage,
            DamageVsLarge = source.DamageVsLarge,
            IsTwoHanded = source.IsTwoHanded,
            AllowedClasses = new List<CharacterClass>(source.AllowedClasses),
            SpecialAbilities = new List<string>(source.SpecialAbilities)
        };
    }

    private static void PreparePotionMetadataIfNeeded(Item item, List<Item> existingInventory)
    {
        if (PotionOfHumanControl.IsPotionOfHumanControl(item))
            PotionOfHumanControl.EnsureAssignedControlRoll(item, sides => Random.Shared.Next(1, Math.Max(1, sides) + 1));

        if (ItemSpecialAbilityParser.IsPotionOfDelusion(item))
            PrepareDelusionDisguiseIfNeeded(item, existingInventory);
    }

    private static void PrepareDelusionDisguiseIfNeeded(Item item, List<Item> existingInventory)
    {
        if (!ItemSpecialAbilityParser.IsPotionOfDelusion(item))
            return;

        if (ItemSpecialAbilityParser.TryGetDelusionDisguiseName(item, out _))
            return;

        var potionNames = existingInventory
            .Where(i => i != null
                        && i.Type == ItemType.Potion
                        && !ItemSpecialAbilityParser.IsPotionOfDelusion(i)
                        && !string.IsNullOrWhiteSpace(i.Name))
            .Select(i => i.Name.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (potionNames.Count == 0)
        {
            potionNames = new List<string>
            {
                "Potion of Healing",
                "Potion of Extra Healing",
                "Potion of Cure Poison",
                "Potion of Heroism",
                "Potion of Speed",
                "Potion of Invisibility",
                "Potion of Levitation",
                "Potion of Fire Resistance"
            };
        }

        var disguise = potionNames[Random.Shared.Next(potionNames.Count)];
        ItemSpecialAbilityParser.SetDelusionDisguise(item, disguise);
    }

    private static string GetInventoryDisplayNameForTreasureLog(Item item)
    {
        if (ItemSpecialAbilityParser.IsPotionOfDelusion(item))
            return "Potion of Delusion";

        if (PotionOfHumanControl.IsPotionOfHumanControl(item))
            return $"{item.Name} [{PotionOfHumanControl.GetDisplayDescriptor(item)}]";

        return item.DisplayName;
    }

    private sealed class MagicAwardResult
    {
        public List<AssignedMagicItem> AssignedItems { get; } = new();
        public List<string> UnassignedItems { get; } = new();
        public List<string> UnresolvedWornEquipmentEntries { get; } = new();
    }

    private sealed class AssignedMagicItem
    {
        public string ReceiverName { get; set; } = string.Empty;
        public string ItemName { get; set; } = string.Empty;
    }

    private void MoveDeadPartyMembersToEnd(List<Character> combatParty)
    {
        // Reorder in-memory combat turn order immediately.
        var awakeAlive = combatParty
            .Where(c => c.CurrentHitPoints > 0
                        && !c.HasStatus(CharacterStatus.Dead)
                        && !c.HasStatus(CharacterStatus.Asleep))
            .ToList();
        var asleepAlive = combatParty
            .Where(c => c.CurrentHitPoints > 0
                        && !c.HasStatus(CharacterStatus.Dead)
                        && c.HasStatus(CharacterStatus.Asleep))
            .ToList();
        var dead = combatParty
            .Where(c => c.CurrentHitPoints <= 0 || c.HasStatus(CharacterStatus.Dead))
            .ToList();

        combatParty.Clear();
        combatParty.AddRange(awakeAlive);
        combatParty.AddRange(asleepAlive);
        combatParty.AddRange(dead);

        var partyData = _partyRepository.Load();
        if (partyData.Members.Count == 0)
            return;

        var stateLookup = combatParty
            .ToDictionary(
                c => c.Name,
                c => c.CurrentHitPoints <= 0 || c.HasStatus(CharacterStatus.Dead)
                    ? 2
                    : c.HasStatus(CharacterStatus.Asleep) ? 1 : 0,
                StringComparer.OrdinalIgnoreCase);

        var awakeAliveNames = new List<string>();
        var asleepAliveNames = new List<string>();
        var unknownNames = new List<string>();
        var deadNames = new List<string>();

        foreach (var memberName in partyData.Members)
        {
            if (!stateLookup.TryGetValue(memberName, out var state))
            {
                unknownNames.Add(memberName);
                continue;
            }

            if (state == 2)
            {
                deadNames.Add(memberName);
            }
            else if (state == 1)
            {
                asleepAliveNames.Add(memberName);
            }
            else
            {
                awakeAliveNames.Add(memberName);
            }
        }

        var reordered = awakeAliveNames
            .Concat(asleepAliveNames)
            .Concat(unknownNames)
            .Concat(deadNames)
            .ToList();

        if (!partyData.Members.SequenceEqual(reordered, StringComparer.OrdinalIgnoreCase))
        {
            partyData.Members = reordered;
            _partyRepository.Save(partyData);
        }
    }

    private void ShowRoundEvents(IWin32Window owner, IEnumerable<Adnd.Core.Combat.Events.CombatEvent> events,
                                 CombatSession session, EncounterForm? wizardryForm = null)
    {
        if (wizardryForm is { IsAborted: true })
            return;

        events = events.ToList();
        RoundNarrated?.Invoke(session, (IReadOnlyList<Adnd.Core.Combat.Events.CombatEvent>)events);

        var sb = new StringBuilder();
        foreach (var e in events)
            sb.AppendLine(e.Message);

        if (wizardryForm is { IsWizardryStyle: true } && sb.Length > 0)
        {
            RuleApplicationInfo.Publish($"Combat Round:\n{sb}");
            var visible = events
                .Select(e => e.Message)
                .Where(m => !System.Text.RegularExpressions.Regex.IsMatch(m, @"^\s*--\s*Round \d+\s*--\s*$"))
                .Where(m => !m.EndsWith(" parries.", StringComparison.Ordinal))
                .Where(m => !m.StartsWith("Initiative:", StringComparison.Ordinal))
                .Where(m => !m.EndsWith(" is surprised and cannot act in round 1.", StringComparison.Ordinal))
                .Where(m => !System.Text.RegularExpressions.Regex.IsMatch(
                    m, @"THAC0|\bto[- ]hit\b|\bto hit\b", System.Text.RegularExpressions.RegexOptions.IgnoreCase));
            wizardryForm.PlayResults(owner, MergeMultipleAttacks(visible.ToList()));
            return;
        }

        Say(owner, "Combat Round", sb.ToString(), session);
    }

    private static readonly System.Text.RegularExpressions.Regex HitLine = new(
        @"^(?<who>.+?) hits (?<target>.+?) with .+ for (?<dmg>\d+) damage\. HP \S+\.$",
        System.Text.RegularExpressions.RegexOptions.Compiled);

    private static readonly System.Text.RegularExpressions.Regex MissLine = new(
        @"^(?<who>.+?) misses (?<target>.+?)\.$",
        System.Text.RegularExpressions.RegexOptions.Compiled);

    private static readonly System.Text.RegularExpressions.Regex DestroyedLine = new(
        @"^(?<target>.+?) is destroyed\.$",
        System.Text.RegularExpressions.RegexOptions.Compiled);

    /// <summary>Wizardry style: "Orc #3" is spoken of as "an orc" (or "the orc" once it is dead).</summary>
    private static string SpokenMonster(string target, bool definite)
    {
        var name = System.Text.RegularExpressions.Regex.Replace(target, @"\s+#\d+(\s+\(Group [^)]*\))?\s*$", string.Empty)
            .Trim().ToLowerInvariant();
        if (name.Length == 0)
            return target;

        return definite ? $"the {name}" : $"{(("aeiou".Contains(name[0])) ? "an" : "a")} {name}";
    }

    /// <summary>Wizardry style: a randomly chosen way of describing an attack on a target.</summary>
    private static string AttackPhrase(string who, string target)
    {
        var spoken = SpokenMonster(target, definite: false);
        return Random.Shared.Next(3) switch
        {
            0 => $"{who} thrusts violently at {spoken}",
            1 => $"{who} leaps at {spoken}",
            _ => $"{who} tries to stab {spoken}"
        };
    }

    /// <summary>Wizardry style: several attacks by one character on one target become a single message.</summary>
    private static List<string> MergeMultipleAttacks(List<string> lines)
    {
        var result = new List<string>();
        var i = 0;
        while (i < lines.Count)
        {
            var first = HitLine.Match(lines[i]);
            if (!first.Success)
            {
                result.Add(lines[i++]);
                continue;
            }

            var who = first.Groups["who"].Value;
            var target = first.Groups["target"].Value;
            var hits = 0;
            var total = 0;
            var end = i;
            while (end < lines.Count)
            {
                var hit = HitLine.Match(lines[end]);
                if (hit.Success && hit.Groups["who"].Value == who && hit.Groups["target"].Value == target)
                {
                    hits++;
                    total += int.Parse(hit.Groups["dmg"].Value);
                }
                else
                {
                    var miss = MissLine.Match(lines[end]);
                    if (!miss.Success || miss.Groups["who"].Value != who || miss.Groups["target"].Value != target)
                        break;
                }

                end++;
            }

            if (hits < 2)
            {
                if (hits == 1 && end == i + 1)
                {
                    var single = $"{AttackPhrase(who, target)}{Environment.NewLine}and hits once for {total} damage";
                    // A single hit that kills: the damage and the kill read as one message.
                    if (end < lines.Count
                        && DestroyedLine.Match(lines[end]) is { Success: true } killed && killed.Groups["target"].Value == target)
                    {
                        single += $"{Environment.NewLine}{SpokenMonster(target, definite: true)} is killed!";
                        end++;
                    }

                    result.Add(single);
                    i = end;
                    continue;
                }

                result.Add(lines[i++]);
                continue;
            }

            var text = $"{AttackPhrase(who, target)}{Environment.NewLine}and hits {hits} times for {total} damage";
            if (end < lines.Count && DestroyedLine.Match(lines[end]) is { Success: true } destroyed && destroyed.Groups["target"].Value == target)
            {
                text += $"{Environment.NewLine}{SpokenMonster(target, definite: true)} is killed!";
                end++;
            }

            result.Add(text);
            i = end;
        }

        return result;
    }

    private void HandleTelekinesisPrompts(IWin32Window owner, CombatSession session, List<CombatEvent> roundEvents)
    {
        var names = roundEvents
            .Select(e => e.Message)
            .Where(m => m.StartsWith(CombatResolver.TelekinesisPromptPrefix, StringComparison.Ordinal))
            .Select(m => m.Substring(CombatResolver.TelekinesisPromptPrefix.Length).Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (names.Count == 0)
            return;

        roundEvents.RemoveAll(e => e.Message.StartsWith(CombatResolver.TelekinesisPromptPrefix, StringComparison.Ordinal));

        foreach (var name in names)
        {
            var victim = session.Party.FirstOrDefault(c => string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase));
            if (victim == null || !_combatResolver.HasThrownWeapon(victim) || session.Outcome != CombatOutcome.InProgress)
                continue;

            var spares = victim.Inventory
                .Where(i => i.Type == ItemType.Weapon && !i.RequiresAmmo && i.Slot == EquipmentSlot.MainHand)
                .ToList();

            var options = new List<string> { "R)un and get the weapon (2 rounds)" };
            options.AddRange(spares.Select(s => $"E)quip {s.Name} from inventory"));
            options.Add("F)ight with bare hands");

            var picked = PromptChoice(owner, "Telekinesis", $"{victim.Name}'s weapon was thrown 20 feet away! Choose:", options);
            if (picked <= 0)
                _combatResolver.ApplyTelekinesisChoice(victim, 'R', null, roundEvents);
            else if (picked <= spares.Count)
                _combatResolver.ApplyTelekinesisChoice(victim, 'E', spares[picked - 1], roundEvents);
            else
                _combatResolver.ApplyTelekinesisChoice(victim, 'F', null, roundEvents);
        }
    }

    private static int PromptChoice(IWin32Window owner, string title, string question, List<string> options)
    {
        var result = 0;
        using var form = new Form
        {
            Text = title,
            FormBorderStyle = FormBorderStyle.FixedDialog,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            ClientSize = new Size(620, 70 + options.Count * 44)
        };

        form.Controls.Add(new Label { Left = 16, Top = 14, Width = 588, Height = 40, Text = question, ForeColor = form.ForeColor });
        for (var i = 0; i < options.Count; i++)
        {
            var index = i;
            var button = new Button
            {
                Left = 16,
                Top = 60 + i * 44,
                Width = 588,
                Height = 38,
                Text = options[i],
                ForeColor = form.ForeColor,
                BackColor = Color.Black,
                FlatStyle = FlatStyle.Flat
            };
            button.Click += (_, _) =>
            {
                result = index;
                form.DialogResult = DialogResult.OK;
            };
            form.Controls.Add(button);
        }

        form.ShowDialog(owner);
        return result;
    }

    private void HandleRotGrubFlamePrompts(IWin32Window owner, CombatSession session, List<CombatEvent> roundEvents, CharacterRepository characterRepository)
    {
        var prompts = roundEvents
            .Select(e => e.Message)
            .Where(m => m.StartsWith("ROT_GRUB_PROMPT::", StringComparison.Ordinal))
            .Select(m => m.Substring("ROT_GRUB_PROMPT::".Length).Trim())
            .Where(n => !string.IsNullOrWhiteSpace(n))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (prompts.Count == 0)
            return;

        roundEvents.RemoveAll(e => e.Message.StartsWith("ROT_GRUB_PROMPT::", StringComparison.Ordinal));

        foreach (var targetName in prompts)
        {
            var target = session.Party.FirstOrDefault(c => string.Equals(c.Name, targetName, StringComparison.OrdinalIgnoreCase));
            if (target == null || !target.RotGrubFlamePromptPending)
                continue;

            var result = AskYesNoOnBoth(owner, session,
                "Rot Grub",
                $"{target.Name} is infested by rot grubs. Apply flame to wound?");

            if (result == DialogResult.Yes)
            {
                var damage = _dice.Roll(6);
                var before = target.CurrentHitPoints;
                target.CurrentHitPoints = Math.Max(0, target.CurrentHitPoints - damage);
                target.RotGrubFlamePromptPending = false;
                target.RotGrubDeathRoundsRemaining = 0;

                var actual = before - target.CurrentHitPoints;
                roundEvents.Add(new CombatEvent($"Flame is applied to {target.Name}'s wound for {actual} damage (1d6)."));

                if (target.CurrentHitPoints <= 0)
                {
                    target.CurrentHitPoints = 0;
                    target.AddStatus(CharacterStatus.Dead);
                    roundEvents.Add(new CombatEvent($"{target.Name} dies from the flame treatment."));
                }
            }
            else
            {
                var rounds = _random.Next(10, 31);
                target.ApplyRotGrubInfestation(rounds);
                roundEvents.Add(new CombatEvent($"{target.Name} refuses flame and is diseased by rot grubs. Death in {rounds} rounds unless cured."));
            }

            characterRepository.Save(target);
        }
    }

    private DialogResult AskYesNoOnBoth(IWin32Window owner, CombatSession session, string title, string question)
    {
        question = System.Text.RegularExpressions.Regex.Replace(question ?? string.Empty, @"\s*\(Y/N\)\s*(?=\?|$)", string.Empty,
            System.Text.RegularExpressions.RegexOptions.IgnoreCase).Trim();
        var oldStyle = GameRulesProvider.Current.UIOldStyle;
        using var form = new Form
        {
            Text = title,
            FormBorderStyle = oldStyle ? FormBorderStyle.None : FormBorderStyle.FixedDialog,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            KeyPreview = true,
            ClientSize = oldStyle ? new Size(820, 190) : new Size(620, 170),
        };

        var framePanel = new OldStyleFramePanel
        {
            Left = 4,
            Top = 4,
            Width = form.ClientSize.Width - 8,
            Height = form.ClientSize.Height - 8,
            BackColor = Color.Black
        };

        var titleLabel = new Label
        {
            Left = 0,
            Top = oldStyle ? 10 : 18,
            Width = framePanel.ClientSize.Width,
            Height = oldStyle ? 36 : 34,
            Text = title.ToUpperInvariant(),
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", oldStyle ? 22f : 18f, FontStyle.Bold)
        };

        var questionLabel = new Label
        {
            Left = 16,
            Top = oldStyle ? 52 : 66,
            Width = framePanel.ClientSize.Width - 32,
            Height = oldStyle ? 80 : 54,
            Text = question,
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", oldStyle ? 18f : 12f, FontStyle.Bold)
        };

        var hintLabel = new Label
        {
            Left = 0,
            Top = oldStyle ? 132 : 124,
            Width = framePanel.ClientSize.Width,
            Height = oldStyle ? 34 : 26,
            Text = "(Y/N)",
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = questionLabel.Font
        };

        form.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Y)
            {
                form.DialogResult = DialogResult.Yes;
                form.Close();
            }
            else if (e.KeyCode == Keys.N || e.KeyCode == Keys.Escape)
            {
                form.DialogResult = DialogResult.No;
                form.Close();
            }
        };

        YesNoClick.Attach(hintLabel, hintLabel.Text, hintLabel.Font, () => hintLabel.ClientRectangle, StringAlignment.Center,
            () => { form.DialogResult = DialogResult.Yes; form.Close(); },
            () => { form.DialogResult = DialogResult.No; form.Close(); });

        framePanel.Controls.Add(titleLabel);
        framePanel.Controls.Add(questionLabel);
        framePanel.Controls.Add(hintLabel);
        if (ModernUi.Enabled)
        {
            form.FormBorderStyle = FormBorderStyle.None;
            form.ClientSize = new Size(560, 210);
            var card = ModernUi.Card(form, title);
            card.Controls.Add(new Label
            {
                Left = 24, Top = 56, Width = card.Width - 48, Height = 60, Text = question,
                TextAlign = ContentAlignment.MiddleCenter, BackColor = ModernUi.PanelColor, ForeColor = Color.White,
                Font = ModernUi.Body(12f)
            });
            var half = (card.Width - 48 - 10) / 2;
            var yes = ModernUi.ActionButton("Yes   [Y]", ModernUi.Good, 24, card.Height - 58, half);
            var no = ModernUi.ActionButton("No   [N]", ModernUi.Neutral, 34 + half, card.Height - 58, half);
            yes.Click += (_, _) => { form.DialogResult = DialogResult.Yes; form.Close(); };
            no.Click += (_, _) => { form.DialogResult = DialogResult.No; form.Close(); };
            card.Controls.Add(yes);
            card.Controls.Add(no);
        }
        else
        {
            form.Controls.Add(framePanel);
        }

        var prompt = new ViewerPrompt("choice", question, null, new[]
        {
            new ViewerPromptOption("yes", "Yes"),
            new ViewerPromptOption("no", "No"),
        });

        var answers = new Dictionary<string, DialogResult>
        {
            ["yes"] = DialogResult.Yes,
            ["no"] = DialogResult.No,
        };

        var result = ViewerDialog.RunModal(form, owner, prompt, answers, p => ViewerPromptChanged?.Invoke(session, p));
        ViewerPromptChanged?.Invoke(session, null);
        return result;
    }

    private void ApplyShriekReinforcements(CombatSession session, List<CombatEvent> roundEvents, int? dungeonLevel)
    {
        var hasShriek = session.AliveMonsters.Any(m =>
            string.Equals(m.Template.Name, "Shrieker", StringComparison.OrdinalIgnoreCase)
            || m.Template.SpecialAbilities.Any(a => string.Equals(a.Name?.Trim(), "Shriek", StringComparison.OrdinalIgnoreCase)));
        if (!hasShriek)
            return;

        if (session.GetDistinctGroupIds().Count() >= 4)
            return;

        var roll = _dice.Roll(100);
        if (roll <= 50)
        {
            var depth = Math.Max(1, dungeonLevel ?? 1);
            var existingGroups = session.GetDistinctGroupIds().ToList();
            var nextGroupNumber = 1;
            while (existingGroups.Contains($"Group{nextGroupNumber}", StringComparer.OrdinalIgnoreCase))
                nextGroupNumber++;

            var groupId = $"Group{nextGroupNumber}";
            if (TryRollReinforcementEncounter(depth, out var selectedName, out var selectedCount))
            {
                var reinforcements = _monsterFactory.CreateGroup(selectedName, selectedCount, groupId, dungeonLevel);
                session.Monsters.AddRange(reinforcements);
                roundEvents.Add(new CombatEvent($"Shriek attracts reinforcements: {selectedCount} {selectedName}{(selectedCount > 1 ? "s" : string.Empty)} join the fight ({groupId})."));
            }
        }
        else
        {
            roundEvents.Add(new CombatEvent($"Shriek fails to attract reinforcements this round ({roll} on 1d100)."));
        }
    }

    private void ShowFinalOutcome(IWin32Window owner, CombatOutcome outcome, CombatSession session)
    {
        var text = outcome switch
        {
            CombatOutcome.Victory => "Victory!",
            CombatOutcome.Defeat => "Defeat...",
            CombatOutcome.Escaped => session.Withdrawal == EnemyWithdrawal.None
                ? "The party escaped."
                : "The enemy has left.",
            _ => "Combat ended."
        };

        var wizardryRun = outcome == CombatOutcome.Escaped
            && session.Party.Any(c => c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry);
        if (wizardryRun)
        {
            session.SwallowingOutcomeMessages.Clear();
            return;
        }

        if (session.SwallowingOutcomeMessages.Count > 0)
            text += Environment.NewLine + string.Join(Environment.NewLine, session.SwallowingOutcomeMessages);
        if (outcome != CombatOutcome.Victory || session.SwallowingOutcomeMessages.Count > 0)
            Say(owner, "Combat Result", text, session);
        session.SwallowingOutcomeMessages.Clear();
    }

    /// <summary>
    /// Says something and waits, on both surfaces at once: a dialog in the game's window and a Continue
    /// button on the table, either of which dismisses it.
    ///
    /// Published through the same <see cref="ViewerPromptChanged"/> event as a fight's own choices, so this
    /// still needs no reference to a bridge or a snapshot -- whoever is publishing decides how a prompt
    /// reaches the table, exactly as before. Cleared afterwards, or the table would go on offering Continue
    /// for a message that has already been answered.
    /// </summary>
    private void Say(IWin32Window owner, string title, string text, CombatSession session)
    {
        if (!string.IsNullOrWhiteSpace(title)
            && title.StartsWith("Combat", StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrWhiteSpace(text))
        {
            RuleApplicationInfo.Publish($"{title}:\n{text}");
        }

        if (CombatTextFilter != null
            && title is "Combat Round" or "Combat Rewards" or "Combat Result"
            && !CombatTextFilter(title, text))
            return;

        ViewerPromptChanged?.Invoke(session, ViewerMessage.Prompt(Summarise(text)));
        ViewerMessage.Show(owner, title, text);
        ViewerPromptChanged?.Invoke(session, null);
    }

    /// <summary>
    /// The one line the table can carry. The blow-by-blow reaches the viewer as beats, which it narrates
    /// and animates as they play; the dialog's own header has room for a line, not for a round.
    /// </summary>
    private static string Summarise(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return "Continue.";

        var lines = text.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        if (lines.Length == 0) return "Continue.";

        var last = lines[lines.Length - 1].Trim();
        return lines.Length == 1 ? last : $"{last}  (+{lines.Length - 1} more)";
    }

    private static TreasureResult BuildEffectiveTreasure(TreasureResult source, bool includeLairTreasure)
    {
        if (includeLairTreasure)
            return source;

        var result = new TreasureResult();

        result.NonLair.CopperPieces = source.NonLair.CopperPieces;
        result.NonLair.SilverPieces = source.NonLair.SilverPieces;
        result.NonLair.ElectrumPieces = source.NonLair.ElectrumPieces;
        result.NonLair.GoldPieces = source.NonLair.GoldPieces;
        result.NonLair.PlatinumPieces = source.NonLair.PlatinumPieces;
        result.NonLair.Gems = source.NonLair.Gems.Select(CloneValuable).ToList();
        result.NonLair.Jewelry = source.NonLair.Jewelry.Select(CloneValuable).ToList();
        result.NonLair.Art = source.NonLair.Art.Select(CloneValuable).ToList();
        result.NonLair.MagicPlaceholders = source.NonLair.MagicPlaceholders.Select(CloneMagicPlaceholder).ToList();

        result.Total.CopperPieces = result.NonLair.CopperPieces;
        result.Total.SilverPieces = result.NonLair.SilverPieces;
        result.Total.ElectrumPieces = result.NonLair.ElectrumPieces;
        result.Total.GoldPieces = result.NonLair.GoldPieces;
        result.Total.PlatinumPieces = result.NonLair.PlatinumPieces;
        result.Total.Gems = result.NonLair.Gems.Select(CloneValuable).ToList();
        result.Total.Jewelry = result.NonLair.Jewelry.Select(CloneValuable).ToList();
        result.Total.Art = result.NonLair.Art.Select(CloneValuable).ToList();
        result.Total.MagicPlaceholders = result.NonLair.MagicPlaceholders.Select(CloneMagicPlaceholder).ToList();

        result.SyncLegacyTotalsFromBuckets();
        return result;
    }

    private static TreasureValuableResult CloneValuable(TreasureValuableResult value)
        => new() { Category = value.Category, ValueGp = value.ValueGp, SourceTable = value.SourceTable };

    private static TreasureMagicPlaceholderResult CloneMagicPlaceholder(TreasureMagicPlaceholderResult value)
        => new()
        {
            Table = value.Table,
            Count = value.Count,
            SourceTable = value.SourceTable,
            ResolvedName = value.ResolvedName,
            ExperienceValue = value.ExperienceValue
        };

    private void TriggerAlarmEncounter(IWin32Window owner, CombatSession session, CharacterRepository characterRepository, int? dungeonLevel)
    {
        var aliveParty = session.Party.Where(c => c.CurrentHitPoints > 0 && !c.HasStatus(CharacterStatus.Dead)).ToList();
        if (aliveParty.Count == 0)
            return;

        var level = Math.Max(1, dungeonLevel ?? 1);
        if (!TryRollReinforcementEncounter(level, out var selectedName, out var count))
            return;

        MonstersAppeared?.Invoke(selectedName, count);
        if (MonstersAppeared != null)
            WaitWithEvents(2.0);
        Say(owner, "Treasure Chest", $"Alarm summons {count} {selectedName}{(count > 1 ? "s" : string.Empty)}!", session);
        StartEncounter(owner, selectedName, count, session.Party, characterRepository, dungeonLevel);
    }

    /// <summary>Raised when new monsters are summoned mid-session (an alarm) so a host can show them as if just encountered.</summary>
    public event Action<string, int>? MonstersAppeared;

    private bool TryRollReinforcementEncounter(int dungeonLevel, out string monsterName, out int count)
    {
        monsterName = string.Empty;
        count = 1;

        // Playing Wizardry: reinforcements come from the fixed Wizardry list for the level, like any other Wizardry encounter.
        if (GameRulesProvider.Current.EffectiveMonsterSourceOptions == SourceOptions.OnlyWizardry)
        {
            var picked = WizardryEncounterTable.Pick(dungeonLevel, _random);
            var template = MazeForm.FindMonsterByName(_monsterRepository.GetAll(), picked);
            monsterName = picked;
            if (template != null)
            {
                monsterName = template.Name;
                var min = Math.Max(1, Math.Min(template.NumberOfAppearancesMin, template.NumberOfAppearancesMax));
                var max = Math.Max(min, Math.Max(template.NumberOfAppearancesMin, template.NumberOfAppearancesMax));
                count = _random.Next(min, max + 1);
            }

            RuleApplicationInfo.Publish($"Wizardry alarm reinforcement at dungeon level {dungeonLevel}: {count} {monsterName}.");
            return true;
        }

        var monsterLevel = RollMonsterLevelFromEncounterTable(dungeonLevel);
        var rolled = RollFromMonsterLevels(monsterLevel, dungeonLevel);
        if (rolled == null)
            return false;

        monsterName = rolled.Value.MonsterName;
        count = rolled.Value.Count;
        return true;
    }

    private int RollMonsterLevelFromEncounterTable(int dungeonLevel)
    {
        var tablePath = Path.Combine("Data", "Encounters", "MonsterEncounter.json");
        if (!File.Exists(tablePath))
            return Math.Max(1, dungeonLevel);

        using var document = JsonDocument.Parse(File.ReadAllText(tablePath));
        if (!document.RootElement.TryGetProperty("monsterEncounterTable", out var tableRoot)
            || tableRoot.ValueKind != JsonValueKind.Object)
            return Math.Max(1, dungeonLevel);

        var levelKey = dungeonLevel.ToString();
        if (!tableRoot.TryGetProperty(levelKey, out var entries) || entries.ValueKind != JsonValueKind.Array)
            return Math.Max(1, dungeonLevel);

        var roll = _random.Next(1, 21);
        foreach (var entry in entries.EnumerateArray())
        {
            if (!entry.TryGetProperty("roll", out var rollEl)
                || !entry.TryGetProperty("monsterLevel", out var levelEl))
                continue;

            var range = rollEl.GetString();
            if (!TryParseRollRange(range, out var min, out var max))
                continue;

            if (roll < min || roll > max)
                continue;

            var monsterLevel = levelEl.GetInt32();
            RuleApplicationInfo.Publish(
                "DMG",
                "174",
                $"Roll monster level for reinforcement at dungeon level {dungeonLevel}",
 //               "Use MonsterEncounterTable: roll 1d20 and map to encounter monster level.",
                "",
                "1",
                "20",
                roll.ToString(),
                $"Monster level {monsterLevel}.");
            return monsterLevel;
        }

        return Math.Max(1, dungeonLevel);
    }

    private (string MonsterName, int Count)? RollFromMonsterLevels(int monsterLevel, int dungeonLevel)
    {
        var tablePath = Path.Combine("Data", "Encounters", "MonsterLevels.json");
        if (!File.Exists(tablePath))
            return null;

        using var document = JsonDocument.Parse(File.ReadAllText(tablePath));
        if (!document.RootElement.TryGetProperty("MonsterLevels", out var allLevels))
            return null;

        var levelKey = $"Level{monsterLevel}";
        if (!allLevels.TryGetProperty(levelKey, out var entries) || entries.ValueKind != JsonValueKind.Array)
            return null;

        for (var attempt = 0; attempt < 20; attempt++)
        {
            var roll = _random.Next(1, 101);
            foreach (var entry in entries.EnumerateArray())
            {
                if (!entry.TryGetProperty("DiceMin", out var minEl)
                    || !entry.TryGetProperty("DiceMax", out var maxEl)
                    || !entry.TryGetProperty("Creature", out var creatureEl))
                    continue;

                var min = minEl.GetInt32();
                var max = maxEl.GetInt32();
                if (roll < min || roll > max)
                    continue;

                var creature = creatureEl.GetString();
                var substituteBadgerWithHobgoblin = dungeonLevel >= 3
                    && roll is >= 3 and <= 4
                    && string.Equals(creature?.Trim(), "Badger", StringComparison.OrdinalIgnoreCase);

                if (substituteBadgerWithHobgoblin)
                {
                    creature = "Hobgoblin";
                    RuleApplicationInfo.Publish(
                        "DMG special case: dungeon level 3+ and encounter roll 03-04 replaces Badger with 2-8 Hobgoblins.");
                }

                var resolved = ResolveEncounterCreatureToMonsterName(creature, monsterLevel);
                string page = GetDMGpageForMonsterEncounterTable(monsterLevel);

                RuleApplicationInfo.Publish(
                    "DMG",
                    page,
                    $"Roll reinforcement creature for dungeon level {dungeonLevel} (monster level {monsterLevel})",
                    $"Use encounter table Level{monsterLevel};",
    //                $"Use encounter table Level{monsterLevel}; roll 1d100 and find matching DiceMin-DiceMax range.",
                    "1",
                    "100",
                    roll.ToString(),
                    string.IsNullOrWhiteSpace(resolved)
                        ? $"Matched '{creature}', but no monster mapping was found. Rerolling on Level{monsterLevel}."
                        : $"Matched '{creature}', mapped to '{resolved}'.");

                if (string.IsNullOrWhiteSpace(resolved))
                    break;

                var count = RollEncounterCount(
                    entry,
                    resolved,
                    monsterLevel,
                    substituteBadgerWithHobgoblin ? 2 : null,
                    substituteBadgerWithHobgoblin ? 8 : null);
                return (resolved, count);
            }
        }

        return null;
    }

    private int RollEncounterCount(JsonElement entry, string resolvedMonster, int monsterLevel, int? countMinOverride = null, int? countMaxOverride = null)
    {
        var hasOverride = countMinOverride.HasValue && countMaxOverride.HasValue;

        if (hasOverride)
        {
            var countMin = countMinOverride!.Value;
            var countMax = countMaxOverride!.Value;
            if (countMax < countMin)
                (countMin, countMax) = (countMax, countMin);

            countMin = Math.Max(1, countMin);
            countMax = Math.Max(1, countMax);
            var rolledCount = _random.Next(countMin, countMax + 1);
            string page = GetDMGpageForMonsterEncounterTable(monsterLevel);

            RuleApplicationInfo.Publish(
                "DMG",
                page,//TODO update to exact page reference
                $"Roll reinforcement count for '{resolvedMonster}'",
     //           "Use CountMin-CountMax from MonsterLevels entry.",
                "",
                "1",
                (countMax - countMin + 1).ToString(),
                (rolledCount - countMin + 1).ToString(),
                $"Count {rolledCount} (range {countMin}-{countMax}).");

            return rolledCount;
        }

        if (entry.TryGetProperty("CountMin", out var countMinEl)
            && entry.TryGetProperty("CountMax", out var countMaxEl)
            && countMinEl.ValueKind == JsonValueKind.Number
            && countMaxEl.ValueKind == JsonValueKind.Number)
        {
            var countMin = countMinEl.GetInt32();
            var countMax = countMaxEl.GetInt32();
            if (countMax < countMin)
                (countMin, countMax) = (countMax, countMin);

            countMin = Math.Max(1, countMin);
            countMax = Math.Max(1, countMax);
            var rolledCount = _random.Next(countMin, countMax + 1);
            string page = GetDMGpageForMonsterEncounterTable(monsterLevel);

            RuleApplicationInfo.Publish(
                "DMG",
                page,//TODO update to exact page reference
                $"Roll reinforcement count for '{resolvedMonster}'",
                "",
     //           "Use CountMin-CountMax from MonsterLevels entry.",
                "1",
                (countMax - countMin + 1).ToString(),
                (rolledCount - countMin + 1).ToString(),
                $"Count {rolledCount} (range {countMin}-{countMax}).");

            return rolledCount;
        }

        var template = FindMonsterTemplateByName(resolvedMonster);
        if (template == null)
            return 1;

        var min = Math.Max(1, template.NumberOfAppearancesMin);
        var max = Math.Max(min, template.NumberOfAppearancesMax);
        return _random.Next(min, max + 1);
    }

    private static string GetDMGpageForMonsterEncounterTable(int monsterLevel)
    {
        return monsterLevel switch
        {
            1 => "175_Level1",
            2 => "177_Level2",
            3 => "177_Level3",
            4 => "177_Level4",
            5 => "177_Level5",
            6 => "178_Level6",
            7 => "178_Level7",
            8 => "178_Level8",
            9 => "179_Level9",
            10 => "179_Level10",
            _ => "175-177"
        };
    }

    private string? ResolveEncounterCreatureToMonsterName(string? creature, int monsterLevel)
    {
        if (string.IsNullOrWhiteSpace(creature))
            return null;

        var raw = creature.Trim();
        if (string.Equals(raw, "Human", StringComparison.OrdinalIgnoreCase)
            || string.Equals(raw, "Humans", StringComparison.OrdinalIgnoreCase)
            || raw.Contains("Character", StringComparison.OrdinalIgnoreCase))
        {
            var roll = _random.Next(1, 101);
            return roll switch
            {
                <= 25 => "Bandit",
                <= 30 => "Berserker",
                <= 45 => "Brigand",
                _ => "Adventurer"
            };
        }

        var candidates = new List<string> { raw };
        var comma = raw.IndexOf(',');
        if (comma > 0 && comma < raw.Length - 1)
        {
            var left = raw[..comma].Trim();
            var right = raw[(comma + 1)..].Trim();
            if (!string.IsNullOrWhiteSpace(left) && !string.IsNullOrWhiteSpace(right))
                candidates.Add($"{right} {left}");
        }

        foreach (var candidate in candidates)
        {
            if (FindMonsterTemplateByName(candidate) != null)
                return candidate;
        }

        return null;
    }

    private Monster? FindMonsterTemplateByName(string name)
    {
        var all = _monsterRepository.GetAll().ToList();

        var exact = all.FirstOrDefault(m => string.Equals(m.Name, name, StringComparison.OrdinalIgnoreCase));
        if (exact != null)
            return exact;

        var normalizedRequested = NormalizeEncounterMonsterName(name);
        var signatureRequested = EncounterMonsterNameSignature(name);

        foreach (var monster in all)
        {
            if (string.Equals(NormalizeEncounterMonsterName(monster.Name), normalizedRequested, StringComparison.OrdinalIgnoreCase))
                return monster;

            if (string.Equals(EncounterMonsterNameSignature(monster.Name), signatureRequested, StringComparison.OrdinalIgnoreCase))
                return monster;
        }

        return null;
    }

    private static string NormalizeEncounterMonsterName(string value)
    {
        var normalized = (value ?? string.Empty)
            .ToLowerInvariant()
            .Replace(',', ' ')
            .Replace('-', ' ');

        var chars = normalized
            .Select(ch => char.IsLetterOrDigit(ch) ? ch : ' ')
            .ToArray();

        return string.Join(" ", new string(chars)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }

    private static string EncounterMonsterNameSignature(string value)
    {
        var parts = NormalizeEncounterMonsterName(value)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .OrderBy(p => p, StringComparer.OrdinalIgnoreCase);

        return string.Join(" ", parts);
    }

    private static bool TryParseRollRange(string? range, out int min, out int max)
    {
        min = 0;
        max = 0;
        if (string.IsNullOrWhiteSpace(range))
            return false;

        var trimmed = range.Trim();
        var dash = trimmed.IndexOf('-');
        if (dash <= 0 || dash >= trimmed.Length - 1)
        {
            if (!int.TryParse(trimmed, out var single))
                return false;

            min = single;
            max = single;
            return true;
        }

        var left = trimmed[..dash].Trim();
        var right = trimmed[(dash + 1)..].Trim();
        if (!int.TryParse(left, out min) || !int.TryParse(right, out max))
            return false;

        if (max < min)
            (min, max) = (max, min);

        return true;
    }

    private sealed class LairChestResolutionResult
    {
        public bool IncludeLairTreasure { get; set; }
        public bool TriggeredAlarmEncounter { get; set; }
        public ChestTrapType TrapType { get; set; }
        public bool TrapFound { get; set; }
        public bool TrapDisarmed { get; set; }
        public bool TrapTriggered { get; set; }
    }

    private EncounterForm? _chestForm;

    /// <summary>Raised with true while a treasure chest is being dealt with and false when done, so a host can show the chest in its scene.</summary>
    public event Action<bool>? ChestPresenceChanged;

    /// <summary>Raised when a party member starts working on the chest ("inspect" or "disarm") for the given seconds, so a host can animate it.</summary>
    public event Action<Character, string, double>? ChestWork;

    private void ShowChestWork(Character who, string phase, double seconds)
    {
        if (ChestWork == null)
            return;
        _chestWorker = who;
        ChestWork.Invoke(who, phase, seconds);
        WaitWithEvents(seconds + 0.2);
    }

    public sealed record ChestLootShare(Character Who, string Coins);
    public sealed record ChestLootItem(Character Who, string Item);

    /// <summary>Raised when the chest is opened and its treasure handed out (opener, coin shares, items, seconds the host needs to animate it) so a host can show it.</summary>
    public event Action<Character?, IReadOnlyList<ChestLootShare>, IReadOnlyList<ChestLootItem>, double>? ChestLoot;

    private Character? _chestOpener;
    private Character? _chestWorker;

    private static string CoinText(int cp, int sp, int ep, int gp, int pp)
    {
        var parts = new List<string>();
        if (pp > 0) parts.Add($"{pp} pp");
        if (gp > 0) parts.Add($"{gp} gp");
        if (ep > 0) parts.Add($"{ep} ep");
        if (sp > 0) parts.Add($"{sp} sp");
        if (cp > 0) parts.Add($"{cp} cp");
        return string.Join(", ", parts);
    }

    private void PlayChestLoot(List<Character> survivors, (int cp, int sp, int ep, int gp, int pp)[] before, MagicAwardResult magicAward)
    {
        if (ChestLoot != null)
        {
            var shares = new List<ChestLootShare>();
            for (var i = 0; i < survivors.Count; i++)
            {
                var c = survivors[i];
                var text = CoinText(c.CopperPieces - before[i].cp, c.SilverPieces - before[i].sp, c.ElectrumPieces - before[i].ep, (int)(c.GoldPieces - before[i].gp), c.PlatinumPieces - before[i].pp);
                if (text.Length > 0)
                    shares.Add(new ChestLootShare(c, text));
            }

            var items = new List<ChestLootItem>();
            foreach (var a in magicAward.AssignedItems)
            {
                var who = survivors.FirstOrDefault(s => string.Equals(s.Name, a.ReceiverName, StringComparison.OrdinalIgnoreCase));
                if (who != null)
                    items.Add(new ChestLootItem(who, a.ItemName));
            }

            var opener = _chestOpener;
            if (opener == null || opener.HasStatus(CharacterStatus.Dead))
                opener = survivors.FirstOrDefault(s => !s.HasStatus(CharacterStatus.Dead)) ?? survivors.FirstOrDefault();
            var seconds = 2.4 + (shares.Count > 0 ? 2.2 : 0) + items.Count * 1.1 + 0.8;
            ChestLoot.Invoke(opener, shares, items, seconds);
            WaitWithEvents(seconds + 0.3);
        }

        ChestPresenceChanged?.Invoke(false);
        _chestOpener = null;
    }

    /// <summary>Raised when a chest trap goes off (kind, affected members, applied=false) so a host can animate it, and again once its effects are applied (applied=true).</summary>
    public event Action<string, IReadOnlyList<Character>, bool>? ChestTrapFx;

    private void PlayTrapFx(string kind, IEnumerable<Character> targets)
    {
        if (ChestTrapFx == null)
            return;
        ChestTrapFx.Invoke(kind, targets.ToList(), false);
        WaitWithEvents(2.4);
    }

    private void TrapEffectApplied() => ChestTrapFx?.Invoke("", Array.Empty<Character>(), true);

    private static void WaitWithEvents(double seconds)
    {
        var end = DateTime.UtcNow.AddSeconds(seconds);
        while (DateTime.UtcNow < end)
        {
            Application.DoEvents();
            Thread.Sleep(15);
        }
    }

    private LairChestResolutionResult ResolveLairChestInteraction(IWin32Window owner, CombatSession session, List<Character> survivors, int dungeonLevel, ChestTrapType trapType, EncounterForm? rewardForm = null)
    {
        ChestPresenceChanged?.Invoke(true);
        _chestOpener = null;
        _chestWorker = null;
        LairChestResolutionResult? resolved = null;
        try { resolved = ResolveLairChestInteractionCore(owner, session, survivors, dungeonLevel, trapType, rewardForm); return resolved; }
        finally
        {
            // The chest stays in view while the treasure is handed out, unless the loot is left behind or nobody shows it.
            if (resolved is not { IncludeLairTreasure: true } || ChestLoot == null)
                ChestPresenceChanged?.Invoke(false);
        }
    }

    private LairChestResolutionResult ResolveLairChestInteractionCore(IWin32Window owner, CombatSession session, List<Character> survivors, int dungeonLevel, ChestTrapType trapType, EncounterForm? rewardForm = null)
    {
        var result = new LairChestResolutionResult
        {
            IncludeLairTreasure = true,
            TrapType = trapType
        };
        var failedTrapInspectors = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        while (true)
        {
            LairChestChoice choice;
            if (rewardForm is { IsWizardryStyle: true })
            {
                using var chestImage = LairTreasureChestDialog.ResolveChestImage();
                choice = rewardForm.ShowChestChoice(owner, chestImage);
            }
            else
            {
                using var dialog = new LairTreasureChestDialog(p =>                 ViewerPromptChanged?.Invoke(session, p), modern: ModernUi.Enabled);
                dialog.ShowDialog(owner);
                choice = dialog.Choice;
            }

            switch (choice)
            {
                case LairChestChoice.LeaveAlone:
                    result.IncludeLairTreasure = false;
                    rewardForm?.HideMonsters();
                    RuleApplicationInfo.Publish("Treasure chest left alone. In-lair treasure not collected.");
                    return result;

                case LairChestChoice.Back:
                    return result;

                case LairChestChoice.CastFindTraps:
                    if (!HandleCastFindTraps(owner, session, survivors, dungeonLevel, result))
                        continue;
                    break;

                case LairChestChoice.Inspect:
                    if (!HandleInspectTrap(owner, session, survivors, dungeonLevel, result, failedTrapInspectors))
                        continue;
                    break;
            }

            if (choice != LairChestChoice.Open && choice != LairChestChoice.CastFindTraps && choice != LairChestChoice.Inspect)
                continue;

            if (result.TrapDisarmed)
            {
                _chestOpener = _chestWorker;
                ShowTreasureFoundDialog(owner, session, rewardForm);
                return result;
            }

            var openerPick = PromptSelectPartyMember(owner, session, survivors, "Open chest", "Choose who opens the chest:", allowLeaveOption: true);
            if (openerPick.LeaveSelected)
            {
                result.IncludeLairTreasure = false;
                rewardForm?.HideMonsters();
                RuleApplicationInfo.Publish("Treasure chest left alone. In-lair treasure not collected.");
                return result;
            }

            var opener = openerPick.Character;
            if (opener == null)
                continue;
            _chestOpener = opener;

            var shouldTrigger = !result.TrapDisarmed && !result.TrapTriggered && trapType != ChestTrapType.None;
            if (shouldTrigger)
            {
                var triggerRoll = _dice.Roll(100);
                var triggered = triggerRoll <= 50;
                RuleApplicationInfo.Publish($"Chest trap trigger roll: 1d100={triggerRoll}; trigger on 1-50 => {(triggered ? "TRIGGERED" : "safe")}");
                if (triggered)
                    ApplyChestTrapEffect(owner, session, survivors, opener, dungeonLevel, trapType, result);
            }

            ShowTreasureFoundDialog(owner, session, rewardForm);
            return result;
        }
    }

    private bool HandleCastFindTraps(IWin32Window owner, CombatSession session, List<Character> survivors, int dungeonLevel, LairChestResolutionResult result)
    {
        var wizPrompt = GameRulesProvider.Current.Rules == Ruleset.Wizardry;
        var caster = PromptSelectPartyMember(owner, session, survivors, wizPrompt ? "Calfo" : "Cast Find Traps", wizPrompt ? "Choose who casts Calfo:" : "Choose who casts Find Traps:", includeClassInList: true).Character;
        if (caster == null)
            return false;

        var isWizardry = caster.WizardryClass != null;
        ShowChestWork(caster, "inspect", 2.5);
        var findTrapsSpell = _spellRepository.LoadAll()
            .FirstOrDefault(s => string.Equals(s.Name, isWizardry ? "Calfo" : "Find Traps", StringComparison.OrdinalIgnoreCase));

        if (findTrapsSpell == null)
        {
            Say(owner, "Treasure Chest", $"{(isWizardry ? "Calfo" : "Find Traps")} spell is not available in spell data.", session);
            return true;
        }

        var cast = _spellCastingService.Cast(new SpellCastRequest
        {
            Caster = caster,
            SpellId = findTrapsSpell.Id,
            Context = SpellUseContext.Exploration,
            Targets = new List<SpellCastTarget> { SpellCastTarget.Ally(caster) },
            PartyTargets = survivors,
            MonsterTargets = new List<MonsterInstance>()
        });

        var spellName = isWizardry ? "Calfo" : "Find Traps";
        if (!cast.Success)
        {
            Say(owner, "Treasure Chest", $"{caster.Name} fails to cast {spellName}.{Environment.NewLine}{string.Join(Environment.NewLine, cast.Events)}", session);
            return true;
        }

        var detected = result.TrapType;
        if (isWizardry && _random.Next(100) >= 95)
        {
            var all = Enum.GetValues<ChestTrapType>().Where(t => t != result.TrapType).ToArray();
            detected = all[_random.Next(all.Length)];
            RuleApplicationInfo.Publish($"Calfo misjudged the trap (5%): reports {FormatTrapName(detected)}.");
        }

        Say(owner, "Treasure Chest", $"{caster.Name} casts {spellName} and detects: {FormatTrapName(detected)}.", session);
        result.TrapFound = result.TrapType != ChestTrapType.None;
        RuleApplicationInfo.Publish($"Find Traps spell result: trap {(result.TrapFound ? "found" : "not found")} ({FormatTrapName(result.TrapType)}).");

        if (result.TrapType == ChestTrapType.None)
            return true;

        var attempt = AskYesNoOnBoth(owner, session, "Disarm Trap", "A trap is found. Attempt to disarm it?");
        if (attempt != DialogResult.Yes)
        {
            RuleApplicationInfo.Publish("Disarm Traps result: not attempted (trap remains armed).");
            return true;
        }

        TryDisarmByAnyThief(owner, session, survivors, dungeonLevel, result);
        return true;
    }

    private bool HandleInspectTrap(IWin32Window owner, CombatSession session, List<Character> survivors, int dungeonLevel, LairChestResolutionResult result, HashSet<string> failedTrapInspectors)
    {
        Character? inspector;
        while (true)
        {
            inspector = PromptSelectPartyMember(owner, session, survivors, "Inspect chest", "Choose who inspects the chest:", includeClassInList: true).Character;
            if (inspector == null)
                return false;

            if (failedTrapInspectors.Contains(inspector.Name))
            {
                Say(owner, "Treasure Chest", $"{inspector.Name} already failed to find the trap and cannot inspect again.", session);
                return false;
            }

            if (IsThiefClass(inspector))
                break;

            Say(owner, "Treasure Chest", $"{inspector.Name} is not a thief class and cannot inspect for traps effectively.", session);
        }

        if (_dualClassService.IsThiefBackstabFromOriginalClass(inspector))
            _dualClassService.MarkOriginalClassFunctionUsed(inspector);

        var thiefLevel = GetEffectiveThiefSkillLevel(inspector);
        ShowChestWork(inspector, "inspect", 2.5);
        var chance = Math.Clamp((int)Math.Round(AbilitiesTables.ThiefFindRemoveTraps(thiefLevel, inspector.Race, inspector.Abilities.Dexterity), MidpointRounding.AwayFromZero), 1, 99);
        var roll = _dice.Roll(100);
        var found = roll <= chance && result.TrapType != ChestTrapType.None;
        RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Find Traps check ({inspector.Name}): 1d100={roll} vs {chance}% => {(found ? "found" : "not found")}");

        if (!found)
        {
            failedTrapInspectors.Add(inspector.Name);
            RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Find Traps result: trap not found by {inspector.Name}.");
            Say(owner, "Treasure Chest", $"{inspector.Name} does not find any trap.", session);
            return false;
        }

        result.TrapFound = true;
        RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Find Traps result: trap found by {inspector.Name} ({FormatTrapName(result.TrapType)}).");
        Say(owner, "Treasure Chest", $"{inspector.Name} finds trap: {FormatTrapName(result.TrapType)}.", session);
        var attempt = AskYesNoOnBoth(owner, session, "Disarm Trap", $"{inspector.Name} will try to disarm the trap. Attempt it?");
        if (attempt != DialogResult.Yes)
        {
            RuleApplicationInfo.Publish("Disarm Traps result: not attempted (trap remains armed).");
            return true;
        }

        var disarmChance = Math.Clamp((int)Math.Round(AbilitiesTables.ThiefFindRemoveTraps(thiefLevel, inspector.Race, inspector.Abilities.Dexterity), MidpointRounding.AwayFromZero), 1, 99);
        ShowChestWork(inspector, "disarm", 3.5);
        var disarmRoll = _dice.Roll(100);
        var disarmed = disarmRoll <= disarmChance;
        RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Disarm Traps check ({inspector.Name}): 1d100={disarmRoll} vs {disarmChance}% => {(disarmed ? "disarmed" : "failed")}");
        result.TrapDisarmed = disarmed;
        if (disarmed)
            Say(owner, "Treasure Chest", $"{inspector.Name} disarms the trap.", session);
        else
        {
            Say(owner, "Treasure Chest", $"{inspector.Name} fails to disarm the trap.", session);
            RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Failed disarm triggers trap immediately ({FormatTrapName(result.TrapType)}).");
            ApplyChestTrapEffect(owner, session, survivors, inspector, dungeonLevel, result.TrapType, result);
        }

        return true;
    }

    private void TryDisarmByAnyThief(IWin32Window owner, CombatSession session, List<Character> survivors, int dungeonLevel, LairChestResolutionResult result)
    {
        var thieves = survivors.Where(IsThiefClass).ToList();
        if (thieves.Count == 0)
        {
            Say(owner, "Treasure Chest", "No thief-class member is available to disarm the trap.", session);
            return;
        }

        var disarmer = PromptSelectPartyMember(owner, session, thieves, "Disarm Trap", "Choose who attempts to disarm:").Character;
        if (disarmer == null)
            return;

        if (_dualClassService.IsThiefBackstabFromOriginalClass(disarmer))
            _dualClassService.MarkOriginalClassFunctionUsed(disarmer);

        var disarmerThiefLevel = GetEffectiveThiefSkillLevel(disarmer);
        ShowChestWork(disarmer, "disarm", 3.5);
        var disarmChance = Math.Clamp((int)Math.Round(AbilitiesTables.ThiefFindRemoveTraps(disarmerThiefLevel, disarmer.Race, disarmer.Abilities.Dexterity), MidpointRounding.AwayFromZero), 1, 99);
        var disarmRoll = _dice.Roll(100);
        var disarmed = disarmRoll <= disarmChance;
        RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Disarm Traps check ({disarmer.Name}): 1d100={disarmRoll} vs {disarmChance}% => {(disarmed ? "disarmed" : "failed")}");

        result.TrapDisarmed = disarmed;
        if (disarmed)
            Say(owner, "Treasure Chest", $"{disarmer.Name} disarms the trap.", session);
        else
        {
            Say(owner, "Treasure Chest", $"{disarmer.Name} fails to disarm the trap.", session);
            RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", $"Failed disarm triggers trap immediately ({FormatTrapName(result.TrapType)}).");
            ApplyChestTrapEffect(owner, session, survivors, disarmer, dungeonLevel, result.TrapType, result);
        }
    }

    private void ApplyChestTrapEffect(IWin32Window owner, CombatSession session, List<Character> survivors, Character opener, int dungeonLevel, ChestTrapType trapType, LairChestResolutionResult result)
    {
        result.TrapTriggered = trapType != ChestTrapType.None;

        switch (trapType)
        {
            case ChestTrapType.PoisonNeedle:
                PlayTrapFx("needle", new[] { opener });
                opener.AddStatus(CharacterStatus.Poisoned);
                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Poison Needle", $"{opener.Name} is poisoned.");
                break;

            case ChestTrapType.ExplodingBox:
                PlayTrapFx("explosion", survivors);
                var mult = Math.Max(1, dungeonLevel);
                var dmg = _dice.Roll(6) * mult;
                var explodedDeaths = new List<string>();
                foreach (var c in survivors)
                {
                    if (ApplyTrapDamageAndMarkDeath(c, dmg))
                        explodedDeaths.Add(c.Name);
                }

                var explodingOutcome = $"Everyone takes {dmg} damage.";
                if (explodedDeaths.Count > 0)
                    explodingOutcome += Environment.NewLine + $"Died: {string.Join(", ", explodedDeaths)}.";

                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Exploding Box", explodingOutcome);
                break;

            case ChestTrapType.GasBomb:
                PlayTrapFx("gas", survivors);
                foreach (var c in survivors)
                {
                    var saveTarget = _savingThrowService.GetSaveTarget(c, SaveThrowType.ParalyzationPoisonDeath);
                    var saveRoll = _dice.Roll(20);
                    if (saveRoll < saveTarget)
                        c.AddStatus(CharacterStatus.Poisoned);
                }
                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Gas Bomb", "Failed poison saves are poisoned.");
                break;

            case ChestTrapType.CrossbowBolt:
                PlayTrapFx("crossbow", new[] { opener });
                var boltDamage = _dice.Roll(6);
                var boltKilled = ApplyTrapDamageAndMarkDeath(opener, boltDamage);
                var boltOutcome = $"{opener.Name} takes {boltDamage} damage.";
                if (boltKilled)
                    boltOutcome += Environment.NewLine + $"{opener.Name} dies.";

                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Crossbow Bolt", boltOutcome);
                break;

            case ChestTrapType.Alarm:
                PlayTrapFx("alarm", Array.Empty<Character>());
                result.TriggeredAlarmEncounter = true;
                ShowTrapTriggeredDialog(owner, session, "Alarm", "Another monster group approaches!");
                break;

            case ChestTrapType.MageBlaster:
                PlayTrapFx("mage", survivors.Where(Adnd.Core.Treasure.ChestTrapTargets.IsHitByMageBlaster));
                var mageDeaths = new List<string>();
                foreach (var c in survivors.Where(Adnd.Core.Treasure.ChestTrapTargets.IsHitByMageBlaster))
                {
                    var d = _dice.Roll(6);
                    if (ApplyTrapDamageAndMarkDeath(c, d))
                    {
                        mageDeaths.Add(c.Name);
                    }
                    else
                    {
                        c.ApplyParalysis(999999);
                    }
                }

                var mageOutcome = (survivors.Any(s => s.Ruleset == Ruleset.Wizardry) ? "Mages and Samurais" : "Magic-users and illusionists") + " are blasted and paralyzed.";
                if (mageDeaths.Count > 0)
                    mageOutcome += Environment.NewLine + $"Died: {string.Join(", ", mageDeaths)}.";

                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Mage Blaster", mageOutcome);
                break;

            case ChestTrapType.PriestBlaster:
                PlayTrapFx("priest", survivors.Where(Adnd.Core.Treasure.ChestTrapTargets.IsHitByPriestBlaster));
                var priestDeaths = new List<string>();
                foreach (var c in survivors.Where(Adnd.Core.Treasure.ChestTrapTargets.IsHitByPriestBlaster))
                {
                    var d = _dice.Roll(6);
                    if (ApplyTrapDamageAndMarkDeath(c, d))
                    {
                        priestDeaths.Add(c.Name);
                    }
                    else
                    {
                        c.ApplyParalysis(999999);
                    }
                }

                var priestOutcome = GameRulesProvider.Current.Rules == Ruleset.Wizardry
                    ? "Priests and bishops are blasted and paralyzed."
                    : "Clerics and druids are blasted and paralyzed.";
                if (priestDeaths.Count > 0)
                    priestOutcome += Environment.NewLine + $"Died: {string.Join(", ", priestDeaths)}.";

                TrapEffectApplied();
                ShowTrapTriggeredDialog(owner, session, "Priest Blaster", priestOutcome);
                break;

            default:
                Say(owner, "Treasure Chest", "No trap triggers.", session);
                break;
        }
    }

    private static bool ApplyTrapDamageAndMarkDeath(Character target, int damage)
    {
        target.CurrentHitPoints = Math.Max(0, target.CurrentHitPoints - damage);

        if (target.CurrentHitPoints <= 0)
        {
            target.CurrentHitPoints = 0;
            target.AddStatus(CharacterStatus.Dead);
            return true;
        }

        return false;
    }

    private void ShowTrapTriggeredDialog(IWin32Window owner, CombatSession session, string trapName, string outcome)
    {
        using var form = new Form
        {
            Text = "Trap Triggered",
            FormBorderStyle = FormBorderStyle.None,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            KeyPreview = true,
            ClientSize = new Size(760, 180),
        };

        var framePanel = new OldStyleFramePanel
        {
            Left = 4,
            Top = 4,
            Width = form.ClientSize.Width - 8,
            Height = form.ClientSize.Height - 8,
            BackColor = Color.Black
        };

        var titleLabel = new Label
        {
            Left = 0,
            Top = 10,
            Width = framePanel.ClientSize.Width,
            Height = 34,
            Text = "TRAP TRIGGERED",
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", 22f, FontStyle.Bold)
        };

        var detailsLabel = new Label
        {
            Left = 0,
            Top = 58,
            Width = framePanel.ClientSize.Width,
            Height = 74,
            Text = $"{trapName.ToUpperInvariant()}\n{outcome}",
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = titleLabel.Font
        };
        detailsLabel.Height = Math.Max(detailsLabel.Height,
            detailsLabel.GetPreferredSize(new Size(detailsLabel.Width, 0)).Height);
        form.ClientSize = new Size(form.ClientSize.Width, detailsLabel.Bottom + 24);
        framePanel.Height = form.ClientSize.Height - 8;

        form.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Enter || e.KeyCode == Keys.Escape)
            {
                form.DialogResult = DialogResult.OK;
                form.Close();
            }
        };

        framePanel.Controls.Add(titleLabel);
        framePanel.Controls.Add(detailsLabel);
        form.Controls.Add(framePanel);

        void Dismiss()
        {
            if (form.IsDisposed || !form.Visible)
                return;

            form.DialogResult = DialogResult.OK;
            form.Close();
        }

        foreach (var control in new Control[] { form, framePanel, titleLabel, detailsLabel })
            control.MouseClick += (_, _) => Dismiss();

        using var autoClose = new System.Windows.Forms.Timer { Interval = 3000 };
        autoClose.Tick += (_, _) =>
        {
            autoClose.Stop();
            Dismiss();
        };
        form.Shown += (_, _) => autoClose.Start();

        var prompt = new ViewerPrompt(
            "choice",
            $"Trap triggered: {trapName}. {outcome}",
            null,
            new[] { new ViewerPromptOption("continue", "Continue") });

        var answers = new Dictionary<string, DialogResult>(StringComparer.OrdinalIgnoreCase)
        {
            ["continue"] = DialogResult.OK
        };

        ViewerDialog.RunModal(form, owner, prompt, answers, p => ViewerPromptChanged?.Invoke(session, p));
        ViewerPromptChanged?.Invoke(session, null);
    }

    // Set when a chest has been opened, so the rewards that follow announce "Treasure found!" in the same message.
    private bool _treasureFoundAnnounce;

    private void ShowTreasureFoundDialog(IWin32Window owner, CombatSession session, EncounterForm? rewardForm = null)
    {
        _treasureFoundAnnounce = true;

        if (rewardForm is not { IsWizardryStyle: true })
            return;

        HoldTreasurePicture(rewardForm);
    }

    private static void HoldTreasurePicture(EncounterForm rewardForm)
    {
        var imagePath = ResolveFindingTreasureImagePath();
        if (string.IsNullOrWhiteSpace(imagePath) || !File.Exists(imagePath))
            return;

        try
        {
            using var src = Image.FromFile(imagePath);
            using var image = new Bitmap(src);
            rewardForm.HoldPicture(image);
        }
        catch (Exception ex) when (ex is ExternalException || ex is OutOfMemoryException || ex is ArgumentException)
        {
        }
    }

    private static string? ResolveFindingTreasureImagePath()
    {
        var baseName = GameRulesProvider.Current.EffectiveMonsterSourceOptions == SourceOptions.OnlyWizardry
            ? "FindingTreasureWizardry"
            : "FindingTreasure";
        var extensions = new[] { "png", "webp" };
        var candidates = extensions.SelectMany(ext => new[]
        {
            Path.Combine("Assets", "ScenPictures", $"{baseName}.{ext}"),
            Path.Combine("..", "..", "..", "Assets", "ScenPictures", $"{baseName}.{ext}"),
            Path.Combine("..", "..", "..", "..", "Adnd.Game", "Assets", "ScenPictures", $"{baseName}.{ext}")
        });

        foreach (var candidate in candidates)
        {
            var fullPath = Path.GetFullPath(candidate);
            if (File.Exists(fullPath))
                return fullPath;
        }

        return null;
    }

    private (Character? Character, bool LeaveSelected) PromptSelectPartyMember(
        IWin32Window owner,
        CombatSession session,
        List<Character> candidates,
        string title,
        string promptText,
        bool includeClassInList = false,
        bool allowLeaveOption = false)
    {
        var selectable = candidates
            .Where(c => c.CurrentHitPoints > 0)
            .Where(c => !c.HasStatus(CharacterStatus.Dead))
            .Where(c => !c.HasStatus(CharacterStatus.Paralyzed))
            .ToList();

        if (selectable.Count == 0)
            return (null, false);

        // A lone adventurer needs no asking.
        if (selectable.Count == 1 && session.Party.Count == 1)
            return (selectable[0], false);

        if (_chestForm is { IsWizardryStyle: true } chestForm)
        {
            var verb = title switch
            {
                "Open chest" => "open",
                "Inspect chest" => "inspect",
                "Disarm Trap" => "disarm",
                _ => title
            };
            using var chestImage = LairTreasureChestDialog.ResolveChestImage();
            var slots = selectable.Select(c => session.Party.IndexOf(c)).ToList();
            var pick = chestForm.ShowMemberPick(owner, chestImage, verb, selectable.Select(c => c.Name).ToList(), slots, allowLeaveOption);
            return (pick.Index >= 0 ? selectable[pick.Index] : null, pick.Leave);
        }

        var oldStyle = GameRulesProvider.Current.UIOldStyle;
        var modern = ModernUi.Enabled;
        using var form = new Form
        {
            Text = title,
            FormBorderStyle = FormBorderStyle.None,
            StartPosition = FormStartPosition.CenterParent,
            MinimizeBox = false,
            MaximizeBox = false,
            ShowInTaskbar = false,
            BackColor = modern ? Color.FromArgb(24, 26, 34) : Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            KeyPreview = true,
            ClientSize = modern ? new Size(520, 150 + selectable.Count * 64 + 70) : oldStyle ? new Size(1000, 440) : new Size(820, 360),
        };

        var framePanel = new OldStyleFramePanel
        {
            Left = 4,
            Top = 4,
            Width = form.ClientSize.Width - 8,
            Height = form.ClientSize.Height - 8,
            BackColor = Color.Black
        };

        var titleLabel = new Label
        {
            Left = 0,
            Top = 12,
            Width = framePanel.ClientSize.Width,
            Height = 28,
            Text = title.ToUpperInvariant(),
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", oldStyle ? 22f : 16f, FontStyle.Bold)
        };
        if (oldStyle)
            titleLabel.Height = 36;

        var body = new Label
        {
            Left = 16,
            Top = 48,
            Width = framePanel.ClientSize.Width - 32,
            Height = oldStyle ? framePanel.ClientSize.Height - 64 : 250,
            Text = promptText + Environment.NewLine + string.Join(Environment.NewLine, selectable.Select((c, i) =>
            {
                var classText = includeClassInList
                    ? $" ({string.Join("/", c.Classes.Select(cls => cls.ToDisplayString()))})"
                    : string.Empty;
                return $"{i + 1}) {c.Name}{classText}";
            })) + Environment.NewLine + Environment.NewLine + (allowLeaveOption ? "B)ack   L↵eave" : "B)ack"),
            TextAlign = ContentAlignment.TopLeft,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            Font = new Font("Consolas", oldStyle ? 18f : 11f, FontStyle.Bold)
        };

        int selectedIndex = -1;
        bool leaveSelected = false;
        form.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Escape || e.KeyCode == Keys.B)
            {
                form.DialogResult = DialogResult.Cancel;
                form.Close();
                return;
            }

            if (allowLeaveOption && e.KeyCode == Keys.L)
            {
                leaveSelected = true;
                form.DialogResult = DialogResult.Abort;
                form.Close();
                return;
            }

            if (e.KeyCode >= Keys.D1 && e.KeyCode <= Keys.D9)
            {
                var idx = (int)e.KeyCode - (int)Keys.D1;
                if (idx >= 0 && idx < selectable.Count)
                {
                    selectedIndex = idx;
                    form.DialogResult = DialogResult.OK;
                    form.Close();
                }
            }
        };

        if (modern)
        {
            var panelColor = Color.FromArgb(36, 39, 50);
            var accent = Color.FromArgb(232, 182, 72);
            var card = new Panel { Left = 12, Top = 12, Width = form.ClientSize.Width - 24, Height = form.ClientSize.Height - 24, BackColor = panelColor };
            card.Paint += (_, e) =>
            {
                using var pen = new Pen(accent, 2);
                e.Graphics.DrawRectangle(pen, 1, 1, card.Width - 3, card.Height - 3);
            };
            card.Controls.Add(new Label
            {
                Left = 0, Top = 12, Width = card.Width, Height = 34, Text = title,
                TextAlign = ContentAlignment.MiddleCenter, BackColor = panelColor, ForeColor = accent,
                Font = new Font("Segoe UI Semibold", 18f)
            });
            card.Controls.Add(new Label
            {
                Left = 20, Top = 50, Width = card.Width - 40, Height = 26, Text = promptText,
                TextAlign = ContentAlignment.MiddleCenter, BackColor = panelColor, ForeColor = Color.Gainsboro,
                Font = new Font("Segoe UI", 11f)
            });

            for (var i = 0; i < selectable.Count; i++)
            {
                var c = selectable[i];
                var index = i;
                var detail = string.Join("/", c.Classes.Select(cls => cls.ToDisplayString())) + $"  -  Lv {c.Level}";
                var pct = c.MaxHitPoints > 0 ? Math.Clamp(c.CurrentHitPoints / (double)c.MaxHitPoints, 0, 1) : 0;
                var barColor = pct > 0.6 ? Color.FromArgb(90, 176, 90) : pct > 0.3 ? Color.FromArgb(216, 166, 58) : Color.FromArgb(192, 64, 64);
                var row = new Panel { Left = 20, Top = 86 + i * 64, Width = card.Width - 40, Height = 56, BackColor = Color.FromArgb(52, 56, 72), Cursor = Cursors.Hand };
                row.Paint += (_, e) =>
                {
                    var g = e.Graphics;
                    using var nameFont = new Font("Segoe UI Semibold", 12f);
                    using var subFont = new Font("Segoe UI", 9.5f);
                    g.DrawString($"{index + 1}", nameFont, Brushes.Goldenrod, 10, 14);
                    g.DrawString(c.Name, nameFont, Brushes.White, 38, 5);
                    g.DrawString(detail, subFont, Brushes.Silver, 38, 31);
                    var barRect = new Rectangle(row.Width - 170, 14, 150, 14);
                    g.FillRectangle(Brushes.Black, barRect);
                    using var fill = new SolidBrush(barColor);
                    g.FillRectangle(fill, barRect.X, barRect.Y, (int)(barRect.Width * pct), barRect.Height);
                    g.DrawString($"HP {c.CurrentHitPoints}/{c.MaxHitPoints}", subFont, Brushes.White, barRect.X, barRect.Bottom + 1);
                };
                row.MouseClick += (_, _) =>
                {
                    selectedIndex = index;
                    form.DialogResult = DialogResult.OK;
                    form.Close();
                };
                card.Controls.Add(row);
            }

            Button ActionButton(string text, int left, int width, Color color, DialogResult result, bool leave)
            {
                var b = new Button
                {
                    Left = left, Top = card.Height - 56, Width = width, Height = 40, Text = text,
                    FlatStyle = FlatStyle.Flat, BackColor = color, ForeColor = Color.White,
                    Font = new Font("Segoe UI Semibold", 11f), TabStop = false, Cursor = Cursors.Hand
                };
                b.FlatAppearance.BorderSize = 0;
                b.Click += (_, _) =>
                {
                    leaveSelected = leave;
                    form.DialogResult = result;
                    form.Close();
                };
                return b;
            }

            if (allowLeaveOption)
            {
                var half = (card.Width - 40 - 10) / 2;
                card.Controls.Add(ActionButton("Back   [B]", 20, half, Color.FromArgb(70, 74, 90), DialogResult.Cancel, false));
                card.Controls.Add(ActionButton("Leave   [L]", 30 + half, half, Color.FromArgb(140, 60, 60), DialogResult.Abort, true));
            }
            else
            {
                card.Controls.Add(ActionButton("Back   [B]", 20, card.Width - 40, Color.FromArgb(70, 74, 90), DialogResult.Cancel, false));
            }

            form.Controls.Add(card);
        }
        else
        {
            framePanel.Controls.Add(titleLabel);
            framePanel.Controls.Add(body);
            form.Controls.Add(framePanel);
        }

        var options = selectable
            .Select((c, i) => new ViewerPromptOption($"pick:{i + 1}", c.Name))
            .ToList();
        options.Add(new ViewerPromptOption("back", "Back"));
        if (allowLeaveOption)
            options.Add(new ViewerPromptOption("leave", "Leave"));

        var prompt = new ViewerPrompt("choice", promptText, null, options);
        var answers = selectable
            .Select((c, i) => new { Key = $"pick:{i + 1}", Value = DialogResult.OK })
            .ToDictionary(x => x.Key, x => x.Value, StringComparer.OrdinalIgnoreCase);
        answers["back"] = DialogResult.Cancel;
        if (allowLeaveOption)
            answers["leave"] = DialogResult.Abort;

        var viewerPick = ViewerDialog.RunModal(form, owner, prompt, answers, p => ViewerPromptChanged?.Invoke(session, p));
        ViewerPromptChanged?.Invoke(session, null);

        if (viewerPick == DialogResult.OK && selectedIndex < 0)
            selectedIndex = 0;

        if (viewerPick == DialogResult.Abort)
            leaveSelected = true;

        var selected = selectedIndex >= 0 && selectedIndex < selectable.Count ? selectable[selectedIndex] : null;
        return (selected, leaveSelected);
    }

    private static bool IsThiefClass(Character c)
        => c.Classes.Contains(CharacterClass.Thief)
           || c.Classes.Contains(CharacterClass.Assassin)
           || c.Classes.Contains(CharacterClass.Bard)
           || c.Classes.Contains(CharacterClass.Monk);

    private static int GetEffectiveThiefSkillLevel(Character c)
    {
        var thiefLevel = c.GetClassLevel(CharacterClass.Thief);
        if (thiefLevel > 0)
            return thiefLevel;

        var monkLevel = c.GetClassLevel(CharacterClass.Monk);
        if (monkLevel > 0)
            return monkLevel;

        if (c.Classes.Contains(CharacterClass.Bard))
            return Math.Max(1, c.DualClassOriginalLevel > 0 ? c.DualClassOriginalLevel : c.GetClassLevel(CharacterClass.Bard));

        return 1;
    }

    private static bool IsMageOrIllusionist(Character c)
        => c.Classes.Contains(CharacterClass.MagicUser) || c.Classes.Contains(CharacterClass.Illusionist);

    private static string FormatTrapName(ChestTrapType trap)
    {
        return trap switch
        {
            ChestTrapType.None => "No trap",
            ChestTrapType.PoisonNeedle => "Poison Needle",
            ChestTrapType.ExplodingBox => "Exploding Box",
            ChestTrapType.GasBomb => "Gas Bomb",
            ChestTrapType.CrossbowBolt => "Crossbow Bolt",
            ChestTrapType.Alarm => "Alarm",
            ChestTrapType.MageBlaster => "Mage Blaster",
            ChestTrapType.PriestBlaster => "Priest Blaster",
            _ => "No trap"
        };
    }

    private static void DistributeCoin(List<Character> survivors, int totalAmount, Action<Character, int> add)
    {
        if (totalAmount <= 0 || survivors.Count == 0)
            return;

        int each = totalAmount / survivors.Count;
        int remainder = totalAmount % survivors.Count;

        for (int i = 0; i < survivors.Count; i++)
        {
            add(survivors[i], each + (i < remainder ? 1 : 0));
        }
    }
}
