using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Adnd.Core.Adventures;

namespace Adnd.Data.Adventures;

/// <summary>
/// Loads static adventure content from <c>Assets/Adventures/{id}</c> and loads and saves the runtime state
/// in <c>Data/Adventures/{id}/adventure-state.json</c>. Content is never written.
/// </summary>
public sealed class AdventureRepository
{
    private const string StateFileName = "adventure-state.json";

    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        RespectNullableAnnotations = true,
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter(namingPolicy: null, allowIntegerValues: false) }
    };

    private readonly string _definitionsFolder;
    private readonly string _statesFolder;
    private readonly AdventureStateMigrator _migrator;

    public AdventureRepository(
        string definitionsFolder = "Assets/Adventures",
        string statesFolder = "Data/Adventures",
        AdventureStateMigrator? migrator = null)
    {
        _definitionsFolder = definitionsFolder;
        _statesFolder = statesFolder;
        _migrator = migrator ?? new AdventureStateMigrator();
    }

    public AdventureDefinition LoadDefinition(string adventureId)
    {
        var folder = Path.Combine(_definitionsFolder, CheckId(adventureId));
        var definition = Read<AdventureDefinition>(Path.Combine(folder, "adventure.json"));
        definition.Regions = Read<List<AdventureRegion>>(Path.Combine(folder, "regions.json"));
        definition.Locations = Read<List<AdventureLocation>>(Path.Combine(folder, "locations.json"));
        definition.Events = ReadOptional<AdventureEvent>(Path.Combine(folder, "events.json"));
        definition.Encounters = ReadOptional<AdventureEncounter>(Path.Combine(folder, "encounters.json"));
        definition.Antagonists = ReadOptional<ActiveAntagonist>(Path.Combine(folder, "antagonists.json"));
        definition.Doors = ReadOptional<AdventureDoor>(Path.Combine(folder, "doors.json"));
        definition.Treasures = ReadOptional<AdventureTreasure>(Path.Combine(folder, "treasures.json"));
        definition.Npcs = ReadOptional<AdventureNpc>(Path.Combine(folder, "npcs.json"));
        definition.EncounterTables = ReadOptional<EncounterTable>(Path.Combine(folder, "encounter-tables.json"));
        var fortune = Path.Combine(folder, "fortune.json");
        if (File.Exists(fortune))
            definition.Fortune = Read<FortuneDeck>(fortune);
        var texts = Path.Combine(folder, "dialogue.json");
        if (File.Exists(texts))
            definition.Texts = Read<Dictionary<string, string>>(texts);
        AddAreas(definition, Path.Combine(folder, "areas"));

        ThrowIfAny(AdventureValidator.ValidateDefinition(definition, adventureId, folder));
        return definition;
    }

    /// <summary>
    /// Returns the saved state, or null when nothing has been saved. Pass the definition to also check that
    /// the state only refers to things that exist in it.
    /// </summary>
    public AdventureState? LoadState(string adventureId, AdventureDefinition? definition = null)
    {
        var path = StatePath(adventureId);
        if (!File.Exists(path))
            return null;

        var node = Parse(path, () => JsonNode.Parse(
            File.ReadAllText(path),
            new JsonNodeOptions { PropertyNameCaseInsensitive = true },
            new JsonDocumentOptions { AllowTrailingCommas = true, CommentHandling = JsonCommentHandling.Skip }));
        if (node is not JsonObject json)
            throw new AdventureValidationException([$"{path}: the state must be a JSON object."]);

        Parse(path, () =>
        {
            _migrator.Migrate(json, path);
            return json;
        });
        var state = Parse(path, () => json.Deserialize<AdventureState>(Options))!;

        // The region follows from the location, so content may move places between regions without breaking saves.
        if (definition?.Locations.FirstOrDefault(l => l.Id == state.CurrentLocationId) is { } here)
            state.CurrentRegionId = here.RegionId;

        ThrowIfAny(AdventureValidator.ValidateState(state, adventureId, _migrator.CurrentVersion, definition, path));
        return state;
    }

    /// <summary>Validates and saves the state, leaving the previous save intact if anything fails.</summary>
    public void SaveState(string adventureId, AdventureState state, AdventureDefinition? definition = null)
    {
        var path = StatePath(adventureId);
        ThrowIfAny(AdventureValidator.ValidateState(state, adventureId, _migrator.CurrentVersion, definition, path));

        var json = JsonSerializer.Serialize(state, Options);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temporary = path + ".tmp";
        File.WriteAllText(temporary, json);
        File.Move(temporary, path, overwrite: true);
    }

    /// <summary>
    /// Adds the content of every folder under <c>areas</c>, so that a large adventure can be built one part at a
    /// time. An area's files have the same names and formats as the adventure's own.
    /// </summary>
    private static void AddAreas(AdventureDefinition definition, string areas)
    {
        if (!Directory.Exists(areas))
            return;

        foreach (var area in Directory.GetDirectories(areas).Order(StringComparer.Ordinal))
        {
            definition.Regions.AddRange(ReadOptional<AdventureRegion>(Path.Combine(area, "regions.json")));
            definition.Locations.AddRange(ReadOptional<AdventureLocation>(Path.Combine(area, "locations.json")));
            definition.Events.AddRange(ReadOptional<AdventureEvent>(Path.Combine(area, "events.json")));
            definition.Encounters.AddRange(ReadOptional<AdventureEncounter>(Path.Combine(area, "encounters.json")));
            definition.Doors.AddRange(ReadOptional<AdventureDoor>(Path.Combine(area, "doors.json")));
            definition.Treasures.AddRange(ReadOptional<AdventureTreasure>(Path.Combine(area, "treasures.json")));
            definition.Npcs.AddRange(ReadOptional<AdventureNpc>(Path.Combine(area, "npcs.json")));
            definition.EncounterTables.AddRange(
                ReadOptional<EncounterTable>(Path.Combine(area, "encounter-tables.json")));

            var texts = Path.Combine(area, "dialogue.json");
            if (!File.Exists(texts))
                continue;

            foreach (var (id, text) in Read<Dictionary<string, string>>(texts))
            {
                if (!definition.Texts.TryAdd(id, text))
                    throw new AdventureValidationException([$"{texts}: {id}: duplicate Id."]);
            }
        }
    }

    private string StatePath(string adventureId)
        => Path.Combine(_statesFolder, CheckId(adventureId), StateFileName);

    private static string CheckId(string adventureId)
    {
        if (string.IsNullOrWhiteSpace(adventureId)
            || adventureId.Any(c => !char.IsAsciiLetterOrDigit(c) && c is not ('_' or '-')))
        {
            throw new ArgumentException(
                $"'{adventureId}' is not a valid adventure id (letters, digits, '_' and '-').", nameof(adventureId));
        }

        return adventureId;
    }

    private static List<T> ReadOptional<T>(string path)
        => File.Exists(path) ? Read<List<T>>(path) : new List<T>();

    private static T Read<T>(string path) where T : class
    {
        if (!File.Exists(path))
            throw new FileNotFoundException($"Adventure file not found: {path}", path);

        return Parse(path, () => JsonSerializer.Deserialize<T>(File.ReadAllText(path), Options))
               ?? throw new AdventureValidationException([$"{path}: the file contains null."]);
    }

    private static T Parse<T>(string path, Func<T> parse)
    {
        try
        {
            return parse();
        }
        catch (Exception ex) when (ex is JsonException or ArgumentException)
        {
            // ArgumentException is what JsonNode throws for a duplicated property.
            throw new AdventureValidationException([$"{path}: {ex.Message}"], ex);
        }
    }

    private static void ThrowIfAny(IReadOnlyList<string> errors)
    {
        if (errors.Count > 0)
            throw new AdventureValidationException(errors);
    }
}
