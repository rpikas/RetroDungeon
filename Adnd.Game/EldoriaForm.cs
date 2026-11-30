using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Adnd.Core.Combat.Sessions;
using Adnd.Core.Config;
using Adnd.Core.Items;
using Adnd.Core.Monsters;
using Adnd.Data.Characters;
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
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill };
    private readonly List<Character> _members;
    private readonly int _seed;
    private readonly Random _random = new();
    private readonly CharacterRepository _characterRepository = new("Data/Characters");
    private CombatCoordinator? _combat;
    private OutdoorEncounterTable? _table;

    // Chance in percent that a check (made every 20 units walked) leads to an encounter.
    private static readonly Dictionary<string, int> CheckChance = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Plain"] = 20, ["Scrub"] = 20, ["Forest"] = 30, ["Rough"] = 25,
        ["Desert"] = 15, ["Hills"] = 25, ["Mountains"] = 25, ["Marsh"] = 30
    };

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
            _web.CoreWebView2.Settings.AreDevToolsEnabled = true;
            _web.CoreWebView2.WebMessageReceived += OnMessage;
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
                BeginInvoke(() => HandleEncounterCheck(terrain, dungeonLevel, lair));
                break;
            case "trap":
                if (_encounterOpen) break;
                var trapKind = root.GetProperty("kind").GetString() ?? "pit";
                var trapLevel = root.TryGetProperty("level", out var tl) && tl.ValueKind == JsonValueKind.Number ? tl.GetInt32() : 1;
                BeginInvoke(() => HandleTrap(trapKind, trapLevel));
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
                BeginInvoke(() => HandleCampAction(campAct, campWho, campHours, campOrder));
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
            var pay = Math.Min(share, m.GoldPieces);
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
    private void HandleCampAction(string action, int who, int hours, List<int> order)
    {
        if (!_inCamp)
            return;

        var names = _members.Select(m => m.Name).ToList();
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
                break;
            case "reorder":
                if (ApplyOrder(order))
                    return;
                break;
            case "rest":
                Rest(Math.Clamp(hours, 1, 72));
                return;
        }

        Post(new { type = "campmenu", rows = PartyRows() });
        _web.Focus();
    }

    // Resting: every living member heals 1 HP per hour (up to their maximum); the page moves the clock and plays the camp.
    private void Rest(int hours)
    {
        var healed = new List<object>();
        foreach (var m in _members)
        {
            if (IsDown(m))
                continue;
            var gain = Math.Max(0, Math.Min(hours, m.MaxHitPoints - m.CurrentHitPoints));
            if (gain <= 0)
                continue;
            m.CurrentHitPoints += gain;
            _characterRepository.Save(m);
            healed.Add(new { name = m.Name, amount = gain });
        }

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
            seconds += 1.2;
            steps.Add(new
            {
                t = verb.Groups["verb"].Value == "hits" ? "hit" : "miss",
                fs = from.Value.side, fi = from.Value.index,
                ts = to.Value.side, ti = to.Value.index,
                dmg = damage.Success ? int.Parse(damage.Groups["dmg"].Value) : 0
            });
        }

        if (steps.Count == 0)
            return;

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
                return ok;
            }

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
                                        Fx("pit", new[] { victim });                    Hurt(victim, _random.Next(1, 7) + (mult - 1));
                    break;
                }
                case "spikes":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    Log($"[Trap] The floor gives way! {victim.Name} falls into a pit lined with spikes.");
                    Fx("spikes", new[] { victim });
                    Hurt(victim, _random.Next(1, 7) + _random.Next(1, 7) + (mult - 1));
                    break;
                }
                case "block":
                {
                    var victim = alive[_random.Next(alive.Count)];
                    var dmg = _random.Next(1, 7) + _random.Next(1, 7) + (mult - 1);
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
                    Hurt(victim, _random.Next(1, 4));
                    if (!IsDown(victim) && !Saves(victim, SaveThrowType.ParalyzationPoisonDeath, "poison"))
                    {
                        victim.AddStatus(CharacterStatus.Poisoned);
                        Log($"  {victim.Name} is poisoned.");
                    }
                    break;
                }
                case "fire":
                {
                    var dmg = _random.Next(1, 7) + mult;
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

    private async void HandleEncounterCheck(string terrain, int dungeonLevel = 0, bool lair = false)
    {
        try
        {
            var dungeon = dungeonLevel > 0;
            var place = dungeon ? $"Dungeon level {dungeonLevel}" : terrain;
            var chance = lair ? 100 : dungeon ? DungeonCheckChance : CheckChance.GetValueOrDefault(terrain, 8);
            var check = _random.Next(1, 101);
            if (check > chance)
            {
                Resume();
                return;
            }

            Log(lair
                ? $"[{place}] The party bursts into a lair!"
                : $"[{place}] Encounter check d100={check} (<= {chance}): something approaches.");
            var monsters = new MonsterRepository().GetAll().Where(m => m.Source != Sources.Wizardry).ToList();

            Monster? found = null;
            var dungeonCount = 0;
            if (dungeon)
            {
                var rolled = RollDungeonMonster(dungeonLevel, monsters);
                if (rolled != null)
                {
                    found = rolled.Value.Monster;
                    dungeonCount = rolled.Value.Count;
                }
            }
            else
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

                found = ResolveOutdoorCreature(monsters, creature);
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
            // Outdoor groups never exceed 9: a larger range is rolled as 1-9 instead.
            var count = dungeon ? Math.Max(1, dungeonCount) : max > 9 ? _random.Next(1, 10) : _random.Next(min, max + 1);
            Log($"  {count} x {found.Name} (group size {min}-{max}).");

            _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { type = "monsters", name = found.Name, count }));
            await System.Threading.Tasks.Task.Delay(2000);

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
            Action<string, int> onAppeared = (name, n) => Post(new { type = "monsters", name, count = n });
            _combat.MonstersAppeared += onAppeared;
            _combat.ChestPresenceChanged += onChest;
            _combat.ChestLoot += onLoot;
            _combat.ChestWork += onWork;
            _combat.ChestTrapFx += onTrap;
            BeginEncounterView();
            try
            {
                outcome = _combat.StartEncounter(this, found.Name, count, party, _characterRepository, dungeon ? dungeonLevel : null);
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
    private static readonly string[] HumanFoes = { "Bandit", "Berserker", "Brigand" };

    // Level-1 maze flow: 1d20 on MonsterEncounter.json gives the monster level, 1d100 on MonsterLevels.json the creature and count.
    private (Monster Monster, int Count)? RollDungeonMonster(int dungeonLevel, IReadOnlyList<Monster> monsters)
    {
        var encounterPath = Path.Combine("Data", "Encounters", "MonsterEncounter.json");
        var levelsPath = Path.Combine("Data", "Encounters", "MonsterLevels.json");
        if (!File.Exists(encounterPath) || !File.Exists(levelsPath))
        {
            Log("  Dungeon encounter tables not found.");
            return null;
        }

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
                    if (lvlRoll >= lo && lvlRoll <= hi) { monsterLevel = row.GetProperty("monsterLevel").GetInt32(); break; }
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
                if (creature.Equals("Human", StringComparison.OrdinalIgnoreCase)) creature = HumanFoes[_random.Next(HumanFoes.Length)];
                var found = MazeForm.FindMonsterByName(adnd, creature);
                var comma = creature.IndexOf(',');
                if (found == null && comma > 0)
                    found = MazeForm.FindMonsterByName(adnd, creature[(comma + 1)..].Trim() + " " + creature[..comma].Trim());
                Log($"  Roll {attempt}: monster level {monsterLevel}, d100={roll} = {creature}" + (found == null ? " - not available, reroll." : $" -> {found.Name}."));
                if (found == null) break;

                var cMin = e.TryGetProperty("CountMin", out var a) && a.ValueKind == JsonValueKind.Number ? a.GetInt32() : 1;
                var cMax = e.TryGetProperty("CountMax", out var b) && b.ValueKind == JsonValueKind.Number ? b.GetInt32() : cMin;
                return (found, _random.Next(Math.Max(1, cMin), Math.Max(cMin, cMax) + 1));
            }
        }

        return null;
    }

    private CombatCoordinator CreateCombat()
    {
        var combat = new CombatCoordinator();
        combat.RoundNarrated += OnRoundNarrated;
        return combat;
    }

    private static bool IsDown(Character m) =>
        m.HasStatus(CharacterStatus.Dead) || m.HasStatus(CharacterStatus.Ashes) || m.CurrentHitPoints <= 0;

    private void SendStatus() =>
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            type = "status",
            dead = _members.Select(IsDown).ToList(),
            poisoned = _members.Select(m => !IsDown(m) && m.HasStatus(CharacterStatus.Poisoned)).ToList(),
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
                body = Worn(EquipmentSlot.Body),
                head = Worn(EquipmentSlot.Head),
                back = Worn(EquipmentSlot.Back)
            }
        };
    }

    private void SendParty()
    {
        var members = _members.Select(MemberInfo).ToList();
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new
        {
            type = "party",
            seed = _seed,
            minimap = GameRulesProvider.Current.AdndMinimap,
            timeScale = GameRulesProvider.Current.EldoriaTimeScale,
            start = _startAt is { } s ? new { x = s.X, z = s.Y, heading = _startHeading } : null,
            ignore = _ignorePlace,
            flySeconds = _partyRepository.Load().FlySecondsRemaining,
            rows = PartyRows(),
            members
        }));
    }
}
