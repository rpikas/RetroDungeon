using System.Text.Json;
using System.Text.Json.Nodes;
using Adnd.Core.Adventures;

namespace Adnd.Data.Adventures;

/// <summary>
/// Upgrades saved state JSON one version at a time. When <see cref="AdventureState.CurrentVersion"/> is
/// raised, add a step keyed by the version it upgrades from.
/// </summary>
public sealed class AdventureStateMigrator
{
    private readonly IReadOnlyDictionary<int, Action<JsonObject>> _steps;

    public int CurrentVersion { get; }

    public AdventureStateMigrator()
        : this(AdventureState.CurrentVersion, new Dictionary<int, Action<JsonObject>>())
    {
    }

    public AdventureStateMigrator(int currentVersion, IReadOnlyDictionary<int, Action<JsonObject>> steps)
    {
        CurrentVersion = currentVersion;
        _steps = steps;
    }

    public void Migrate(JsonObject state, string file)
    {
        if (state["Version"] is not JsonValue value
            || value.GetValueKind() != JsonValueKind.Number
            || !value.TryGetValue(out int version))
        {
            throw Error(file, "Version is missing or is not a whole number.");
        }

        if (version > CurrentVersion)
            throw Error(file, $"Version {version} is newer than the supported version {CurrentVersion}.");

        for (; version < CurrentVersion; version++)
        {
            if (!_steps.TryGetValue(version, out var step))
                throw Error(file, $"No migration exists from version {version}.");

            step(state);
            state["Version"] = version + 1;
        }
    }

    private static AdventureValidationException Error(string file, string message)
        => new([$"{file}: {message}"]);
}
