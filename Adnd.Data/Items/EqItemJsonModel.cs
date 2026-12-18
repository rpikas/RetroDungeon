using System.Collections.Generic;

namespace Adnd.Data.Items;

// The raw EverQuest item stat block (see eqlwiki.com). The importer turns it into an AD&D item using the EQ item conversion settings.
public class EqItemFileModel
{
    public string Source { get; set; } = "EQ";
    public List<EqItemJsonModel> Items { get; set; } = new();
}

public class EqItemJsonModel
{
    public string Name { get; set; } = "";
    public string Slot { get; set; } = "";      // EQ slots, e.g. "PRIMARY SECONDARY", "HEAD", "RANGE"
    public string Skill { get; set; } = "";     // e.g. "1H Slashing", "2H Blunt", "Archery"; empty for non-weapons
    public int Delay { get; set; }              // Atk Delay
    public int Dmg { get; set; }                // DMG
    public int AC { get; set; }
    public double Wt { get; set; }              // WT
    public string Size { get; set; } = "MEDIUM";
    public List<string> Classes { get; set; } = new() { "ALL" };
    public int ValueCopper { get; set; }        // merchant resale value in EQ copper (1g = 100c)
    public int Range { get; set; }
    public string Description { get; set; } = "";
    public string Url { get; set; } = "";
}
