using Adnd.Core.Config;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace Adnd.Game;

// The modern AD&D look of the city screens (training grounds, temple, inn, shop, tavern, town...).
// Same text, same keys and same clicks as the old style; only the drawing differs.
public sealed partial class MazeForm
{
    private static readonly Regex HeadingLine = new(@"^\s*=+\s*(.+?)\s*=+\s*$", RegexOptions.Compiled);
    private static readonly Regex RuleLine = new(@"^\s*[-=─_]{6,}\s*$", RegexOptions.Compiled);
    private static readonly Regex NumberedRow = new(@"^\s*\d+[.)]?\s+\S", RegexOptions.Compiled);
    private static readonly Regex ButtonLine = new(@"^\s*(\[[A-Za-z0-9]\]|[A-Za-z0-9]\)|[A-Za-z](<-|↵)|↵\))", RegexOptions.Compiled);

    private int _modernHoverId = -1;

    private bool ModernCity => _cityMode
        && !GameRulesProvider.Current.UIOldStyle
        && GameRulesProvider.Current.Rules == Ruleset.ADND;

    private void InitModernCityHover()
    {
        MouseMove += (_, e) =>
        {
            if (!ModernCity)
                return;

            var id = ModernHoverId(e.Location);
            Cursor = id >= 0 && TermConsole.WaitingForKey ? Cursors.Hand : Cursors.Default;
            if (id == _modernHoverId)
                return;

            _modernHoverId = id;
            Invalidate();
        };
    }

    // Side-line buttons count from 0; terminal rows from 1000 + line index.
    private int ModernHoverId(Point location)
    {
        for (var i = 0; i < _sideLineRects.Count; i++)
        {
            if (_sideLineRects[i].Bounds.Contains(location) && MenuKeyOf(_sideLineRects[i].Line) != null)
                return i;
        }

        if (_terminalInner.Contains(location))
        {
            var lines = TermConsole.Snapshot();
            var index = _terminalFirstLine + (int)((location.Y - _terminalInner.Y) / _terminalLineHeight);
            if (index >= 0 && index < lines.Count && (ButtonLine.IsMatch(lines[index]) || NumberedRow.IsMatch(lines[index])))
                return 1000 + index;
        }

        return -1;
    }

    private static GraphicsPath RoundedRect(RectangleF r, float radius)
    {
        var d = radius * 2f;
        var path = new GraphicsPath();
        path.AddArc(r.X, r.Y, d, d, 180, 90);
        path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
        path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }

    private void DrawModernBackdrop(Graphics graphics)
    {
        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using var brush = new LinearGradientBrush(ClientRectangle, Color.FromArgb(14, 16, 24), Color.FromArgb(34, 30, 44), 90f);
        graphics.FillRectangle(brush, ClientRectangle);

        using var title = ModernUi.Heading(16f);
        using var accent = new SolidBrush(ModernUi.Accent);
        graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
        graphics.DrawString("Castle", title, accent, new PointF(16f, 4f));
    }

    private static void DrawModernCard(Graphics graphics, Rectangle bounds)
    {
        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using var path = RoundedRect(bounds, 10f);
        using var fill = new SolidBrush(ModernUi.PanelColor);
        using var pen = new Pen(ModernUi.Accent, 2f);
        graphics.FillPath(fill, path);
        graphics.DrawPath(pen, path);
    }

    private void DrawModernButton(Graphics graphics, Font font, string text, RectangleF bounds, bool hover)
    {
        using var path = RoundedRect(bounds, 6f);
        using var fill = new SolidBrush(hover ? ModernUi.Info : ModernUi.Row);
        using var edge = new Pen(hover ? ModernUi.Accent : ModernUi.Neutral, 1.5f);
        graphics.FillPath(fill, path);
        graphics.DrawPath(edge, path);

        using var textBrush = new SolidBrush(Color.White);
        graphics.DrawString(text, font, textBrush, bounds.X + 10f, bounds.Y + ((bounds.Height - font.Size * 1.2f) / 2f), StringFormat.GenericTypographic);
    }

    // The picture screens' option list (shop, temple, training grounds, town): one button per option.
    private void DrawSideLines(Graphics graphics, Brush brush, Font font, string[] lines, float x, float top, float lineHeight, float fontPixels)
    {
        if (!ModernCity)
        {
            for (var i = 0; i < lines.Length; i++)
                graphics.DrawString(lines[i], font, brush, x, top + (i * lineHeight), StringFormat.GenericTypographic);
            return;
        }

        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
        using var plain = new Font("Consolas", fontPixels, FontStyle.Regular, GraphicsUnit.Pixel);
        using var textBrush = new SolidBrush(ModernUi.Text);
        var firstRect = _sideLineRects.Count - lines.Length;
        for (var i = 0; i < lines.Length; i++)
        {
            var y = top + (i * lineHeight);
            if (MenuKeyOf(lines[i]) == null)
            {
                graphics.DrawString(lines[i], plain, textBrush, x, y, StringFormat.GenericTypographic);
                continue;
            }

            var width = (lines[i].Length * fontPixels * 0.55f) + 20f;
            DrawModernButton(graphics, plain, lines[i], new RectangleF(x - 4f, y, width, lineHeight - 3f), _modernHoverId == firstRect + i);
        }
    }

    private void DrawModernTerminal(Graphics graphics, Rectangle inner, float fontPixels, float lineHeight, int rows, List<string> lines, int first)
    {
        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
        using var plain = new Font("Consolas", fontPixels, FontStyle.Regular, GraphicsUnit.Pixel);
        using var bold = new Font("Consolas", fontPixels, FontStyle.Bold, GraphicsUnit.Pixel);
        using var headingFont = new Font("Segoe UI Semibold", fontPixels * 1.25f, FontStyle.Regular, GraphicsUnit.Pixel);
        using var textBrush = new SolidBrush(ModernUi.Text);
        using var accentBrush = new SolidBrush(ModernUi.Accent);
        using var hintBrush = new SolidBrush(Color.FromArgb(150, 160, 180));
        using var rulePen = new Pen(Color.FromArgb(90, ModernUi.Accent), 1f);
        using var stripe = new SolidBrush(Color.FromArgb(40, 255, 255, 255));
        using var hoverBrush = new SolidBrush(Color.FromArgb(120, ModernUi.Info));

        for (var i = 0; i < rows && first + i < lines.Count; i++)
        {
            var index = first + i;
            var text = lines[index];
            var y = inner.Y + (i * lineHeight);

            var heading = HeadingLine.Match(text);
            if (heading.Success && text.TrimStart().StartsWith("==", StringComparison.Ordinal))
            {
                graphics.DrawString(heading.Groups[1].Value.ToUpperInvariant(), headingFont, accentBrush, inner.X, y - 2f, StringFormat.GenericTypographic);
                continue;
            }

            if (RuleLine.IsMatch(text))
            {
                var mid = y + (lineHeight / 2f);
                graphics.DrawLine(rulePen, inner.X, mid, inner.Right, mid);
                continue;
            }

            if (index + 1 < lines.Count && RuleLine.IsMatch(lines[index + 1]) && text.Trim().Length > 0)
            {
                graphics.DrawString(text, bold, accentBrush, inner.X, y, StringFormat.GenericTypographic);
                continue;
            }

            if (ButtonLine.IsMatch(text))
            {
                var width = Math.Min(inner.Width, (text.Length * fontPixels * 0.55f) + 20f);
                DrawModernButton(graphics, plain, text, new RectangleF(inner.X - 4f, y, width, lineHeight - 3f), _modernHoverId == 1000 + index);
                continue;
            }

            if (NumberedRow.IsMatch(text))
            {
                if (_modernHoverId == 1000 + index)
                    graphics.FillRectangle(hoverBrush, inner.X - 4f, y, inner.Width + 8f, lineHeight);
                else if (index % 2 == 0)
                    graphics.FillRectangle(stripe, inner.X - 4f, y, inner.Width + 8f, lineHeight);
            }

            var isHint = Regex.IsMatch(text, @"(?i)press (any key|enter|a key)");
            graphics.DrawString(text, plain, isHint ? hintBrush : textBrush, inner.X, y, StringFormat.GenericTypographic);
        }
    }
}
