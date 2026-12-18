using System;
using System.Drawing;
using System.Globalization;
using System.Windows.Forms;
using Adnd.Core.Config;
using Adnd.Core.Items;
using Adnd.Core.Monsters;

namespace Adnd.Game;

/// <summary>Modern button-driven editor for the factors that turn EverQuest monster statistics into AD&amp;D ones.</summary>
internal sealed class EqConversionForm : Form
{
    private readonly GameRules _rules;
    private readonly Label _preview;
    private readonly Action[] _refresh;

    private record Factor(string Title, string Hint, double Min, double Max, double Step, double Default, Func<double> Get, Action<double> Set, string Format);

    public EqConversionForm(GameRules rules)
    {
        _rules = rules;
        Text = "EQ monster conversion";
        FormBorderStyle = FormBorderStyle.FixedDialog;
        StartPosition = FormStartPosition.CenterParent;
        MaximizeBox = false; MinimizeBox = false;
        ClientSize = new Size(620, 700);

        var card = ModernUi.Card(this, "EverQuest → AD&D conversion");
        var factors = new[]
        {
            new Factor("Level factor", "Hit Dice = EQ level × factor", 0.05, 2, 0.05, 0.3, () => _rules.EqLevelFactor, v => _rules.EqLevelFactor = v, "0.00"),
            new Factor("AC factor", "AD&D AC = 10 − EQ AC ÷ factor", 5, 200, 5, 50, () => _rules.EqACFactor, v => _rules.EqACFactor = v, "0"),
            new Factor("Damage factor", "AD&D damage = EQ damage × factor", 0.05, 2, 0.05, 0.3, () => _rules.EqDamageFactor, v => _rules.EqDamageFactor = v, "0.00"),
            new Factor("Item damage factor", "Weapon dice = DMG ÷ Delay × factor (d8)", 1, 30, 0.5, 7, () => _rules.EqItemDamageFactor, v => _rules.EqItemDamageFactor = v, "0.0"),
            new Factor("Item weight factor", "AD&D weight = EQ WT × factor", 1, 30, 0.5, 8, () => _rules.EqItemWeightFactor, v => _rules.EqItemWeightFactor = v, "0.0"),
            new Factor("Item AC factor", "Armor AC bonus = EQ AC ÷ factor", 1, 30, 0.5, 6, () => _rules.EqItemACFactor, v => _rules.EqItemACFactor = v, "0.0"),
        };

        _refresh = new Action[factors.Length];
        _preview = new Label
        {
            Left = 24, Top = 490, Width = card.Width - 48, Height = 124, BackColor = ModernUi.Row, ForeColor = ModernUi.Text,
            Font = ModernUi.Body(11f), TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(12, 0, 0, 0)
        };
        card.Controls.Add(_preview);

        for (var i = 0; i < factors.Length; i++)
        {
            var f = factors[i];
            var top = 62 + i * 70;
            var row = new Panel { Left = 24, Top = top, Width = card.Width - 48, Height = 64, BackColor = ModernUi.Row };
            row.Controls.Add(new Label { Left = 12, Top = 8, Width = 250, Height = 26, Text = f.Title, ForeColor = ModernUi.Accent, Font = ModernUi.Heading(12f), BackColor = ModernUi.Row });
            row.Controls.Add(new Label { Left = 12, Top = 36, Width = 290, Height = 24, Text = f.Hint, ForeColor = ModernUi.Text, Font = ModernUi.Body(10f), BackColor = ModernUi.Row });
            var value = new Label { Left = 310, Top = 14, Width = 90, Height = 38, TextAlign = ContentAlignment.MiddleCenter, ForeColor = Color.White, Font = ModernUi.Heading(15f), BackColor = ModernUi.Row };
            var minus = ModernUi.ActionButton("−", ModernUi.Info, 270, 14, 40, 38);
            var plus = ModernUi.ActionButton("+", ModernUi.Info, 400, 14, 40, 38);
            var reset = ModernUi.ActionButton("Reset", ModernUi.Neutral, 455, 14, 80, 38);
            value.Left = 312; value.Width = 86;
            void Show() { value.Text = f.Get().ToString(f.Format, CultureInfo.InvariantCulture); UpdatePreview(); }
            void Change(double d) { f.Set(Math.Round(Math.Clamp(f.Get() + d, f.Min, f.Max), 2)); Show(); }
            minus.Click += (_, _) => Change(-f.Step);
            plus.Click += (_, _) => Change(f.Step);
            reset.Click += (_, _) => { f.Set(f.Default); Show(); };
            row.Controls.AddRange(new Control[] { minus, value, plus, reset });
            card.Controls.Add(row);
            _refresh[i] = Show;
        }

        var close = ModernUi.ActionButton("Save && close", ModernUi.Good, card.Width - 24 - 220, card.Height - 58, 220);
        var resetAll = ModernUi.ActionButton("Reset all", ModernUi.Danger, 24, card.Height - 58, 160);
        close.Click += (_, _) => Close();
        resetAll.Click += (_, _) => { foreach (var f in factors) f.Set(f.Default); Refresh(); };
        card.Controls.AddRange(new Control[] { close, resetAll });
        foreach (var r in _refresh) r();
        AcceptButton = close;
    }

    private new void Refresh()
    {
        foreach (var r in _refresh) r();
    }

    private void UpdatePreview()
    {
        // The Burly Gnoll's wiki stat block: level 7-9, AC 77, hits for 1-20.
        var (dice, extra) = EqConversion.HitDice(8, _rules.EqLevelFactor);
        var hp = extra > 0 ? $"{dice} HD +{extra} HP" : $"{dice} HD";
        _preview.Text = "Example, Burly Gnoll (EQ level 8, AC 77, damage 1-20):\r\n"
            + $"   {hp},  AC {EqConversion.ArmorClass(77, _rules.EqACFactor)},  damage {EqConversion.Damage(1, 20, _rules.EqDamageFactor)}\r\n"
            + "Example, Rusty Long Sword (EQ DMG 5, Delay 35, WT 7.5):\r\n"
            + $"   damage {EqItemConversion.Damage(5, 35, _rules.EqItemDamageFactor)},  weight {EqItemConversion.Weight(7.5, _rules.EqItemWeightFactor)}  (Small Cloth Shirt AC 4: +{EqItemConversion.ArmorBonus(4, _rules.EqItemACFactor)} AC)";
    }
}
