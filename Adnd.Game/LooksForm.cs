using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Windows.Forms;
using Adnd.Core.Characters;
using Adnd.Data.Characters;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Adnd.Game;

/// <summary>
/// The looks editor: a live 3D preview of the character (the same figure Eldoria draws) beside a styled panel with
/// tabs, arrow selectors, colour swatches and real buttons. The panel lives in looks.html; C# owns the data and the rules.
/// With a repository the result is saved on the character; without one (character creation) it is only kept on the object.
/// </summary>
public sealed class LooksForm : Form
{
    private const string Host = "eldoria.local";
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill };
    private readonly Character _character;
    private readonly CharacterRepository? _repository;
    private readonly CharacterAppearance? _original;
    private CharacterAppearance _working;
    private bool _ready;
    private bool _finished;
    private readonly string _originalName;
    private bool CanRename => _repository == null;

    public LooksForm(Character character, CharacterRepository? repository)
    {
        _character = character;
        _repository = repository;
        _originalName = character.Name ?? "";
        _original = character.Appearance;
        _working = Clone(AppearanceOptions.Effective(character));
        _character.Appearance = _working;

        Text = string.IsNullOrWhiteSpace(character.Name) ? "Looks" : $"{character.Name} - Looks";
        BackColor = Color.Black;
        ClientSize = new Size(1280, 800);
        MinimumSize = new Size(900, 620);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(_web);
        Load += async (_, _) => await InitializeAsync();
        FormClosing += (_, _) =>
        {
            if (!_finished)
            {
                _character.Appearance = _original;
                _character.Name = _originalName;
            }
        };
    }

    private CharacterAppearance Clone(CharacterAppearance a) =>
        AppearanceOptions.Normalize(_character, JsonSerializer.Deserialize<CharacterAppearance>(JsonSerializer.Serialize(a)));

    private async System.Threading.Tasks.Task InitializeAsync()
    {
        try
        {
            var userData = Path.Combine(Path.GetTempPath(), "RetroDungeon.WebView2");
            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: userData);
            await _web.EnsureCoreWebView2Async(env);
            var folder = Path.Combine(AppContext.BaseDirectory, "Eldoria", "web");
            _web.CoreWebView2.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.Allow);
            _web.CoreWebView2.WebMessageReceived += OnMessage;
            _web.CoreWebView2.Navigate($"https://{Host}/looks.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, "Looks needs the Microsoft Edge WebView2 runtime.\n\n" + ex.Message, "Looks", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            Finish(false);
        }
    }

    private void OnMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        using var doc = JsonDocument.Parse(e.WebMessageAsJson);
        var root = doc.RootElement;
        switch (root.GetProperty("type").GetString())
        {
            case "ready":
                _ready = true;
                Push();
                break;
            case "set":
                Apply(root.GetProperty("key").GetString() ?? "", root.GetProperty("value").ToString());
                Push();
                break;
            case "name":
                if (CanRename)
                    _character.Name = Clean(root.GetProperty("value").ToString());
                break;
            case "genName":
                if (CanRename)
                    _character.Name = FantasyNameGenerator.Generate(_character.Race, _character.Gender);
                Push();
                break;
            case "random":
                Randomize();
                Push();
                break;
            case "save":
                BeginInvoke(() => Finish(true));
                break;
            case "cancel":
                BeginInvoke(() => Finish(false));
                break;
        }
    }

    private static string Clean(string name)
    {
        name = name.Trim();
        return name.Length > 15 ? name[..15] : name;
    }

    private void Apply(string key, string value)
    {
        var a = _working;
        switch (key)
        {
            case "face": a.FaceShape = value; break;
            case "eyes": a.EyeColor = value; break;
            case "skin": a.SkinTone = value; break;
            case "demeanor": a.Demeanor = value; break;
            case "tattoo": a.Tattoo = value; break;
            case "pierce":
                if (!a.Piercings.Remove(value)) a.Piercings.Add(value);
                break;
            case "hairStyle": a.HairStyle = value; break;
            case "hairColor": a.HairColor = value; break;
            case "beard": a.Beard = value; break;
            case "height": a.HeightStep = int.TryParse(value, out var h) ? h : a.HeightStep; break;
            case "weight": a.WeightStep = int.TryParse(value, out var w) ? w : a.WeightStep; break;
            case "cloth": a.ClothColor = value; break;
            case "armor": a.ArmorColor = value; break;
            case "hat": a.Hat = value; break;
            case "hatColor": a.HatColor = value; break;
        }

        AppearanceOptions.Normalize(_character, a);
    }

    // New face, hair and body; clothes and hat stay as the player set them.
    private void Randomize()
    {
        var r = AppearanceOptions.Random(_character, stable: false);
        r.ClothColor = _working.ClothColor;
        r.ArmorColor = _working.ArmorColor;
        r.Hat = _working.Hat;
        r.HatColor = _working.HatColor;
        _working = r;
        _character.Appearance = _working;
    }

    private static object Choice(string key, string label, IEnumerable<string> options, string value, string kind = "choice") =>
        new { key, label, kind, options = options.ToList(), value };

    private static object Steps(string key, string label, int value) =>
        new { key, label, kind = "steps", options = new List<string>(), value = value.ToString(), min = -3, max = 3 };

    private void Push()
    {
        if (!_ready)
            return;

        var c = _character;
        var a = _working;
        var cls = c.Classes;
        var sections = new List<object>();
        if (CanRename)
        {
            sections.Add(new
            {
                id = "name", title = "Name", focus = "face",
                fields = new List<object>
                {
                    new { key = "name", label = "Name (max 15 letters)", kind = "name", options = new List<string>(), value = c.Name == "Unknown" ? "" : c.Name ?? "" }
                }
            });
        }

        sections.AddRange(new List<object>
        {
            new
            {
                id = "face", title = "Face", focus = "face",
                fields = new List<object>
                {
                    Choice("face", "Face shape", AppearanceOptions.FaceShapes, a.FaceShape),
                    Choice("eyes", "Eyes", AppearanceOptions.EyeColorsFor(c.Race), a.EyeColor),
                    Choice("skin", "Skin", AppearanceOptions.SkinTones, a.SkinTone),
                    Choice("demeanor", "Demeanor", AppearanceOptions.Demeanors(cls), a.Demeanor),
                    Choice("tattoo", "Tattoo", AppearanceOptions.Tattoos(c.Race, cls), a.Tattoo),
                    new { key = "pierce", label = "Piercings", kind = "multi", options = AppearanceOptions.Piercings(c.Race).ToList(), value = string.Join("|", a.Piercings) }
                }.Where((_, i) => i < 4 || Adnd.Core.Config.GameRulesProvider.Current.TattooAndPiercings).ToList()
            },
            new
            {
                id = "hair", title = "Hair", focus = "face",
                fields = new List<object>
                {
                    Choice("hairStyle", "Hair style", AppearanceOptions.HairStyles(c.Race, c.Gender, cls), a.HairStyle),
                    Choice("hairColor", "Hair colour", AppearanceOptions.HairColors(c.Race), a.HairColor, "hair"),
                    c.Gender == Gender.Male
                        ? Choice("beard", "Beard", AppearanceOptions.Beards(c.Race, c.Gender), a.Beard)
                        : new { key = "beard", label = "Beard", kind = "note", options = new List<string>(), value = "Only men can grow beards" }
                }
            },
            new
            {
                id = "body", title = "Body", focus = "body",
                fields = new List<object>
                {
                    Steps("height", "Height", a.HeightStep),
                    Steps("weight", "Weight", a.WeightStep),
                    new { key = "build", label = "Build", kind = "note", options = new List<string>(), value = AppearanceOptions.DescribeBody(c) + " (build follows Strength and Constitution)" }
                }
            },
            new
            {
                id = "attire", title = "Attire", focus = "body",
                fields = new List<object>
                {
                    Choice("cloth", "Clothes", AppearanceOptions.Palette, a.ClothColor, "palette"),
                    Choice("armor", "Armor", AppearanceOptions.Palette, a.ArmorColor, "palette"),
                    Choice("hat", "Hat", AppearanceOptions.Hats, a.Hat),
                    Choice("hatColor", "Hat colour", AppearanceOptions.Palette, a.HatColor, "palette")
                }
            }
        });

        var state = new
        {
            type = "state",
            title = string.IsNullOrWhiteSpace(c.Name) ? "New character" : c.Name,
            subtitle = $"{c.RaceDisplayName} {c.Gender}, {string.Join("/", cls.Select(x => x.ToDisplayString()))}",
            sections,
            info = EldoriaForm.MemberInfo(c)
        };
        _web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(state));
    }

    private void Finish(bool save)
    {
        if (_finished)
            return;

        _finished = true;
        if (save)
        {
            _character.Appearance = AppearanceOptions.Normalize(_character, _working);
            _repository?.Save(_character);
        }
        else
        {
            _character.Appearance = _original;
        }

        DialogResult = save ? DialogResult.OK : DialogResult.Cancel;
        Close();
    }
}
