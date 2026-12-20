using System.Drawing;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Adnd.Core.Config;
using Adnd.Core.Diagnostics;
using Adnd.Core.Items;
using Adnd.Core.Wizardry;
using Adnd.Core.Characters.Progression;
using Adnd.Core.Spells;
using Adnd.Core.Spells.Casting;
using Adnd.Core.Spells.Casting.Handlers;
using Adnd.Data.Characters;
using Adnd.Data.Items;
using Adnd.Data.Party;
using Adnd.Data.Spells;
using Adnd.Game.Viewer;

namespace Adnd.Game;

public sealed class CampCharacterInspectForm : Form
{
    private readonly string _characterName;
    private readonly List<string> _partyMembers;
    private readonly CharacterRepository _characterRepository = new("Data/Characters");
    private readonly PartyRepository _partyRepository = new("Data/Party");
    private readonly SpellRepository _spellRepository = new("Data/Spells");
    private readonly ItemRepository _itemRepository = new("Data/Items");
    private readonly SpellCastingService _spellCastingService;

    private TextBox _detailsBox;
    private FlowLayoutPanel _buttonsPanel;
    private Label _oldStyleFooterLabel;
    private Button _showLooksButton;
    private CharacterPreviewPanel? _preview;
    private Button _layOnHandsButton;
    private Button _monkBodyHealButton;

    /// <summary>
    /// Where this screen puts its questions so the tabletop can answer them. Null when nobody is watching the
    /// table, in which case everything here behaves exactly as it did: keyboard and mouse only.
    /// </summary>
    private readonly Action<ViewerPrompt?>? _publish;

    /// <summary>Live while this screen is open, so the table's clicks reach these buttons.</summary>
    private ViewerControlPump? _tableMenu;

    public bool ReturnToTownRequested { get; private set; }

    /// <summary>Describes where the party is (level, position, facing); set by the maze so DUMAPIC items can report it.</summary>
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public Func<string>? LocationInfoProvider { get; init; }

    // Teleports the party by (north, east, levels down); set only while in the maze.
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public Func<int, int, int, (bool Teleported, string Message)>? MalorTeleport { get; init; }

    /// <summary>Formats a dungeon square the way the maze shows positions (the axes swap with thin walls).</summary>
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public Func<int, int, string>? CellTextProvider { get; init; }

    private const int MaxMalorLevels = 16;

    /// <summary>Opens the equip chooser straight away (camp's E)QUIP).</summary>
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public bool StartWithEquip { get; init; }

    /// <summary>Walk through every equipment slot of this character, then close (the camp's "equip all").</summary>
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public bool StartEquipSlots { get; init; }

    /// <summary>True when the player pressed Esc during the slot walk, meaning the rest of the party is skipped too.</summary>
    public bool EquipSlotsAborted { get; private set; }
    public CampCharacterInspectForm(string characterName, List<string> partyMembers,
                                    Action<ViewerPrompt?>? publish = null)
    {
        _characterName = characterName;
        _partyMembers = partyMembers;
        _publish = publish;

        _spellCastingService = BuildSpellCastingService(_spellRepository);
        InitUi(characterName);
    }

    /// <summary>The spell casting service with every effect handler; shared with Eldoria's character dialog.</summary>
    internal static SpellCastingService BuildSpellCastingService(SpellRepository repo)
    {
        var resolver = new SpellResolver(new ISpellEffectHandler[]
        {
            new CureLightWoundsHandler(),
            new ProtectionFromEvilHandler(),
            new BarkskinHandler(),
            new CureSeriousWoundsHandler(),
            new CureCriticalWoundsHandler(),
            new RemoveParalysisHandler(),
            new HealHandler(),
            new StoneToFleshHandler(),
            new NeutralizePoisonHandler(),
            new CureDiseaseHandler(),
            new RemoveCurseHandler(),
            new RaiseDeadHandler(),
            new ResurrectionHandler(),
            new RestorationHandler(),
            new SpiritualHammerHandler(),
            new GlyphOfWardingHandler(),
            new FlameStrikeHandler(),
            new InsectPlagueHandler(),
            new SummonInsectsHandler(),
            new SnareHandler(),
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
            new BladeBarrierHandler(),
            new MagicMissileHandler(),
            new ChromaticOrbHandler(),
            new ShockingGraspHandler(),
            new MelfsAcidArrowHandler(),
            new WebHandler(),
            new HoldPersonHandler(),
            new HoldMonsterHandler(),
            new BlessHandler(),
            new SleepHandler(),
            new WizardrySpellHandler(),
            new StrengthHandler(),
            new HasteHandler(),
            new SlowHandler(),
            new MirrorImageHandler(),
            new BlinkHandler(),
            new WallOfStoneHandler(),
            new DispelMagicHandler(),
            new AnimalFriendshipHandler(),
            new TimeStopHandler(),
            new InvisibilityHandler(),
            new ShieldSpellHandler(),
            new FireballHandler(),
            new IceStormHandler(),
            new LightningBoltHandler(),
            new WallOfFireHandler(),
            new WallOfThornsHandler(),
            new FeeblemindHandler(),
            new CloudkillHandler(),
            new DisintegrateHandler(),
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
            new ReturnToTownHandler(),
            new FearHandler(),
            new TelekinesisHandler(),
            new ParalyzationHandler(),
            new PhantasmalForceHandler()
        });
        return new SpellCastingService(resolver, repo.LoadAll());
    }

    private void InitUi(string characterName)
    {

        Text = $"Inspect - {characterName}";
        StartPosition = FormStartPosition.CenterParent;
        ClientSize = new Size(1020, 700);
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        MinimizeBox = false;

        _detailsBox = new TextBox
        {
            Left = 12,
            Top = 12,
            Width = 996,
            Height = 560,
            Multiline = true,
            ReadOnly = true,
            ScrollBars = ScrollBars.Vertical,
            Font = new Font("Consolas", 10f),
            BackColor = Color.Black,
            // ForeColor = Color.White
            ForeColor = GameRulesProvider.Current.DefaultColor
        };

        _buttonsPanel = new FlowLayoutPanel
        {
            Left = 12,
            Top = 584,
            Width = 996,
            Height = 100,
            FlowDirection = FlowDirection.LeftToRight,
            WrapContents = true
        };

        _buttonsPanel.Controls.Add(MakeButton("R)ead", (_, _) => MemorizeSpellAction()));
        _buttonsPanel.Controls.Add(MakeButton("E)quip", (_, _) => EquipAction()));
        _buttonsPanel.Controls.Add(MakeButton("T)rade", (_, _) => TradeAction()));
        _buttonsPanel.Controls.Add(MakeButton("D)rop", (_, _) => DropAction()));
        _buttonsPanel.Controls.Add(MakeButton("P)ool Gold", (_, _) => PoolGoldAction()));
        _buttonsPanel.Controls.Add(MakeButton("I)dentify", (_, _) => IdentifyAction()));
        _buttonsPanel.Controls.Add(MakeButton("S)pell", (_, _) => CastSpellAction()));
        _buttonsPanel.Controls.Add(MakeButton("U)se Item", (_, _) => UseItemAction()));
        _buttonsPanel.Controls.Add(MakeButton("C)haracter Sheet", (_, _) => ShowCharacterSheetAction()));
        _showLooksButton = MakeButton("K) Show Looks", (_, _) => ShowLooksAction());
        _buttonsPanel.Controls.Add(_showLooksButton);

        _layOnHandsButton = MakeButton("L)ay on Hands", (_, _) => LayOnHandsAction());
        _buttonsPanel.Controls.Add(_layOnHandsButton);
        _monkBodyHealButton = MakeButton("H)eal Body", (_, _) => MonkBodyHealAction());
        _buttonsPanel.Controls.Add(_monkBodyHealButton);
        _buttonsPanel.Controls.Add(MakeButton("N)Unequip", (_, _) => UnequipAction()));
        _buttonsPanel.Controls.Add(MakeButton("L↵eave", (_, _) => Close()));

        _oldStyleFooterLabel = new Label
        {
            Left = 12,
            Top = 600,
            Width = 996,
            Height = 84,
            BackColor = Color.Black,
            ForeColor = GameRulesProvider.Current.DefaultColor,
            BorderStyle = BorderStyle.FixedSingle,
            Font = new Font("Consolas", 20f, FontStyle.Bold),
            Text = "R)EAD  T)RADE  P)OOL GOLD  S)PELL  N)UNEQUIP  L↵EAVE\nE)QUIP  D)ROP  I)DENTIFY  U)SE ITEM  C)HARACTER SHEET  K)LOOKS",
            TextAlign = ContentAlignment.MiddleLeft,
            Visible = false
        };

        Controls.Add(_detailsBox);
        Controls.Add(_buttonsPanel);
        Controls.Add(_oldStyleFooterLabel);

        // Old style: the footer's words answer to a click as their keys do.
        _oldStyleFooterLabel.MouseClick += (_, e) =>
        {
            if (e.Button != MouseButtons.Left)
                return;

            var lines = _oldStyleFooterLabel.Text.Split('\n');
            var font = _oldStyleFooterLabel.Font;
            var lineHeight = font.Height;
            var charWidth = TextRenderer.MeasureText("MM", font, Size.Empty, TextFormatFlags.NoPadding).Width / 2f;
            var top = (_oldStyleFooterLabel.ClientSize.Height - (lines.Length * lineHeight)) / 2;
            var row = (e.Y - top) / lineHeight;
            if (row < 0 || row >= lines.Length || charWidth <= 0)
                return;

            var column = (int)(e.X / charWidth);
            var markers = System.Text.RegularExpressions.Regex.Matches(lines[row], @"[A-Z][)↵]");
            for (var i = 0; i < markers.Count; i++)
            {
                var end = i + 1 < markers.Count ? markers[i + 1].Index : lines[row].TrimEnd().Length;
                if (column < markers[i].Index || column >= end)
                    continue;

                var key = markers[i].Value[1] == '↵' ? Keys.Escape : (Keys)markers[i].Value[0];
                CampCharacterInspectForm_KeyDown(this, new KeyEventArgs(key));
                return;
            }
        };

        ApplyUiStyleMode();
        RefreshView();

        KeyPreview = true;
        KeyDown += CampCharacterInspectForm_KeyDown;

        // The whole camp screen was unreachable from the table: you could not open it, and once open you could
        // not press any of these buttons. The pump starts on Shown so it is the newest one -- the maze is
        // underneath -- and every action republishes the menu afterwards, because whatever the action asked
        // will have replaced the question on the table with its own.
        Shown += (_, _) =>
        {
            StartTableMenu();
            if (StartWithEquip)
                BeginInvoke(new Action(EquipAction));
            if (StartEquipSlots)
            {
                BeginInvoke(new Action(() =>
                {
                    EquipAllSlots();
                    Close();
                }));
            }
        };
        FormClosed += (_, _) => _tableMenu?.Dispose();
    }

    /// <summary>What the table may press here. Read and Identify are left out: they are not implemented.</summary>
    private List<(string Id, string Label)> MenuActions()
    {
        var actions = new List<(string Id, string Label)>
        {
            ("read", "Read (memorize)"),
            ("equip", "Equip an item"),
            ("trade", "Trade"),
            ("drop", "Drop an item"),
            ("pool", "Pool gold"),
            ("identify", "Identify"),
            ("spell", "Spell"),
            ("useItem", "Use item"),
            ("characterSheet", "Character Sheet"),
            ("looks", "Show looks"),

        };

        var c = GetCharacter();
        if (c?.Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
            actions.RemoveAll(a => a.Id is "characterSheet" or "looks");
        if (c?.IsPaladin() == true)
            actions.Add(("layOnHands", c.LayOnHandsUsedToday ? "Lay on Hands (used today)" : "Lay on Hands"));
        if (c?.IsMonk() == true && c.GetMonkLevel() >= 7)
            actions.Add(("monkBodyHeal", c.MonkBodyHealUsedToday ? "Body Heal (used today)" : "Body Heal"));

        actions.Add(("unequip", "N) Unequip an item"));
        actions.Add(("leave", "Leave"));
        return actions;
    }

    private void StartTableMenu()
    {
        if (_publish is null)
            return;

        PublishMenu();
        _tableMenu = ViewerControlPump.Start(this, NoKeys, _ => { }, command =>
        {
            switch (command)
            {
                case "read": MemorizeSpellAction(); break;
                case "equip": EquipAction(); break;
                case "unequip": UnequipAction(); break;
                case "trade": TradeAction(); break;
                case "drop": DropAction(); break;
                case "pool": PoolGoldAction(); break;
                case "identify": IdentifyAction(); break;
                case "spell": CastSpellAction(); break;
                case "useItem": UseItemAction(); break;
                case "characterSheet": ShowCharacterSheetAction(); break;
                case "looks": ShowLooksAction(); break;
                case "layOnHands": LayOnHandsAction(); break;
                case "monkBodyHeal": MonkBodyHealAction(); break;
                case "leave": Close(); return;
                default: return;
            }

            RefreshView();
            PublishMenu();
        });
    }

    /// <summary>Puts this screen's own menu back on the table.</summary>
    private void PublishMenu()
    {
        if (_publish is null)
            return;

        var actions = MenuActions();
        var options = new List<ViewerPromptOption>(actions.Count);
        foreach (var (id, label) in actions)
            options.Add(new ViewerPromptOption(id, label));

        _publish(new ViewerPrompt("choice", $"Camp -- {_characterName}", ViewerIds.Character(_characterName), options));
    }

    private void CampCharacterInspectForm_KeyDown(object? sender, KeyEventArgs e)
    {
        if (!GameRulesProvider.Current.UIOldStyle)
            return;

        switch (e.KeyCode)
        {
            case Keys.R:
                MemorizeSpellAction();
                break;
            case Keys.T:
                TradeAction();
                break;
            case Keys.P:
                PoolGoldAction();
                break;
            case Keys.S:
                CastSpellAction();
                break;
            case Keys.E:
                EquipAction();
                break;
            case Keys.N:
                UnequipAction();
                break;
            case Keys.D:
                DropAction();
                break;
            case Keys.I:
                IdentifyAction();
                break;
            case Keys.C:
                ShowCharacterSheetAction();
                break;
            case Keys.K:
                ShowLooksAction();
                break;
            case Keys.U:
                UseItemAction();
                break;
            case Keys.L:
                if (GetCharacter()?.IsPaladin() == true)
                {
                    LayOnHandsAction();
                    break;
                }
                Close();
                return;
            case Keys.Enter:
            case Keys.Escape:
                Close();
                return;
            default:
                return;
        }

        RefreshView();
        PublishMenu();
    }

    private void ApplyUiStyleMode()
    {
        var useOldStyle = GameRulesProvider.Current.UIOldStyle;

        _buttonsPanel.Visible = !useOldStyle;
        _oldStyleFooterLabel.Visible = useOldStyle;

        _detailsBox.BorderStyle = useOldStyle ? BorderStyle.FixedSingle : BorderStyle.Fixed3D;
        _detailsBox.Font = useOldStyle
            ? new Font("Consolas", 18f, FontStyle.Bold)
            : new Font("Consolas", 10f, FontStyle.Regular);
        _detailsBox.Height = useOldStyle ? 576 : 560;

        if (useOldStyle)
        {
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            Padding = new Padding(4);
            BackColor = Color.Black;

            var frame = new OldStyleFramePanel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.Black,
                Padding = new Padding(12)
            };
            var title = new Label
            {
                Dock = DockStyle.Top,
                Height = 46,
                Text = Text.ToUpperInvariant(),
                TextAlign = ContentAlignment.MiddleCenter,
                ForeColor = GameRulesProvider.Current.DefaultColor,
                Font = new Font("Consolas", 22f, FontStyle.Bold)
            };
            _detailsBox.Dock = DockStyle.Fill;
            _oldStyleFooterLabel.Dock = DockStyle.Bottom;
            _oldStyleFooterLabel.Font = _detailsBox.Font;
            frame.Controls.Add(_detailsBox);
            frame.Controls.Add(_oldStyleFooterLabel);
            frame.Controls.Add(title);
            Controls.Add(frame);
            frame.BringToFront();
        }
        else
        {
            // Modern layout: resizable window, details fill the space, buttons sit in a padded bar at the bottom.
            FormBorderStyle = FormBorderStyle.Sizable;
            MaximizeBox = true;
            MinimumSize = new Size(760, 480);
            Padding = new Padding(12);

            _detailsBox.Font = new Font("Consolas", 11f, FontStyle.Regular);
            _detailsBox.Dock = DockStyle.Fill;
            _detailsBox.BorderStyle = BorderStyle.None;
            _detailsBox.BackColor = ModernUi.PanelColor;
            _detailsBox.ForeColor = Color.FromArgb(236, 224, 190);

            // AD&D look: dark card with gold trim, a gold title banner and flat gold-edged buttons.
            BackColor = ModernUi.Background;
            ForeColor = ModernUi.Text;
            var banner = new Label
            {
                Dock = DockStyle.Top,
                Height = 44,
                Text = _characterName,
                TextAlign = ContentAlignment.MiddleCenter,
                ForeColor = ModernUi.Accent,
                BackColor = ModernUi.Background,
                Font = new Font("Georgia", 18f, FontStyle.Bold)
            };
            var trim = new Panel { Dock = DockStyle.Fill, Padding = new Padding(2), BackColor = ModernUi.Accent };
            _detailsBox.Parent = null;
            trim.Controls.Add(_detailsBox);

            _buttonsPanel.BackColor = ModernUi.Background;
            foreach (Button b in _buttonsPanel.Controls)
            {
                b.FlatStyle = FlatStyle.Flat;
                b.FlatAppearance.BorderColor = ModernUi.Accent;
                b.FlatAppearance.BorderSize = 1;
                b.FlatAppearance.MouseOverBackColor = Color.FromArgb(78, 66, 40);
                b.UseVisualStyleBackColor = false;
                b.BackColor = ModernUi.Row;
                b.ForeColor = Color.FromArgb(245, 226, 170);
                b.Font = new Font("Georgia", 10f, FontStyle.Bold);
                b.Cursor = Cursors.Hand;
            }
            Controls.Add(trim);
            Controls.Add(banner);

            // Picture of the character; RefreshView redraws it whenever equipment changes.
            if (GetCharacter() is { } who && who.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
            {
                _preview = new CharacterPreviewPanel { Dock = DockStyle.Left, Width = 320 };
                Controls.Add(_preview);
                ClientSize = new Size(1280, 760);
            }

            _buttonsPanel.Dock = DockStyle.Bottom;
            _buttonsPanel.AutoSize = true;
            _buttonsPanel.AutoSizeMode = AutoSizeMode.GrowAndShrink;
            _buttonsPanel.Padding = new Padding(0, 8, 0, 0);
            foreach (Button b in _buttonsPanel.Controls)
            {
                b.AutoSize = true;
                b.AutoSizeMode = AutoSizeMode.GrowAndShrink;
                b.MinimumSize = new Size(96, 34);
                b.Padding = new Padding(6, 0, 6, 0);
                b.Margin = new Padding(0, 0, 8, 8);
            }

            banner.BringToFront();
            _preview?.BringToFront();
            trim.BringToFront();
        }
    }

    /// <summary>Says something on both surfaces, then puts this screen's menu back up.</summary>
    private void SayOnBoth(string title, string text)
    {
        ViewerMessage.Say(this, title, text, _publish);
        PublishMenu();
    }

    /// <summary>A pump needs a key map; this screen answers through commands only.</summary>
    private static readonly IReadOnlyDictionary<string, Keys> NoKeys = new Dictionary<string, Keys>();

    private Button MakeButton(string text, EventHandler onClick)
    {
        var button = new Button { Text = text, Width = 92, Height = 32 };
        button.Click += onClick;
        return button;
    }

    private Character? GetCharacter() => _characterRepository.GetAll().FirstOrDefault(c => string.Equals(c.Name, _characterName, StringComparison.OrdinalIgnoreCase));

    private static bool IsArcaneReader(Character c)
    {
        return c.Spellcasting.Any(s => s.SpellClass is SpellClass.MagicUser or SpellClass.Illusionist)
               || c.Classes.Any(cls => cls is CharacterClass.MagicUser or CharacterClass.Illusionist);
    }

    private static bool IsDivineReader(Character c)
    {
        return c.Spellcasting.Any(s => s.SpellClass is SpellClass.Cleric or SpellClass.Druid)
               || c.Classes.Any(cls => cls is CharacterClass.Cleric or CharacterClass.Druid);
    }

    private static bool IsThiefReader(Character c)
    {
        return c.Classes.Any(cls => cls == CharacterClass.Thief)
               || c.Class == CharacterClass.Thief
               || (c.Classes.Contains(CharacterClass.Bard) && c.GetClassLevel(CharacterClass.Thief) > 0);
    }

    private static bool TryThiefReadMagic(Character c, out double chancePercent, out int roll)
    {
        var thiefLevel = Math.Max(1, c.GetClassLevel(CharacterClass.Thief));
        chancePercent = Math.Clamp(AbilitiesTables.ThiefReadLanguages(thiefLevel, c.Race, c.Abilities.Dexterity), 0d, 100d);
        roll = Random.Shared.Next(1, 101);
        return roll <= chancePercent;
    }

    private static bool CanDetermineScrollContents(Character c, out string? attemptMessage)
    {
        attemptMessage = null;

        // Core-rules approximation: standard spell readers can decode automatically.
        if (IsArcaneReader(c) || IsDivineReader(c))
            return true;

        // Thief special handling: roll against thief read-magic/read-languages skill when trying.
        if (IsThiefReader(c))
        {
            var success = TryThiefReadMagic(c, out var chancePercent, out var roll);
            attemptMessage = success
                ? $"{c.Name} tries thief Read Magic {chancePercent:0.#}% and succeeds (roll {roll})."
                : $"{c.Name} tries thief Read Magic {chancePercent:0.#}% and fails (roll {roll}).";
            RuleApplicationInfo.PublishLinked("PHB", "28TheifSpeicilaAbilitesChance", attemptMessage);
            return success;
        }

        attemptMessage = "The scroll's magical cipher is unreadable. Read Magic or Comprehend Languages is required to determine contents.";
        return false;
    }

    private static int RollScrollUnreadFadeChancePercent()
    {
        // Core rule: 5% to 30%, or d6 choice. We use 5% steps from a d6.
        var d6 = Random.Shared.Next(1, 7);
        return d6 * 5;
    }

    internal static void ApplyUnreadScrollFadeForCharacter(Character c, List<string> messages, CharacterRepository repository)
    {
        if (c.Inventory.Count == 0)
            return;

        var removed = new List<string>();
        var changed = false;
        for (var i = c.Inventory.Count - 1; i >= 0; i--)
        {
            var item = c.Inventory[i];
            if (item.Type != ItemType.Scroll)
                continue;

            if (item.ScrollContentsKnown)
                continue;

            if (!item.ScrollUnreadFadeChecked)
            {
                item.ScrollUnreadFadeChancePercent = RollScrollUnreadFadeChancePercent();
                item.ScrollUnreadFadeChecked = true;
                changed = true;
            }

            var chance = Math.Clamp(item.ScrollUnreadFadeChancePercent, 0, 100);
            var roll = Random.Shared.Next(1, 101);
            if (roll <= chance)
            {
                removed.Add($"{item.Name} fades unread (roll {roll} <= {chance}%).");
                c.Inventory.RemoveAt(i);
                changed = true;
            }
        }

        if (changed)
            repository.Save(c);

        if (removed.Count > 0)
        {
            messages.AddRange(removed);
        }
    }

    private List<Character> GetPartyCharacters()
    {
        var roster = _characterRepository.GetAll().ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);
        return _partyMembers.Where(roster.ContainsKey).Select(name => roster[name]).ToList();
    }

    private void RefreshView()
    {
        var c = GetCharacter();
        if (c == null)
        {
            _detailsBox.Text = "Character no longer exists.";
            _layOnHandsButton.Visible = false;
            _monkBodyHealButton.Visible = false;
            return;
        }

        c.RefreshRingProtectionEffects();
        c.RefreshRingWizardryEffects();

        _layOnHandsButton.Visible = c.IsPaladin();
        _layOnHandsButton.Text = c.LayOnHandsUsedToday ? "L)ay Hands (used)" : "L)ay on Hands";
        _monkBodyHealButton.Visible = c.IsMonk() && c.GetMonkLevel() >= 7;
        _monkBodyHealButton.Text = c.MonkBodyHealUsedToday ? "H)eal Body (used)" : "H)eal Body";
        var adnd = c.Ruleset != Adnd.Core.Config.Ruleset.Wizardry;
        var looks = adnd ? " K)LOOKS" : string.Empty;
        _oldStyleFooterLabel.Text = c.IsPaladin()
            ? "R)EAD  T)RADE  P)OOL GOLD  S)PELL  N)UNEQUIP  L↵EAVE\nE)QUIP D)ROP I)DENTIFY U)SE C)HARACTER L)AY ON HANDS" + looks
            : c.IsMonk() && c.GetMonkLevel() >= 7
                ? "R)EAD  T)RADE  P)OOL GOLD  S)PELL  N)UNEQUIP  L↵EAVE\nE)QUIP D)ROP I)DENTIFY U)SE C)HARACTER H)EAL BODY" + looks
                : "R)EAD  T)RADE  P)OOL GOLD  S)PELL  N)UNEQUIP  L↵EAVE\nE)QUIP  D)ROP   I)DENTIFY  U)SE ITEM  C)HARACTER SHEET" + (adnd ? "  K)LOOKS" : string.Empty);
        _showLooksButton.Visible = adnd;

        if (GameRulesProvider.Current.UIOldStyle)
        {
            _detailsBox.Text = BuildOldStyleInspectView(c);
            return;
        }

        // AD&D: the old-style stat block on top, then what is worn and carried.
        var adndStyle = c.Ruleset != Adnd.Core.Config.Ruleset.Wizardry;
        var lines = new List<string>
        {
            adndStyle ? BuildOldStyleInspectView(c) : c.ToString(),
            string.Empty,
            "=== EQUIPPED ITEMS ==="
        };

        var dualClassSummary = adndStyle ? string.Empty : FormatDualClassSummary(c);
        if (!string.IsNullOrWhiteSpace(dualClassSummary))
        {
            lines.Insert(1, dualClassSummary);
            lines.Insert(2, string.Empty);
        }

        foreach (var kv in c.Equipment.Where(e => Adnd.Core.Characters.EquipmentManager.IsSlotAvailable(e.Key)))
            lines.Add(kv.Value == null ? $" - {kv.Key}: (empty)" : $" - {kv.Key}: {kv.Value.DisplayName}");

        lines.Add(string.Empty);
        lines.Add("=== INVENTORY ===");
        if (c.Inventory.Count == 0)
            lines.Add(" (empty)");
        else
            for (int i = 0; i < c.Inventory.Count; i++)
                lines.Add($"{i + 1}. {c.Inventory[i].DisplayName}");

        if (c?.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
            lines.Add($"Carry Weight: {c!.CurrentCarryWeight}/{c.MaxCarryWeight}");

        lines.Add(string.Empty);
        lines.Add("=== SPELLCASTING ===");

        if (c.Spellcasting == null || c.Spellcasting.Count == 0)
        {
            lines.Add(" (no spellcastings)");
        }
        else
        {
            foreach (var state in c.Spellcasting)
            {
                SyncAutoKnownSpells(c, state);
                var all = _spellRepository.LoadByClass(state.SpellClass);
                var known = all.Where(s => state.KnownSpellIds.Contains(s.Id)).ToList();
                lines.Add($" - {(c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? WizardryRules.SpellSchoolName(state.SpellClass, true) : state.SpellClass.ToString())}: known {known.Count}, prepared {state.PreparedSpells.Sum(ps => ps.Count)}");

                for (int lvl = 0; lvl < state.SlotsPerDay.Count; lvl++)
                {
                    var max = state.SlotsPerDay[lvl];
                    if (max <= 0)
                        continue;
                    var used = lvl < state.SlotsUsed.Count ? state.SlotsUsed[lvl] : 0;
                    lines.Add($"   L{lvl + 1} slots: {Math.Max(0, max - used)}/{max}");
                }

                if (known.Count > 0)
                    lines.Add("   Known: " + string.Join(", ", known.Select(s => $"L{s.Level} {s.Name}")));
            }
        }

        lines.Add(string.Empty);
        lines.Add($"XP to next level: {GetXpToNextLevelDisplay(c)}");

        _detailsBox.Text = string.Join(Environment.NewLine, lines);
        _preview?.Update(c);
    }

    private void LayOnHandsAction()
    {
        var paladin = GetCharacter();
        if (paladin == null)
            return;

        if (paladin.HasStatus(CharacterStatus.Paralyzed))
        {
            SayOnBoth("Lay on Hands", $"{paladin.Name} is paralyzed and cannot use Lay on Hands.");
            return;
        }

        if (!paladin.IsPaladin())
        {
            SayOnBoth("Lay on Hands", $"{paladin.Name} is not a paladin.");
            return;
        }

        if (paladin.LayOnHandsUsedToday)
        {
            SayOnBoth("Lay on Hands", $"{paladin.Name} has already used Lay on Hands today.");
            return;
        }

        var targets = GetPartyCharacters()
            .Where(t => !t.HasStatus(CharacterStatus.Dead)
                        && !t.HasStatus(CharacterStatus.Ashes)
                        && !t.HasStatus(CharacterStatus.Lost))
            .ToList();

        if (targets.Count == 0)
        {
            SayOnBoth("Lay on Hands", "No valid target for Lay on Hands.");
            return;
        }

        var targetIdx = PromptChoice("Lay on Hands Target", targets.Select(t => $"{t.Name} ({t.CurrentHitPoints}/{t.MaxHitPoints} HP)").ToList());
        if (!targetIdx.HasValue)
            return;

        var target = targets[targetIdx.Value];
        if (target.HasStatus(CharacterStatus.Petrified))
        {
            SayOnBoth("Lay on Hands", $"{target.Name} is petrified and cannot be healed this way.");
            return;
        }

        var healAmount = Math.Max(0, paladin.GetPaladinLevel()) * 2;
        var before = target.CurrentHitPoints;
        target.CurrentHitPoints = Math.Min(target.MaxHitPoints, target.CurrentHitPoints + healAmount);
        var healed = target.CurrentHitPoints - before;

        paladin.LayOnHandsUsedToday = true;

        _characterRepository.Save(target);
        if (!string.Equals(target.Name, paladin.Name, StringComparison.OrdinalIgnoreCase))
            _characterRepository.Save(paladin);

        RefreshView();
        var layText = healed > 0
            ? $"{paladin.Name} heals {target.Name} for {healed} HP."
            : $"{target.Name} is already at full health.";
        RuleApplicationInfo.Publish($"Lay on Hands: {layText}");
        SayOnBoth("Lay on Hands", layText);
    }

    private void MonkBodyHealAction()
    {
        var monk = GetCharacter();
        if (monk == null)
            return;

        if (monk.HasStatus(CharacterStatus.Paralyzed))
        {
            SayOnBoth("Body Heal", $"{monk.Name} is paralyzed and cannot use Body Heal.");
            return;
        }

        if (!monk.IsMonk() || monk.GetMonkLevel() < 7)
        {
            SayOnBoth("Body Heal", $"{monk.Name} cannot use Body Heal yet.");
            return;
        }

        if (monk.MonkBodyHealUsedToday)
        {
            SayOnBoth("Body Heal", $"{monk.Name} has already used Body Heal today.");
            return;
        }

        if (monk.HasStatus(CharacterStatus.Dead) || monk.HasStatus(CharacterStatus.Ashes) || monk.HasStatus(CharacterStatus.Lost))
        {
            SayOnBoth("Body Heal", $"{monk.Name} cannot use Body Heal right now.");
            return;
        }

        if (monk.HasStatus(CharacterStatus.Petrified))
        {
            SayOnBoth("Body Heal", $"{monk.Name} is petrified and cannot use Body Heal.");
            return;
        }

        var healAmount = monk.RollMonkBodyHealAmount();
        var before = monk.CurrentHitPoints;
        monk.CurrentHitPoints = Math.Min(monk.MaxHitPoints, monk.CurrentHitPoints + healAmount);
        var healed = monk.CurrentHitPoints - before;

        monk.MonkBodyHealUsedToday = true;
        _characterRepository.Save(monk);

        RefreshView();
        var bodyText = healed > 0
            ? $"{monk.Name} heals for {healed} HP."
            : $"{monk.Name} is already at full health.";
        RuleApplicationInfo.Publish($"Body Heal: {bodyText}");
        SayOnBoth("Body Heal", bodyText);
    }

    private static string BuildOldStyleInspectView(Character c)
    {
        var classText = c.GetClassesDisplayText("/").ToUpperInvariant();
        var raceText = c.RaceDisplayName.ToUpperInvariant();
        var alignmentText = c.AlignmentAbbreviation;
        var statusText = c.Status == CharacterStatus.None ? "OK" : c.Status.ToString().ToUpperInvariant();
        var levelText = c.Classes.Count > 1
            ? string.Join("/", c.Classes.Select(c.GetClassLevel))
            : c.Level.ToString();

        var sb = new System.Text.StringBuilder();
        var ageText = c.FormatAge();
        static string RowWithRightColumn(string left, string middle, string rightLabel, string rightValue)
            => $"{left,-20}{middle,-26}{rightLabel,-5}{rightValue,4}";

        var xpToNextLevelText = GetXpToNextLevelDisplay(c);

        sb.AppendLine($"{c.Name.ToUpperInvariant(),-8} L {levelText,-3} {classText,-14} {raceText} {alignmentText}");
        sb.AppendLine();

        var wiz = c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry;
        var strDisplay = c.Abilities.Strength == 18 && c.ExceptionalStrengthPercentile.HasValue
            ? $"18/{c.ExceptionalStrengthPercentile?.ToString() ?? "00"}"
            : c.Abilities.Strength.ToString();
        sb.AppendLine(RowWithRightColumn(
            $"STRENGTH     {strDisplay,2}",
            $"GOLD      {c.GoldPieces,6}",
            "LEVEL",
            levelText));
        sb.AppendLine(RowWithRightColumn(
            $"{(wiz ? "IQ          " : "INTELLIGENCE")} {c.Abilities.Intelligence,2}",
            $"XP        {c.Experience,6}",
            "AGE",
            ageText));
        sb.AppendLine($"{(wiz ? "PIETY       " : "WISDOM      ")} {c.Abilities.Wisdom,2}");
        sb.AppendLine(RowWithRightColumn(
            $"{(wiz ? "AGILITY     " : "DEXTERITY   ")} {c.Abilities.Dexterity,2}",
            $"H.P.   {c.CurrentHitPoints,3}/{c.MaxHitPoints,-3}",
            "A.C.",
            c.ArmorClass.ToString()));
        sb.AppendLine($"{(wiz ? "VITALITY    " : "CONSTITUTION")} {c.Abilities.Constitution,2}");
        sb.AppendLine($"{(wiz ? "LUCK        " : "CHARISMA    ")} {c.Abilities.Charisma,2}    STATUS {statusText}");
        if (!wiz)
        {
            sb.AppendLine($"CARRY WT     {c.CurrentCarryWeight,3}/{c.MaxCarryWeight,-3}");
            sb.AppendLine($"WEAP PROF    {c.GetWeaponProficienciesDisplay().ToUpperInvariant()}");
        }
        var dualClassSummary = FormatDualClassSummary(c);
        if (!string.IsNullOrWhiteSpace(dualClassSummary))
            sb.AppendLine($"DUAL CLASS   {dualClassSummary.ToUpperInvariant()}");
        sb.AppendLine();

        if (c.Spellcasting != null && c.Spellcasting.Count > 0)
        {
            foreach (var state in c.Spellcasting)
            {
                var slots = new List<string>();
                for (int i = 0; i < state.SlotsPerDay.Count && (!wiz || i < 7); i++)
                {
                    var max = state.SlotsPerDay[i];
                    var used = i < state.SlotsUsed.Count ? state.SlotsUsed[i] : 0;
                    slots.Add(Math.Max(0, max - used).ToString());
                }
                var schoolName = wiz ? WizardryRules.SpellSchoolName(state.SpellClass, true) : state.SpellClass.ToDisplayString();
                sb.AppendLine($"{schoolName.ToUpperInvariant(),-12} {string.Join("/", slots)}");
            }
        }

        if (wiz)
        {
            // Equipped items come first (marked *), items the class cannot use carry a #, unidentified ones a ?, two to a row.
            var entries = c.Equipment.Values.Where(i => i != null).Select(i => (Item: i!, Equipped: true))
                .Concat(c.Inventory.Select(i => (Item: i, Equipped: false)))
                .Select((e, n) => $"{n + 1}){(e.Equipped ? "*" : !EquipmentManager.MeetsClassRequirement(c, e.Item) ? "#" : e.Item.IsIdentified ? " " : "?")}{e.Item.DisplayName.ToUpperInvariant()}")
                .ToList();
            if (entries.Count > 0)
            {
                sb.AppendLine();
                for (var i = 0; i < entries.Count; i += 2)
                    sb.AppendLine(i + 1 < entries.Count ? $"{entries[i],-30}{entries[i + 1]}" : entries[i]);
            }
            sb.AppendLine();
        }

        sb.AppendLine($"NEXT LVL XP {xpToNextLevelText}");

        return sb.ToString().TrimEnd();
    }

    internal static string GetXpToNextLevelDisplay(Character c)
    {
        c.EnsureClassProgressions();

        if (c.Classes == null || c.Classes.Count == 0)
            return "N/A";

        if (c.Classes.Count == 1)
        {
            var cls = c.Classes[0];
            var currentClassXp = Math.Max(0, c.GetClassExperience(cls));
            var currentLevel = Math.Max(1, c.GetClassLevel(cls));
            var nextThreshold = ExperienceTable.GetThresholdForLevel(c, cls, currentLevel + 1);
            var needed = Math.Max(0, nextThreshold - currentClassXp);
            return needed.ToString();
        }

        var parts = new List<string>();
        foreach (var cls in c.Classes)
        {
            var currentClassXp = Math.Max(0, c.GetClassExperience(cls));
            var currentLevel = Math.Max(1, c.GetClassLevel(cls));
            var nextThreshold = ExperienceTable.GetThresholdForLevel(c, cls, currentLevel + 1);
            var needed = Math.Max(0, nextThreshold - currentClassXp);
            parts.Add($"{cls.ToDisplayString().ToUpperInvariant()}:{needed}");
        }

        return string.Join(" ", parts);
    }

    private static string FormatDualClassSummary(Character c)
    {
        if (!c.IsDualClassed || !c.DualClass.HasValue)
            return string.Empty;

        var current = c.DualClass.Value.ToDisplayString();
        var former = c.DualClassOriginalClass?.ToDisplayString() ?? "Unknown";
        var formerLevel = Math.Max(0, c.DualClassOriginalLevel);

        if (c.DualClassState == DualClassState.TrainingNewClass)
            return $"Dual-class: {current} (from {former} L{formerLevel}) - old-class abilities suppressed";

        if (c.DualClassState == DualClassState.SurpassedOriginal)
            return $"Dual-class: {current} (from {former} L{formerLevel})";

        return $"Dual-class: {current} (from {former} L{formerLevel}) - {c.DualClassState}";
    }

    private void EquipAction()
    {
        var first = true;
        var decided = new HashSet<EquipmentSlot>();
        while (EquipOnce(first, decided))
            first = false;
    }

    /// <summary>Equips one item chosen from the list; returns false when the dialog should close (Esc or nothing left to equip).</summary>
    private bool EquipOnce(bool first, HashSet<EquipmentSlot> decided)
    {
        var c = GetCharacter();
        if (c == null)
            return false;

        // A slot the player has just filled is settled: the item that was swapped out is not offered again.
        var equipable = c.Inventory
            .Where(it => it.Type == ItemType.Weapon || it.Type == ItemType.Shield || it.Slot.HasValue)
            .Where(it => EquipmentManager.MeetsClassRequirement(c, it))
            .Where(it => EquipmentManager.MeetsAlignmentRequirement(c, it))
            .Where(it => decided.Count == 0
                || Enum.GetValues<EquipmentSlot>().Any(s => FitsSlot(it, s) && !decided.Contains(s)))
            .ToList();

        if (equipable.Count == 0)
        {
            if (first)
                SayOnBoth("Equip", "No equipable items in inventory.");
            return false;
        }

        var idx = PromptChoice("Equip Item", equipable.Select(i => $"{i.DisplayName} [{GetDisplaySlot(i)}]").ToList());
        if (!idx.HasValue)
            return false;

        var item = equipable[idx.Value];

        EquipmentSlot? targetSlot = null;
        if (item.Type == ItemType.Weapon)
        {
            var isRangedWeapon = IsRangedWeaponForEquip(item);

            if (item.IsVersatileWeapon)
            {
                var grip = PromptChoice("Wield " + item.Name, new List<string> { "One hand (2d4)", "Two hands (2d4+1)" });
                if (!grip.HasValue)
                    return true;

                item.IsTwoHanded = grip.Value == 1;
            }

            if (isRangedWeapon)
            {
                targetSlot = EquipmentSlot.Range;
            }
            else if (item.IsTwoHanded || GameRulesProvider.Current.Rules == Ruleset.Wizardry)
            {
                targetSlot = EquipmentSlot.MainHand;
            }
            else
            {
                var slotChoice = PromptChoice("Equip Weapon To", new List<string> { "Main Hand", "Off Hand" });
                if (!slotChoice.HasValue)
                    return true;

                targetSlot = slotChoice.Value == 0 ? EquipmentSlot.MainHand : EquipmentSlot.OffHand;
            }
        }
        else if (item.Type == ItemType.Misc && item.Quantity > 0 && !string.IsNullOrWhiteSpace(item.AmmoType))
        {
            targetSlot = EquipmentSlot.Ammo;
        }
        else if (item.Type == ItemType.Shield)
        {
            targetSlot = EquipmentSlot.OffHand;
        }
        else if (item.Slot.HasValue)
        {
            targetSlot = item.Slot.Value;
        }

        if (!targetSlot.HasValue)
        {
            if (item.IsVersatileWeapon)
                item.IsTwoHanded = false;

            return true;
        }

        var originalSlot = item.Slot;
        item.Slot = targetSlot.Value;

        var ok = EquipmentManager.Equip(c, item);

        item.Slot = originalSlot;

        if (!ok && item.IsVersatileWeapon)
            item.IsTwoHanded = false;

        if (ok)
        {
            decided.Add(targetSlot.Value);
            c.RefreshRingProtectionEffects();
            c.RefreshRingWizardryEffects();
            _characterRepository.Save(c);
            RefreshView();
        }
        else
        {
            SayOnBoth("Equip", $"{c.Name} cannot equip {item.Name}.");
        }

        return true;
    }

    /// <summary>Goes through every slot of the character and lets the player pick what to wear there (0 keeps what is worn).</summary>
    private void EquipAllSlots()
    {
        var declined = new HashSet<Item>(ReferenceEqualityComparer.Instance);
        foreach (EquipmentSlot slot in Enum.GetValues(typeof(EquipmentSlot)))
        {
            var c = GetCharacter();
            if (c == null || !EquipmentManager.IsSlotAvailable(slot))
                continue;

            c.Equipment.TryGetValue(slot, out var worn);
            if (slot == EquipmentSlot.OffHand
                && c.Equipment.TryGetValue(EquipmentSlot.MainHand, out var main) && main?.IsTwoHanded == true)
                continue;

            var candidates = c.Inventory
                .Where(it => it.Type == ItemType.Weapon || it.Type == ItemType.Shield || it.Slot.HasValue || SlotFor(it) != null)
                .Where(it => EquipmentManager.MeetsClassRequirement(c, it) && EquipmentManager.MeetsAlignmentRequirement(c, it))
                .Where(it => FitsSlot(it, slot))
                .Where(it => !ReferenceEquals(it, worn))
                .Where(it => !declined.Contains(it))
                .ToList();
            if (candidates.Count == 0)
                continue;

            // The worn item is the first entry, so keeping it is just picking it from the list like any other.
            var options = new List<string> { worn == null ? "0) Keep: (empty)" : $"0) {worn.DisplayName} (equipped)" };
            options.AddRange(candidates.Select((it, i) => $"{i + 1}) {it.DisplayName}"));

            var idx = PromptChoice($"{c.Name} - {slot}", options, numberKeys: true, defaultIndex: worn == null ? 1 : 0);
            if (!idx.HasValue)
            {
                EquipSlotsAborted = true;
                return;
            }

            if (idx.Value == 0)
            {
                // Declined items are not offered again for a sibling slot (second ring, off hand).
                declined.UnionWith(candidates);
                continue;
            }

            var item = candidates[idx.Value - 1];
            if (item.IsVersatileWeapon)
                item.IsTwoHanded = slot == EquipmentSlot.MainHand
                    && PromptChoice("Wield " + item.Name, new List<string> { "One hand (2d4)", "Two hands (2d4+1)" }) == 1;

            var originalSlot = item.Slot;
            item.Slot = slot;
            var ok = EquipmentManager.Equip(c, item);
            item.Slot = originalSlot;

            if (!ok)
            {
                if (item.IsVersatileWeapon)
                    item.IsTwoHanded = false;
                SayOnBoth("Equip", $"{c.Name} cannot equip {item.Name} there.");
                continue;
            }

            c.RefreshRingProtectionEffects();
            c.RefreshRingWizardryEffects();
            _characterRepository.Save(c);
            RefreshView();
        }
    }

    private static EquipmentSlot? SlotFor(Item item) =>
        item.Type == ItemType.Misc && item.Quantity > 0 && !string.IsNullOrWhiteSpace(item.AmmoType) ? EquipmentSlot.Ammo : null;

    internal static bool FitsSlot(Item item, EquipmentSlot slot)
    {
        if (item.Type == ItemType.Weapon)
        {
            if (IsRangedWeaponForEquip(item))
                return slot == EquipmentSlot.Range;

            if (slot == EquipmentSlot.MainHand)
                return true;

            return slot == EquipmentSlot.OffHand
                && GameRulesProvider.Current.Rules != Ruleset.Wizardry
                && !item.IsTwoHanded;
        }

        if (item.Type == ItemType.Shield)
            return slot == EquipmentSlot.OffHand;

        if (SlotFor(item) is { } special)
            return special == slot;

        if (EquipmentManager.IsRing(item) || item.Slot is EquipmentSlot.Ring1 or EquipmentSlot.Ring2)
            return slot is EquipmentSlot.Ring1 or EquipmentSlot.Ring2;

        return item.Slot == slot;
    }

    private static string GetDisplaySlot(Item item)
    {
        if (item.Type == ItemType.Weapon)
        {
            var isRangedWeapon = IsRangedWeaponForEquip(item);

            if (isRangedWeapon)
                return "Range";

            return GameRulesProvider.Current.Rules == Ruleset.Wizardry ? "MainHand" : "MainHand/OffHand";
        }

        if (item.Type == ItemType.Misc && item.Quantity > 0 && !string.IsNullOrWhiteSpace(item.AmmoType))
            return "Ammo";

        if (item.Type == ItemType.Shield)
            return "OffHand";

        return item.Slot?.ToString() ?? "-";
    }

    private static bool IsRangedWeaponForEquip(Item item)
    {
        if (item.Type != ItemType.Weapon)
            return false;

        if (item.Slot == EquipmentSlot.Range)
            return true;

        if (item.RequiresAmmo || !string.IsNullOrWhiteSpace(item.AmmoType))
            return true;

        var name = item.Name ?? string.Empty;
        if (name.Contains("Crossbow", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Bow", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Sling", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Javelin", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Dart", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Throwing", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return false;
    }

    private void UnequipAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        var equipped = c.Equipment.Where(kv => kv.Value != null).Select(kv => kv.Key).ToList();
        if (equipped.Count == 0)
        {
            SayOnBoth("Unequip", "No equipped items.");
            return;
        }

        var idx = PromptChoice(
            "Unequip",
            equipped.Select(slot =>
            {
                var item = c.Equipment[slot];
                return item == null ? slot.ToString() : $"{slot} ({item.DisplayName})";
            }).ToList());
        if (!idx.HasValue)
            return;

        if (c.Equipment[equipped[idx.Value]]?.IsCursed == true)
        {
            SayOnBoth("Unequip", $"{c.Equipment[equipped[idx.Value]]!.Name} is cursed and cannot be removed until Remove Curse is cast.");
            return;
        }

        if (EquipmentManager.Unequip(c, equipped[idx.Value]))
        {
            c.RefreshRingProtectionEffects();
            c.RefreshRingWizardryEffects();
            _characterRepository.Save(c);
            RefreshView();
        }
    }

    private void DropAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        if (c.Inventory.Count == 0)
        {
            SayOnBoth("Drop", "Inventory empty.");
            return;
        }

        var idx = PromptChoice("Drop Item", c.Inventory.Select(i => i.DisplayName).ToList());
        if (!idx.HasValue)
            return;

        c.Inventory.RemoveAt(idx.Value);
        _characterRepository.Save(c);
        RefreshView();
    }

    private void PoolGoldAction()
    {
        var members = GetPartyCharacters();
        var receiver = members.FirstOrDefault(m => string.Equals(m.Name, _characterName, StringComparison.OrdinalIgnoreCase));
        if (receiver == null)
            return;

        var pooled = 0L;
        foreach (var member in members)
        {
            if (string.Equals(member.Name, receiver.Name, StringComparison.OrdinalIgnoreCase))
                continue;

            pooled += member.GoldPieces;
            member.GoldPieces = 0;
            _characterRepository.Save(member);
        }

        receiver.GoldPieces += pooled;
        _characterRepository.Save(receiver);
        RefreshView();
        SayOnBoth("Pool Gold", $"Pooled {pooled} gp to {receiver.Name}.");
    }

    private void MemorizeSpellAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        if (!CanUseMemorizeAction(c))
        {
            SayOnBoth("Memorize", "This character cannot memorize spells.");
            return;
        }

        if (c.HasStatus(CharacterStatus.Petrified))
        {
            SayOnBoth("Memorize", $"{c.Name} is petrified and cannot memorize spells.");
            return;
        }

        var states = c.Spellcasting;
        if (states == null || states.Count == 0)
            return;

        var stateIdx = states.Count == 1 ? 0 : PromptChoice("Spellcasting Type", states.Select(s =>         SpellClassLabel(s.SpellClass)).ToList());
        if (!stateIdx.HasValue)
            return;

        var state = states[stateIdx.Value];
        SyncAutoKnownSpells(c, state);

        var classSpells = _spellRepository.LoadByClass(state.SpellClass);
        var knownSpells = classSpells
            .Where(s => state.KnownSpellIds.Contains(s.Id))
            .OrderBy(s => s.Level)
            .ThenBy(s => s.Name)
            .ToList();

        if (knownSpells.Count == 0)
            return;

        if (IsAutoMemorizedClass(state.SpellClass))
        {
            ShowKnownSpellsWithMoreInfo(knownSpells);
            return;
        }

        var spellIdx = PromptChoice("Memorize Spell", knownSpells.Select(s => $"L{s.Level} {s.Name}").ToList(), spellNames: knownSpells.Select(s => s.Name).ToList());
        if (!spellIdx.HasValue)
            return;

        var chosen = knownSpells[spellIdx.Value];
        var levelIndex = chosen.Level - 1;
        if (levelIndex < 0 || levelIndex >= state.SlotsPerDay.Count || state.SlotsPerDay[levelIndex] <= 0)
            return;

        var preparedForLevel = state.PreparedSpells
            .Join(classSpells, p => p.SpellId, sp => sp.Id, (p, sp) => new { p.Count, sp.Level })
            .Where(x => x.Level == chosen.Level)
            .Sum(x => x.Count);

        if (preparedForLevel >= state.SlotsPerDay[levelIndex])
            return;

        var prepared = state.PreparedSpells.FirstOrDefault(ps => ps.SpellId == chosen.Id);
        if (prepared == null)
            state.PreparedSpells.Add(new PreparedSpell { SpellId = chosen.Id, Count = 1 });
        else
            prepared.Count += 1;

        _characterRepository.Save(c);
        RefreshView();
    }

    private void CastSpellAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        if (c.HasStatus(CharacterStatus.Paralyzed))
        {
            SayOnBoth("Cast Spell", $"{c.Name} is paralyzed and cannot cast spells.");
            return;
        }

        if (c.HasStatus(CharacterStatus.Petrified))
        {
            SayOnBoth("Cast Spell", $"{c.Name} is petrified and cannot cast spells.");
            return;
        }

        var states = c.Spellcasting;
        if (states == null || states.Count == 0)
            return;

        var stateIdx = states.Count == 1 ? 0 : PromptChoice("Spellcasting Type", states.Select(s =>         SpellClassLabel(s.SpellClass)).ToList());
        if (!stateIdx.HasValue)
            return;

        var state = states[stateIdx.Value];
        SyncAutoKnownSpells(c, state);

        var allForClass = _spellRepository.LoadByClass(state.SpellClass)
            .Where(s => s.CastContext is SpellCastContext.Both or SpellCastContext.Exploration)
            .ToList();

        bool isAutoMemorizedClass = IsAutoMemorizedClass(state.SpellClass);
        var castable = allForClass
            .Where(spell =>
            {
                var levelIdx = spell.Level - 1;
                if (levelIdx < 0 || levelIdx >= state.SlotsPerDay.Count)
                    return false;
                if (state.SlotsPerDay[levelIdx] <= 0)
                    return false;
                var used = levelIdx < state.SlotsUsed.Count ? state.SlotsUsed[levelIdx] : 0;
                if (used >= state.SlotsPerDay[levelIdx])
                    return false;
                if (isAutoMemorizedClass)
                    return true;
                var knows = state.KnownSpellIds.Contains(spell.Id);
                return knows;
            })
            .OrderBy(s => s.Level)
            .ThenBy(s => s.Name)
            .ToList();

        if (castable.Count == 0)
            return;

        var spellIdx = PromptChoice("Cast Spell", castable.Select(s => $"{s.Name}  (L{s.Level})").ToList(), spellNames: castable.Select(s => s.Name).ToList());
        if (!spellIdx.HasValue)
            return;

        var spell = castable[spellIdx.Value];
        var partyMembers = GetPartyCharacters();
        if (partyMembers.Count == 0)
            return;

        var caster = partyMembers.FirstOrDefault(x => string.Equals(x.Name, c.Name, StringComparison.OrdinalIgnoreCase)) ?? c;
        if (caster.BreakRingInaudibilityForSpeaking())
            _characterRepository.Save(caster);

        var targets = new List<SpellCastTarget>();
        Adnd.Core.Items.Item? removeCurseItem = null;
        string? locateReport = null;

        if (spell.Id is "wiz_kandi" or "locate_object" or "locate_object_magic_user")
        {
            // Kandi and Locate Object find a character left OUT in the maze and give the exact level and square.
            var isLocateObject = spell.Id != "wiz_kandi";
            var inParty = new HashSet<string>(partyMembers.Select(p => p.Name), StringComparer.OrdinalIgnoreCase);
            var outCharacters = _characterRepository.GetAll()
                .Where(o => o.HasStatus(CharacterStatus.Out) && !inParty.Contains(o.Name))
                .OrderBy(o => o.Name, StringComparer.OrdinalIgnoreCase)
                .ToList();
            if (isLocateObject && outCharacters.Count == 0)
            {
                SayOnBoth("Locate Object", "No character has been left in the dungeon.");
                return;
            }

            if (outCharacters.Count > 0)
            {
                var pick = PromptChoice(isLocateObject ? "Locate Object - whose belongings?" : "Kandi - find which character?", outCharacters.Select(o => o.Name).ToList());
                if (!pick.HasValue)
                    return;

                var found = outCharacters[pick.Value];
                var cell = CellTextProvider?.Invoke(found.DungeonCellX, found.DungeonCellY) ?? $"({found.DungeonCellX},{found.DungeonCellY})";
                locateReport = isLocateObject
                    ? $"{found.Name}'s belongings are on dungeon level {found.DungeonLevel} at {cell}."
                    : $"{found.Name} is on dungeon level {found.DungeonLevel} at {cell}.";
            }
        }

        if (spell.RangeType == SpellRangeType.Self || spell.Id == "dispel_magic")
        {
            targets.Add(SpellCastTarget.Ally(caster));
        }
        else if (spell.RangeType == SpellRangeType.Ally)
        {
            var targetIdx = PromptChoice("Choose Ally Target", partyMembers.Select(p =>
            {
                var status = FormatStatus(p);
                return $"{p.Name} (HP {p.CurrentHitPoints}/{p.MaxHitPoints}, Status: {status})";
            }).ToList(), singleClick: true);
            if (!targetIdx.HasValue)
                return;

            targets.Add(SpellCastTarget.Ally(partyMembers[targetIdx.Value]));

            if (spell.Id == "remove_curse")
            {
                var owner = partyMembers[targetIdx.Value];
                var mode = PromptChoice("Remove Curse", new List<string> { $"Cast on {owner.Name}", "Cast on an item" });
                if (!mode.HasValue)
                    return;

                if (mode.Value == 1)
                {
                    var carried = owner.Equipment.Values.Where(i => i != null).Select(i => i!).Distinct().Concat(owner.Inventory).ToList();
                    if (carried.Count == 0)
                    {
                        SayOnBoth("Remove Curse", $"{owner.Name} carries no items.");
                        return;
                    }

                    var itemIdx = PromptChoice("Choose Item", carried.Select(i => i.Name).ToList());
                    if (!itemIdx.HasValue)
                        return;

                    removeCurseItem = carried[itemIdx.Value];
                }
            }
        }
        else
        {
            SayOnBoth("Cast Spell", "Enemy-target spells require combat.");
            return;
        }

        var result = _spellCastingService.Cast(new SpellCastRequest
        {
            Caster = caster,
            SpellId = spell.Id,
            Context = SpellUseContext.Exploration,
            Targets = targets,
            TargetItem = removeCurseItem,
            PartyTargets = partyMembers,
            MalorTeleport = spell.Id == "wiz_malor" ? PromptAndTeleport : null,
            LocateReport = locateReport,
            MonsterTargets = new List<Adnd.Core.Combat.Sessions.MonsterInstance>()
        });

        // The icon told success from failure; the events themselves already say which it was, and the table has
        // no icons to show anyway.
        SayOnBoth("Cast Spell", string.Join(Environment.NewLine, result.Events));

        if (result.Success)
        {
            var lightParty = _partyRepository.Load();
            lightParty.ApplyLightSpellResult(result);
            _partyRepository.Save(lightParty);

            foreach (var member in partyMembers)
                _characterRepository.Save(member);
            _characterRepository.Save(caster);
            if (result.ReturnToTown)
            {
                ReturnToTownRequested = true;
                Close();
                return;
            }
            if (spell.Id == "wiz_malor")
            {
                Close();
                return;
            }
            RefreshView();
        }
    }

    private (bool Teleported, string Message) PromptAndTeleport()
    {
        if (MalorTeleport == null)
            return (false, "Malor only works in the dungeon.");

        var north = PromptNumberInput("Malor", "Squares north (negative = south)", -99, 99);
        if (!north.HasValue)
            return (false, "The spell is not cast.");
        var east = PromptNumberInput("Malor", "Squares east (negative = west)", -99, 99);
        if (!east.HasValue)
            return (false, "The spell is not cast.");
        var down = PromptNumberInput("Malor", "Levels down (negative = up)", -MaxMalorLevels, MaxMalorLevels);
        if (!down.HasValue)
            return (false, "The spell is not cast.");

        return MalorTeleport(north.Value, east.Value, down.Value);
    }
    /*
    public void ShowCharaterSheet(Character character)
    {
        using var sheet = new Adnd.Game.Windows.CharacterForm(character);
        sheet.ShowDialog(this);
        PublishToViewer();
    }
    */
    private void ShowLooksAction()
    {
        var c = GetCharacter();
        if (c == null || c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
            return;

        using var looks = new LooksForm(c, _characterRepository);
        looks.ShowDialog(this);
    }

    private void ShowCharacterSheetAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        if (c.HasStatus(CharacterStatus.Petrified))
        {
            SayOnBoth("Use Item", $"{c.Name} is petrified and cannot use items.");
            return;
        }
        //    using var sheetForm = new ShowCharaterSheet(c);
        using var sheet = new Adnd.Game.Windows.CharacterForm(c);
        sheet.ShowDialog(this);
    }

    private void UseItemAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        var partyMembers = GetPartyCharacters();
        if (partyMembers.Count == 0)
            return;

        var user = partyMembers.FirstOrDefault(x => string.Equals(x.Name, c.Name, StringComparison.OrdinalIgnoreCase)) ?? c;

        var usableItems = user.Inventory
            .Select((item, index) => new
            {
                item,
                index,
                spell = _spellCastingService.FindSpellFromItem(item),
                isFigurine = FigurineOfWondrousPower.IsFigurine(item),
                grantsRegeneration = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Regeneration"),
                grantsFireResistancePotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Fire Resistance"),
                grantsGiantStrengthPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Giant Strength"),
                grantsAnimalControlPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Animal Control"),
                grantsHumanControlPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Human Control"),
                grantsHeroismPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Heroism"),
                grantsSuperHeroismPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Super-Heroism"),
                grantsInvulnerabilityPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Invulnerability"),
                grantsProtectionFromMagicScroll = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Protection from Magic") || string.Equals(item.Name, "Scroll of Protection from Magic", StringComparison.OrdinalIgnoreCase),
                grantsLevitationPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Levitate") || string.Equals(item.Name, "Potion of Levitation", StringComparison.OrdinalIgnoreCase),
                grantsSpeedPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Haste") || string.Equals(item.Name, "Potion of Speed", StringComparison.OrdinalIgnoreCase),
                grantsTreasureFindingPotion = string.Equals(item.Name, "Potion of Treasure Finding", StringComparison.OrdinalIgnoreCase),
                isPotionOfHealing = string.Equals(item.Name, "Potion of Healing", StringComparison.OrdinalIgnoreCase),
                isWerdnaAmulet = string.Equals(item.Name, "Amulet of Werdna", StringComparison.OrdinalIgnoreCase),
                isDumapic = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "DUMAPIC"),
                isTinderBox = LightSources.IsTinderBox(item),
                isMalor = MalorTeleport != null && Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(item, "Malor")
            })
            .Where(x => x.isTinderBox || x.spell != null || x.isFigurine || x.grantsRegeneration || x.grantsFireResistancePotion || x.grantsGiantStrengthPotion || x.grantsAnimalControlPotion || x.grantsHumanControlPotion || x.grantsHeroismPotion || x.grantsSuperHeroismPotion || x.grantsInvulnerabilityPotion || x.grantsProtectionFromMagicScroll || x.grantsLevitationPotion || x.grantsSpeedPotion || x.grantsTreasureFindingPotion || x.isPotionOfHealing || x.isWerdnaAmulet || x.isDumapic || x.isMalor)
            .ToList();

        var updatedHumanControlMetadata = false;
        foreach (var hc in usableItems.Where(x => x.grantsHumanControlPotion))
        {
            if (Adnd.Core.Items.PotionOfHumanControl.TryGetAssignedControlRoll(hc.item, out _))
                continue;

            Adnd.Core.Items.PotionOfHumanControl.EnsureAssignedControlRoll(hc.item, sides => Random.Shared.Next(1, Math.Max(1, sides) + 1));
            updatedHumanControlMetadata = true;
        }

        if (updatedHumanControlMetadata)
            _characterRepository.Save(user);

        var hasEquippedRingInvisibility = user.TryGetEquippedRingOfInvisibility(out var equippedRingOfInvisibility)
            && equippedRingOfInvisibility != null;

        if (usableItems.Count == 0 && !hasEquippedRingInvisibility)
        {
            SayOnBoth("Use Item", "No usable magical items.");
            return;
        }

        if (usableItems.Count == 0 && hasEquippedRingInvisibility)
        {
            if (user.HasActiveRingInvisibility)
            {
                user.DeactivateRingInvisibility();
                _characterRepository.Save(user);
                RefreshView();
                SayOnBoth("Use Item", $"{user.Name} deactivates Ring of Invisibility and becomes visible.");
            }
            else
            {
                user.ActivateRingInvisibility();
                _characterRepository.Save(user);
                RefreshView();
                SayOnBoth("Use Item", user.HasActiveRingInvisibilityInaudibility
                    ? $"{user.Name} activates Ring of Invisibility and becomes invisible and inaudible."
                    : $"{user.Name} activates Ring of Invisibility and becomes invisible.");
            }
            return;
        }

        var itemIdx = PromptChoice("Use Item", usableItems.Select(x =>
            ItemSpecialAbilityParser.TryGetDelusionDisguiseName(x.item, out var disguisedName)
                ? disguisedName
                : x.item.Type == ItemType.Scroll && !x.item.ScrollContentsKnown
                ? $"{x.item.Name} (unread magical scroll)"
                : x.isTinderBox
                    ? $"{x.item.Name} (lights the torch, candle or lantern in the off hand)"
                : x.isWerdnaAmulet
                    ? $"{x.item.Name} (casts Malor: teleport to town)"
                : x.isDumapic
                    ? $"{x.item.Name} (casts Dumapic: shows position)"
                : x.isMalor
                    ? $"{x.item.Name} (casts Malor: teleport the party)"
                : x.spell != null
                ? $"{x.item.Name} (casts {x.spell!.Name})"
                : x.isFigurine
                    ? $"{x.item.Name} (figurine command)"
                : x.grantsRegeneration
                    ? $"{x.item.Name} (grants regeneration)"
                    : x.grantsFireResistancePotion
                        ? $"{x.item.Name} (grants fire resistance)"
                        : x.grantsGiantStrengthPotion
                            ? $"{x.item.Name} (grants giant strength)"
                            : x.grantsAnimalControlPotion
                                ? $"{x.item.Name} (grants animal control)"
                            : x.grantsHumanControlPotion
                                ? $"{x.item.Name} (controls {Adnd.Core.Items.PotionOfHumanControl.GetDisplayDescriptor(x.item)})"
                            : x.grantsHeroismPotion
                                ? $"{x.item.Name} (grants heroism)"
                                : x.grantsSuperHeroismPotion
                                    ? $"{x.item.Name} (grants super-heroism)"
                                : x.grantsInvulnerabilityPotion
                                    ? $"{x.item.Name} (grants invulnerability)"
                                : x.grantsProtectionFromMagicScroll
                                    ? $"{x.item.Name} (protection from magic)"
                                : x.grantsLevitationPotion
                                    ? $"{x.item.Name} (grants levitation)"
                                : x.grantsSpeedPotion
                                    ? $"{x.item.Name} (grants speed)"
                                : x.grantsTreasureFindingPotion
                                    ? $"{x.item.Name} (finds hidden treasure cache)"
                                : $"{x.item.Name} (heals 2d4+2)").ToList());
        if (!itemIdx.HasValue)
            return;

        if (usableItems[itemIdx.Value].isTinderBox)
        {
            var held = LightSources.Held(user);
            SayOnBoth("Use Item", held == null ? $"{user.Name} holds no torch, candle or lantern in the off hand."
                : held.IsLit ? $"The {held.Name} is already lit."
                : LightSources.Toggle(user));
            _characterRepository.Save(user);
            RefreshView();
            return;
        }

        if (hasEquippedRingInvisibility)
        {
            var toggleChoices = new List<string>
            {
                user.HasActiveRingInvisibility
                    ? "Toggle Ring of Invisibility (currently ON)"
                    : "Toggle Ring of Invisibility (currently OFF)"
            };

            var ringChoice = PromptChoice("Ring Power", toggleChoices);
            if (ringChoice.HasValue)
            {
                if (user.HasActiveRingInvisibility)
                {
                    user.DeactivateRingInvisibility();
                    _characterRepository.Save(user);
                    RefreshView();
                    SayOnBoth("Ring of Invisibility", $"{user.Name} deactivates ring invisibility and becomes visible.");
                }
                else
                {
                    user.ActivateRingInvisibility();
                    _characterRepository.Save(user);
                    RefreshView();
                    SayOnBoth("Ring of Invisibility", user.HasActiveRingInvisibilityInaudibility
                        ? $"{user.Name} activates ring invisibility and is now invisible and inaudible."
                        : $"{user.Name} activates ring invisibility and is now invisible.");
                }
                return;
            }
        }

        var selected = usableItems[itemIdx.Value];
        if (selected.isWerdnaAmulet)
        {
            SayOnBoth("Amulet of Werdna", $"{user.Name} invokes the amulet. The party is teleported to town!");
            ReturnToTownRequested = true;
            Close();
            return;
        }

        if (selected.isMalor)
        {
            var north = PromptNumberInput("Malor", "Squares north (negative = south)", -99, 99);
            if (!north.HasValue)
                return;
            var east = PromptNumberInput("Malor", "Squares east (negative = west)", -99, 99);
            if (!east.HasValue)
                return;
            var down = PromptNumberInput("Malor", "Levels down (negative = up)", -MaxMalorLevels, MaxMalorLevels);
            if (!down.HasValue)
                return;

            var (teleported, message) = MalorTeleport!(north.Value, east.Value, down.Value);
            SayOnBoth("Malor", $"{user.Name} chants MALOR. {message}");
            if (teleported)
                Close();
            return;
        }

        if (selected.isDumapic)
        {
            SayOnBoth("Dumapic", $"{user.Name} uses the {selected.item.Name}. {(LocationInfoProvider?.Invoke() ?? "The amulet cannot tell where you are.")}");
            return;
        }

        if (selected.isFigurine)
        {
            var party = _partyRepository.Load();
            var dungeonDay = Math.Max(0, party.DungeonDaysElapsed) + 1;
            var kind = FigurineOfWondrousPower.GetKind(selected.item);
            var preferGiantForm = false;
            if (kind == FigurineKind.SerpentineOwl)
            {
                var formChoice = PromptChoice("Serpentine Owl", new List<string>
                {
                    "Normal-size horned owl",
                    "Giant owl (limited uses)"
                });

                if (!formChoice.HasValue)
                    return;

                preferGiantForm = formChoice.Value == 1;
            }

            if (FigurineOfWondrousPower.TryUse(selected.item, dungeonDay, out var figurineEvents, preferGiantForm))
            {
                _characterRepository.Save(user);
                RefreshView();
                SayOnBoth("Use Item", string.Join(Environment.NewLine, figurineEvents));
            }
            else
            {
                var msg = figurineEvents.Count > 0
                    ? string.Join(Environment.NewLine, figurineEvents)
                    : $"{selected.item.Name} does not respond.";
                SayOnBoth("Use Item", msg);
            }

            return;
        }

        if (ItemSpecialAbilityParser.IsPotionOfDelusion(selected.item))
        {
            var disguisedAs = ItemSpecialAbilityParser.TryGetDelusionDisguiseName(selected.item, out var disguiseName)
                ? disguiseName
                : selected.item.Name;

            ItemSpecialAbilityParser.RevealDelusionIdentity(selected.item);
            user.Inventory.RemoveAt(selected.index);
            _characterRepository.Save(user);
            RefreshView();

            RuleApplicationInfo.Publish($"Potion consumed revealed true identity: Potion of Delusion (appeared as {disguisedAs}).");
            SayOnBoth("Use Item", $"{user.Name} drinks {disguisedAs}. It was a Potion of Delusion!");
            return;
        }

        var spell = selected.spell;
        var grantsRegenerationUntilDungeonExit = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Regeneration");
        var grantsFireResistancePotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Fire Resistance");
        var grantsGiantStrengthPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Giant Strength");
        var grantsAnimalControlPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Animal Control");
        var grantsHeroismPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Heroism");
        var grantsSuperHeroismPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Super-Heroism");
        var grantsInvulnerabilityPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Invulnerability");
        var grantsProtectionFromMagicScroll = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Protection from Magic") || string.Equals(selected.item.Name, "Scroll of Protection from Magic", StringComparison.OrdinalIgnoreCase);
        var grantsLevitationPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Levitate") || string.Equals(selected.item.Name, "Potion of Levitation", StringComparison.OrdinalIgnoreCase);
        var grantsSpeedPotion = Adnd.Core.Items.ItemSpecialAbilityParser.HasCastsAbility(selected.item, "Haste") || string.Equals(selected.item.Name, "Potion of Speed", StringComparison.OrdinalIgnoreCase);
        var grantsTreasureFindingPotion = string.Equals(selected.item.Name, "Potion of Treasure Finding", StringComparison.OrdinalIgnoreCase);
        var isPotionOfHealing = string.Equals(selected.item.Name, "Potion of Healing", StringComparison.OrdinalIgnoreCase);
        var isPotionItem = selected.item.Type == ItemType.Potion;
        var targets = new List<SpellCastTarget>();

        if (isPotionItem || (spell != null && spell.RangeType == SpellRangeType.Self))
        {
            targets.Add(SpellCastTarget.Ally(user));
        }
        else if (spell != null && spell.RangeType == SpellRangeType.Ally)
        {
            var targetIdx = PromptChoice("Choose Ally Target", partyMembers.Select(p =>
            {
                var status = FormatStatus(p);
                return $"{p.Name} (HP {p.CurrentHitPoints}/{p.MaxHitPoints}, Status: {status})";
            }).ToList(), singleClick: true);
            if (!targetIdx.HasValue)
                return;

            targets.Add(SpellCastTarget.Ally(partyMembers[targetIdx.Value]));
        }

        string? scrollRevealEvent = null;
        string? decipherAttemptEvent = null;
        if (selected.item.Type == ItemType.Scroll && !selected.item.ScrollContentsKnown)
        {
            if (!CanDetermineScrollContents(user, out var decipherAttemptMessage))
            {
                SayOnBoth("Use Item", string.IsNullOrWhiteSpace(decipherAttemptMessage)
                    ? "The scroll's magical cipher is unreadable."
                    : decipherAttemptMessage);
                return;
            }

            if (!string.IsNullOrWhiteSpace(decipherAttemptMessage))
                decipherAttemptEvent = decipherAttemptMessage;

            selected.item.ScrollContentsKnown = true;
            selected.item.ScrollUnreadFadeChecked = true;
            selected.item.ScrollUnreadFadeChancePercent = 0;
            scrollRevealEvent = $"{user.Name} deciphers {selected.item.Name}. Read Magic is no longer required for later invocation.";
        }

        var result = spell != null
            ? _spellCastingService.CastFromItem(new SpellCastRequest
            {
                Caster = user,
                SpellId = spell.Id,
                Context = SpellUseContext.Exploration,
                Targets = targets,
                PartyTargets = partyMembers,
                MonsterTargets = new List<Adnd.Core.Combat.Sessions.MonsterInstance>(),
                IsScrollSpell = selected.item.Type == ItemType.Scroll,
                SourceItemName = selected.item.Name
            })
            : new Adnd.Core.Spells.Casting.SpellCastResult { Success = true };

        if (!string.IsNullOrWhiteSpace(decipherAttemptEvent))
            result.Events.Insert(0, decipherAttemptEvent);

        if (!string.IsNullOrWhiteSpace(scrollRevealEvent))
            result.Events.Insert(0, scrollRevealEvent);

        if (selected.item.Type == ItemType.Scroll)
            user.Inventory.RemoveAt(selected.index);

        if (spell != null && !result.Success)
        {
            var failureText = result.Events != null && result.Events.Count > 0
                ? string.Join(Environment.NewLine, result.Events)
                : (string.IsNullOrWhiteSpace(result.Error) ? "Could not use item." : result.Error);
            SayOnBoth("Use Item", failureText);
            foreach (var member in partyMembers)
                _characterRepository.Save(member);
            _characterRepository.Save(user);
            return;
        }

        if (grantsGiantStrengthPotion && !user.IsFighterClassed())
        {
            SayOnBoth("Use Item", "Potion of Giant Strength can only be used by fighters.");
            return;
        }

        if (grantsHeroismPotion && !user.IsFighterClassed())
        {
            SayOnBoth("Use Item", "Potion of Heroism can only be used by fighters.");
            return;
        }

        if (grantsSuperHeroismPotion && !user.IsFighterClassed())
        {
            SayOnBoth("Use Item", "Potion of Super-Heroism can only be used by fighters.");
            return;
        }

        if (grantsInvulnerabilityPotion && !user.IsFighterClassed())
        {
            SayOnBoth("Use Item", "Potion of Invulnerability can only be used by fighters.");
            return;
        }

        if (spell == null && !grantsRegenerationUntilDungeonExit && !grantsFireResistancePotion && !grantsGiantStrengthPotion && !grantsAnimalControlPotion && !grantsHeroismPotion && !grantsSuperHeroismPotion && !grantsInvulnerabilityPotion && !grantsProtectionFromMagicScroll && !grantsLevitationPotion && !grantsSpeedPotion && !grantsTreasureFindingPotion && !isPotionOfHealing)
        {
            SayOnBoth("Use Item", $"{selected.item.Name} has no usable effect.");
            return;
        }

        if (grantsAnimalControlPotion)
        {
            SayOnBoth("Use Item", "Potion of Animal Control can only be used in combat encounters.");
            return;
        }

        if (grantsProtectionFromMagicScroll)
        {
            SayOnBoth("Use Item", "Scroll of Protection from Magic can only be used in combat encounters.");
            return;
        }

        if (selected.item.Type == ItemType.Potion)
        {
            user.Inventory.RemoveAt(selected.index);
            result.Events.Add($"{selected.item.Name} is consumed.");
        }
        else if (spell != null && Adnd.Core.Wizardry.WizardryRules.TryBreakItemAfterUse(user, selected.item, sides => Random.Shared.Next(1, sides + 1)))
        {
            result.Events.Add($"{selected.item.Name} crumbles and breaks!");
        }

        if (grantsRegenerationUntilDungeonExit
            && !user.Inventory.Any(item => Adnd.Core.Items.ItemSpecialAbilityParser.HasSpecialAbility(item, "Regeneration (Potion)")))
        {
            user.Inventory.Add(new Item
            {
                Name = "Regeneration (Potion Effect)",
                Type = ItemType.MagicItem,
                IsShopBuyable = false,
                SpecialAbilities = new List<string> { "Regeneration (Potion)" }
            });
            result.Events.Add($"{user.Name} begins regenerating until leaving the dungeon.");
        }

        if (grantsFireResistancePotion)
        {
            user.SetPotionFireResistanceFullDose();
            result.Events.Add($"{user.Name} drinks Potion of Fire Resistance (full dose): normal fire immunity, +4 saves vs fire, -2 per fire die for 10 rounds.");
        }

        if (grantsGiantStrengthPotion)
        {
            var roll = Random.Shared.Next(1, 21);
            var profile = roll switch
            {
                <= 6 => (Type: "Hill Giant", Carry: 4500, Damage: 7, RockRange: 8, RockDamage: "1-6", BendBars: 50),
                <= 10 => (Type: "Stone Giant", Carry: 5000, Damage: 8, RockRange: 9, RockDamage: "1-8", BendBars: 60),
                <= 14 => (Type: "Frost Giant", Carry: 6000, Damage: 9, RockRange: 10, RockDamage: "1-8", BendBars: 70),
                <= 17 => (Type: "Fire Giant", Carry: 7500, Damage: 10, RockRange: 12, RockDamage: "1-10", BendBars: 80),
                <= 19 => (Type: "Cloud Giant", Carry: 9000, Damage: 11, RockRange: 14, RockDamage: "1-12", BendBars: 90),
                _ => (Type: "Storm Giant", Carry: 12000, Damage: 12, RockRange: 16, RockDamage: "1-12", BendBars: 100)
            };

            user.SetPotionGiantStrength(
                giantType: profile.Type,
                carryWeightBonus: profile.Carry,
                damageBonus: profile.Damage,
                rockRangeInches: profile.RockRange,
                rockDamage: profile.RockDamage,
                bendBarsLiftGatesPercent: profile.BendBars);

            result.Events.Add($"{user.Name} drinks Potion of Giant Strength (roll {roll}): {profile.Type} strength until dungeon exit (+{profile.Carry} carry, +{profile.Damage} damage). Rock hurling stored: range {profile.RockRange}\" damage {profile.RockDamage}, bend bars/lift gates {profile.BendBars}%.");
        }

        if (isPotionOfHealing)
        {
            if (user.HasStatus(CharacterStatus.Petrified))
            {
                SayOnBoth("Use Item", $"{user.Name} is petrified and cannot drink Potion of Healing.");
                return;
            }

            var heal = Random.Shared.Next(1, 5) + Random.Shared.Next(1, 5) + 2;
            var before = user.CurrentHitPoints;
            user.CurrentHitPoints = Math.Min(user.MaxHitPoints, user.CurrentHitPoints + heal);
            var actual = Math.Max(0, user.CurrentHitPoints - before);
            var potionHealLine = actual > 0
                ? $"{user.Name} drinks Potion of Healing and recovers {actual} HP (rolled {heal} on 2d4+2)."
                : $"{user.Name} drinks Potion of Healing (rolled {heal} on 2d4+2), but is already at full health.";
            result.Events.Add(potionHealLine);
            RuleApplicationInfo.Publish(potionHealLine);
        }

        if (grantsHeroismPotion)
        {
            var level = Math.Max(0, user.Level);
            var profile = level switch
            {
                <= 0 => (LevelBonus: 4, Dice: 4, Bonus: 0),
                <= 3 => (LevelBonus: 3, Dice: 3, Bonus: 1),
                <= 6 => (LevelBonus: 2, Dice: 2, Bonus: 2),
                <= 9 => (LevelBonus: 1, Dice: 1, Bonus: 3),
                _ => (LevelBonus: 0, Dice: 0, Bonus: 0)
            };

            if (profile.LevelBonus <= 0)
            {
                result.Events.Add($"{user.Name} drinks Potion of Heroism, but gains no extra life energy at level {level}.");
            }
            else
            {
                var rolled = 0;
                for (var i = 0; i < profile.Dice; i++)
                    rolled += Random.Shared.Next(1, 11);

                var bonusHp = rolled + profile.Bonus;
                user.SetPotionHeroism(profile.LevelBonus, bonusHp);
                result.Events.Add($"{user.Name} drinks Potion of Heroism: +{profile.LevelBonus} effective level(s), +{bonusHp} temporary HP ({profile.Dice}d10+{profile.Bonus}) until dungeon exit.");
            }
        }

        if (grantsSuperHeroismPotion)
        {
            var level = Math.Max(0, user.Level);
            var profile = level switch
            {
                <= 0 => (LevelBonus: 6, Dice: 5, Bonus: 0),
                <= 3 => (LevelBonus: 5, Dice: 4, Bonus: 1),
                <= 6 => (LevelBonus: 4, Dice: 3, Bonus: 2),
                <= 9 => (LevelBonus: 3, Dice: 2, Bonus: 3),
                <= 12 => (LevelBonus: 2, Dice: 1, Bonus: 4),
                _ => (LevelBonus: 0, Dice: 0, Bonus: 0)
            };

            if (profile.LevelBonus <= 0)
            {
                result.Events.Add($"{user.Name} drinks Potion of Super-Heroism, but gains no extra life energy at level {level}.");
            }
            else
            {
                var rolled = 0;
                for (var i = 0; i < profile.Dice; i++)
                    rolled += Random.Shared.Next(1, 11);

                var bonusHp = rolled + profile.Bonus;
                user.SetPotionHeroism(profile.LevelBonus, bonusHp);
                result.Events.Add($"{user.Name} drinks Potion of Super-Heroism: +{profile.LevelBonus} effective level(s), +{bonusHp} temporary HP ({profile.Dice}d10+{profile.Bonus}) until dungeon exit.");
            }
        }

        if (grantsInvulnerabilityPotion)
        {
            var rounds = Random.Shared.Next(5, 21);
            user.SetPotionInvulnerability(rounds);
            result.Events.Add($"{user.Name} drinks Potion of Invulnerability: +2 AC and +2 saves, and immunity to non-magical attacks from creatures with no magical properties or with fewer than 4 Hit Dice, for {rounds} rounds.");
        }

        if (grantsLevitationPotion)
        {
            user.SetPotionLevitation();
            result.Events.Add($"{user.Name} drinks Potion of Levitation and can levitate like the Levitate spell. Carry capacity becomes 6,000 gp equivalent until leaving the dungeon.");
        }

        if (grantsSpeedPotion)
        {
            user.Age = Math.Max(0, user.Age + 1);
            result.Events.Add($"{user.Name} drinks Potion of Speed: movement and combat capability are doubled for 5-20 combat rounds; ages 1 year permanently.");
        }

        if (grantsTreasureFindingPotion)
        {
            var party = _partyRepository.Load();
            var rounds = Random.Shared.Next(5, 21);
            var cp = Random.Shared.Next(10000, 20001);
            var gems = Random.Shared.Next(100, 201);

            party.TreasureFindingActive = true;
            party.TreasureFindingStepsRemaining = rounds;
            party.TreasureFindingTargetLevel = 0;
            party.TreasureFindingTargetX = -1;
            party.TreasureFindingTargetY = -1;
            party.TreasureFindingCopperPieces = cp;
            party.TreasureFindingGemCount = gems;
            _partyRepository.Save(party);

            RuleApplicationInfo.Publish($"Potion of Treasure Finding activated: hidden cache prepared ({cp} cp, {gems} gems), duration {rounds} step(s).");
            result.Events.Add($"{user.Name} drinks Potion of Treasure Finding. A hidden treasure cache exists somewhere in the dungeon for {rounds} step(s).");
        }

        foreach (var member in partyMembers)
            _characterRepository.Save(member);
        _characterRepository.Save(user);

        RefreshView();
        SayOnBoth("Use Item", string.Join(Environment.NewLine, result.Events));
    }

    private static string FormatStatus(Character c)
    {
        var statuses = new List<string>();
        if (c.HasStatus(CharacterStatus.Dead)) statuses.Add("Dead");
        if (c.HasStatus(CharacterStatus.Poisoned)) statuses.Add("Poisoned");
        if (c.HasStatus(CharacterStatus.Paralyzed)) statuses.Add("Paralyzed");
        if (c.HasStatus(CharacterStatus.Petrified)) statuses.Add("Petrified");
        if (c.HasStatus(CharacterStatus.Asleep)) statuses.Add("Asleep");
        if (c.HasStatus(CharacterStatus.Ashes)) statuses.Add("Ashes");
        if (c.HasStatus(CharacterStatus.Lost)) statuses.Add("Lost");
        if (c.HasStatus(CharacterStatus.Invisible)) statuses.Add("Invisible");
        if (c.HasStatus(CharacterStatus.Blind)) statuses.Add("Blind");
        if (c.HasStatus(CharacterStatus.Diseased)) statuses.Add("Diseased");
        if (c.HasStatus(CharacterStatus.Feeblemind)) statuses.Add("Feeblemind");
        if (c.HasStatus(CharacterStatus.Slowed)) statuses.Add("Slowed");

        return statuses.Count == 0 ? "-" : string.Join(", ", statuses);
    }

    private void SyncAutoKnownSpells(Character c, SpellcastingState state)
    {
        if (!IsAutoMemorizedClass(state.SpellClass))
            return;

        var classSpells = _spellRepository.LoadByClass(state.SpellClass);
        var maxUnlockedLevel = 0;
        for (int i = state.SlotsPerDay.Count - 1; i >= 0; i--)
        {
            if (state.SlotsPerDay[i] > 0)
            {
                maxUnlockedLevel = i + 1;
                break;
            }
        }

        var shouldKnow = classSpells
            .Where(s => s.Level <= maxUnlockedLevel)
            .Select(s => s.Id)
            .Distinct()
            .ToList();

        var shouldPrepared = shouldKnow
            .Select(id => new PreparedSpell { SpellId = id, Count = 1 })
            .ToList();

        var knownChanged = state.KnownSpellIds.Count != shouldKnow.Count || state.KnownSpellIds.Except(shouldKnow).Any();
        var preparedChanged = state.PreparedSpells.Count != shouldPrepared.Count
                              || state.PreparedSpells.Any(ps => !shouldPrepared.Any(sp => sp.SpellId == ps.SpellId && sp.Count == ps.Count));

        if (knownChanged || preparedChanged)
        {
            state.KnownSpellIds = shouldKnow;
            state.PreparedSpells = shouldPrepared;
            _characterRepository.Save(c);
        }
    }

    internal static bool IsAutoMemorizedClass(SpellClass spellClass)
    {
        if (spellClass is SpellClass.Cleric or SpellClass.Druid)
            return true;

        return GameRulesProvider.Current.AutoMemorizeArcaneSpellsDaily
               && spellClass is SpellClass.MagicUser
               or SpellClass.Illusionist;
    }

    private static bool CanUseMemorizeAction(Character c)
    {
        return c.Classes.Any(cls => cls == CharacterClass.MagicUser
                                    || cls == CharacterClass.Illusionist
                                    || cls == CharacterClass.Cleric
                                    || cls == CharacterClass.Druid)
               || c.IsRanger();
    }

    private static void NotImplemented(string actionName)
    {
        ViewerMessage.Say(null, actionName, $"[{actionName} action not yet implemented]", null);
    }

    private string SpellClassLabel(SpellClass spellClass)
    {
        if (GetCharacter()?.WizardryClass is not null)
        {
            if (spellClass == SpellClass.MagicUser) return "Mage";
            if (spellClass == SpellClass.Cleric) return "Priest";
        }
        return spellClass.ToString();
    }

    private int? PromptChoice(string title, List<string> options, bool numberKeys = false, bool singleClick = true, List<string>? spellNames = null, int defaultIndex = 0)
    {
        using var form = new Form();
        form.Text = title;
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.StartPosition = FormStartPosition.CenterParent;
        form.ClientSize = new Size(560, 420);
        form.MinimizeBox = false;
        form.MaximizeBox = false;

        var list = new ListBox
        {
            Left = 12,
            Top = 12,
            Width = 536,
            Height = 330,
            Font = new Font("Consolas", 10f)
        };

        foreach (var option in options)
            list.Items.Add(option);

        var ok = new Button { Text = "OK", Left = 392, Top = 354, Width = 75, DialogResult = DialogResult.OK };
        var cancel = new Button { Text = "Cancel", Left = 473, Top = 354, Width = 75, DialogResult = DialogResult.Cancel };

        form.Controls.Add(list);
        form.Controls.Add(ok);
        form.Controls.Add(cancel);
        form.AcceptButton = ok;
        form.CancelButton = cancel;
        if (spellNames != null)
            SpellListInput.Attach(form, list, ok, spellNames);
        OldStyleDialog.Apply(form, list);
        if (defaultIndex >= 0 && defaultIndex < options.Count)
            form.Shown += (_, _) =>
            {
                list.SelectedIndex = defaultIndex;
                list.Focus();
            };
        list.DoubleClick += (_, _) =>
        {
            if (list.SelectedIndex < 0)
                return;

            form.DialogResult = DialogResult.OK;
            form.Close();
        };

        if (singleClick)
        {
            list.MouseClick += (_, e) =>
            {
                if (e.Button != MouseButtons.Left || list.IndexFromPoint(e.Location) < 0)
                    return;

                list.SelectedIndex = list.IndexFromPoint(e.Location);
                form.DialogResult = DialogResult.OK;
                form.Close();
            };
        }

        if (numberKeys)
        {
            // The options are numbered by position (0 = first), so the digit key answers directly.
            list.KeyDown += (_, e) =>
            {
                var digit = e.KeyCode is >= Keys.D0 and <= Keys.D9 ? e.KeyCode - Keys.D0
                    : e.KeyCode is >= Keys.NumPad0 and <= Keys.NumPad9 ? e.KeyCode - Keys.NumPad0
                    : -1;
                if (digit < 0 || digit >= options.Count)
                    return;

                e.Handled = true;
                e.SuppressKeyPress = true;
                list.SelectedIndex = digit;
                form.DialogResult = DialogResult.OK;
                form.Close();
            };
        }

        // Nine callers come through here -- equip, unequip, drop, trade, which spell, which target -- so this is
        // the one place that has to know about the table, and all nine become answerable from it at once.
        var outcome = ViewerDialog.RunPick(form, this, title, ViewerIds.Character(_characterName), options, _publish);

        if (outcome.Picked.HasValue)
            return outcome.Picked;

        if (outcome.Result != DialogResult.OK)
            return null;

        return list.SelectedIndex >= 0 ? list.SelectedIndex : null;
    }

    private void ShowKnownSpellsWithMoreInfo(List<Spell> knownSpells)
    {
        using var form = new Form();
        form.Text = "Known Spells";
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.StartPosition = FormStartPosition.CenterParent;
        form.ClientSize = new Size(560, 420);
        form.MinimizeBox = false;
        form.MaximizeBox = false;

        var list = new ListBox
        {
            Left = 12,
            Top = 12,
            Width = 536,
            Height = 330,
            Font = new Font("Consolas", 10f)
        };

        foreach (var spell in knownSpells)
            list.Items.Add($"L{spell.Level} {spell.Name}");

        var moreInfo = new Button { Text = "More info", Left = 392, Top = 354, Width = 75 };
        var close = new Button { Text = "Close", Left = 473, Top = 354, Width = 75, DialogResult = DialogResult.Cancel };

        void ShowSelectedSpellInfo()
        {
            if (list.SelectedIndex < 0 || list.SelectedIndex >= knownSpells.Count)
                return;

            var spell = knownSpells[list.SelectedIndex];
            var details = new List<string>
            {
                $"Name: {spell.Name}",
                $"Class: {(spell.Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? WizardryRules.SpellSchoolName(spell.SpellClass, true) : spell.SpellClass.ToString())}",
                $"Level: {spell.Level}",
                $"Cast context: {spell.CastContext}",
                $"Range type: {spell.RangeType}",
                $"Targeting: {spell.Targeting}",
                $"Target scope: {spell.TargetingScope}",
                $"Effect type: {spell.EffectType}",
                $"Description: {spell.Description}"
            };

            if (!string.IsNullOrWhiteSpace(spell.EffectDescription))
                details.Add($"Effect: {spell.EffectDescription}");

            ViewerMessage.Show(form, $"Spell Info - {spell.Name}", string.Join(Environment.NewLine, details), textAlign: ContentAlignment.MiddleLeft);
        }

        moreInfo.Click += (_, _) => ShowSelectedSpellInfo();
        form.Controls.Add(list);
        form.Controls.Add(moreInfo);
        form.Controls.Add(close);
        form.CancelButton = close;
        OldStyleDialog.Apply(form, list, onSelect: ShowSelectedSpellInfo, selectLabel: "MORE INFO");

        form.ShowDialog(this);
    }

    private void WizardryIdentifyAction(Character c)
    {
        if (!WizardryIdentification.IsBishop(c))
        {
            SayOnBoth("Identify", "Only a Bishop can identify items. A shop will do it for half the item's value.");
            return;
        }

        var unknown = c.Inventory.Where(i => !i.IsIdentified).ToList();
        if (unknown.Count == 0)
        {
            SayOnBoth("Identify", "No unidentified items in the inventory.");
            return;
        }

        var choice = PromptChoice($"Identify ({WizardryIdentification.IdentifyChancePercent(c.Level)}% chance)", unknown.Select(i => i.DisplayName).ToList());
        if (choice is not { } idx || idx < 0 || idx >= unknown.Count)
            return;

        var item = unknown[idx];
        var outcome = WizardryIdentification.TryBishopIdentify(c, item, Random.Shared);
        _characterRepository.Save(c);
        SayOnBoth("Identify", outcome switch
        {
            IdentifyOutcome.Identified => $"{c.Name} identifies the item: {item.Name}.",
            IdentifyOutcome.EquippedCursed => $"Oops! {c.Name} equips {item.Name}, and it is cursed!",
            _ => $"{c.Name} cannot identify the {item.DisplayName}."
        });
    }

    private void IdentifyAction()
    {
        var c = GetCharacter();
        if (c == null)
            return;

        if (c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
        {
            WizardryIdentifyAction(c);
            return;
        }

        var entries = new List<(string Label, Item Item)>();
        var updatedHumanControlMetadata = false;

        foreach (var kv in c.Equipment)
        {
            if (kv.Value != null)
            {
                if (Adnd.Core.Items.PotionOfHumanControl.IsPotionOfHumanControl(kv.Value)
                    && !Adnd.Core.Items.PotionOfHumanControl.TryGetAssignedControlRoll(kv.Value, out _))
                {
                    Adnd.Core.Items.PotionOfHumanControl.EnsureAssignedControlRoll(kv.Value, sides => Random.Shared.Next(1, Math.Max(1, sides) + 1));
                    updatedHumanControlMetadata = true;
                }

                var label = kv.Value.Name;
                if (Adnd.Core.Items.PotionOfHumanControl.IsPotionOfHumanControl(kv.Value))
                    label = $"{label} [{Adnd.Core.Items.PotionOfHumanControl.GetDisplayDescriptor(kv.Value)}]";

                entries.Add(($"Equipped [{kv.Key}] {label}", kv.Value));
            }
        }

        foreach (var item in c.Inventory)
        {
            if (Adnd.Core.Items.PotionOfHumanControl.IsPotionOfHumanControl(item)
                && !Adnd.Core.Items.PotionOfHumanControl.TryGetAssignedControlRoll(item, out _))
            {
                Adnd.Core.Items.PotionOfHumanControl.EnsureAssignedControlRoll(item, sides => Random.Shared.Next(1, Math.Max(1, sides) + 1));
                updatedHumanControlMetadata = true;
            }

            var label = item.Name;
            if (Adnd.Core.Items.PotionOfHumanControl.IsPotionOfHumanControl(item))
                label = $"{label} [{Adnd.Core.Items.PotionOfHumanControl.GetDisplayDescriptor(item)}]";

            entries.Add(($"Inventory {label}", item));
        }

        if (updatedHumanControlMetadata)
            _characterRepository.Save(c);

        if (entries.Count == 0)
        {
            SayOnBoth("Identify", "No items to identify.");
            return;
        }

        var allItems = _itemRepository.LoadAll().ToList();

        using var form = new Form();
        form.Text = "Identify";
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.StartPosition = FormStartPosition.CenterParent;
        form.ClientSize = new Size(560, 420);
        form.MinimizeBox = false;
        form.MaximizeBox = false;

        var list = new ListBox
        {
            Left = 12,
            Top = 12,
            Width = 536,
            Height = 330,
            Font = new Font("Consolas", 10f)
        };

        foreach (var entry in entries)
            list.Items.Add(entry.Label);

        var moreInfo = new Button { Text = "More info", Left = 392, Top = 354, Width = 75 };
        var cancel = new Button { Text = "Cancel", Left = 473, Top = 354, Width = 75, DialogResult = DialogResult.Cancel };

        void ShowSelectedItemInfo()
        {
            if (list.SelectedIndex < 0 || list.SelectedIndex >= entries.Count)
                return;

            var selected = entries[list.SelectedIndex].Item;

            if (ItemSpecialAbilityParser.IsPotionOfDelusion(selected) && c.IsBard() && c.GetBardLevel() > 0)
            {
                var bardLevel = Math.Max(1, c.GetBardLevel());
                var chance = Math.Clamp(BardRules.GetLegendLoreItemKnowledgePercentage(bardLevel), 0, 100);
                var roll = Random.Shared.Next(1, 101);
                var success = roll <= chance;

                if (success)
                {
                    var appearedAs = ItemSpecialAbilityParser.TryGetDelusionDisguiseName(selected, out var disguise)
                        ? disguise
                        : selected.Name;

                    ItemSpecialAbilityParser.RevealDelusionIdentity(selected);
                    _characterRepository.Save(c);
                    RefreshView();

                    RuleApplicationInfo.Publish($"Bard legend/lore item knowledge identified potion delusion: roll {roll} <= {chance}% => Potion of Delusion (appeared as {appearedAs}).");
                    ViewerMessage.Show(form, "Item Info", $"Bard legend/lore succeeds ({roll} <= {chance}%).\nTrue identity revealed: Potion of Delusion (appeared as {appearedAs}).");
                }
                else
                {
                    RuleApplicationInfo.Publish($"Bard legend/lore item knowledge failed to identify potion delusion: roll {roll} > {chance}%. Appears as {selected.Name}.");
                    ViewerMessage.Show(form, "Item Info", $"Bard legend/lore fails ({roll} > {chance}%).\nThe potion still appears as {selected.Name}.");
                }

                return;
            }

            if (selected.Type == ItemType.Scroll
                && !selected.ScrollContentsKnown
                && !CanDetermineScrollContents(c, out var decipherAttemptMessage))
            {
                ViewerMessage.Show(form, "Item Info", string.IsNullOrWhiteSpace(decipherAttemptMessage)
                    ? "Magical cipher conceals this scroll's contents."
                    : decipherAttemptMessage);
                return;
            }

            if (selected.Type == ItemType.Scroll && !selected.ScrollContentsKnown)
            {
                selected.ScrollContentsKnown = true;
                selected.ScrollUnreadFadeChecked = true;
                selected.ScrollUnreadFadeChancePercent = 0;
                _characterRepository.Save(c);
            }

            var fromJson = allItems.FirstOrDefault(i => string.Equals(i.Name, selected.Name, StringComparison.OrdinalIgnoreCase));
            var item = fromJson ?? selected;
            var specialAbilities = selected.SpecialAbilities.Count > 0
                ? selected.SpecialAbilities
                : fromJson?.SpecialAbilities ?? item.SpecialAbilities;

            var details = new List<string>
            {
                $"Name: {item.Name}",
                $"Type: {item.Type}",
                $"Slot: {(item.Slot?.ToString() ?? "None")}",
                $"Cost: {item.Cost}",
                $"Weight: {item.Weight}",
                $"Status: {item.Status}",
                $"Shop buyable: {item.IsShopBuyable}",
                $"Armor class bonus: {item.ArmorClassBonus}",
                $"To hit bonus: {item.ToHitBonus}",
                $"Magic bonus: {item.MagicBonus}",
                $"Damage: {item.Damage}",
                $"Damage vs large: {item.DamageVsLarge}",
                $"Damage type: {(item.Type == ItemType.Weapon ? (string.IsNullOrWhiteSpace(item.DamageType) ? "Unknown" : item.DamageType) : "N/A")}",
                $"Special abilities: {(specialAbilities.Count > 0 ? string.Join(", ", specialAbilities) : "None")}",
                $"Description: {item.Description}",
                $"Source: {item.Source}",
                $"Version: {item.Version}"
            };

            if (string.Equals(item.Name, "Ring of Wizardry", StringComparison.OrdinalIgnoreCase))
            {
                var wizardryProfile = DescribeRingWizardryProfile(specialAbilities);
                details.Add($"Ring wizardry profile: {wizardryProfile}");
            }

            if (Adnd.Core.Items.PotionOfHumanControl.IsPotionOfHumanControl(selected))
                details.Add($"Human control type: {Adnd.Core.Items.PotionOfHumanControl.GetDisplayDescriptor(selected)}");

            if (item.AllowedClasses.Count > 0)
                details.Add("Allowed classes: " + string.Join(", ", item.AllowedClasses));

            using var picture = LoadItemPicture(item.Name);
            ViewerMessage.Show(form, $"Item Info - {item.Name}", string.Join(Environment.NewLine, details), ContentAlignment.MiddleCenter, picture);
        }

        // Item pictures live in Assets\Items\<source>\<name without non-word characters>.png; items without one show text only.
        // Variants fall back to their base weapon (Long Sword +1 -> Long Sword).
        static Image? LoadItemPicture(string name)
        {
            var root = Path.Combine(AppContext.BaseDirectory, "Assets", "Items");
            if (!Directory.Exists(root))
                return null;
            foreach (var candidate in ItemPictureNames(name))
            {
                var path = Directory.EnumerateFiles(root, candidate + ".png", SearchOption.AllDirectories).FirstOrDefault();
                if (path == null)
                    continue;
                using var stream = File.OpenRead(path);
                using var raw = Image.FromStream(stream);
                return new Bitmap(raw);   // copy, so the file is not left locked
            }
            return null;
        }

        static IEnumerable<string> ItemPictureNames(string name)
        {
            static string Key(string s) => System.Text.RegularExpressions.Regex.Replace(s, @"\W", "");
            yield return Key(name);

            var baseName = name.Split(',')[0];
            baseName = System.Text.RegularExpressions.Regex.Replace(baseName, @"\s*\(.*?\)", "");
            baseName = System.Text.RegularExpressions.Regex.Replace(baseName, @"\s+of\s+.*$", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            baseName = System.Text.RegularExpressions.Regex.Replace(baseName, @"\s*[+-]\d+\b.*$", "");
            baseName = System.Text.RegularExpressions.Regex.Replace(baseName, @"^(Cold Iron|Silver)\s+", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase).Trim();
            yield return Key(baseName);
            if (baseName.Equals("Sword", StringComparison.OrdinalIgnoreCase))
                yield return "LongSword";   // generic magic swords are drawn as long swords
        }

        moreInfo.Click += (_, _) => ShowSelectedItemInfo();

        form.Controls.Add(list);
        form.Controls.Add(moreInfo);
        form.Controls.Add(cancel);
        form.CancelButton = cancel;
        OldStyleDialog.Apply(form, list, onSelect: ShowSelectedItemInfo, selectLabel: "MORE INFO");

        form.ShowDialog(this);
    }

    private static string DescribeRingWizardryProfile(List<string> specialAbilities)
    {
        var profileEntry = specialAbilities
            .FirstOrDefault(a => a.StartsWith("RingWizardryProfile:", StringComparison.OrdinalIgnoreCase));

        if (string.IsNullOrWhiteSpace(profileEntry))
            return "Unrevealed (wear/equip to determine).";

        var idx = profileEntry.IndexOf(':');
        var key = idx >= 0 && idx < profileEntry.Length - 1
            ? profileEntry[(idx + 1)..].Trim().ToUpperInvariant()
            : string.Empty;

        return key switch
        {
            "W1" => "Doubles 1st-level spells/day.",
            "W2" => "Doubles 2nd-level spells/day.",
            "W3" => "Doubles 3rd-level spells/day.",
            "W12" => "Doubles 1st- and 2nd-level spells/day.",
            "W4" => "Doubles 4th-level spells/day.",
            "W5" => "Doubles 5th-level spells/day.",
            "W123" => "Doubles 1st- through 3rd-level spells/day.",
            "W45" => "Doubles 4th- and 5th-level spells/day.",
            _ => $"Unknown profile ({key})."
        };
    }

    private void TradeAction()
    {
        var giver = GetCharacter();
        if (giver == null)
            return;

        var members = GetPartyCharacters();
        var recipients = members
            .Where(m => !string.Equals(m.Name, giver.Name, StringComparison.OrdinalIgnoreCase))
            .ToList();

        if (recipients.Count == 0)
        {
            SayOnBoth("Trade", "No other party member to trade with.");
            return;
        }

        var recipientIdx = PromptChoice("Trade With", recipients.Select(r =>         $"{r.Name} ({r.GetClassesDisplayText()})").ToList());
        if (!recipientIdx.HasValue)
            return;

        var receiver = recipients[recipientIdx.Value];

        var tradeModes = new List<string> { "Item", "Gold" };
        var tradeModeIdx = PromptChoice("Trade Type", tradeModes);
        if (!tradeModeIdx.HasValue)
            return;

        if (tradeModeIdx.Value == 1)
        {
            if (giver.GoldPieces <= 0)
            {
                SayOnBoth("Trade", $"{giver.Name} has no gold to trade.");
                return;
            }

            var amountToTrade = PromptNumberInput("Trade Gold", "Enter gold amount:", 1, (int)Math.Min(giver.GoldPieces, int.MaxValue));
            if (!amountToTrade.HasValue)
                return;

            var goldToTrade = amountToTrade.Value;

            giver.GoldPieces -= goldToTrade;
            receiver.GoldPieces += goldToTrade;

            _characterRepository.Save(giver);
            _characterRepository.Save(receiver);

            RefreshView();
            SayOnBoth("Trade", $"Traded {goldToTrade} gp from {giver.Name} to {receiver.Name}.");
            return;
        }

        if (giver.Inventory.Count == 0)
        {
            SayOnBoth("Trade", "No items to trade.");
            return;
        }

        var itemIdx = PromptChoice("Choose Item", giver.Inventory.Select(i => giver.Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? i.DisplayName : $"{i.DisplayName} (Wt {i.Weight})").ToList());
        if (!itemIdx.HasValue)
            return;

        var item = giver.Inventory[itemIdx.Value];

        if (!receiver.CanCarry(item))
        {
            SayOnBoth("Trade", receiver.CannotCarryMessage);
            return;
        }

        giver.Inventory.Remove(item);
        receiver.Inventory.Add(item);

        _characterRepository.Save(giver);
        _characterRepository.Save(receiver);

        RefreshView();

        SayOnBoth("Trade", $"Traded {item.DisplayName} from {giver.Name} to {receiver.Name}.");
    }

    private int? PromptNumberInput(string title, string labelText, int min, int max)
    {
        using var form = new Form();
        form.Text = title;
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.StartPosition = FormStartPosition.CenterParent;
        form.ClientSize = new Size(420, 140);
        form.MinimizeBox = false;
        form.MaximizeBox = false;

        var label = new Label
        {
            Left = 12,
            Top = 14,
            Width = 396,
            Height = 24,
            Text = $"{labelText} ({min}-{max})"
        };

        var input = new TextBox
        {
            Left = 12,
            Top = 46,
            Width = 396
        };

        var ok = new Button { Text = "OK", Left = 252, Top = 90, Width = 75, DialogResult = DialogResult.OK };
        var cancel = new Button { Text = "Cancel", Left = 333, Top = 90, Width = 75, DialogResult = DialogResult.Cancel };

        form.Controls.Add(label);
        form.Controls.Add(input);
        form.Controls.Add(ok);
        form.Controls.Add(cancel);
        form.AcceptButton = ok;
        form.CancelButton = cancel;
        OldStyleDialog.Apply(form, label, input);

        form.Shown += (_, _) => input.Focus();

        var result = form.ShowDialog(this);
        if (result != DialogResult.OK)
            return null;

        if (!int.TryParse((input.Text ?? string.Empty).Trim(), out var value))
            return null;

        if (value < min || value > max)
            return null;

        return value;
    }
}
