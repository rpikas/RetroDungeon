using System.Drawing;
using System.IO;
using System.Text.Json;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Adnd.Game;

/// <summary>
/// A live 3D picture of a character (the figure Eldoria draws, from looks.html in view-only mode).
/// Call <see cref="Update"/> after anything that changes what the character wears.
/// </summary>
public sealed class CharacterPreviewPanel : Panel
{
    private const string Host = "eldoria.local";
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill };
    private bool _ready;
    private string? _pending;

    public CharacterPreviewPanel()
    {
        BackColor = Color.FromArgb(29, 24, 16);
        Controls.Add(_web);
        HandleCreated += async (_, _) => await InitializeAsync();
    }

    public void Update(Character character)
    {
        _pending = JsonSerializer.Serialize(new { type = "state", info = EldoriaForm.MemberInfo(character) });
        Flush();
    }

    private void Flush()
    {
        if (_ready && _pending != null && _web.CoreWebView2 != null)
            _web.CoreWebView2.PostWebMessageAsJson(_pending);
    }

    private async System.Threading.Tasks.Task InitializeAsync()
    {
        try
        {
            var userData = Path.Combine(Path.GetTempPath(), "RetroDungeon.WebView2");
            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: userData);
            await _web.EnsureCoreWebView2Async(env);
            var folder = Path.Combine(AppContext.BaseDirectory, "Eldoria", "web");
            _web.CoreWebView2.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.Allow);
            _web.CoreWebView2.WebMessageReceived += (_, e) =>
            {
                using var doc = JsonDocument.Parse(e.WebMessageAsJson);
                if (doc.RootElement.GetProperty("type").GetString() != "ready")
                    return;

                _ready = true;
                Flush();
            };
            _web.CoreWebView2.Navigate($"https://{Host}/looks.html?view=1");
        }
        catch
        {
            // Without the WebView2 runtime the inspect screen simply has no picture.
            Visible = false;
        }
    }
}
