using System.Text;
using Adnd.Core.Adventures;
using Adnd.Data.Adventures;
using Adnd.Game.Viewer;

namespace Adnd.Game.Adventures;

/// <summary>
/// The screen for playing an adventure, in the style of the city menus: the place and its numbered choices in
/// the RetroDungeon window, story text in the framed message box. The game itself is behind
/// <see cref="AdventureBridge"/>.
/// </summary>
public sealed class AdventureMenu
{
    private const int ScreenWidth = 80;
    private const int MessageWidth = 64;

    private readonly AdventureBridge _bridge;

    public AdventureMenu(string adventureId)
    {
        _bridge = new AdventureBridge(adventureId, Narrate);
    }

    public void Show()
    {
        var picture = TermConsole.CityPicture;
        TermConsole.SetCityPicture(null, updateImmediately: false);
        try
        {
            Play();
        }
        catch (Exception ex) when (ex is AdventureValidationException or IOException or UnauthorizedAccessException)
        {
            Narrate("The adventure cannot continue", ex.Message);
        }
        finally
        {
            TermConsole.SetCityPicture(picture, updateImmediately: false);
        }
    }

    private void Play()
    {
        Console.Clear();
        if (!_bridge.Open())
        {
            Narrate("Journey", "No one in the party is fit to travel.");
            return;
        }

        while (!_bridge.LeaveRequested)
        {
            if (!_bridge.RefreshParty())
            {
                Narrate("Journey", "No one in the party is fit to go on.");
                return;
            }

            var manager = _bridge.Manager;
            var exits = manager.Exits;
            var npcs = manager.NpcsHere;
            Draw(manager, exits, npcs);

            var key = Console.ReadKey(true);
            if (key.Key is ConsoleKey.L or ConsoleKey.Escape or ConsoleKey.Enter)
                return;
            if (manager.State.Status != AdventureStatus.InProgress)
                continue;

            var choice = key.KeyChar - '1';
            if (choice >= 0 && choice < exits.Count)
                _bridge.MoveTo(exits[choice].Id);
            else if (choice >= exits.Count && choice < exits.Count + npcs.Count)
                _bridge.Talk(npcs[choice - exits.Count].Id);
            else if (key.Key == ConsoleKey.S)
                _bridge.Search();
            else if (key.Key == ConsoleKey.I)
                _bridge.Interact();
            else if (key.Key == ConsoleKey.W)
                _bridge.Wait();
        }
    }

    private static void Draw(
        AdventureManager manager, IReadOnlyList<AdventureLocation> exits, IReadOnlyList<AdventureNpc> npcs)
    {
        var location = manager.CurrentLocation;
        Console.Clear();
        Console.WriteLine($"=== {manager.Definition.Name.ToUpperInvariant()} ===\n");
        Console.WriteLine(location.Name.ToUpperInvariant());
        Console.WriteLine(
            $"Day {manager.Day}, {manager.Hour:00}:{manager.Minute:00} ({(manager.IsNight ? "night" : "day")})");
        if (location.DescriptionId != null)
            Console.WriteLine(Wrap(manager.Text(location.DescriptionId), ScreenWidth));

        var status = manager.State.Status;
        if (status != AdventureStatus.InProgress)
        {
            Console.WriteLine($"\nThe adventure is {status.ToString().ToLowerInvariant()}.");
            Console.WriteLine("\nL↵eave");
            return;
        }

        var (toHit, armorClass) = manager.FortuneModifiers;
        if (toHit != 0 || armorClass != 0)
            Console.WriteLine($"Fortune here: to hit {toHit:+0;-0;0}, armor class {armorClass:+0;-0;0}");

        Console.WriteLine();
        for (var i = 0; i < exits.Count; i++)
        {
            var locked = manager.IsLocked(exits[i]) ? " (locked)" : "";
            Console.WriteLine($"{i + 1}) Go to {exits[i].Name}{locked}");
        }

        for (var i = 0; i < npcs.Count; i++)
            Console.WriteLine($"{exits.Count + i + 1}) Talk to {npcs[i].Name}");

        Console.WriteLine("S)earch");
        Console.WriteLine("I)nteract");
        Console.WriteLine("W)ait an hour");
        Console.WriteLine("L↵eave");
    }

    private static void Narrate(string title, string text)
    {
        var wrapped = Wrap(text, MessageWidth);
        if (TermConsole.Host is { } host)
        {
            ViewerMessage.Say(host, title, wrapped, publish: null);
            return;
        }

        Console.WriteLine($"\n{wrapped}\n\nPress any key...");
        Console.ReadKey(true);
    }

    private static string Wrap(string text, int width)
    {
        var result = new StringBuilder();
        foreach (var paragraph in text.ReplaceLineEndings("\n").Split('\n'))
        {
            if (result.Length > 0)
                result.Append('\n');

            var column = 0;
            foreach (var word in paragraph.Split(' ', StringSplitOptions.RemoveEmptyEntries))
            {
                if (column > 0 && column + 1 + word.Length > width)
                {
                    result.Append('\n');
                    column = 0;
                }
                else if (column > 0)
                {
                    result.Append(' ');
                    column++;
                }

                result.Append(word);
                column += word.Length;
            }
        }

        return result.ToString();
    }
}
