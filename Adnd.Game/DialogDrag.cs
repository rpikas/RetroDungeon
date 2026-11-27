using System.Runtime.InteropServices;

namespace Adnd.Game;

/// <summary>Lets a borderless dialog be moved by dragging any non-interactive part of it.</summary>
internal static class DialogDrag
{
    [DllImport("user32.dll")] private static extern bool ReleaseCapture();
    [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

    private const int WmNcLButtonDown = 0xA1;
    private const int HtCaption = 2;

    public static void Enable(Form form)
    {
        Hook(form, form);
        form.ControlAdded += (_, e) => Hook(form, e.Control!);
    }

    /// <summary>
    /// Makes every borderless modal dialog movable: pressing on its background and dragging moves it, while a plain
    /// click still reaches the dialog (several dismiss themselves on click).
    /// </summary>
    public static void InstallGlobal() => Application.AddMessageFilter(new GlobalFilter());

    private sealed class GlobalFilter : IMessageFilter
    {
        private const int WmLButtonDown = 0x201, WmLButtonUp = 0x202, WmMouseMove = 0x200;
        private Form? _form;
        private Point _start;

        public bool PreFilterMessage(ref Message m)
        {
            if (m.Msg == WmLButtonDown)
            {
                _form = null;
                if (Control.FromHandle(m.HWnd) is Control c && c.FindForm() is Form f
                    && f.Modal && f.FormBorderStyle == FormBorderStyle.None && f.WindowState == FormWindowState.Normal
                    && c is Form or Label or Panel)
                {
                    _form = f;
                    _start = Control.MousePosition;
                }
            }
            else if (m.Msg == WmLButtonUp)
                _form = null;
            else if (m.Msg == WmMouseMove && _form != null)
            {
                var p = Control.MousePosition;
                if (Math.Abs(p.X - _start.X) + Math.Abs(p.Y - _start.Y) > 5 && (Control.MouseButtons & MouseButtons.Left) != 0)
                {
                    var form = _form;
                    _form = null;
                    ReleaseCapture();
                    SendMessage(form.Handle, WmNcLButtonDown, HtCaption, 0);
                }
            }
            return false;
        }
    }

    private static void Hook(Form form, Control control)
    {
        if (control is not (TextBox or ListBox or Button or ComboBox or NumericUpDown))
            control.MouseDown += (_, e) =>
            {
                if (e.Button != MouseButtons.Left || form.WindowState != FormWindowState.Normal) return;
                ReleaseCapture();
                SendMessage(form.Handle, WmNcLButtonDown, HtCaption, 0);
            };
        control.ControlAdded += (_, e) => Hook(form, e.Control!);
        foreach (Control child in control.Controls)
            Hook(form, child);
    }
}
