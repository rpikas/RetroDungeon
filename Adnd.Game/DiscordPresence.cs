using DiscordRPC;

namespace Adnd.Game;

// Rich Presence is best effort: if Discord is not running the game works as before.
internal static class DiscordPresence
{
    private const string ApplicationId = "1586446145226547332";

    private static DiscordRpcClient? _client;
    private static DateTime _started;

    public static void Start()
    {
        try
        {
            _started = DateTime.UtcNow;
            _client = new DiscordRpcClient(ApplicationId);
            _client.Initialize();
            SetTown();
        }
        catch
        {
            _client = null;
        }
    }

    public static void SetTown() => Set("In town", "Preparing for the next delve");

    public static void SetDungeon(int level) => Set($"Dungeon level {level}", "Exploring the maze");

    public static void Stop()
    {
        try
        {
            _client?.ClearPresence();
            _client?.Dispose();
        }
        catch
        {
        }
        _client = null;
    }

    private static void Set(string details, string state)
    {
        try
        {
            _client?.SetPresence(new RichPresence
            {
                Details = details,
                State = state,
                Timestamps = new Timestamps(_started),
            });
        }
        catch
        {
        }
    }
}
