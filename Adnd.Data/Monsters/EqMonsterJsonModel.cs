using System.Collections.Generic;

namespace Adnd.Data.Monsters;

// The raw EverQuest stat block (see eqlwiki.com). The converter turns it into an AD&D monster using the EQ conversion settings.
public class EqMonsterFileModel
{
    public string Source { get; set; } = "EQ";
    public List<EqMonsterJsonModel> Monsters { get; set; } = new();
}

public class EqMonsterJsonModel
{
    public string Name { get; set; } = "";
    public string Race { get; set; } = "";
    public string Class { get; set; } = "";
    public int LevelMin { get; set; }
    public int LevelMax { get; set; }
    public int ArmorClass { get; set; }
    public int HitPointsMin { get; set; }
    public int HitPointsMax { get; set; }
    public List<EqAttackJson> Attacks { get; set; } = new();
    public int AttacksPerRound { get; set; } = 1;
    public string Special { get; set; } = "None";
    public List<string> Zones { get; set; } = new();
    public string Alignment { get; set; } = "Chaotic Evil";
    public string Type { get; set; } = "Humanoid";
    public string Size { get; set; } = "Medium";
    public int NumberOfAppearancesMin { get; set; } = 1;
    public int NumberOfAppearancesMax { get; set; } = 4;
    public string TreasureType { get; set; } = "None";
    public List<EqDropJson> Drops { get; set; } = new(); // named items from EQ-Items-*.json, with the chance in percent
    public List<EqDropTableJson> DropTables { get; set; } = new(); // loot tables as on the EQ wiki
    public EqCoinsJson? Coins { get; set; }
    public string Url { get; set; } = "";
    public string WikiUrl { get; set; } = ""; // p99 wiki page derived from the source page title
    public bool LootEstimated { get; set; }
}

public class EqDropTableJson
{
    public string Name { get; set; } = "";
    public double Chance { get; set; }          // percent that one roll of the table hits
    public int Rolls { get; set; } = 1;
    public List<EqDropJson> Items { get; set; } = new(); // Chance = percent of a hit that picks this item
}

public class EqCoinRangeJson
{
    public int Min { get; set; }
    public int Max { get; set; }
}

public class EqCoinsJson
{
    public EqCoinRangeJson Platinum { get; set; } = new();
    public EqCoinRangeJson Gold { get; set; } = new();
    public EqCoinRangeJson Silver { get; set; } = new();
    public EqCoinRangeJson Copper { get; set; } = new();
}

public class EqDropJson
{
    public string Item { get; set; } = "";
    public double Chance { get; set; }
}

public class EqAttackJson
{
    public string Name { get; set; } = "";
    public int DamageMin { get; set; }
    public int DamageMax { get; set; }
}
