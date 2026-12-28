using Adnd.Game.Combat;
using Xunit;

namespace Adnd.Tests;

public sealed class EncounterHeaderTests
{
    [Theory]
    [InlineData(1, "1 VAMPIRE", true, "  (MONSTERS SURPRISED)", "1)  1 VAMPIRE  (MONSTERS SURPRISED)")]
    [InlineData(2, "2 VAMPIRES (1 PARALYZED)", true, "", "1)  2 VAMPIRES (1 PARALYZED)")]
    [InlineData(3, "2 VAMPIRES AND 1 WOLF", false, "", "1)  3  2 VAMPIRES AND 1 WOLF")]
    [InlineData(1, "VAMPIRE", false, "", "1)  1  VAMPIRE")]
    public void Header_shows_one_count_for_a_single_group(
        int count, string name, bool singleGroupDescription, string details, string expected)
    {
        Assert.Equal(expected, EncounterHeader.Format(count, name, singleGroupDescription, details));
    }
}
