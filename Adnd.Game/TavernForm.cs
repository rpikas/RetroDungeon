using System;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Adnd.Core.Config;
using Adnd.Game.Viewer;

namespace Adnd.Game;

/// <summary>
/// The modern-UI tavern: drag characters between the party and the roster, save / load / delete named
/// party sets, and leave with a button. All party rules live in <see cref="TavernSession"/>.
/// </summary>
internal sealed class TavernForm : Form
{
    private sealed record Entry(Character Character)
    {
        public override string ToString() => Character.Name;
    }

    private static readonly string[] Columns = { "Name", "Lv", "Class", "Align", "HP", "AC" };
    private static readonly float[] ColumnStart = { 0f, 0.22f, 0.30f, 0.60f, 0.70f, 0.88f };

    private static string[] Cells(Character c) => new[]
    {
        c.Name, c.Level.ToString(), c.GetClassesDisplayText("/"), c.AlignmentAbbreviation,
        $"{c.CurrentHitPoints}/{c.MaxHitPoints}", c.ArmorClass.ToString()
    };

    private static void DrawColumns(Graphics g, Rectangle bounds, string[] cells, Font font, Color color)
    {
        for (var i = 0; i < cells.Length; i++)
        {
            var cell = new Rectangle(bounds.X + 6 + (int)(ColumnStart[i] * (bounds.Width - 12)), bounds.Y,
                (int)((((i + 1 < cells.Length ? ColumnStart[i + 1] : 1f) - ColumnStart[i]) * (bounds.Width - 12))) - 4, bounds.Height);
            TextRenderer.DrawText(g, cells[i], font, cell, color,
                TextFormatFlags.VerticalCenter | TextFormatFlags.Left | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding);
        }
    }

    private static Panel NewColumnHeader() => new() { BackColor = ModernUi.Neutral };

    private readonly TavernSession _session;
    private readonly Func<Task<string?>>? _viewerCommand;
    private readonly Action? _viewerChanged;
    private readonly ListBox _party = NewList();
    private readonly ListBox _roster = NewList();
    private readonly Label _partyTitle = NewHeader();
    private readonly Label _rosterTitle = NewHeader();
    private readonly Label _status = new() { ForeColor = ModernUi.Text, BackColor = ModernUi.PanelColor, Font = ModernUi.Body(11f), TextAlign = ContentAlignment.MiddleLeft };
    private readonly ComboBox _sets = new() { DropDownStyle = ComboBoxStyle.DropDown, Font = ModernUi.Body(11f), BackColor = ModernUi.Row, ForeColor = Color.White };
    private Point _dragStart;

    public TavernForm(TavernSession session, Func<Task<string?>>? viewerCommand = null, Action? viewerChanged = null)
    {
        _session = session;
        _viewerCommand = viewerCommand;
        _viewerChanged = viewerChanged;

        Text = "Tavern";
        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.CenterParent;
        ShowInTaskbar = false;
        KeyPreview = true;
        ClientSize = new Size(1100, 600);

        var card = ModernUi.Card(this, "TAVERN");
        var half = (card.Width - 72) / 2;

        _partyTitle.SetBounds(24, 58, half, 28);
        _rosterTitle.SetBounds(48 + half, 58, half, 28);
        _party.SetBounds(24, 116, half, 304);
        _roster.SetBounds(48 + half, 116, half, 304);
        _party.Tag = true;
        _roster.Tag = false;
        foreach (var (list, left) in new[] { (_party, 24), (_roster, 48 + half) })
        {
            var header = NewColumnHeader();
            header.SetBounds(left, 90, half, 24);
            header.Paint += (_, e) => DrawColumns(e.Graphics, header.ClientRectangle, Columns, ModernUi.Heading(10f), ModernUi.Accent);
            card.Controls.Add(header);
            list.DrawMode = DrawMode.OwnerDrawFixed;
            list.DrawItem += (s, e) =>
            {
                if (e.Index < 0 || ((ListBox)s!).Items[e.Index] is not Entry entry) return;
                var selected = (e.State & DrawItemState.Selected) != 0;
                using (var back = new SolidBrush(selected ? ModernUi.Info : e.Index % 2 == 0 ? ModernUi.Row : Color.FromArgb(46, 50, 64)))
                    e.Graphics.FillRectangle(back, e.Bounds);
                DrawColumns(e.Graphics, e.Bounds, Cells(entry.Character), ModernUi.Body(11f), Color.White);
            };
            list.AllowDrop = true;
            list.MouseDown += (_, e) => _dragStart = e.Location;
            list.MouseMove += OnListMouseMove;
            list.DragEnter += (_, e) => e.Effect = e.Data?.GetDataPresent(typeof(Entry)) == true ? DragDropEffects.Move : DragDropEffects.None;
            list.DragDrop += OnListDrop;
            list.MouseDoubleClick += OnListDoubleClick;
        }

        var hint = new Label
        {
            Left = 24, Top = 424, Width = card.Width - 48, Height = 24, ForeColor = Color.FromArgb(150, 160, 180),
            BackColor = ModernUi.PanelColor, Font = ModernUi.Body(10f), Text = "Drag a character between the party and the roster (or double-click). Esc leaves."
        };

        var setsLabel = new Label { Left = 24, Top = 456, Width = 110, Height = 32, Text = "Party sets:", ForeColor = ModernUi.Accent, BackColor = ModernUi.PanelColor, Font = ModernUi.Heading(11f), TextAlign = ContentAlignment.MiddleLeft };
        _sets.SetBounds(136, 458, 300, 30);
        var save = ModernUi.ActionButton("Save", ModernUi.Good, 452, 454, 110, 36);
        var load = ModernUi.ActionButton("Load", ModernUi.Info, 572, 454, 110, 36);
        var delete = ModernUi.ActionButton("Delete", ModernUi.Danger, 692, 454, 110, 36);
        save.Click += (_, _) => SaveSet();
        load.Click += (_, _) => LoadSet();
        delete.Click += (_, _) => DeleteSet();

        _status.SetBounds(24, 500, card.Width - 48, 28);

        var strongest = ModernUi.ActionButton("Pick the strongest six", ModernUi.Info, 24, card.Height - 58, 240);
        var clear = ModernUi.ActionButton("Empty the party", ModernUi.Neutral, 280, card.Height - 58, 200);
        var leave = ModernUi.ActionButton("Leave  ↵", ModernUi.Accent, card.Width - 24 - 200, card.Height - 58, 200);
        strongest.Click += (_, _) => Apply("strongest");
        clear.Click += (_, _) => Apply("clearParty");
        leave.Click += (_, _) => Close();

        card.Controls.AddRange(new Control[] { _partyTitle, _rosterTitle, _party, _roster, hint, setsLabel, _sets, save, load, delete, _status, strongest, clear, leave });

        KeyDown += (_, e) =>
        {
            if (e.KeyCode != Keys.Escape) return;
            e.SuppressKeyPress = true;
            Close();
        };

        if (_viewerCommand != null)
        {
            // The viewer is polled off the UI thread: a blocking HTTP wait here froze every button.
            var polling = false;
            var timer = new System.Windows.Forms.Timer { Interval = 100 };
            timer.Tick += async (_, _) =>
            {
                if (polling) return;
                polling = true;
                try
                {
                    var command = await Task.Run(() => _viewerCommand());
                    if (IsDisposed || command == null) return;
                    if (command == "back") { Close(); return; }
                    if (_session.Apply(command)) Refresh2();
                }
                finally { polling = false; }
            };
            timer.Start();
            FormClosed += (_, _) => timer.Dispose();
        }

        Refresh2();
    }

    private static ListBox NewList() => new()
    {
        BackColor = ModernUi.Row, ForeColor = Color.White, BorderStyle = BorderStyle.None, Font = ModernUi.Body(11f), ItemHeight = 26, IntegralHeight = false
    };

    private static Label NewHeader() => new() { ForeColor = ModernUi.Accent, BackColor = ModernUi.PanelColor, Font = ModernUi.Heading(13f) };

    private static bool Active(Character c) => c.Ruleset == GameRulesProvider.Current.Rules;

    private void Refresh2()
    {
        var party = _session.Party().Where(Active).ToList();
        var bench = _session.Bench().Where(Active).ToList();
        Fill(_party, party);
        Fill(_roster, bench);
        _partyTitle.Text = $"Party  {party.Count} / {TavernSession.PartySlots}";
        _rosterTitle.Text = $"Roster  {bench.Count}";

        var names = _session.SetNames();
        var typed = _sets.Text;
        _sets.Items.Clear();
        _sets.Items.AddRange(names.Cast<object>().ToArray());
        _sets.Text = typed;
        _viewerChanged?.Invoke();
    }

    private static void Fill(ListBox list, List<Character> characters)
    {
        list.BeginUpdate();
        list.Items.Clear();
        foreach (var c in characters) list.Items.Add(new Entry(c));
        list.EndUpdate();
    }

    private void OnListMouseMove(object? sender, MouseEventArgs e)
    {
        if (e.Button != MouseButtons.Left || sender is not ListBox list) return;
        if (Math.Abs(e.X - _dragStart.X) < SystemInformation.DragSize.Width && Math.Abs(e.Y - _dragStart.Y) < SystemInformation.DragSize.Height) return;

        var index = list.IndexFromPoint(_dragStart);
        if (index < 0 || list.Items[index] is not Entry entry) return;
        list.DoDragDrop(entry, DragDropEffects.Move);
    }

    private void OnListDrop(object? sender, DragEventArgs e)
    {
        if (sender is not ListBox target || e.Data?.GetData(typeof(Entry)) is not Entry entry) return;
        MoveTo((bool)target.Tag!, entry);
    }

    private void OnListDoubleClick(object? sender, MouseEventArgs e)
    {
        if (sender is not ListBox list) return;
        var index = list.IndexFromPoint(e.Location);
        if (index >= 0 && list.Items[index] is Entry entry)
            MoveTo(!(bool)list.Tag!, entry);
    }

    private void MoveTo(bool toParty, Entry entry)
    {
        if (_session.Move(entry.Character.Name, toParty))
        {
            _status.Text = toParty ? $"{entry.Character.Name} joined the party." : $"{entry.Character.Name} left the party.";
            Refresh2();
            return;
        }

        var inParty = _session.Party().Any(c => c.Name == entry.Character.Name);
        _status.Text = inParty == toParty ? string.Empty : toParty ? $"{entry.Character.Name} cannot join the party (full, out, or not allowed)." : string.Empty;
    }

    private void Apply(string command)
    {
        if (_session.Apply(command)) Refresh2();
    }

    private void SaveSet()
    {
        var name = Adnd.Data.Party.PartySetRepository.CleanName(_sets.Text);
        if (name.Length == 0) { _status.Text = "Type a name for the set first."; return; }
        if (_session.Party().Count == 0) { _status.Text = "The party is empty; nothing to save."; return; }

        _session.SaveSet(name);
        _status.Text = $"Saved party set '{name}'.";
        Refresh2();
        _sets.Text = name;
    }

    private void LoadSet()
    {
        var name = _sets.Text.Trim();
        if (!_session.LoadSet(name, out var skipped)) { _status.Text = $"No party set named '{name}'."; return; }

        _status.Text = skipped == 0 ? $"Loaded party set '{name}'." : $"Loaded '{name}'; {skipped} could not join.";
        Refresh2();
    }

    private void DeleteSet()
    {
        var name = _sets.Text.Trim();
        if (!_session.DeleteSet(name)) { _status.Text = $"No party set named '{name}'."; return; }

        _status.Text = $"Deleted party set '{name}'.";
        _sets.Text = string.Empty;
        Refresh2();
    }
}
