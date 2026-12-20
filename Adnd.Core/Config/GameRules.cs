using System.Collections.Generic;
using System.Drawing;
using System.Text.Json.Serialization;

namespace Adnd.Core.Config;

public enum AbilityRollMethod
{
    ThreeD6InOrder,
    FourD6DropLowest,
    FiveD6Drop2Lowest,
    BestOfSixSets
}

public enum PossibleForegroupdColors
{
    /*
    Color.Green,
    Color.Red,
    Color.Blue,
    Color.Yellow,
    Color.Cyan,
    Color.Magenta,
    Color.White*/
    //    Color.Black//will be an option when background color is not black, or when foreground color is not black
}


public enum Sources
{
    Adnd,
    Wizardry,
    WizardryAndAdnd,
    Other,
    EQ // EverQuest monsters, converted to AD&D; only used in Eldoria
}

public enum SourceOptions
{
    OnlyAdnd,
    OnlyAdndDMGEncounterTable,
    OnlyWizardry,
    AllButWizardry,// this will include WizardryAndAdnd
    All,
    LocationBased // Proving Grounds: only Wizardry monsters; Maze: only AD&D monsters
}

public enum BoltacItemSourceOptions
{
    OnlyAdnd,
    OnlyWizardry,
    BothAdndAndWizardry
}

public enum Ruleset
{
    ADND,
    Wizardry
}

public enum ClosingDungeonViewPenalty
{
    NoPenalty,
    AgeOneYear,
    PartyLost
}

public class GameRules
{
    public Dictionary<string, string> EldoriaPanelLayout { get; set; } = new();

    // Which game system is active; characters belong to exactly one ruleset.
    public Ruleset Rules { get; set; } = Ruleset.ADND;

    // What it costs to close the dungeon window (the X) while walking or in a battle: nothing, one year of age for the party, or the party stays lost in the dungeon.
    public ClosingDungeonViewPenalty PenaltyClosingDungeonView { get; set; } = ClosingDungeonViewPenalty.NoPenalty;

    public double TreasureFindChance { get; set; } = 0.80;      // 0.0 - 1.0
    public double MonsterEncounterChance { get; set; } = 0.20;  // 0.0 - 1.0
    public AbilityRollMethod AbilityRollMethod { get; set; } = AbilityRollMethod.ThreeD6InOrder;
    public double XpMultiplier { get; set; } = 10.0;
    public int CharacterCreationMinGold { get; set; } = 31;
    public int CharacterCreationMaxGold { get; set; } = 210;
    public bool AutoMemorizeArcaneSpellsDaily { get; set; } = true;
    public int NumberOfItemsThatCouldBeFound { get; set; } = 5;
    public float ProbabilityFindingEachItem { get; set; } = 0.05f;
    public SourceOptions ItemSourceOptions { get; set; } = SourceOptions.All;
    public SourceOptions MonsterSourceOptions { get; set; } = SourceOptions.LocationBased;

    // EverQuest to AD&D monster conversion (Eldoria only). Level x LevelFactor = hit dice; AC = 10 - EQ AC / ACFactor; damage x DamageFactor.
    public double EqLevelFactor { get; set; } = 0.3;
    public double EqACFactor { get; set; } = 50;
    public double EqDamageFactor { get; set; } = 0.3;

    // EverQuest to AD&D item conversion. Weapon dice = DMG / Atk Delay x EqItemDamageFactor (1/7 = 1d8); weight = WT x EqItemWeightFactor (7.5 = 60); armor bonus = AC / EqItemACFactor.
    public double EqItemDamageFactor { get; set; } = 7;
    public double EqItemWeightFactor { get; set; } = 8;
    public double EqItemACFactor { get; set; } = 6;

    // EQ monsters and items exist only in AD&D Eldoria, never in Wizardry; these switches turn each of them off in AD&D too.
    public bool EqEnabled { get; set; } = true;       // EQ monsters
    public bool EqItemsEnabled { get; set; } = true;  // EQ items (drops, never sold outside EQ vendors)

    // True while Eldoria is open: only then are EQ monsters loaded.
    [JsonIgnore]
    public bool InEldoria { get; set; }

    [JsonIgnore]
    public bool EqActive => EqEnabled && InEldoria && Rules != Ruleset.Wizardry;

    [JsonIgnore]
    public bool EqItemsActive => EqItemsEnabled && InEldoria && Rules != Ruleset.Wizardry;
    // One-step switch of rules, items (incl. shop) and monsters to a single system.
    public void ApplySystemPreset(Ruleset system)
    {
        var wizardry = system == Ruleset.Wizardry;
        Rules = system;
        ItemSourceOptions = wizardry ? SourceOptions.OnlyWizardry : SourceOptions.OnlyAdnd;
        MonsterSourceOptions = wizardry ? SourceOptions.OnlyWizardry : SourceOptions.OnlyAdnd;
        BoltacItemSourceFilter = wizardry ? BoltacItemSourceOptions.OnlyWizardry : BoltacItemSourceOptions.OnlyAdnd;
    }

    // The menu entries follow the monster setting: AD&D-only monsters hide the Proving Grounds, Wizardry-only hide the Maze.
    [JsonIgnore]
    public bool MazeAvailable => MonsterSourceOptions != SourceOptions.OnlyWizardry;

    /// <summary>Eldoria, the three.js overland, is an AD&D-only location.</summary>
    [JsonIgnore]
    public bool EldoriaAvailable => Rules == Ruleset.ADND;

    [JsonIgnore]
    public bool ProvingGroundsAvailable => MonsterSourceOptions is not (SourceOptions.OnlyAdnd
        or SourceOptions.OnlyAdndDMGEncounterTable or SourceOptions.AllButWizardry);

    // Set while the party is in the Proving Grounds (the Wizardry maps); false in the Maze and in town.
    [JsonIgnore]
    public bool InProvingGrounds { get; set; }

    // The source filter to apply right now: LocationBased resolves to Wizardry in the Proving Grounds, AD&D elsewhere.
    [JsonIgnore]
    public SourceOptions EffectiveMonsterSourceOptions => MonsterSourceOptions == SourceOptions.LocationBased
        ? (InProvingGrounds ? SourceOptions.OnlyWizardry : SourceOptions.OnlyAdnd)
        : MonsterSourceOptions;
    public BoltacItemSourceOptions BoltacItemSourceFilter { get; set; } = BoltacItemSourceOptions.BothAdndAndWizardry;
    public bool UIOldStyle { get; set; } = true;
    public int DelayInMsbetweenActions { get; set; } =0;
    // Milliseconds between messages in Wizardry-style combat.
    public int DelayInbetweenCombatMessages { get; set; } = 1000;
    // Percent chance (0-100) that Wizardry monsters offer to leave the party alone; their alignment is ignored.
    public int WizardryMonstersWillLeaveYouAloneChanse { get; set; } = 10;
    public bool ShowDiceRollAndRuleApplicationInfo { get; set; } = true;
    public bool ShowReferencesInRuleAndDiceInfo { get; set; } = true;
    public bool ShowToHitRoll { get; set; } = false;
    // Wizardry only: show the town, shop, church and inn pictures.
    public bool ShowCityPictures { get; set; } = true;
    // Wizardry only: show the party's position in the dungeon in the top left corner.
    public bool ShowPositionInDungeonWizardry { get; set; } = true;
    // AD&D Maze only: draw a minimap of the whole floor (with traps, secret and one-way doors) beside the party list.
    public bool AdndMinimap { get; set; } = true;

    // Eldoria: how many times faster game time runs than real time (100 = one real second is 100 game seconds).
    public int EldoriaTimeScale { get; set; } = 100;
    // Multiplier for Eldoria's running speed; walking and flying are unaffected.
    public double RunspeedFactor { get; set; } = 1.0;
    // Eldoria: the travel books on pillars (Mythgar's gate to Blackburrow and Qeynos Hills, and back from Qeynos Hills).
    public bool EldorianTeleportBooks { get; set; } = true;
    // Null retains terrain-based defaults; otherwise this is a percent chance per outdoor encounter check.
    public int? EldoriaOutdoorEncounterChance { get; set; }
    // AD&D only: allow tattoos and piercings in the looks editor and show them on characters (under development).
    public bool TattooAndPiercings { get; set; } = false;
    // Wizardry only: age at which attribute gains on level-up stop being likely (random roll is 0 to twice this).
    public int WizardryPeekAge { get; set; } = 25;
    public bool PlayerSelectsWeaponProficiencies { get; set; } = false;
    public bool PlayerSelectsLanguagesOnCreation { get; set; } = false;
    public int MaxSizeEncounter { get; set; } = 2;
    public Color ForegroundColor { get; set; } = Color.White;
    [JsonIgnore]
    public Color DefaultColor
    {
        get => ForegroundColor;
        set => ForegroundColor = value;
    }


}
