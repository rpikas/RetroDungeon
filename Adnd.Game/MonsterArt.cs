// Where the old UI's monster artwork lives, and how a monster's name finds it.
//
// Lifted out of EncounterForm so the tabletop viewer can be told about the same file. The search is fussy --
// three spellings of the name, six extensions, an optional _Wiz variant, a level folder first and then every
// level, in the deployed folder and in two source-tree folders -- and having that fussiness written twice
// would mean the fight dialog and the table eventually disagreeing about which picture is a goblin.
//
// Returns a PATH rather than an image, because the two callers want different things from it: the dialog
// loads a System.Drawing bitmap, and the viewer is another process that just needs to be told where to look.

using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Adnd.Core.Config;
using Adnd.Core.Monsters;

namespace Adnd.Game;

public static class MonsterArt
{
    /// <summary>
    /// Whether to prefer the "_Wiz" variant: the monster is a Wizardry one, or comes from both books and the
    /// rules are set to Wizardry only. Falls back to the plain picture when no _Wiz file exists.
    /// </summary>
    public static bool WizardryFirst(Monster? monster)
    {
        if (monster is null) return false;

        if (monster.Source == Sources.Wizardry)
            return true;

        var sourceOption = GameRulesProvider.Current.EffectiveMonsterSourceOptions;
        return monster.Source == Sources.WizardryAndAdnd && sourceOption == SourceOptions.OnlyWizardry;
    }

    private static readonly Regex ManInLeather = new(@"^(Lvl\s*\d+\s+|Master\s+)?Thief(\s*\(.*\))?$", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private static readonly Regex WizardryGiant = new(@"^(Fire|Frost|Earth|Poison)\s+Giant$", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private static readonly Regex WizardryPriest = new(@"^((Lvl\s*\d+|High)\s+)?Priest(ess)?(\s*\(.*\))?$", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    /// <summary>The artwork file for a monster, or null when nothing on disk answers to that name.</summary>
    public static string? FindPath(string monsterName, int? dungeonLevel = null, bool useWizardrySuffix = false)
    {
        if (string.IsNullOrWhiteSpace(monsterName)) return null;

        // Every Wizardry "Man in Leather" (the Thief family) is drawn with the Rogue picture.
        if (useWizardrySuffix && ManInLeather.IsMatch(monsterName.Trim()))
            monsterName = "Rogue";

        // The Wizardry giants (and their unidentified name "Giant") share one picture.
        if (useWizardrySuffix && WizardryGiant.IsMatch(monsterName.Trim()))
            monsterName = "Giant";

        // Every Wizardry priest (Lvl N Priest, High Priest, Priestess) shares the Priest picture.
        if (useWizardrySuffix && WizardryPriest.IsMatch(monsterName.Trim()))
            monsterName = "Priest";

        // The Poisonous Toad is drawn with its own picture (PoisonousToad.jpg), not the older Toad, Poisonous one.
        if (!useWizardrySuffix && string.Equals(monsterName.Trim(), "Toad, Poisonous", StringComparison.OrdinalIgnoreCase))
            monsterName = "Poisonous Toad";

        var trimmedName = monsterName.Trim();
        var slug = trimmedName.ToLowerInvariant().Replace(" ", "_");
        var camelCase = trimmedName.Replace(" ", "");
        var noComma = trimmedName.Replace(",", string.Empty).Trim();
        var noCommaSlug = noComma.ToLowerInvariant().Replace(" ", "_");
        var noCommaCamelCase = noComma.Replace(" ", "");
        // PNG first, webp LAST. Both halves have to be able to open whatever is chosen, and the viewer reads
        // PNG and JPG only -- Unity's LoadImage has no webp decoder, while the game's ImageSharp does. With
        // webp preferred, a monster that had both formats came out as a blank card on the table while looking
        // fine in the fight dialog. Webp is still searched, so a monster that has nothing else is still found
        // by the game; it just cannot be printed on a standee.
        var exts = new[] { ".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp" };

        var baseDir = AppContext.BaseDirectory;
        var candidates = new List<string>();

        // Helper function to add candidates with optional _Wiz suffix
        void AddCandidates(string folder, string baseName, bool tryWizFirst)
        {
            foreach (var ext in exts)
            {
                // If Wizardry suffix should be used, try _Wiz version first
                if (tryWizFirst)
                {
                    candidates.Add(Path.Combine(folder, baseName + "_Wiz" + ext));
                }
                candidates.Add(Path.Combine(folder, baseName + ext));
            }
        }

        // Pictures that belong only to Wizardry monsters (and the _Wiz variants) live in their own folder.
        void AddWizardryFolder()
        {
        foreach (var wizFolder in new[]
                 {
                     Path.Combine(baseDir, "Assets", "Monsters", "Wizardry"),
                     Path.Combine("Adnd.Game", "Assets", "Monsters", "Wizardry"),
                     Path.Combine("Assets", "Monsters", "Wizardry")
                 })
        {
            AddCandidates(wizFolder, slug, useWizardrySuffix);
            AddCandidates(wizFolder, camelCase, useWizardrySuffix);
            AddCandidates(wizFolder, noCommaSlug, useWizardrySuffix);
            AddCandidates(wizFolder, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(wizFolder, monsterName, useWizardrySuffix);
            AddCandidates(wizFolder, noComma, useWizardrySuffix);
        }
        }

        // Wizardry pictures win in Wizardry; in AD&D they are only a last resort after the level folders.
        if (useWizardrySuffix)
            AddWizardryFolder();

        // If dungeonLevel is provided, search in level-specific folder first
        if (dungeonLevel.HasValue)
        {
            var levelFolder = $"Level{dungeonLevel.Value}";
            var baseFolder = Path.Combine(baseDir, "Assets", "Monsters", levelFolder);

            AddCandidates(baseFolder, slug, useWizardrySuffix);
            AddCandidates(baseFolder, camelCase, useWizardrySuffix);
            AddCandidates(baseFolder, noCommaSlug, useWizardrySuffix);
            AddCandidates(baseFolder, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(baseFolder, monsterName, useWizardrySuffix);
            AddCandidates(baseFolder, noComma, useWizardrySuffix);

            // Source paths
            var sourceFolder1 = Path.Combine("Adnd.Game", "Assets", "Monsters", levelFolder);
            var sourceFolder2 = Path.Combine("Assets", "Monsters", levelFolder);

            AddCandidates(sourceFolder1, slug, useWizardrySuffix);
            AddCandidates(sourceFolder1, camelCase, useWizardrySuffix);
            AddCandidates(sourceFolder1, noCommaSlug, useWizardrySuffix);
            AddCandidates(sourceFolder1, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(sourceFolder1, noComma, useWizardrySuffix);
            AddCandidates(sourceFolder2, slug, useWizardrySuffix);
            AddCandidates(sourceFolder2, camelCase, useWizardrySuffix);
            AddCandidates(sourceFolder2, noCommaSlug, useWizardrySuffix);
            AddCandidates(sourceFolder2, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(sourceFolder2, noComma, useWizardrySuffix);
        }

        // Also search in all level folders (Level1-Level10) if not found yet
        for (int level = 1; level <= 10; level++)
        {
            var levelFolder = $"Level{level}";
            var baseFolder = Path.Combine(baseDir, "Assets", "Monsters", levelFolder);

            AddCandidates(baseFolder, slug, useWizardrySuffix);
            AddCandidates(baseFolder, camelCase, useWizardrySuffix);
            AddCandidates(baseFolder, noCommaSlug, useWizardrySuffix);
            AddCandidates(baseFolder, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(baseFolder, monsterName, useWizardrySuffix);
            AddCandidates(baseFolder, noComma, useWizardrySuffix);

            // Source paths
            var sourceFolder1 = Path.Combine("Adnd.Game", "Assets", "Monsters", levelFolder);
            var sourceFolder2 = Path.Combine("Assets", "Monsters", levelFolder);

            AddCandidates(sourceFolder1, slug, useWizardrySuffix);
            AddCandidates(sourceFolder1, camelCase, useWizardrySuffix);
            AddCandidates(sourceFolder1, noCommaSlug, useWizardrySuffix);
            AddCandidates(sourceFolder1, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(sourceFolder1, noComma, useWizardrySuffix);
            AddCandidates(sourceFolder2, slug, useWizardrySuffix);
            AddCandidates(sourceFolder2, camelCase, useWizardrySuffix);
            AddCandidates(sourceFolder2, noCommaSlug, useWizardrySuffix);
            AddCandidates(sourceFolder2, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(sourceFolder2, noComma, useWizardrySuffix);
        }

        // Overland creatures that have no dungeon-level picture live in the Outdoor folder.
        foreach (var outdoorFolder in new[]
                 {
                     Path.Combine(baseDir, "Assets", "Monsters", "Outdoor"),
                     Path.Combine("Adnd.Game", "Assets", "Monsters", "Outdoor"),
                     Path.Combine("Assets", "Monsters", "Outdoor")
                 })
        {
            AddCandidates(outdoorFolder, slug, useWizardrySuffix);
            AddCandidates(outdoorFolder, camelCase, useWizardrySuffix);
            AddCandidates(outdoorFolder, noCommaSlug, useWizardrySuffix);
            AddCandidates(outdoorFolder, noCommaCamelCase, useWizardrySuffix);
            AddCandidates(outdoorFolder, monsterName, useWizardrySuffix);
            AddCandidates(outdoorFolder, noComma, useWizardrySuffix);
        }
        if (!useWizardrySuffix)
            AddWizardryFolder();

        // Character portrait fallback: Lvl 11-16 class art falls back to Lvl10 class art.
        // Example: "Lvl 15 Assassin" -> "Lvl10Assassin" in Assets/Monsters/Level10.
        var match = Regex.Match(trimmedName, @"^Lvl\s*(\d+)\s+(.+)$", RegexOptions.IgnoreCase);
        if (match.Success && int.TryParse(match.Groups[1].Value, out var parsedLevel) && parsedLevel > 10)
        {
            var className = match.Groups[2].Value.Trim();
            if (!string.IsNullOrWhiteSpace(className))
            {
                var level10FallbackNames = new[]
                {
                    $"Lvl10{className}",
                    $"Lvl 10 {className}",
                    $"Lvl10{className.Replace(" ", string.Empty)}"
                }.Distinct();

                var baseFolder = Path.Combine(baseDir, "Assets", "Monsters", "Level10");
                var sourceFolder1 = Path.Combine("Adnd.Game", "Assets", "Monsters", "Level10");
                var sourceFolder2 = Path.Combine("Assets", "Monsters", "Level10");

                foreach (var fallbackName in level10FallbackNames)
                {
                    AddCandidates(baseFolder, fallbackName, useWizardrySuffix);
                    AddCandidates(sourceFolder1, fallbackName, useWizardrySuffix);
                    AddCandidates(sourceFolder2, fallbackName, useWizardrySuffix);
                }
            }
        }

        // Fallback: search in root Monsters folder
        var rootFolder = Path.Combine(baseDir, "Assets", "Monsters");
        AddCandidates(rootFolder, slug, useWizardrySuffix);
        AddCandidates(rootFolder, camelCase, useWizardrySuffix);
        AddCandidates(rootFolder, noCommaSlug, useWizardrySuffix);
        AddCandidates(rootFolder, noCommaCamelCase, useWizardrySuffix);
        AddCandidates(rootFolder, noComma, useWizardrySuffix);
        AddCandidates(rootFolder, monsterName, useWizardrySuffix);

        // Source root paths
        AddCandidates(Path.Combine("Adnd.Game", "Assets", "Monsters"), slug, useWizardrySuffix);
        AddCandidates(Path.Combine("Adnd.Game", "Assets", "Monsters"), camelCase, useWizardrySuffix);
        AddCandidates(Path.Combine("Adnd.Game", "Assets", "Monsters"), noCommaSlug, useWizardrySuffix);
        AddCandidates(Path.Combine("Adnd.Game", "Assets", "Monsters"), noCommaCamelCase, useWizardrySuffix);
        AddCandidates(Path.Combine("Adnd.Game", "Assets", "Monsters"), noComma, useWizardrySuffix);
        AddCandidates(Path.Combine("Assets", "Monsters"), slug, useWizardrySuffix);
        AddCandidates(Path.Combine("Assets", "Monsters"), camelCase, useWizardrySuffix);
        AddCandidates(Path.Combine("Assets", "Monsters"), noCommaSlug, useWizardrySuffix);
        AddCandidates(Path.Combine("Assets", "Monsters"), noCommaCamelCase, useWizardrySuffix);
        AddCandidates(Path.Combine("Assets", "Monsters"), noComma, useWizardrySuffix);
        return candidates.FirstOrDefault(File.Exists);
    }
}
