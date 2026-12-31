using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Config;
using Adnd.Core.Diagnostics;
using Adnd.Core.Dices;
using Adnd.Core.Items;
using Adnd.Core.Monsters;
using Adnd.Data.Characters;
using Adnd.Data.Eldoria;
using Adnd.Data.Monsters;
using Adnd.Game.Combat;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Adnd.Game;

/// <summary>
/// Eldoria: the AD&D overland, drawn by three.js inside WebView2. The page owns movement and scenery; the
/// game rules stay in C#, so the page only reports (ready, position, exit) and is told who is in the party.
/// </summary>
public sealed class EldoriaForm : Form
{
    private const string Host = "eldoria.local";
    private const string SpellHost = "spells.eldoria.local";
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill };
    private readonly List<Character> _members;
    private readonly int _seed;
    private readonly Random _random = new();
    private readonly CharacterRepository _characterRepository = new("Data/Characters");
    private CombatCoordinator? _combat;
    private EldoriaCharacterSheet? _sheetInstance;
    private EldoriaCharacterSheet _sheet => _sheetInstance ??= new EldoriaCharacterSheet(_characterRepository, _partyRepository);
    private OutdoorEncounterTable? _table;

    private const int MaxRerolls = 20;
    public EldoriaForm(IReadOnlyList<Character> members, int seed = 1, System.Drawing.PointF? startAt = null, string? ignorePlace = null)
    {
        _members = members.ToList();
        _seed = seed;
        _startAt = startAt;
        _ignorePlace = ignorePlace;
        Text = "Eldoria";
        BackColor = System.Drawing.Color.Black;
        KeyPreview = false;
        Controls.Add(_web);
        Load += async (_, _) => await InitializeAsync();
        Shown += (_, _) => ModernUi.Enter();
        GameRulesProvider.Current.InEldoria = true;
        FormClosed += (_, _) => { ModernUi.Leave(); GameRulesProvider.Current.InEldoria = false; };
    }

    public System.Drawing.PointF LastPosition { get; private set; }

    // Set when the party chose to walk into a building (a TownWalk place id) instead of leaving Eldoria.
    public string? PlaceId { get; private set; }
    public System.Drawing.PointF PlaceAt { get; private set; }
    private System.Drawing.PointF? _startAt;
    private readonly string? _ignorePlace;
    private const double _startHeading = Math.PI;

    private async System.Threading.Tasks.Task InitializeAsync()
    {
        try
        {
            var userData = Path.Combine(Path.GetTempPath(), "RetroDungeon.WebView2");
            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: userData);
            await _web.EnsureCoreWebView2Async(env);

            var folder = Path.Combine(AppContext.BaseDirectory, "Eldoria", "web");
            _web.CoreWebView2.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.Allow);
            var spellPictures = Path.Combine(AppContext.BaseDirectory, "Assets", "Spells");
            if (Directory.Exists(spellPictures))
                _web.CoreWebView2.SetVirtualHostNameToFolderMapping(SpellHost, spellPictures, CoreWebView2HostResourceAccessKind.Allow);
            _web.CoreWebView2.Settings.AreDevToolsEnabled = true;
            _web.CoreWebView2.WebMessageReceived += OnMessage;
            var layout = JsonSerializer.Serialize(GameRulesProvider.Current.EldoriaPanelLayout ?? new Dictionary<string, string>());
            await _web.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync($"globalThis.__eldoriaLayout = {layout};");
            _web.CoreWebView2.Navigate($"https://{Host}/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this,
                "Eldoria needs the Microsoft Edge WebView2 runtime.\n\n" + ex.Message,
                "Eldoria", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            Close();
        }
    }

    private void OnMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        using var doc = JsonDocument.Parse(e.WebMessageAsJson);
        var root = doc.RootElement;
        switch (root.GetProperty("type").GetString())
        {
            case "ready":
                SendParty();
                SendSpellTips();
                break;
            case "position":
                LastPosition = new System.Drawing.PointF(
                    root.GetProperty("x").GetSingle(), root.GetProperty("z").GetSingle());
                break;
            case "encounterCheck":
                if (_encounterOpen) break;
                var terrain = root.GetProperty("terrain").GetString() ?? "Plain";
                var dungeonLevel = root.TryGetProperty("dungeon", out var dl) && dl.ValueKind == JsonValueKind.Number ? dl.GetInt32() : 0;
                var lair = root.TryGetProperty("lair", out var lr) && lr.ValueKind == JsonValueKind.True;
                var zone = root.TryGetProperty("zone", out var zn) && zn.ValueKind == JsonValueKind.String ? zn.GetString() ?? "" : "";
                var forceName = root.TryGetProperty("forceName", out var fn) && fn.ValueKind == JsonValueKind.String ? fn.GetString() : null;
                var forceCount = root.TryGetProperty("forceCount", out var fc) && fc.ValueKind == JsonValueKind.Number ? fc.GetInt32() : 0;
                var northwatchRoad = root.TryGetProperty("northwatchRoad", out var nr) && nr.ValueKind == JsonValueKind.True;
                var northeast = root.TryGetProperty("northeast", out var ne) && ne.ValueKind == JsonValueKind.True;
                var nearNorthwatch = root.TryGetProperty("nearNorthwatch", out var nn) && nn.ValueKind == JsonValueKind.True;
                var night = root.TryGetProperty("night", out var nt) && nt.ValueKind == JsonValueKind.True;
                BeginInvoke(() => HandleEncounterCheck(terrain, dungeonLevel, lair, zone, forceName, forceCount, northwatchRoad, northeast, nearNorthwatch, night));
                break;
            case "trap":
                if (_encounterOpen) break;
                var trapKind = root.GetProperty("kind").GetString() ?? "pit";
                var trapLevel = root.TryGetProperty("level", out var tl) && tl.ValueKind == JsonValueKind.Number ? tl.GetInt32() : 1;
                BeginInvoke(() => HandleTrap(trapKind, trapLevel));
                break;
            case "settings":
                _combatDialogs = !root.TryGetProperty("combatDialogs", out var cd) || cd.ValueKind != JsonValueKind.False;
                _combatLogPanel = root.TryGetProperty("combatLog", out var cl) && cl.ValueKind == JsonValueKind.True;
                break;
            case "panelLayout":
                var key = root.TryGetProperty("key", out var layoutKey) ? layoutKey.GetString() : null;
                var value = root.TryGetProperty("value", out var layoutValue) ? layoutValue.GetString() : null;
                if (key != null && value != null && value.Length <= 256 &&
                    (key is "eldoria.combatLogBox" or "eldoria.combatLogCollapsed" ||
                     new[] { "hud", "log", "fxbar", "help", "map" }.Any(name =>
                         key == "eldoria.panel." + name || key == "eldoria.pos." + name || key == "eldoria.size." + name)))
                {
                    GameRulesProvider.Current.EldoriaPanelLayout ??= new Dictionary<string, string>();
                    if (!GameRulesProvider.Current.EldoriaPanelLayout.TryGetValue(key, out var previous) || previous != value)
                    {
                        GameRulesProvider.Current.EldoriaPanelLayout[key] = value;
                        GameRulesProvider.Save();
                    }
                }
                break;
            case "oldstyleui":
                GameRulesProvider.Current.UIOldStyle = root.TryGetProperty("value", out var os) && os.ValueKind == JsonValueKind.True;
                GameRulesProvider.Save();
                break;
            case "minimapui":
                GameRulesProvider.Current.AdndMinimap = root.TryGetProperty("value", out var mm) && mm.ValueKind == JsonValueKind.True;
                GameRulesProvider.Save();
                break;
            case "ruleinfo":
                var showRuleInfo = root.TryGetProperty("show", out var sr) && sr.ValueKind == JsonValueKind.True;
                BeginInvoke(() => RuleApplicationInfoRuntime.SetEnabled(showRuleInfo));
                break;
            case "roundDone":
                _roundDone = true;
                break;
            case "enterPlace":
                if (_encounterOpen) break;
                PlaceId = root.GetProperty("id").GetString();
                PlaceAt = new System.Drawing.PointF(root.GetProperty("x").GetSingle(), root.GetProperty("z").GetSingle());
                BeginInvoke(Close);
                break;
            case "camp":
                if (_encounterOpen) break;
                BeginInvoke(OpenCamp);
                break;
            case "campAction":
                var campAct = root.GetProperty("action").GetString() ?? "leave";
                var campWho = root.TryGetProperty("who", out var cw) && cw.ValueKind == JsonValueKind.Number ? cw.GetInt32() : -1;
                var campHours = root.TryGetProperty("hours", out var ch) && ch.ValueKind == JsonValueKind.Number ? ch.GetInt32() : 1;
                var campOrder = root.TryGetProperty("order", out var co) && co.ValueKind == JsonValueKind.Array
                    ? co.EnumerateArray().Select(x => x.GetInt32()).ToList() : new List<int>();
                var campX = root.TryGetProperty("x", out var cx) && cx.ValueKind == JsonValueKind.Number ? cx.GetDouble() : double.NaN;
                var campZ = root.TryGetProperty("z", out var cz) && cz.ValueKind == JsonValueKind.Number ? cz.GetDouble() : double.NaN;
                var campOutdoors = root.TryGetProperty("outdoors", out var cout) && cout.ValueKind == JsonValueKind.True;
                BeginInvoke(() => HandleCampAction(campAct, campWho, campHours, campOrder, campX, campZ, campOutdoors));
                break;
            case "searchArea":
                if (_encounterOpen) break;
                var searchX = root.TryGetProperty("x", out var sx) && sx.ValueKind == JsonValueKind.Number ? sx.GetDouble() : double.NaN;
                var searchZ = root.TryGetProperty("z", out var sz) && sz.ValueKind == JsonValueKind.Number ? sz.GetDouble() : double.NaN;
                var searchOutdoors = root.TryGetProperty("outdoors", out var sout) && sout.ValueKind == JsonValueKind.True;
                BeginInvoke(() => Post(new { type = "log", text = SearchArea(searchX, searchZ, searchOutdoors) }));
                break;
            case "fly":
                if (_encounterOpen) break;
                var flyFrom = root.GetProperty("from").GetString() ?? "";
                var flyTo = root.GetProperty("to").GetString() ?? "";
                BeginInvoke(() => HandleFly(flyFrom, flyTo));
                break;
            case "flyTime":
                var flyLeft = root.TryGetProperty("seconds", out var fs) && fs.ValueKind == JsonValueKind.Number ? fs.GetDouble() : 0;
                BeginInvoke(() => SaveFlySeconds(flyLeft));
                break;
            case "fall":
                var meters = root.TryGetProperty("meters", out var fm) && fm.ValueKind == JsonValueKind.Number ? fm.GetDouble() : 0;
                BeginInvoke(() => HandleFall(meters));
                break;
            case "buyHorse":
                if (_encounterOpen) break;
                var horseIndex = root.TryGetProperty("index", out var hi) && hi.ValueKind == JsonValueKind.Number ? hi.GetInt32() : -1;
                BeginInvoke(() => HandleBuyHorse(horseIndex));
                break;
            case "charOpen":
            case "charAction":
                if (_encounterOpen) break;
                var charMsg = root.Clone();
                BeginInvoke(() => HandleCharacterMessage(charMsg));
                break;
            case "buffEnd":
                var endName = root.TryGetProperty("name", out var en) ? en.GetString() ?? "" : "";
                var endKind = root.TryGetProperty("kind", out var ek) ? ek.GetString() ?? "" : "";
                var endAc = root.TryGetProperty("restoreAc", out var ea) && ea.ValueKind == JsonValueKind.Number ? ea.GetInt32() : 10;
                BeginInvoke(() => HandleBuffEnd(endName, endKind, endAc));
                break;
            case "lightTick":
                var tickMinutes = root.TryGetProperty("minutes", out var tm) && tm.ValueKind == JsonValueKind.Number ? tm.GetDouble() : 0;
                BeginInvoke(() => HandleLightTick(tickMinutes));
                break;
            case "exit":
                if (_encounterOpen) break;
                Close();
                break;
        }
    }

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    private static extern bool EnableWindow(IntPtr hWnd, bool enable);

    // While the encounter dialogs are open the 3D view stays usable (orbit and zoom only; the page blocks walking).
    private bool _encounterOpen;
    private System.Windows.Forms.Timer? _keepViewAlive;

    private void BeginEncounterView()
    {
        _encounterOpen = true;
        _keepViewAlive = new System.Windows.Forms.Timer { Interval = 150 };
        _keepViewAlive.Tick += (_, _) => { if (IsHandleCreated) EnableWindow(Handle, true); };
        _keepViewAlive.Start();
    }

    private void EndEncounterView()
    {
        _encounterOpen = false;
        _keepViewAlive?.Stop();
        _keepViewAlive?.Dispose();
        _keepViewAlive = null;
    }

    private const int FlyCostPerTraveler = 10;
    private const int HorseCost = 10;

    // Takes `total` gp from the party, split evenly; whoever is short is covered by the richest. False if the party lacks the gold.
    private bool TryPay(int total)
    {
        var payers = _members;
        if (payers.Count == 0 || payers.Sum(m => m.GoldPieces) < total)
            return false;

        var owed = payers.ToDictionary(m => m, _ => 0);
        var share = total / payers.Count;
        var left = total;
        foreach (var m in payers)
        {
            var pay = (int)Math.Min(share, m.GoldPieces);
            owed[m] = pay;
            left -= pay;
        }
        while (left > 0)
        {
            var richest = payers.OrderByDescending(m => m.GoldPieces - owed[m]).First();
            owed[richest]++;
            left--;
        }
        foreach (var m in payers)
        {
            if (owed[m] == 0) continue;
            m.GoldPieces -= owed[m];
            _characterRepository.Save(m);
        }
        return true;
    }

    // Dragonfly stations: 10 gp per traveler. Each member pays their own share, the richest cover anyone short.
    private void HandleFly(string from, string to)
    {
        int cost = FlyCostPerTraveler * _members.Count;
        if (!TryPay(cost))
        {
            Post(new { type = "flyDenied", text = $"The dragonfly keeper wants {cost} gp ({FlyCostPerTraveler} per traveler), but the party cannot afford it." });
            return;
        }
        Post(new { type = "flyApproved", from, to, text = $"The party pays {cost} gp ({FlyCostPerTraveler} per traveler) and climbs aboard." });
    }

    // Stables: a horse costs 10 gp. index -1 buys one for everybody who has none; the party's gold pays for it.
    private void HandleBuyHorse(int index)
    {
        var buyers = index < 0
            ? _members.Where(m => !m.HasHorse).ToList()
            : _members.Where((m, i) => i == index && !m.HasHorse).ToList();
        object Reply(string text) => new { type = "horses", mounted = _members.Select(m => m.HasHorse).ToArray(), text };
        if (buyers.Count == 0)
        {
            Post(Reply("There is nothing to buy: everyone already has a horse."));
            return;
        }

        var cost = HorseCost * buyers.Count;
        var plural = buyers.Count == 1 ? "" : "s";
        if (!TryPay(cost))
        {
            Post(Reply($"The stable master wants {cost} gp for {buyers.Count} horse{plural}, but the party only has {_members.Sum(m => m.GoldPieces)} gp."));
            return;
        }

        foreach (var m in buyers)
        {
            m.HasHorse = true;
            _characterRepository.Save(m);
        }
        Post(Reply($"The party pays {cost} gp for {buyers.Count} horse{plural} ({HorseCost} gp each)."));
    }

    private readonly Adnd.Data.Party.PartyRepository _partyRepository = new("Data/Party");

    private void SaveFlySeconds(double seconds)
    {
        var party = _partyRepository.Load();
        party.FlySecondsRemaining = Math.Max(0, seconds);
        _partyRepository.Save(party);
    }

    // The Fly spell ran out in mid-air: everyone falls and takes 1d6 per 3 meters (max 20d6).
    private void HandleFall(double meters)
    {
        try
        {
            var dice = Adnd.Core.Spells.Casting.Handlers.FlyHandler.FallDice(meters);
            Log($"[Fall] The party falls {meters:0} m ({dice}d6 damage each).");
            foreach (var c in _members.Where(m => !IsDown(m)))
            {
                var damage = Enumerable.Range(0, dice).Sum(_ => _random.Next(1, 7));
                c.CurrentHitPoints = Math.Max(0, c.CurrentHitPoints - damage);
                Log($"  {c.Name} takes {damage} damage.");
                if (c.CurrentHitPoints <= 0)
                {
                    c.AddStatus(CharacterStatus.Dead);
                    Log($"  {c.Name} dies!");
                }
                _characterRepository.Save(c);
            }

            SendStatus();
            if (_members.All(IsDown))
            {
                MessageBox.Show(this, "The party has fallen in Eldoria.", "Eldoria", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                Close();
                return;
            }
        }
        catch (Exception ex)
        {
            Log("Fall error: " + ex.Message);
        }

        Resume();
    }

    private void Post(object message) =>
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(message));

    // Spell names, data and Player's Handbook pictures (Assets\Spells\<Class>\<Name>.png) for the combat log tooltips.
    private void SendSpellTips()
    {
        var pictures = Path.Combine(AppContext.BaseDirectory, "Assets", "Spells");
        var rules = GameRulesProvider.Current.Rules;
        var spells = new Adnd.Data.Spells.SpellRepository().LoadAll()
            .Where(s => s.Ruleset == rules && !string.IsNullOrWhiteSpace(s.Name))
            .Select(s =>
            {
                var folder = s.SpellClass == Adnd.Core.Spells.SpellClass.MagicUser ? "Magic-User" : s.SpellClass.ToString();
                var fileName = string.Concat(s.Name.Select(ch => ch == ':' ? ',' : ch)); // "Power Word: Stun" -> "Power Word, Stun.png"
                var file = Path.Combine(pictures, folder, fileName + ".png");
                var info = new List<string>
                {
                    $"{s.SpellClass} level {s.Level}",
                    $"Cast context: {s.CastContext}",
                    $"Range: {s.RangeType}; targeting: {s.Targeting} ({s.TargetingScope})",
                    $"Effect type: {s.EffectType}",
                    s.Description
                };
                if (!string.IsNullOrWhiteSpace(s.EffectDescription)) info.Add($"Effect: {s.EffectDescription}");
                return new
                {
                    name = s.Name,
                    cls = s.SpellClass.ToString(),
                    info = string.Join("\n", info.Where(x => !string.IsNullOrWhiteSpace(x))),
                    img = File.Exists(file)
                        ? $"https://{SpellHost}/{Uri.EscapeDataString(folder)}/{Uri.EscapeDataString(fileName)}.png"
                        : null
                };
            })
            .ToList();
        Post(new { type = "spells", spells });
    }

    private bool _inCamp;

    // C in Eldoria: the page shows its own camp screen; this sends it the party table.
    private void OpenCamp()
    {
        _inCamp = true;
        Post(new { type = "campmenu", rows = PartyRows() });
    }

    private void LeaveCamp()
    {
        _inCamp = false;
        SendStatus();
        var left = _partyRepository.Load().FlySecondsRemaining;
        Post(new { type = "flyspell", seconds = left, text = left > 0 ? $"The party can fly for {left:0} more seconds (Space climbs, X descends)." : (string?)null });
        _web.Focus();
    }

    // The camp screen's buttons: inspect or equip one member (or all), reorder the line-up, rest, leave.
    private void HandleCampAction(string action, int who, int hours, List<int> order, double x, double z, bool outdoors)
    {
        if (!_inCamp)
            return;

        var names = _members.Select(m => m.Name).ToList();
        string? notice = null;
        switch (action)
        {
            case "leave":
                LeaveCamp();
                return;
            case "inspect":
            case "equip":
                if (who >= 0 && who < names.Count)
                {
                    using var inspect = new CampCharacterInspectForm(names[who], names) { StartWithEquip = action == "equip" };
                    inspect.ShowDialog(this);
                    ReloadMembers();
                }
                break;
            case "equipAll":
                foreach (var name in names)
                {
                    using var all = new CampCharacterInspectForm(name, names) { StartEquipSlots = true };
                    all.ShowDialog(this);
                    if (all.EquipSlotsAborted)
                        break;
                }
                ReloadMembers();
                break;
            case "reorder":
                if (ApplyOrder(order))
                    return;
                break;
            case "rest":
                Rest(Math.Clamp(hours, 1, 72));
                return;
            case "search":
                notice = SearchArea(x, z, outdoors);
                break;
            case "useKey":
                var party = _partyRepository.Load();
                var wasOpen = party.EastwatchGateOpen;
                notice = EastwatchActions.UseKey(party, _members, x, z, outdoors);
                if (!wasOpen && party.EastwatchGateOpen)
                {
                    _partyRepository.Save(party);
                    Post(new { type = "eastwatchGate", open = true });
                }
                break;
        }

        Post(new { type = "campmenu", rows = PartyRows(), notice });
        _web.Focus();
    }

    private string SearchArea(double x, double z, bool outdoors)
    {
        var party = _partyRepository.Load();
        var text = EastwatchActions.Search(party, _members, x, z, outdoors, out var finder);
        if (finder != null)
        {
            _characterRepository.Save(finder);
            _partyRepository.Save(party);
        }
        return text;
    }

    // The camp's inspect dialog works on its own copies of the characters and saves them; take those back so a
    // light lit (or an item changed) there is what burns down and shows on the figures.
    private void ReloadMembers()
    {
        var saved = _characterRepository.GetAll().ToList();
        for (var i = 0; i < _members.Count; i++)
        {
            var fresh = saved.FirstOrDefault(c => string.Equals(c.Name, _members[i].Name, StringComparison.OrdinalIgnoreCase));
            if (fresh != null)
                ((List<Character>)_members)[i] = fresh;
        }

        SendHeld();
    }

    // Resting: every living member heals 1 HP per hour (up to their maximum); the page moves the clock and plays the camp.
    private void Rest(int hours)
    {
        var healed = new List<object>();
        var faded = new List<string>();
        foreach (var m in _members)
        {
            if (m.Ruleset != Adnd.Core.Config.Ruleset.Wizardry)
                CampCharacterInspectForm.ApplyUnreadScrollFadeForCharacter(m, faded, _characterRepository);
            if (IsDown(m))
                continue;
            var gain = Math.Max(0, Math.Min(hours, m.MaxHitPoints - m.CurrentHitPoints));
            if (gain <= 0)
                continue;
            m.CurrentHitPoints += gain;
            _characterRepository.Save(m);
            healed.Add(new { name = m.Name, amount = gain });
        }

        foreach (var text in faded)
            Post(new { type = "log", text });
        Post(new { type = "rest", hours, healed, rows = PartyRows() });
    }

    // Moves members to the order picked on the page (indexes into the current line-up).
    private bool ApplyOrder(List<int> order)
    {
        var list = (List<Character>)_members;
        if (order.Count != list.Count || order.Distinct().Count() != list.Count || order.Any(i => i < 0 || i >= list.Count))
            return false;
        var picked = order.Select(i => list[i]).ToList();
        if (picked.SequenceEqual(list))
            return false;

        list.Clear();
        list.AddRange(picked);
        var party = _partyRepository.Load();
        party.Members = list.Select(m => m.Name).ToList();
        _partyRepository.Save(party);
        _startAt = LastPosition;
        SendParty();
        Log("The party order is updated.");
        Post(new { type = "campmenu", rows = PartyRows() });
        return true;
    }

    private bool _roundDone;

    private static readonly System.Text.RegularExpressions.Regex AttackVerb = new(
        @"\b(?<verb>hits|misses)\b", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex WeaponText = new(
        @"\bwith (?<w>[^(.,!]+?)(?= \(| for |[.,!]|$)", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex CastVerb = new(
        @"\bcasts (?<spell>[A-Za-z' \-]+?)(?=[!.,:(]|$| but\b| on\b| at\b)", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex DamageText = new(
        @"for (?<dmg>\d+) damage", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex HealText = new(
        @"healed for (?<n>\d+) HP", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex HpChange = new(
        @"HP (?<a>\d+)->(?<b>\d+)", System.Text.RegularExpressions.RegexOptions.Compiled);

    private sealed class SpellStep
    {
        public string t { get; init; } = "spell";
        public string spell { get; init; } = "";
        public string fs { get; init; } = "";
        public int fi { get; init; }
        public string ts { get; init; } = "";
        public int ti { get; init; }
        public int heal { get; set; }
        public int power { get; set; }
        public List<int> missiles { get; } = new();
        public int missileCount { get; set; }
    }

    private static readonly System.Text.RegularExpressions.Regex MissileCount = new(
        @"(?<n>\d+) missile\(s\)", System.Text.RegularExpressions.RegexOptions.Compiled);
    private static readonly System.Text.RegularExpressions.Regex MissileLine = new(
        @"Missile \d+:", System.Text.RegularExpressions.RegexOptions.Compiled);

    // How much healing or damage a message reports; it sets the size of the spell effect.
    private static (int heal, int power) Magnitude(string message)
    {
        var heal = HealText.Match(message);
        if (heal.Success)
            return (int.Parse(heal.Groups["n"].Value), int.Parse(heal.Groups["n"].Value));
        var hp = HpChange.Match(message);
        if (hp.Success)
            return (0, Math.Max(0, int.Parse(hp.Groups["a"].Value) - int.Parse(hp.Groups["b"].Value)));
        var damage = DamageText.Match(message);
        return (0, damage.Success ? int.Parse(damage.Groups["dmg"].Value) : 0);
    }

    private static readonly string[] KnownSpellWords =
        { "Insect Plague", "Summon Insects", "Wall of Fire", "Fire Wall", "Blade Barrier" };

    // Finds the longest known name in the text: ("p"|"m", index) or null.
    private static (string side, int index)? FindName(string text, IReadOnlyList<string> party, IReadOnlyList<string> monsters)
    {
        (string side, int index)? best = null;
        var bestLength = 0;
        for (var i = 0; i < party.Count; i++)
            if (party[i].Length > bestLength && text.Contains(party[i], StringComparison.Ordinal))
                (best, bestLength) = (("p", i), party[i].Length);
        for (var i = 0; i < monsters.Count; i++)
            if (monsters[i].Length > bestLength && text.Contains(monsters[i], StringComparison.Ordinal))
                (best, bestLength) = (("m", i), monsters[i].Length);
        return best;
    }

    // Turns the round's text events into animation steps and waits while the page plays them.
    private void OnRoundNarrated(CombatSession session, IReadOnlyList<Adnd.Core.Combat.Events.CombatEvent> events)
    {
        if (_web.CoreWebView2 == null || IsDisposed)
            return;

        var party = _members.Select(m => m.Name).ToList();
        var monsters = session.Monsters.Select(m => m.DisplayName).ToList();

        // Spells that last several rounds keep showing until the game says they have ended.
        var lingering = new (string Kind, Adnd.Core.Combat.Sessions.MonsterStatus Status)[]
        {
            ("fire", Adnd.Core.Combat.Sessions.MonsterStatus.WallOfFire),
            ("insects", Adnd.Core.Combat.Sessions.MonsterStatus.SummonInsects),
            ("fog", Adnd.Core.Combat.Sessions.MonsterStatus.DeathFog),
            ("inferno", Adnd.Core.Combat.Sessions.MonsterStatus.IncendiaryCloud),
            ("blind", Adnd.Core.Combat.Sessions.MonsterStatus.Blinded),
        }
        .Select(l => new
        {
            kind = l.Kind,
            monsters = session.Monsters.Select((m, i) => (m, i))
                .Where(x => x.m.IsAlive && x.m.HasStatus(l.Status)).Select(x => x.i).ToArray()
        })
        .Where(l => l.monsters.Length > 0)
        .ToList();

        // Buffs on party members, shown around them while the game keeps them active.
        var buffs = new List<(string Kind, Func<Character, bool> Has)>
        {
            ("bless", c => session.IsBlessed(c.Name)),
            ("barkskin", c => session.GetBarkskinRounds(c.Name) > 0),
            ("strength", c => session.GetStrengthBuffRounds(c.Name) > 0),
            ("haste", c => session.IsHasted(c.Name)),
            ("mirror", c => session.GetMirrorImageRounds(c.Name) > 0),
            ("invis2", c => session.GetImprovedInvisibilityRounds(c.Name) > 0),
            ("invis", c => session.GetImprovedInvisibilityRounds(c.Name) <= 0
                && (c.HasStatus(Adnd.Core.Characters.CharacterStatus.Invisible) || session.InvisiblyBuffedPartyMembers.Contains(c.Name))),
        }
        .Select(b => new
        {
            kind = b.Kind,
            members = _members.Select((c, i) => (c, i)).Where(x => b.Has(x.c)).Select(x => x.i).ToArray()
        })
        .Where(b => b.members.Length > 0)
        .ToList();
        // Statuses that stay on a monster for a while get a visible mark until they end.
        var statusKinds = new (string Kind, Adnd.Core.Combat.Sessions.MonsterStatus Status)[]
        {
            ("charm", Adnd.Core.Combat.Sessions.MonsterStatus.Charmed),
            ("sleep", Adnd.Core.Combat.Sessions.MonsterStatus.Asleep),
            ("sleep", Adnd.Core.Combat.Sessions.MonsterStatus.Unconscious),
            ("confuse", Adnd.Core.Combat.Sessions.MonsterStatus.Confused),
            ("maze", Adnd.Core.Combat.Sessions.MonsterStatus.Mazed),
            ("stun", Adnd.Core.Combat.Sessions.MonsterStatus.Stunned),
            ("fear", Adnd.Core.Combat.Sessions.MonsterStatus.Panicked),
            ("fear", Adnd.Core.Combat.Sessions.MonsterStatus.Feared),
            ("hold", Adnd.Core.Combat.Sessions.MonsterStatus.Paralyzed),
            ("web", Adnd.Core.Combat.Sessions.MonsterStatus.Webbed),
            ("entangle", Adnd.Core.Combat.Sessions.MonsterStatus.Entangled),
            ("snare", Adnd.Core.Combat.Sessions.MonsterStatus.Snared),
            ("slow", Adnd.Core.Combat.Sessions.MonsterStatus.Slowed),
            ("curse", Adnd.Core.Combat.Sessions.MonsterStatus.Cursed),
            ("faerie", Adnd.Core.Combat.Sessions.MonsterStatus.FaerieFire),
            ("poison", Adnd.Core.Combat.Sessions.MonsterStatus.Poisoned),
            ("silence", Adnd.Core.Combat.Sessions.MonsterStatus.Silenced),
            ("feeble", Adnd.Core.Combat.Sessions.MonsterStatus.Feebleminded),
        };
        var marks = statusKinds.GroupBy(s => s.Kind)
            .Select(grp => new
            {
                kind = grp.Key,
                monsters = session.Monsters.Select((m, i) => (m, i))
                    .Where(x => x.m.IsAlive && grp.Any(s => x.m.HasStatus(s.Status))).Select(x => x.i).ToArray()
            })
            .Where(m => m.monsters.Length > 0)
            .ToList();
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { type = "linger", list = lingering, party = buffs, marks }));

        var steps = new List<object>();
        var seconds = 0.0;
        SpellStep? lastSpell = null;

        foreach (var message in events.Select(e => e.Message))
        {
            var cast = CastVerb.Match(message);
            var keyword = KnownSpellWords.FirstOrDefault(w => message.Contains(w, StringComparison.OrdinalIgnoreCase));
            if (cast.Success || keyword != null)
            {
                var spell = keyword ?? cast.Groups["spell"].Value.Trim();
                var caster = FindName(cast.Success ? message[..cast.Index] : message, party, monsters);
                if (caster == null)
                    continue;
                var rest = cast.Success ? message[cast.Index..] : message;
                var target = FindName(rest, party, monsters);
                seconds += 3;
                var spellStep = new SpellStep
                {
                    spell = spell,
                    fs = caster.Value.side,
                    fi = caster.Value.index,
                    ts = target?.side ?? (caster.Value.side == "p" ? "m" : "p"),
                    ti = target?.index ?? -1
                };
                var (healed, power) = Magnitude(message);
                spellStep.heal = healed;
                spellStep.power = power;
                var count = MissileCount.Match(message);
                if (count.Success)
                    spellStep.missileCount = int.Parse(count.Groups["n"].Value);
                steps.Add(spellStep);
                lastSpell = spellStep;
                continue;
            }

            // Each missile line names the creature that missile flies to.
            if (lastSpell != null && MissileLine.IsMatch(message))
            {
                var hit = FindName(message, party, monsters);
                if (hit != null)
                    lastSpell.missiles.Add(hit.Value.index);
            }

            // Damage lines that follow a cast add to the size of that spell's effect.
            if (lastSpell != null && !AttackVerb.IsMatch(message))
                lastSpell.power += Magnitude(message).power;
            else
                lastSpell = null;

            var verb = AttackVerb.Match(message);
            if (!verb.Success)
                continue;
            var from = FindName(message[..verb.Index], party, monsters);
            var to = FindName(message[verb.Index..], party, monsters);
            if (from == null || to == null)
                continue;
            var damage = DamageText.Match(message);
            var weapon = WeaponText.Match(message);
            seconds += 1.2;
            steps.Add(new
            {
                t = verb.Groups["verb"].Value == "hits" ? "hit" : "miss",
                fs = from.Value.side, fi = from.Value.index,
                ts = to.Value.side, ti = to.Value.index,
                dmg = damage.Success ? int.Parse(damage.Groups["dmg"].Value) : 0,
                weapon = weapon.Success ? weapon.Groups["w"].Value.Trim() : ""
            });
        }

        if (steps.Count == 0)
        {
            SendStatus();
            return;
        }

        _roundDone = false;
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            type = "round",
            steps,
            monstersAlive = session.Monsters.Select(m => m.IsAlive).ToArray()
        }));

        // The dialog is modal, so keep the message loop running while the animation plays.
        var deadline = DateTime.UtcNow.AddSeconds(Math.Min(600, 10 + seconds * 4));
        while (!_roundDone && !IsDisposed && DateTime.UtcNow < deadline)
        {
            System.Windows.Forms.Application.DoEvents();
            System.Threading.Thread.Sleep(15);
        }

        // Spells and attacks change HP, AC and statuses (Invisible, Asleep...): update the party table now.
        SendStatus();
    }

    private readonly CharacterSavingThrowService _saves = new();

    // Dungeon traps: the page springs them and the rules (saves, damage, poison) are resolved here.
    private async void HandleTrap(string kind, int level)
    {
        try
        {
            var alive = _members.Where(m => !IsDown(m)).ToList();
            if (alive.Count == 0) { Resume(); return; }
            var mult = Math.Max(1, level);

            // Trap messages go to both the page log and the combat log panel.
            void Log(string text)
            {
                this.Log(text);
                Post(new { type = "combatlog", title = "Trap", text });
            }

            void Fx(string fxKind, IEnumerable<Character> who)
            {
                var targets = new List<int>();
                for (var i = 0; i < _members.Count; i++)
                    if (who.Any(w => ReferenceEquals(w, _members[i]))) targets.Add(i);
                Post(new { type = "trap", kind = fxKind, targets });
            }

            bool Saves(Character c, SaveThrowType type, string label)
            {
                var target = _saves.GetSaveTarget(c, type, false);
                var roll = _random.Next(1, 21);
                var ok = roll >= target;
                Log($"  {c.Name} saves vs {label}: d20={roll} (needs {target}) - {(ok ? "saved" : "failed")}.");
                RuleApplicationInfo.Publish("AD&D", "Trap", $"{c.Name} saves vs {label}", $"Needs {target} or more on 1d20.",
                    "1", "20", roll.ToString(), ok ? "Saved." : "Failed.");
                return ok;
            }

            // Rolls n dice of the given sides plus a bonus and shows the roll in the rule and dice info.
            int Dmg(string trapName, int n, int sides, int bonus = 0)
            {
                var total = bonus;
                for (var i = 0; i < n; i++) total += _random.Next(1, sides + 1);
                RuleApplicationInfo.Publish("AD&D", "Trap", $"{trapName}: damage",                 $"Roll {n}d{sides} ({n} dice, each 1-{sides}, added together)" + (bonus > 0 ? $" +{bonus} (+1 per dungeon level above 1)" : ""),
                                    (n + bonus).ToString(), (n * sides + bonus).ToString(), total.ToString(), $"{total} damage.");
                return total;
            }

            RuleApplicationInfo.Publish("AD&D", "Trap", "Trap sprung", "The party walks into a trap.", "", "", "", $"{kind} trap (dungeon level {mult}).");

            void Hurt(Character c, int damage)
            {
                c.CurrentHitPoints = Math.Max(0, c.CurrentHitPoints - damage);
                Log($"  {c.Name} takes {damage} damage.");
                if (c.CurrentHitPoints <= 0)
                {
                    c.AddStatus(CharacterStatus.Dead);
                    Log($"  {c.Name} dies!");
                }
            }

            switch (kind)
            {
                case "pit":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    Log($"[Trap] The floor gives way! {victim.Name} falls into a pit.");
                    Fx("pit", new[] { victim });
                    Hurt(victim, Dmg("Pit", 1, 6, mult - 1));
                    break;
                }
                case "spikes":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    Log($"[Trap] The floor gives way! {victim.Name} falls into a pit lined with spikes.");
                    Fx("spikes", new[] { victim });
                    Hurt(victim, Dmg("Spiked pit", 2, 6, mult - 1));
                    break;
                }
                case "block":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    var dmg = Dmg("Falling block", 2, 6, mult - 1);
                    Log($"[Trap] A huge stone block drops from the ceiling onto {victim.Name}! ({dmg} damage, half on a save)");
                    Fx("block", new[] { victim });
                    Hurt(victim, Saves(victim, SaveThrowType.BreathWeapon, "dodging") ? Math.Max(1, dmg / 2) : dmg);
                    break;
                }
                case "dart":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    Fx("dart", new[] { victim });
                    Log($"[Trap] A hidden dart shoots from the wall and hits {victim.Name}.");
                    Hurt(victim, Dmg("Poison dart", 1, 3));
                    if (!IsDown(victim) && !Saves(victim, SaveThrowType.ParalyzationPoisonDeath, "poison"))
                    {
                        victim.AddStatus(CharacterStatus.Poisoned);
                        Log($"  {victim.Name} is poisoned.");
                        RuleApplicationInfo.Publish("Poison dart: effect, " + victim.Name + " is poisoned.");
                    }
                    break;
                }
                case "fire":
                {
                    var dmg = Dmg("Jet of flame", 1, 6, mult);
                    Log($"[Trap] A jet of flame roars across the corridor! ({dmg} damage, half on a save)");
                                        Fx("flame", alive);
                    foreach (var c in alive)
                        Hurt(c, Saves(c, SaveThrowType.BreathWeapon, "breath weapon") ? Math.Max(1, dmg / 2) : dmg);
                    break;
                }
                default:
                {
                    Log("[Trap] A cloud of poison gas fills the air!");
                                        Fx("gas", alive);                    foreach (var c in alive)
                    {
                        if (Saves(c, SaveThrowType.ParalyzationPoisonDeath, "poison")) continue;
                        c.AddStatus(CharacterStatus.Poisoned);
                        Log($"  {c.Name} is poisoned.");
                        RuleApplicationInfo.Publish("Poison gas: effect, " + c.Name + " is poisoned.");
                    }
                    break;
                }
            }

            await Task.Delay(2800);
            SendStatus();
            if (_members.All(IsDown))
            {
                MessageBox.Show(this, "The party has fallen in Eldoria.", "Eldoria", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                Close();
                return;
            }
        }
        catch (Exception ex)
        {
            Log("Trap error: " + ex.Message);
        }

        Resume();
    }

    private void Log(string text) =>
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { type = "log", text }));

    private void Resume() =>
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { type = "resume" }));

    private static readonly Dictionary<string, string?> ArtCache = new();

    // The encounter dialog's picture of each monster as a PNG data URL; Eldoria stands it up for monsters without a 3D model.
    private static Dictionary<string, string> ArtFor(IEnumerable<string> names, int? level)
    {
        var result = new Dictionary<string, string>();
        foreach (var name in names.Distinct())
        {
            var key = $"{level}|{name}";
            if (!ArtCache.TryGetValue(key, out var url))
            {
                try
                {
                    using var image = EncounterForm.TryLoadMonsterImage(name, level, false);
                    if (image != null)
                    {
                        var scale = Math.Min(1.0, 512.0 / Math.Max(image.Width, image.Height));
                        using var small = new System.Drawing.Bitmap(image, Math.Max(1, (int)(image.Width * scale)), Math.Max(1, (int)(image.Height * scale)));
                        using var ms = new MemoryStream();
                        small.Save(ms, System.Drawing.Imaging.ImageFormat.Png);
                        url = "data:image/png;base64," + Convert.ToBase64String(ms.ToArray());
                    }
                }
                catch { url = null; }
                ArtCache[key] = url;
            }
            if (url != null) result[name] = url;
        }
        return result;
    }

    private static Dictionary<string, MonsterSize>? _sizeByName;

    // Small and Large monsters by name; Eldoria draws them smaller and bigger than the medium ones.
    private static Dictionary<string, string> SizesFor(IEnumerable<string> names)
    {
        _sizeByName ??= new MonsterRepository().GetAll()
            .GroupBy(m => m.Name, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First().Size, StringComparer.OrdinalIgnoreCase);
        var result = new Dictionary<string, string>();
        foreach (var name in names.Distinct())
            if (_sizeByName.TryGetValue(name, out var size) && size != MonsterSize.Medium) result[name] = size.ToString();
        return result;
    }

    private static bool IsKaranaZone(string zone) =>
        zone.Equals("Western Karana", StringComparison.OrdinalIgnoreCase) || zone.Equals("Northern Karana", StringComparison.OrdinalIgnoreCase) || zone.Equals("Eastern Karana", StringComparison.OrdinalIgnoreCase)
        || zone.Equals("Southern Karana", StringComparison.OrdinalIgnoreCase) || zone.Equals("Gorge of King Xorbb", StringComparison.OrdinalIgnoreCase) || zone.Equals("Highpass Hold Outskirts", StringComparison.OrdinalIgnoreCase);

    private async void HandleEncounterCheck(string terrain, int dungeonLevel = 0, bool lair = false,     string zone = "", string? forceName = null, int forceCount = 0, bool northwatchRoad = false, bool northeast = false, bool nearNorthwatch = false, bool night = false)
    {
        try
        {
            // Surefall Glade, the town of North Qeynos and the Karana settlements hold only NPCs: no monster encounters there.
            if (forceName == null && (zone is "Surefall Glade" or "North Qeynos Town" or "Karana Farmstead" or "Karana Hermitage" or "Karana Outpost" or "Highpass Hold"))
            {
                Resume();
                return;
            }
            var dungeon = dungeonLevel > 0;
            var place = dungeon ? $"Dungeon level {dungeonLevel}" : terrain;
            var chance = lair ? 100 : dungeon ? DungeonCheckChance
                : OutdoorEncounterChance.ForTerrain(terrain, GameRulesProvider.Current.EldoriaOutdoorEncounterChance);
            // Qeynos Hills and Everfrost Peaks are busy hunting grounds: at least a 90% check chance, even when a fixed outdoor chance is set in settings.
            if (!lair && !dungeon && (zone.Equals("Qeynos Hills", StringComparison.OrdinalIgnoreCase) || zone.Equals("Everfrost Peaks", StringComparison.OrdinalIgnoreCase) || zone.Equals("North Qeynos", StringComparison.OrdinalIgnoreCase) || IsKaranaZone(zone)))
                chance = Math.Max(chance, QeynosHillsCheckChance);
            var check = _random.Next(1, 101);
                if (forceName == null && check > chance)
            {
                Resume();
                return;
            }

                Log(forceName != null
                    ? $"[{place}] Guards charge the party!"
                    : lair
                ? $"[{place}] The party bursts into a lair!"
                : $"[{place}] Encounter check d100={check} (<= {chance}): something approaches.");
            var monsters = new MonsterRepository().GetAll().Where(m => m.Source != Sources.Wizardry && m.Source != Sources.EQ).ToList();
            var ordinaryMonsters = monsters.Where(m => m.Name != NorthwatchNightEncounter.ZombieName
                && m.Name != NorthwatchRoadEncounter.VillagerName && m.Name != NortheastEncounter.TravelerName).ToList();

            Monster? found = null;
            var dungeonCount = 0;
            var zombies = forceName == null && nearNorthwatch && night && !dungeon && !lair
                && GameRulesProvider.Current.Rules == Ruleset.ADND
                && NorthwatchNightEncounter.IsZombieEncounter(nearNorthwatch, night, dungeon, lair, true, _random.Next(1, 101));
            var villagers = !zombies && forceName == null && northwatchRoad && !dungeon && !lair
                && GameRulesProvider.Current.Rules == Ruleset.ADND
                && NorthwatchRoadEncounter.IsVillagerEncounter(northwatchRoad, dungeon, lair, true, _random.Next(1, 101));
            var travelers = !zombies && !villagers && forceName == null && northeast && !dungeon && !lair && string.IsNullOrEmpty(zone)
                && GameRulesProvider.Current.Rules == Ruleset.ADND
                && NortheastEncounter.IsTravelerEncounter(northeast, dungeon, lair, true, _random.Next(1, 101));
            // In areas with EverQuest monsters (Blackburrow, Qeynos Hills) half of the encounters are EQ monsters.
            var eqHere = string.IsNullOrEmpty(zone) ? new List<Monster>()
                : new MonsterRepository().GetAll().Where(m => m.Source == Sources.EQ && m.Zones.Contains(zone, StringComparer.OrdinalIgnoreCase)).ToList();
            // Blackburrow only holds EverQuest monsters; Qeynos Hills mixes them (half of the encounters) with the normal AD&D ones.
            var onlyEq = zone.Equals("Blackburrow", StringComparison.OrdinalIgnoreCase) || zone.Equals("North Qeynos", StringComparison.OrdinalIgnoreCase) || IsKaranaZone(zone);
            if (forceName != null)
            {
                _characterGroups = null;
                found = new MonsterRepository().GetAll().FirstOrDefault(m => string.Equals(m.Name, forceName, StringComparison.OrdinalIgnoreCase));
            }
            else if (zombies)
            {
                _characterGroups = null;
                found = monsters.FirstOrDefault(m => m.Name == NorthwatchNightEncounter.ZombieName);
                if (found == null) zombies = false;
                else Log("  Near Northwatch: Strahd zombies emerge in the dark.");
            }
            else if (villagers)
            {
                _characterGroups = null;
                found = monsters.FirstOrDefault(m => m.Name == NorthwatchRoadEncounter.VillagerName);
                if (found == null) villagers = false;
                else Log("  Northwatch road: Barovian villagers approach peacefully.");
            }
            else if (travelers)
            {
                _characterGroups = null;
                found = monsters.FirstOrDefault(m => m.Name == NortheastEncounter.TravelerName);
                if (found == null) travelers = false;
                else Log("  Northeast of Mythgar: travelers approach peacefully.");
            }
            if (forceName == null && found == null && eqHere.Count > 0 && (onlyEq || _random.Next(100) < QeynosHillsEqShare))
            {
                // Deeper Blackburrow levels favor higher-level EQ monsters (level 1 ~ EQ 1-7, level 2 ~ 5-12, level 3 ~ 9+).
                var depth = Math.Max(1, dungeonLevel);
                var target = zone.Equals("Blackburrow", StringComparison.OrdinalIgnoreCase) ? 2 + depth * 4
                    : zone.Equals("North Qeynos", StringComparison.OrdinalIgnoreCase) ? 2 : IsKaranaZone(zone) ? (zone is "Eastern Karana" or "Highpass Hold Outskirts" or "Gorge of King Xorbb" ? 14 : zone == "Southern Karana" ? 18 : 10) : 6;
                var weighted = eqHere.Where(m => Math.Abs(m.EqLevel - target) <= 5).ToList();
                if (weighted.Count == 0) weighted = eqHere;
                found = weighted[_random.Next(weighted.Count)];
                _characterGroups = null;
                Log($"  {zone}: an EverQuest monster ({found.Name}).");
            }
            else if (forceName == null && found == null && onlyEq)
            {
                Log("  Blackburrow holds no monsters of the current monster source.");
            }
            else if (forceName == null && found == null && dungeon)
            {
                _characterGroups = null;
                var rolled = RollDungeonMonster(dungeonLevel, ordinaryMonsters);
                if (rolled != null)
                {
                    found = rolled.Value.Monster;
                    dungeonCount = rolled.Value.Count;
                }
            }
            else if (forceName == null && found == null)
            {
            _table ??= OutdoorEncounterTableLoader.Load(Path.Combine(AppContext.BaseDirectory, "Assets", "Rules", "OutdoorEncounter.xls"));
            for (var attempt = 1; attempt <= MaxRerolls && found == null; attempt++)
            {
                var roll = _random.Next(1, 101);
                var creature = _table.Lookup(terrain, roll);
                if (creature == null)
                {
                    Log($"  Roll {attempt}: d100={roll} on {terrain} - no entry, reroll.");
                    continue;
                }

                found = ResolveOutdoorCreature(ordinaryMonsters, creature);
                Log(found == null
                    ? $"  Roll {attempt}: d100={roll} on {terrain} = {creature} - no such monster in the monster files, reroll."
                    : $"  Roll {attempt}: d100={roll} on {terrain} = {creature} -> {found.Name}.");
            }
            }

            if (found == null)
            {
                Log($"  No usable monster after {MaxRerolls} rolls; the way is clear.");
                Resume();
                return;
            }

            var min = Math.Max(1, found.NumberOfAppearancesMin);
            var max = Math.Max(min, found.NumberOfAppearancesMax);
            // Ordinary outdoor groups never exceed 9; these named encounters use their specified ranges.
            var count = forceCount > 0 ? forceCount : zombies ? NorthwatchNightEncounter.RollGroupSize(_random) : villagers ? NorthwatchRoadEncounter.RollGroupSize(_random) : travelers ? NortheastEncounter.RollGroupSize(_random) : dungeon && dungeonCount > 0 ? dungeonCount : max > 9 ? _random.Next(1, 10) : _random.Next(min, max + 1);
            var peaceful = villagers || travelers;
            var charGroups = dungeon ? _characterGroups : null;
            Log($"  {count} x {found.Name} (group size {min}-{max}).");

            _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
            {
                type = "monsters", name = found.Name, count, peaceful,
                art = ArtFor(charGroups?.Select(g => g.Name) ?? new[] { found.Name }, dungeon ? dungeonLevel : null),
                sizes = SizesFor(charGroups?.Select(g => g.Name) ?? new[] { found.Name }),
                groups = charGroups?.Select(g => new { name = g.Name, count = g.Count }).ToList()
            }));
            await System.Threading.Tasks.Task.Delay(2000);

            if (peaceful)
            {
                BeginEncounterView();
                DialogResult choice;
                try
                {
                    var description = villagers ? "Barovian villagers" : "Gypsies";
                    choice = MessageBox.Show(this, $"{count} {description} approach peacefully.\n\nAttack them?",
                        villagers ? "Northwatch Road" : "Northeast of Mythgar", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
                }
                finally { EndEncounterView(); }
                if (choice != DialogResult.Yes)
                {
                    Log("  The party lets them pass peacefully.");
                    Resume();
                    return;
                }
            }

            var party = _members.Where(m => !m.HasStatus(CharacterStatus.Dead) && !m.HasStatus(CharacterStatus.Ashes)).ToList();
            _combat ??= CreateCombat();
            // A room with a lair always holds its monsters at home.
            _combat.ForceMonstersInLair = lair;
            CombatOutcome outcome;
            Action<bool> onChest = show => Post(new { type = "chest", show });
            Action<Character, string, double> onWork = (who, phase, seconds) =>
            {
                var idx = -1;
                for (var i = 0; i < _members.Count; i++)
                    if (ReferenceEquals(_members[i], who) || _members[i].Name == who.Name) { idx = i; break; }
                Post(new { type = "chestwork", phase, member = idx, seconds });
            };
            Action<string, IReadOnlyList<Character>, bool> onTrap = (kind, who, applied) =>
            {
                if (applied) { SendStatus(); return; }
                var targets = new List<int>();
                for (var i = 0; i < _members.Count; i++)
                    if (who.Any(w => ReferenceEquals(w, _members[i]) || w.Name == _members[i].Name)) targets.Add(i);
                Post(new { type = "trap", kind, targets });
            };
            Action<Character?, IReadOnlyList<CombatCoordinator.ChestLootShare>, IReadOnlyList<CombatCoordinator.ChestLootItem>, double> onLoot = (opener, shares, items, seconds) =>
            {
                int Idx(Character? c)
                {
                    if (c == null) return -1;
                    for (var i = 0; i < _members.Count; i++)
                        if (ReferenceEquals(_members[i], c) || _members[i].Name == c.Name) return i;
                    return -1;
                }
                Post(new
                {
                    type = "chestloot",
                    opener = Idx(opener),
                    coins = shares.Select(s => new { member = Idx(s.Who), text = s.Coins }).ToList(),
                    items = items.Select(s => new { member = Idx(s.Who), name = s.Item }).ToList(),
                    seconds
                });
            };
            Action<string, int> onAppeared = (name, n) => Post(new { type = "monsters", name, count = n, art = ArtFor(new[] { name }, dungeon ? dungeonLevel : null), sizes = SizesFor(new[] { name }) });
            _combat.MonstersAppeared += onAppeared;
            _combat.ChestPresenceChanged += onChest;
            _combat.ChestLoot += onLoot;
            _combat.ChestWork += onWork;
            _combat.ChestTrapFx += onTrap;
            BeginEncounterView();
            try
            {
                outcome = charGroups != null
                    ? _combat.StartEncounterWithGroupCounts(this, charGroups, party, _characterRepository, dungeonLevel)
                    : _combat.StartEncounter(this, found.Name, count, party, _characterRepository, dungeon ? dungeonLevel : null,
                        selectedTemplate: found, preserveEncounterGroup: peaceful || zombies);
            }
            finally
            {
                EndEncounterView();
                _combat.MonstersAppeared -= onAppeared;
                _combat.ChestPresenceChanged -= onChest;
                _combat.ChestLoot -= onLoot;
                _combat.ChestWork -= onWork;
                _combat.ChestTrapFx -= onTrap;
                Post(new { type = "chest", show = false });
                _combat.ForceMonstersInLair = false;
            }
            Log($"  Encounter ended: {outcome}.");
            SendStatus();
            var exit = _combat.RequestedExit;
            _combat.RequestedExit = EncounterExit.None;
            if (exit == EncounterExit.QuitGame)
                Environment.Exit(0);
            if (exit == EncounterExit.TeleportToTown)
            {
                Close();
                return;
            }

            if (outcome == CombatOutcome.Defeat)
            {
                MessageBox.Show(this, "The party has fallen in Eldoria.", "Eldoria", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                Close();
                return;
            }
        }
        catch (Exception ex)
        {
            Log("Encounter error: " + ex.Message);
        }

        Resume();
    }

    private static readonly Dictionary<string, string> CreatureAliases = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Dragone"] = "Dragonne",
        ["Frog"] = "Frog, Giant",
        ["Bull"] = "Cattle, Wild",
        ["Porcupine"] = "Porcupine, Giant",
        ["Skunk"] = "Skunk, Giant"
    };

    // Table rows such as "Leprechaun/Brownie" name several creatures; one that exists in the monster files is picked at random.
    private Monster? ResolveOutdoorCreature(IReadOnlyList<Monster> monsters, string creature)
    {
        var candidates = creature.Split('/', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
            .Select(c => CreatureAliases.GetValueOrDefault(c, c))
            .Select(c => MazeForm.FindMonsterByName(monsters, c))
            .OfType<Monster>()
            .ToList();
        return candidates.Count == 0 ? null : candidates[_random.Next(candidates.Count)];
    }

    private const int DungeonCheckChance = 12;
    private const int QeynosHillsCheckChance = 90;
    private const int QeynosHillsEqShare = 90; // percent of Qeynos Hills and Everfrost encounters that are EQ monsters

    // Set when the last dungeon roll was a party of characters of mixed classes (class name and count per group).
    private List<(string Name, int Count)>? _characterGroups;

    // Same class table as the maze: 1d100 per character, preferring at least two different classes.
    private List<(string Name, int Count)> RollCharacterGroups(IReadOnlyList<Monster> adnd, int dungeonLevel, int size)
    {
        var level = Math.Max(1, dungeonLevel);
        string? Pick()
        {
            var roll = _random.Next(1, 101);
            var cls = roll <= 17 ? "Cleric" : roll <= 20 ? "Druid" : roll <= 60 ? "Fighter" : roll <= 62 ? "Paladin" : roll <= 65 ? "Ranger"
                : roll <= 86 ? "Magic-User" : roll <= 88 ? "Illusionist" : roll <= 98 ? "Thief" : roll == 99 ? "Assassin" : _random.Next(2) == 0 ? "Monk" : "Bard";
            var names = new List<string> { $"Lvl {level} {cls}", $"Lvl {level} {cls.Replace("-", " ")}" };
            if (cls == "Magic-User") names.Add($"Lvl {level} Mage");
            if (cls == "Cleric") names.Add($"Lvl {level} Priest");
            return names.Select(n => adnd.FirstOrDefault(m => m.Name.Equals(n, StringComparison.OrdinalIgnoreCase))?.Name).FirstOrDefault(n => n != null);
        }

        List<string> best = new();
        for (var reroll = 0; reroll < 100; reroll++)
        {
            var set = new List<string>();
            for (var i = 0; i < size; i++)
            {
                string? name = null;
                for (var a = 0; a < 40 && name == null; a++) name = Pick();
                if (name == null) return new();
                set.Add(name);
            }

            if (best.Count == 0) best = set;
            if (size < 2 || set.Distinct(StringComparer.OrdinalIgnoreCase).Count() >= 2) { best = set; break; }
        }

        return best.GroupBy(n => n, StringComparer.OrdinalIgnoreCase).Select(g => (g.Key, g.Count())).ToList();
    }

    // Level-1 maze flow: 1d20 on MonsterEncounter.json gives the monster level, 1d100 on MonsterLevels.json the creature and count.
    private (Monster Monster, int Count)? RollDungeonMonster(int dungeonLevel, IReadOnlyList<Monster> monsters)
    {
        var encounterPath = Path.Combine("Data", "Encounters", "MonsterEncounter.json");
        var levelsPath = Path.Combine("Data", "Encounters", "MonsterLevels.json");
        if (!File.Exists(encounterPath)) encounterPath = Path.Combine(AppContext.BaseDirectory, encounterPath);
        if (!File.Exists(levelsPath)) levelsPath = Path.Combine(AppContext.BaseDirectory, levelsPath);
        if (!File.Exists(encounterPath) || !File.Exists(levelsPath))
        {
            Log("  Dungeon encounter tables not found.");
            return null;
        }

        _characterGroups = null;
        using var encounterDoc = JsonDocument.Parse(File.ReadAllText(encounterPath));
        using var levelsDoc = JsonDocument.Parse(File.ReadAllText(levelsPath));
        var adnd = monsters.Where(m => m.Source == Sources.Adnd).ToList();

        for (var attempt = 1; attempt <= MaxRerolls; attempt++)
        {
            var monsterLevel = dungeonLevel;
            if (encounterDoc.RootElement.TryGetProperty("monsterEncounterTable", out var root)
                && root.TryGetProperty(dungeonLevel.ToString(), out var rows) && rows.ValueKind == JsonValueKind.Array)
            {
                var lvlRoll = _random.Next(1, 21);
                foreach (var row in rows.EnumerateArray())
                {
                    var parts = (row.GetProperty("roll").GetString() ?? "").Split('-');
                    if (!int.TryParse(parts[0], out var lo) || !int.TryParse(parts[^1], out var hi)) continue;
                    if (lvlRoll >= lo && lvlRoll <= hi)
                    {
                        monsterLevel = row.GetProperty("monsterLevel").GetInt32();
                        RuleApplicationInfo.Publish("DMG", "174", $"Roll monster level for dungeon level {dungeonLevel}", "", "1", "20", lvlRoll.ToString(), $"Monster level {monsterLevel}.");
                        break;
                    }
                }
            }

            if (!levelsDoc.RootElement.TryGetProperty("MonsterLevels", out var all)
                || !all.TryGetProperty($"Level{monsterLevel}", out var entries) || entries.ValueKind != JsonValueKind.Array)
                continue;

            var roll = _random.Next(1, 101);
            foreach (var e in entries.EnumerateArray())
            {
                if (!e.TryGetProperty("DiceMin", out var mn) || !e.TryGetProperty("DiceMax", out var mx)
                    || roll < mn.GetInt32() || roll > mx.GetInt32()) continue;

                var creature = (e.GetProperty("Creature").GetString() ?? "").Trim();
                var tableCreature = creature;
                Monster? found;
                if (creature.Equals("Human", StringComparison.OrdinalIgnoreCase) || creature.Equals("Humans", StringComparison.OrdinalIgnoreCase)
                    || creature.StartsWith("Character", StringComparison.OrdinalIgnoreCase))
                {
                    // DMG: Humans are 01-25 Bandit, 26-30 Berserker, 31-45 Brigand, 46-100 a class-based character party.
                    var humanRoll = creature.StartsWith("Character", StringComparison.OrdinalIgnoreCase) ? 100 : _random.Next(1, 101);
                    creature = humanRoll <= 25 ? "Bandit" : humanRoll <= 30 ? "Berserker" : humanRoll <= 45 ? "Brigand" : "Character";
                    RuleApplicationInfo.Publish("DMG", "175", "Resolve Humans encounter",
                        "If Humans are encountered, roll 1d100: 01-25 Bandit, 26-30 Berserker, 31-45 Brigand, 46-100 Character.",
                        "1", "100", humanRoll.ToString(), $"Selected {creature}.");
                    if (creature == "Character")
                    {
                        var cMinC = e.TryGetProperty("CountMin", out var ca) && ca.ValueKind == JsonValueKind.Number ? ca.GetInt32() : 2;
                        var cMaxC = e.TryGetProperty("CountMax", out var cb) && cb.ValueKind == JsonValueKind.Number ? cb.GetInt32() : cMinC;
                        var partySize = _random.Next(Math.Max(1, cMinC), Math.Max(cMinC, cMaxC) + 1);
                        var groups = RollCharacterGroups(adnd, dungeonLevel, partySize);
                        if (groups.Count > 0)
                        {
                            _characterGroups = groups;
                            found = MazeForm.FindMonsterByName(adnd, groups[0].Name);
                            var summary = string.Join(", ", groups.Select(g => $"{g.Name} x{g.Count}"));
                            RuleApplicationInfo.Publish("DMG", "175", "Resolve Humans encounter", "A party of characters of mixed classes.", "1", "100",
                                humanRoll.ToString(), $"Selected Character: {summary}.");
                            Log($"  Roll {attempt}: monster level {monsterLevel}, d100={roll} = Character party: {summary}.");
                            return (found!, groups.Sum(g => g.Count));
                        }
                        found = MazeForm.FindMonsterByName(adnd, $"Lvl {dungeonLevel} Fighter");
                        creature = found?.Name ?? creature;
                    }
                    else found = MazeForm.FindMonsterByName(adnd, creature);
                }
                else
                {
                    found = MazeForm.FindMonsterByName(adnd, creature);
                    var comma = creature.IndexOf(',');
                    if (found == null && comma > 0)
                        found = MazeForm.FindMonsterByName(adnd, creature[(comma + 1)..].Trim() + " " + creature[..comma].Trim());
                }
                Log($"  Roll {attempt}: monster level {monsterLevel}, d100={roll} = {creature}" + (found == null ? " - not available, reroll." : $" -> {found.Name}."));
                if (found == null) break;

                var cMin = e.TryGetProperty("CountMin", out var a) && a.ValueKind == JsonValueKind.Number ? a.GetInt32() : 1;
                var cMax = e.TryGetProperty("CountMax", out var b) && b.ValueKind == JsonValueKind.Number ? b.GetInt32() : cMin;
                var count = _random.Next(Math.Max(1, cMin), Math.Max(cMin, cMax) + 1);
                var page = MazeForm.GetDMGpageForMonsterEncounterTable(monsterLevel);
                RuleApplicationInfo.Publish("DMG", page, $"Encounter table level {monsterLevel})", "", "1", "100", roll.ToString(), tableCreature);
                var dice = DiceFormulas.GetDiceFormula(Math.Max(1, cMin), Math.Max(cMin, cMax));
                var sides = (dice?.DiceSides ?? 1).ToString();
                var extra = dice?.Extra ?? (Math.Max(1, cMin) - 1);
                if (extra > 0) sides += "+" + extra;
                RuleApplicationInfo.Publish("DMG", page, $"Number of '{found.Name}s'", "", (dice?.DiceCount ?? count).ToString(), sides, count.ToString(), $"{count} {found.Name}s");
                return (found, count);
            }
        }

        return null;
    }

    // User settings sent by the page: the combat/reward texts can be separate dialogs, a log panel in Eldoria, both or neither.
    private bool _combatDialogs = true;
    private bool _combatLogPanel;

    private CombatCoordinator CreateCombat()
    {
        var combat = new CombatCoordinator();
        combat.RoundNarrated += OnRoundNarrated;
        combat.CombatTextFilter = (title, text) =>
        {
            if (_combatLogPanel) Post(new { type = "combatlog", title, text });
            return _combatDialogs;
        };
        return combat;
    }

    private void HandleCharacterMessage(JsonElement msg)
    {
        var who = msg.TryGetProperty("who", out var w) && w.ValueKind == JsonValueKind.Number ? w.GetInt32() : -1;
        if (who < 0 || who >= _members.Count) return;
        var c = _members[who];
        string? note = null;
        var buffs = new List<EldoriaCharacterSheet.ActiveBuff>();
        var allBuffs = new List<(string Name, string Kind, int Undo)>();
        if (msg.TryGetProperty("buffs", out var bs) && bs.ValueKind == JsonValueKind.Array)
            foreach (var b in bs.EnumerateArray())
            {
                var buffName = b.TryGetProperty("name", out var bn) ? bn.GetString() ?? "" : "";
                var undo = b.TryGetProperty("restoreAc", out var ra) && ra.ValueKind == JsonValueKind.Number ? ra.GetInt32() : 10;
                allBuffs.Add((buffName, b.GetProperty("kind").GetString() ?? "", undo));
                if (!string.Equals(buffName, c.Name, StringComparison.OrdinalIgnoreCase)) continue;
                buffs.Add(new EldoriaCharacterSheet.ActiveBuff(
                    b.GetProperty("kind").GetString() ?? "", b.GetProperty("label").GetString() ?? "",
                    b.GetProperty("left").GetDouble(), undo));
            }

        if (msg.GetProperty("type").GetString() == "charAction")
        {
            string Str(string key) => msg.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : "";
            var index = msg.TryGetProperty("index", out var ix) && ix.ValueKind == JsonValueKind.Number ? ix.GetInt32() : -1;
            var twoHanded = msg.TryGetProperty("twoHanded", out var th) && th.ValueKind == JsonValueKind.True;
            switch (Str("action"))
            {
                case "equip": note = _sheet.Equip(c, index, Str("slot"), twoHanded); break;
                case "unequip": note = _sheet.Unequip(c, Str("slot")); break;
                case "light":
                    note = LightSources.Toggle(c);
                    _characterRepository.Save(c);
                    break;
                case "cast":
                    note = _sheet.Cast(c, _members, Str("spell"), Str("target"), allBuffs);
                    foreach (var buff in _sheet.LastBuffs)
                    {
                        Post(new { type = "buff", name = buff.Name, kind = buff.Kind, label = buff.Label, seconds = buff.Seconds, restoreAc = buff.RestoreAc });
                        if (string.Equals(buff.Name, c.Name, StringComparison.OrdinalIgnoreCase))
                        {
                            var old = buffs.FirstOrDefault(b => b.Kind == buff.Kind);
                            buffs.RemoveAll(b => b.Kind == buff.Kind);
                            buffs.Add(new EldoriaCharacterSheet.ActiveBuff(buff.Kind, buff.Label, buff.Seconds,
                                buff.Kind == "shield" ? old?.RestoreAc ?? buff.RestoreAc : buff.RestoreAc));
                        }
                    }
                    break;
            }
            SendStatus();
            SendHeld();
        }

        Post(new
        {
            type = "charsheet", who, sheet = _sheet.Build(c, buffs), note,
            party = _members.Select(m => new { name = m.Name, hp = m.CurrentHitPoints, maxHp = m.MaxHitPoints }).ToList()
        });
    }

    // A camp spell ran out (the page counts the time down): end its effect and refresh the party table (AC).
    private void HandleBuffEnd(string name, string kind, int restoreAc)
    {
        var c = _members.FirstOrDefault(m => string.Equals(m.Name, name, StringComparison.OrdinalIgnoreCase));
        if (c == null) return;
        _sheet.ExpireBuff(c, kind, restoreAc);
        SendStatus();
    }

    // What each member holds in the off hand (a torch, candle or lantern, lit or not), so the page can update the figures.
    private static object HeldInfo(Character m)
    {
        var off = m.Equipment.TryGetValue(EquipmentSlot.OffHand, out var item) ? item : null;
        var held = off != null && off.Type != ItemType.Shield && off.Type != ItemType.Weapon ? off : null;
        var lit = LightSources.IsLightSource(held) && held!.IsLit;
        return new { name = m.Name, offHand = held?.Name, lit, radius = held?.LightRadius ?? 0, left = lit ? LightSources.MinutesLeft(held!) : 0 };
    }

    private void SendHeld() => Post(new { type = "held", members = _members.Select(HeldInfo).ToList() });

    // Game time passed on the page: lit lights burn down, and the party hears when one goes out.
    private void HandleLightTick(double minutes)
    {
        var changed = false;
        foreach (var m in _members)
        {
            if (LightSources.Held(m)?.IsLit != true) continue;

            var before = LightSources.Held(m);
            var messages = LightSources.Burn(m, minutes);
            _characterRepository.Save(m);
            foreach (var text in messages)
            {
                Post(new { type = "log", text });
                changed = true;
            }

            changed |= !ReferenceEquals(before, LightSources.Held(m));
        }

        if (changed) SendHeld();
    }

    private static bool IsDown(Character m) =>
        m.HasStatus(CharacterStatus.Dead) || m.HasStatus(CharacterStatus.Ashes) || m.CurrentHitPoints <= 0;

    private void SendStatus() =>
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            type = "status",
            dead = _members.Select(IsDown).ToList(),
            poisoned = _members.Select(m => !IsDown(m) && m.HasStatus(CharacterStatus.Poisoned)).ToList(),
            invisible = _members.Select(m => !IsDown(m) && m.HasStatus(CharacterStatus.Invisible)).ToList(),
            rows = PartyRows()
        }));

    // The party table of the maze: number, name, class, level, AC, HP and status.
    private List<object> PartyRows() => _members.Select((m, i) =>
    {
        m.EnsureClassProgressions();
        var statuses = new List<string>();
        foreach (var (flag, text) in new[]
                 {
                     (CharacterStatus.Dead, "Dead"), (CharacterStatus.Poisoned, "Poisoned"), (CharacterStatus.Diseased, "Diseased"),
                     (CharacterStatus.Paralyzed, "Paralyzed"), (CharacterStatus.Petrified, "Petrified"), (CharacterStatus.Asleep, "Asleep"),
                     (CharacterStatus.Ashes, "Ashes"), (CharacterStatus.Lost, "Lost"), (CharacterStatus.Out, "Out"), (CharacterStatus.Invisible, "Invisible")
                 })
            if (m.HasStatus(flag)) statuses.Add(text);
        if (statuses.Count == 0 && m.CurrentHitPoints <= 0) statuses.Add("Down");
        return (object)new
        {
            n = i + 1,
            name = m.Name,
            cls = EncounterForm.GetClassCode(m),
            level = m.Classes.Count <= 1 ? m.Level.ToString() : string.Join("/", m.Classes.Select(m.GetClassLevel)),
            ac = m.ArmorClass,
            hp = m.CurrentHitPoints,
            maxHp = m.MaxHitPoints,
            status = statuses.Count == 0 ? "-" : string.Join(", ", statuses)
        };
    }).ToList();

    /// <summary>What the page needs to draw one character; also used by the looks viewer.</summary>
    internal static object MemberInfo(Character m)
    {
        string? Worn(EquipmentSlot slot) => m.Equipment.TryGetValue(slot, out var item) ? item?.Name : null;
        var offHand = m.Equipment.TryGetValue(EquipmentSlot.OffHand, out var off) ? off : null;
        var ap = AppearanceOptions.Effective(m);
        var tattoos = GameRulesProvider.Current.TattooAndPiercings;
        return new
        {
            name = m.Name,
            @class = string.Join("/", m.Classes),
            level = m.Level,
            race = m.Race.ToString(),
            gender = m.Gender.ToString(),
            dead = IsDown(m),
            horse = m.HasHorse,
            heightScale = AppearanceOptions.HeightScale(m),
            widthScale = AppearanceOptions.WidthScale(m),
            appearance = new
            {
                face = ap.FaceShape,
                hairStyle = ap.HairStyle,
                hairColor = ap.HairColor,
                eyes = ap.EyeColor,
                skin = ap.SkinTone,
                beard = ap.Beard,
                tattoo = tattoos ? ap.Tattoo : "None",
                demeanor = ap.Demeanor,
                piercings = tattoos ? ap.Piercings : new List<string>(),
                clothColor = ap.ClothColor,
                armorColor = ap.ArmorColor,
                hat = ap.Hat,
                hatColor = ap.HatColor
            },
            equipment = new
            {
                mainHand = Worn(EquipmentSlot.MainHand),
                shield = offHand?.Type == ItemType.Shield ? offHand.Name : null,
                offHand = offHand != null && offHand.Type != ItemType.Shield && offHand.Type != ItemType.Weapon ? offHand.Name : null,
                offHandLit = offHand?.IsLit == true,
                lightRadius = offHand?.LightRadius ?? 0,
                body = Worn(EquipmentSlot.Body),
                head = Worn(EquipmentSlot.Head),
                back = Worn(EquipmentSlot.Back),
                range = Worn(EquipmentSlot.Range)
            }
        };
    }

    private void SendParty()
    {
        var members = _members.Select(MemberInfo).ToList();
        var party = _partyRepository.Load();
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            type = "party",
            seed = _seed,
            minimap = GameRulesProvider.Current.AdndMinimap,
            timeScale = GameRulesProvider.Current.EldoriaTimeScale,
            runSpeedFactor = GameRulesProvider.Current.RunspeedFactor,
            teleportBooks = GameRulesProvider.Current.EldorianTeleportBooks,
            ruleInfo = GameRulesProvider.Current.ShowDiceRollAndRuleApplicationInfo,
            oldStyleUi = GameRulesProvider.Current.UIOldStyle,
            start = _startAt is { } s ? new { x = s.X, z = s.Y, heading = _startHeading } : null,
            ignore = _ignorePlace,
            flySeconds = party.FlySecondsRemaining,
            eastwatchGateOpen = party.EastwatchGateOpen,
            rows = PartyRows(),
            members
        }));
        SendHeld();
    }
}
