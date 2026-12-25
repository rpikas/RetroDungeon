using Adnd.Data.Party;
using Xunit;

namespace Adnd.Tests;

public class PartySetRepositoryTests
{
    [Fact]
    public void Save_load_and_delete_round_trip_in_marching_order()
    {
        var folder = Path.Combine(Path.GetTempPath(), "partysets-" + Guid.NewGuid());
        try
        {
            var repo = new PartySetRepository(folder);
            Assert.Empty(repo.List());

            Assert.True(repo.Save("Dungeon crew", new[] { "Zed", "Amy", "Bob" }));
            Assert.True(repo.Save("Town", new[] { "Amy" }));

            Assert.Equal(new[] { "Dungeon crew", "Town" }, repo.List());
            Assert.Equal(new[] { "Zed", "Amy", "Bob" }, repo.Load("Dungeon crew"));
            Assert.Null(repo.Load("Missing"));

            Assert.True(repo.Delete("Town"));
            Assert.False(repo.Delete("Town"));
            Assert.Equal(new[] { "Dungeon crew" }, repo.List());
            Assert.False(repo.Save("  ", new[] { "Amy" }));
        }
        finally
        {
            if (Directory.Exists(folder)) Directory.Delete(folder, true);
        }
    }
}
