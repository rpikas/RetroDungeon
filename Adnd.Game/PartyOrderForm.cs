using System.Drawing;
using System.Windows.Forms;
using Adnd.Core.Characters;

namespace Adnd.Game;

/// <summary>
/// Modern-UI marching order picker (camp and Gilgamesh's tavern), same interaction as Eldoria's camp:
/// click the members in the order they should walk, front row first.
/// </summary>
public sealed class PartyOrderForm : Form
{
    private const int PerRow = 3;
    private const int CardWidth = 260;
    private readonly List<string> _members;
    private readonly Dictionary<string, Character> _roster;
    private readonly List<int> _order = new();
    private readonly List<Panel> _cards = new();
    private readonly Button _confirm;

    /// <summary>The new order once confirmed; null when cancelled.</summary>
    public List<string>? Result { get; private set; }

    public PartyOrderForm(List<string> members, Dictionary<string, Character> roster, string title)
    {
        _members = members;
        _roster = roster;

        Text = title;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        StartPosition = FormStartPosition.CenterParent;
        MinimizeBox = false;
        MaximizeBox = false;
        KeyPreview = true;
        Padding = new Padding(12);
        var rows = (members.Count + PerRow - 1) / PerRow;
        ClientSize = new Size(PerRow * (CardWidth + 8) + 24, 90 + rows * 70 + 56);

        var hint = new Label
        {
            Dock = DockStyle.Top,
            Height = 40,
            Text = "Click the members in the order they should walk: front row first.\n" +
                   "1-9 = pick, Backspace = undo, Enter = confirm, Esc = cancel",
            Font = new Font("Segoe UI", 9.5f)
        };

        var list = new Panel { Dock = DockStyle.Fill, AutoScroll = true };
        for (var i = 0; i < members.Count; i++)
        {
            var index = i;
            var card = new Panel
            {
                Left = (i % PerRow) * (CardWidth + 8),
                Top = (i / PerRow) * 70,
                Width = CardWidth,
                Height = 64,
                Cursor = Cursors.Hand,
                BackColor = SystemColors.Window
            };
            card.Paint += (_, e) => PaintCard(card, index, e.Graphics);
            card.Click += (_, _) => Pick(index);
            _cards.Add(card);
            list.Controls.Add(card);
        }

        var buttons = new FlowLayoutPanel
        {
            Dock = DockStyle.Bottom,
            Height = 46,
            FlowDirection = FlowDirection.RightToLeft,
            Padding = new Padding(0, 8, 0, 0)
        };
        var cancel = new Button { Text = "Cancel", Width = 90, Height = 32, DialogResult = DialogResult.Cancel };
        var reset = new Button { Text = "Start over", Width = 100, Height = 32 };
        _confirm = new Button { Text = "Confirm", Width = 100, Height = 32, Enabled = false };
        reset.Click += (_, _) => Reset();
        _confirm.Click += (_, _) => Confirm();
        buttons.Controls.Add(cancel);
        buttons.Controls.Add(reset);
        buttons.Controls.Add(_confirm);

        Controls.Add(list);
        Controls.Add(buttons);
        Controls.Add(hint);
        CancelButton = cancel;

        KeyDown += (_, e) =>
        {
            if (e.KeyCode >= Keys.D1 && e.KeyCode <= Keys.D9)
                Pick(e.KeyCode - Keys.D1);
            else if (e.KeyCode == Keys.Back)
                Undo();
            else if (e.KeyCode == Keys.Enter)
                Confirm();
            else
                return;

            e.Handled = true;
            e.SuppressKeyPress = true;
        };
    }

    private void Pick(int index)
    {
        if (index < 0 || index >= _members.Count || _order.Contains(index))
            return;

        _order.Add(index);
        RefreshCards();
    }

    private void Undo()
    {
        if (_order.Count == 0)
            return;

        _order.RemoveAt(_order.Count - 1);
        RefreshCards();
    }

    private void Reset()
    {
        _order.Clear();
        RefreshCards();
    }

    private void Confirm()
    {
        if (_order.Count != _members.Count)
            return;

        Result = _order.Select(i => _members[i]).ToList();
        DialogResult = DialogResult.OK;
        Close();
    }

    private void RefreshCards()
    {
        _confirm.Enabled = _order.Count == _members.Count;
        foreach (var card in _cards)
            card.Invalidate();
    }

    private void PaintCard(Panel card, int index, Graphics g)
    {
        g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
        var picked = _order.IndexOf(index);
        var accent = picked >= 0 ? Color.FromArgb(46, 125, 50) : Color.Gray;

        if (picked >= 0)
            g.FillRectangle(new SolidBrush(Color.FromArgb(232, 245, 233)), card.ClientRectangle);
        using (var pen = new Pen(accent, picked >= 0 ? 2f : 1f))
            g.DrawRectangle(pen, 1, 1, card.Width - 3, card.Height - 3);

        // Badge: the new position when picked, the current position otherwise.
        var badge = new Rectangle(10, 12, 40, 40);
        g.FillEllipse(new SolidBrush(accent), badge);
        TextRenderer.DrawText(g, (picked >= 0 ? picked + 1 : index + 1).ToString(), new Font("Segoe UI", 14f, FontStyle.Bold),
            badge, Color.White, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);

        if (!_roster.TryGetValue(_members[index], out var c))
        {
            TextRenderer.DrawText(g, _members[index], Font, new Point(64, 22), ForeColor);
            return;
        }

        var cls = c.GetClassesDisplayText("/");
        TextRenderer.DrawText(g, c.Name, new Font("Segoe UI", 11f, FontStyle.Bold), new Point(64, 8), ForeColor);
        TextRenderer.DrawText(g, $"{cls} · AC {c.ArmorClass}", new Font("Segoe UI", 9f), new Point(64, 30), Color.DimGray);

        var pct = c.MaxHitPoints > 0 ? Math.Clamp((double)c.CurrentHitPoints / c.MaxHitPoints, 0, 1) : 0;
        var barColor = pct > 0.6 ? Color.FromArgb(90, 176, 90) : pct > 0.3 ? Color.FromArgb(216, 166, 58) : Color.FromArgb(192, 64, 64);
        var bar = new Rectangle(64, 50, 110, 8);
        g.FillRectangle(Brushes.LightGray, bar);
        g.FillRectangle(new SolidBrush(barColor), bar.X, bar.Y, (int)(bar.Width * pct), bar.Height);
        TextRenderer.DrawText(g, $"HP {c.CurrentHitPoints}/{c.MaxHitPoints}", new Font("Segoe UI", 8.5f), new Point(180, 44), Color.DimGray);
    }
}
