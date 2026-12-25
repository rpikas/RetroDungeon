using System.IO;
using System.Text.Json;

namespace Adnd.Data.Party;

/// <summary>Named line-ups (a list of character names) that can be saved, loaded and deleted from the tavern.</summary>
public class PartySetRepository
{
    private readonly string _folder;

    public PartySetRepository(string folder = "Data/Party/Sets")
    {
        _folder = folder;
    }

    public static string CleanName(string? name)
    {
        var invalid = Path.GetInvalidFileNameChars();
        return new string((name ?? string.Empty).Where(c => !invalid.Contains(c)).ToArray()).Trim();
    }

    public List<string> List()
    {
        if (!Directory.Exists(_folder))
            return new List<string>();

        return Directory.GetFiles(_folder, "*.json")
            .Select(f => Path.GetFileNameWithoutExtension(f))
            .OrderBy(n => n, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    /// <summary>Returns the saved names in marching order, or null when no set has that name.</summary>
    public List<string>? Load(string name)
    {
        var path = PathOf(name);
        if (path == null || !File.Exists(path))
            return null;

        return JsonSerializer.Deserialize<List<string>>(File.ReadAllText(path)) ?? new List<string>();
    }

    /// <summary>Saves (or overwrites) a set. Returns false when the name is empty once cleaned.</summary>
    public bool Save(string name, IEnumerable<string> members)
    {
        var path = PathOf(name);
        if (path == null)
            return false;

        Directory.CreateDirectory(_folder);
        File.WriteAllText(path, JsonSerializer.Serialize(members.ToList(), new JsonSerializerOptions { WriteIndented = true }));
        return true;
    }

    public bool Delete(string name)
    {
        var path = PathOf(name);
        if (path == null || !File.Exists(path))
            return false;

        File.Delete(path);
        return true;
    }

    private string? PathOf(string name)
    {
        var clean = CleanName(name);
        return clean.Length == 0 ? null : Path.Combine(_folder, clean + ".json");
    }
}
