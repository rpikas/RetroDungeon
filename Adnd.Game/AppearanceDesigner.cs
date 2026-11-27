using System;
using Adnd.Core.Characters;

namespace Adnd.Game;

/// <summary>Offers the looks editor while creating a new character.</summary>
public static class AppearanceDesigner
{
    public static void Offer(Character c)
    {
        var extra = Adnd.Core.Config.GameRulesProvider.Current.TattooAndPiercings ? "face, hair, tattoos, build" : "face, hair, build";
        Console.Write($"\nDesign the looks of your character ({extra})? (Y/N): ");
        var key = Console.ReadKey(true).Key;
        Console.WriteLine();
        if (key == ConsoleKey.N)
        {
            c.Appearance = AppearanceOptions.Random(c, stable: false);
            return;
        }

        Run(c);
    }

    public static void Run(Character c)
    {
        c.Appearance ??= AppearanceOptions.Random(c, stable: false);
        using (var editor = new LooksForm(c, null))
            editor.ShowDialog();
        c.Appearance = AppearanceOptions.Normalize(c, c.Appearance);
        Console.Clear();
    }
}
