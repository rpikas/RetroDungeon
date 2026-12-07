using System.Drawing;
using System.Runtime.CompilerServices;
using System.Windows.Forms;
using Adnd.Core.Config;

namespace Adnd.Game;

/// <summary>
/// The modern AD&amp;D look (dark card, gold trim) used by every dialog opened from Eldoria while the old-style UI is off.
/// Dialogs built by hand call <see cref="Enabled"/> and use the colours here; every other modal form is themed by a watcher.
/// </summary>
internal static class ModernUi
{
    public static readonly Color Background = Color.FromArgb(24, 26, 34);
    public static readonly Color PanelColor = Color.FromArgb(36, 39, 50);
    public static readonly Color Row = Color.FromArgb(52, 56, 72);
    public static readonly Color Accent = Color.FromArgb(232, 182, 72);
    public static readonly Color Text = Color.Gainsboro;
    public static readonly Color Neutral = Color.FromArgb(70, 74, 90);
    public static readonly Color Good = Color.FromArgb(46, 125, 80);
    public static readonly Color Info = Color.FromArgb(52, 96, 150);
    public static readonly Color Danger = Color.FromArgb(140, 60, 60);

    private static int _eldoriaOpen;
    private static System.Windows.Forms.Timer? _watcher;
    private static readonly ConditionalWeakTable<Form, object> _themed = new();

    /// <summary>True while Eldoria is open and the old-style UI is switched off.</summary>
    public static bool Enabled => _eldoriaOpen > 0 && !GameRulesProvider.Current.UIOldStyle;

    public static Font Heading(float size = 18f) => new("Segoe UI Semibold", size);
    public static Font Body(float size = 11f) => new("Segoe UI", size);

    /// <summary>Called by Eldoria when it opens; returns the handle to pass to <see cref="Leave"/>.</summary>
    public static void Enter()
    {
        _eldoriaOpen++;
        if (_watcher != null)
            return;

        _watcher = new System.Windows.Forms.Timer { Interval = 30 };
        _watcher.Tick += (_, _) => ThemeOpenDialogs();
        _watcher.Start();
    }

    public static void Leave()
    {
        _eldoriaOpen = Math.Max(0, _eldoriaOpen - 1);
        if (_eldoriaOpen > 0 || _watcher == null)
            return;

        _watcher.Stop();
        _watcher.Dispose();
        _watcher = null;
    }

    /// <summary>Marks a hand-built modern form so the watcher leaves it alone.</summary>
    public static void MarkThemed(Form form) => _themed.AddOrUpdate(form, new object());

    public static Button ActionButton(string text, Color color, int left, int top, int width, int height = 40)
    {
        var b = new Button
        {
            Left = left, Top = top, Width = width, Height = height, Text = text,
            FlatStyle = FlatStyle.Flat, BackColor = color, ForeColor = Color.White,
            Font = Heading(11f), TabStop = false, Cursor = Cursors.Hand
        };
        b.FlatAppearance.BorderSize = 0;
        return b;
    }

    /// <summary>A bordered dark card filling the form, with a gold title.</summary>
    public static System.Windows.Forms.Panel Card(Form form, string title)
    {
        var card = new System.Windows.Forms.Panel { Left = 12, Top = 12, Width = form.ClientSize.Width - 24, Height = form.ClientSize.Height - 24, BackColor = PanelColor };
        card.Paint += (_, e) =>
        {
            using var pen = new Pen(Accent, 2);
            e.Graphics.DrawRectangle(pen, 1, 1, card.Width - 3, card.Height - 3);
        };
        card.Controls.Add(new Label
        {
            Left = 0, Top = 12, Width = card.Width, Height = 34, Text = title,
            TextAlign = ContentAlignment.MiddleCenter, BackColor = PanelColor, ForeColor = Accent, Font = Heading()
        });
        form.BackColor = Background;
        form.Controls.Add(card);
        MarkThemed(form);
        return card;
    }

    private static void ThemeOpenDialogs()
    {
        if (!Enabled)
            return;

        foreach (Form form in Application.OpenForms.Cast<Form>().ToList())
        {
            if (!form.Visible || !form.Modal || _themed.TryGetValue(form, out _))
                continue;

            _themed.Add(form, new object());
            Theme(form);
        }
    }

    private static void Theme(Control control)
    {
        switch (control)
        {
            case Form:
                control.BackColor = Background;
                control.ForeColor = Text;
                break;
            case Button button:
                button.FlatStyle = FlatStyle.Flat;
                button.FlatAppearance.BorderColor = Accent;
                button.BackColor = Row;
                button.ForeColor = Color.White;
                button.UseVisualStyleBackColor = false;
                break;
            case TextBox or ListBox or ComboBox or NumericUpDown or ListView or TreeView or RichTextBox:
                control.BackColor = PanelColor;
                control.ForeColor = Color.White;
                break;
            case TabControl:
                break;
            case Label or CheckBox or RadioButton or GroupBox:
                control.ForeColor = Text;
                if (control.BackColor != Color.Transparent)
                    control.BackColor = Color.Transparent;
                break;
            default:
                control.BackColor = Background;
                control.ForeColor = Text;
                break;
        }

        foreach (Control child in control.Controls)
            Theme(child);
    }
}
