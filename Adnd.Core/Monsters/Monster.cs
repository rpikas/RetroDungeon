using Adnd.Core.Config;

namespace Adnd.Core.Monsters;

public class Monster
{
    public string Name { get; set; }
    public MonsterType Type { get; set; }
    public string TypeName { get; set; } = string.Empty;
    public string ClimateTerain { get; set; } = string.Empty;//TBD string should be an enum
    public string Frequency { get; set; } = string.Empty;//TBD string should be an enum
    public string ActivityCycle { get; set; } = string.Empty;//TBD string should be an enum
    public string Intelligence { get; set; } = string.Empty;//TBD string should be an enum
    public string Alignment { get; set; } = string.Empty;//TBD string should be an enum
    public int NumberOfAppearancesMin { get; set; }
    public int NumberOfAppearancesMax { get; set; }
    public int ArmorClass { get; set; }
    public string MovementRate { get; set; } = string.Empty;//TBD string should be an enum
    public int HitDice { get; set; }//number of dices, default is d8. so for example 2 means 2d8 as default.
    public int HitDiceType { get; set; }//the type of dice for hit points, default is d8. so for example 6 means 2d6 as default if HitDice is 2
    public List<int>? HitDiceOptions { get; set; }//optional: each instance picks one of these hit dice counts (e.g. 8, 12 or 16) instead of HitDice for rolling hit points
    public int ExtraHitPoints { get; set; }//extra hit points to add to the rolled hit points, default is 0
    public int THAC0 { get; set; }
    public int NumberOfAttacks { get; set; }
    public string MagicResistance { get; set; } = string.Empty;//TBD string should be an enum
    public int? MagicResistancePercent { get; set; }
    public int InLairPercent { get; set; } = 0;
    public MonsterSize Size { get; set; } = MonsterSize.Medium;
    public int HitPoints { get; set; }
    public int DungeonLevel { get; set; } // Dungeon level where this monster appears
    public string UnidentifiedName { get; set; } = string.Empty; // Wizardry: what the monster looks like before it is identified
    public int Level { get; set; } // Wizardry monster level
    public Sources Source { get; set; } = Sources.Adnd;
    public List<string> Zones { get; set; } = new(); // EQ monsters: the Eldoria areas where this monster appears (Blackburrow, Qeynos Hills)
    public int EqLevel { get; set; } // EQ monsters: the average EverQuest level, used to match monsters to the depth of Blackburrow
    [System.Text.Json.Serialization.JsonIgnore]
    public EqOriginalStats? EqOriginal { get; set; } // EQ monsters: the unconverted EverQuest stats, so the conversion can always be undone or redone
    public List<Adnd.Core.Items.EqDrop> Drops { get; set; } = new(); // EQ monsters: named EQ items that can drop, each with its own percent chance
    public List<Adnd.Core.Items.EqDropTable> DropTables { get; set; } = new(); // EQ monsters: loot tables as on the EQ wiki
    public Adnd.Core.Items.EqCoins? Coins { get; set; } // EQ monsters: coin ranges dropped on every kill
    /*Example of a monster in JSON format:
            "ClimateTerain": "Temperate",
        "Frequency": "Common",
        "ActivityCycle": "Nocturnal",
        "Intelligence": "Low",
        "Alignment": "Chaotic Evil",
        "NumberOfAppearancesMin": 1,
        "NumberOfAppearancesMax": 4,
        "ArmorClass": 6,
        "MovementRate": "Slow",
        "HitDice": 1,
        "THAC0": 19,
        "NumberOfAttacks": 1,
        "MagicResistance": "None",
        "Size": "Small",
    */


    public MonsterMovement Movement { get; set; }
    public MonsterMorale Morale { get; set; }
    public MonsterSavingThrows SavingThrows { get; set; }

    public List<MonsterAttack> Attacks { get; set; } = new();
    public List<MonsterSpecialAbility> SpecialAttacks { get; set; } = new();
    public List<MonsterSpecialAbility> SpecialDefenses { get; set; } = new();
    public List<MonsterSpecialAbility> SpecialAbilities { get; set; } = new();

    public int BaseXPValue { get; set; }
    public int XPValuePerHitPoint { get; set; }


    // AD&D treasure type token(s), e.g. "A", "B", "A,B", or "None".
    public string TreasureType { get; set; } = "None";

    // AD&D individual treasure token(s), e.g. "L", "J,M", "M(x5)", or "None".
    public string IndividualTreasure { get; set; } = "None";

    // Optional override for treasure chance (0.0-1.0) used by future treasure systems.
    public double? TreasureChanceOverride { get; set; }
}
