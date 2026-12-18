using System.Text.Json;
using Adnd.Core.Config;
using Xunit;

namespace Adnd.Tests;

public class GameRulesTests
{
    [Fact]
    public void RunSpeedFactorDefaultsForExistingSettingsAndPersists()
    {
        Assert.Equal(1, JsonSerializer.Deserialize<GameRules>("{}")!.RunspeedFactor);
        var json = JsonSerializer.Serialize(new GameRules { RunspeedFactor = 1.75 });
        Assert.Equal(1.75, JsonSerializer.Deserialize<GameRules>(json)!.RunspeedFactor);
    }

    [Fact]
    public void EldorianTeleportBooksDefaultToOn()
    {
        Assert.True(JsonSerializer.Deserialize<GameRules>("{}")!.EldorianTeleportBooks);
        Assert.False(JsonSerializer.Deserialize<GameRules>("{\"EldorianTeleportBooks\":false}")!.EldorianTeleportBooks);
    }
}
