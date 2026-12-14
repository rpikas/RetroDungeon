// Characters/Character.cs
using Adnd.Core.Items;
using Adnd.Core.Spells;
using Adnd.Core.Diagnostics;
using System.Text.Json.Serialization;
namespace Adnd.Core.Characters;

public class Character
{
    private enum CharacterAgeCategory
    {
        YoungAdult = 0,
        Mature = 1,
        MiddleAged = 2,
        Old = 3,
        Venerable = 4
    }

    private const int CarryCapacityFactor = 10;
    public string Name { get; set; } = "";
    // Existing characters (no value saved) are ADND.
    public Adnd.Core.Config.Ruleset Ruleset { get; set; } = Adnd.Core.Config.Ruleset.ADND;
    public Race Race { get; set; }
    // Halflings are called Hobbits in Wizardry.
    [System.Text.Json.Serialization.JsonIgnore]
    public string RaceDisplayName => Ruleset == Adnd.Core.Config.Ruleset.Wizardry && Race == Race.Halfling ? "Hobbit" : Race.ToDisplayString();

    /// <summary>Wizardry knows only Good, Neutral and Evil; the AD&D nine are shown for everyone else.</summary>
    public string AlignmentDisplayName => Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? WizardryAlignmentWord(false) : Alignment.ToDisplayString();

    public string AlignmentAbbreviation => Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? WizardryAlignmentWord(true) : Alignment.ToAbbreviation();

    private string WizardryAlignmentWord(bool abbreviated)
    {
        var word = IsGoodAlignment() ? "Good" : Alignment is Alignment.ChaoticEvil or Alignment.NeutralEvil or Alignment.LawfulEvil ? "Evil" : "Neutral";
        return abbreviated ? word.Substring(0, 1) : word;
    }
    // Set only for Wizardry characters. Their Classes entry holds the closest AD&D class so shared systems keep working.
    public Adnd.Core.Wizardry.WizardryClass? WizardryClass { get; set; }
    // Wizardry stats are stored in Abilities: Strength, Intelligence=I.Q., Wisdom=Piety, Dexterity=Agility, Constitution=Vitality, Charisma=Luck.
    [System.Text.Json.Serialization.JsonIgnore]
    public Adnd.Core.Wizardry.WizardryStats WizardryStats => new(
        Abilities.Strength, Abilities.Intelligence, Abilities.Wisdom, Abilities.Constitution, Abilities.Dexterity, Abilities.Charisma);
    // Keep a computed legacy Class property for compatibility (primary class)
    [System.Text.Json.Serialization.JsonIgnore]
    public CharacterClass Class => Classes.Count > 0 ? Classes[0] : default;
    // Support multiple classes (multiclass) for non-human races
    public List<CharacterClass> Classes { get; set; } = new();
    public List<ClassProgression> ClassProgressions { get; set; } = new();

    // Persisted dungeon location (where this character currently is / was left).
    public int DungeonLevel { get; set; } = 0;
    public int DungeonCellX { get; set; } = 0;
    public int DungeonCellY { get; set; } = 0;

    // Human dual-classing (AD&D): start in one class, then switch permanently
    // to a new class for progression. Original-class use during training can
    // block adventure XP until the new class level surpasses the original level.
    public bool IsDualClassed { get; set; } = false;
    // The class the character dual-classed into (active progression class).
    public CharacterClass? DualClass { get; set; }
    // Original class at the time of switching.
    public CharacterClass? DualClassOriginalClass { get; set; }
    // Level in the original class at the time of dual-classing.
    public int DualClassOriginalLevel { get; set; } = 0;
    // Current dual-class lifecycle state.
    public DualClassState DualClassState { get; set; } = DualClassState.None;
    // Adventure-scoped flag used for XP gating during training phase.
    public bool UsedOriginalClassFunctionThisAdventure { get; set; } = false;
    // Optional audit value for when switch occurred.
    public int DualClassStartedAtExperience { get; set; } = 0;
    public AbilityScores Abilities { get; set; } = new();
    public int? ConstitutionBeforeDisease { get; set; }
    public bool RotGrubFlamePromptPending { get; set; }
    public int RotGrubDeathRoundsRemaining { get; set; }
    public int ParalyzedRoundsRemaining { get; set; }
    public int? StrengthBeforeDrainUntilDungeonExit { get; set; }
    public bool EarSeekerDeathOnNextDungeonEntry { get; set; }
    public int InfestationDeathDaysRemaining { get; set; }
    public int TickDiseaseDeathDaysRemaining { get; set; }
    public int RottingDiseaseMonthsRemaining { get; set; }
    public int RottingDiseaseDaysIntoCurrentMonth { get; set; }
    public bool MummyRotRaiseRequiresCureDisease { get; set; }
    public int MummyRotRaiseWindowRoundsRemaining { get; set; }
    public bool MummyRotRaiseExpired { get; set; }
    public bool PoisonSporesRaiseRequiresCureDisease { get; set; }
    public int PoisonSporesRaiseWindowDaysRemaining { get; set; }
    public bool PoisonSporesRaiseExpired { get; set; }
    public bool LycanthropyInfected { get; set; }
    public bool LycanthropyPermanent { get; set; }
    public int LycanthropyDaysSinceInfection { get; set; }
    public int LycanthropyDaysUntilOnset { get; set; }
    public string LycanthropySourceType { get; set; } = string.Empty;
    public Alignment? LycanthropySourceAlignment { get; set; }
    public bool LycanthropyTriggeredByDamage { get; set; }
    public bool LycanthropyTriggeredByFullMoon { get; set; }
    public int LycanthropyBonusHitPointsRemaining { get; set; }
    public int? LycanthropyArmorClassBeforeTransformation { get; set; }
    public int Level { get; set; } = 1;
    public int GoodEncounterAttackWarningCount { get; set; }
    public bool LayOnHandsUsedToday { get; set; }
    public bool MonkBodyHealUsedToday { get; set; }

    /// <summary>Wizardry: inducted into the Overlord's honor guard after returning the Amulet of Werdna.</summary>
    public bool HasHonorGuardChevron { get; set; }

    /// <summary>The name as shown in party lists: a '&gt;' chevron in front of honor guard members.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public string RankedName => HasHonorGuardChevron ? ">" + Name : Name;
    public int TemporaryStrengthBonus { get; set; }
    public int TemporaryStrengthRoundsRemaining { get; set; }
    public int TemporaryArmorClassBonusUntilDungeonExit { get; set; }

    /// <summary>Sets the AC improvement that lasts until the dungeon is left (Maporfic), keeping <see cref="ArmorClass"/> in step.</summary>
    public void SetTemporaryArmorClassBonusUntilDungeonExit(int bonus)
    {
        ArmorClass += TemporaryArmorClassBonusUntilDungeonExit - bonus;
        TemporaryArmorClassBonusUntilDungeonExit = bonus;
    }
    public int FireProtectionRoundsRemaining { get; set; }
    public int FireProtectionAbsorptionRemaining { get; set; }
    public int FireProtectionSaveBonusVsFire { get; set; }
    public bool FireProtectionHalfDamageFromMagicalFire { get; set; }
    public bool FireProtectionNormalFireImmunity { get; set; }
    public int ProtectionFromEvilRoundsRemaining { get; set; }
    public int ProtectionFromEvilSaveBonusVsEvil { get; set; }
    public int ProtectionFromEvilArmorClassBonusVsEvil { get; set; }
    public int LightningProtectionRoundsRemaining { get; set; }
    public int LightningProtectionAbsorptionRemaining { get; set; }
    public int LightningProtectionSaveBonusVsLightning { get; set; }
    public bool LightningProtectionHalfDamageFromMagicalLightning { get; set; }
    public bool LightningProtectionNormalLightningImmunity { get; set; }
    public int ColdResistanceRoundsRemaining { get; set; }
    public int ColdResistanceSaveBonus { get; set; }
    public bool ColdResistanceActive { get; set; }
    public int PotionFireResistanceRoundsRemaining { get; set; }
    public int PotionFireResistanceSaveBonusVsFire { get; set; }
    public int PotionFireResistanceDamageReductionPerDie { get; set; }
    public bool PotionFireResistanceNormalFireImmunity { get; set; }
    public bool PotionGiantStrengthActiveUntilDungeonExit { get; set; }
    public int PotionGiantStrengthDamageBonus { get; set; }
    public int PotionGiantStrengthCarryWeightBonus { get; set; }
    public string PotionGiantStrengthType { get; set; } = string.Empty;
    public int PotionGiantStrengthRockRangeInches { get; set; }
    public string PotionGiantStrengthRockDamage { get; set; } = string.Empty;
    public int PotionGiantStrengthBendBarsLiftGatesPercent { get; set; }
    public bool PotionHeroismActiveUntilDungeonExit { get; set; }
    public int PotionHeroismLevelBonus { get; set; }
    public int PotionHeroismBonusHitPoints { get; set; }
    public bool PotionLevitationActiveUntilDungeonExit { get; set; }
    public int PotionInvulnerabilityRoundsRemaining { get; set; }
    public int PotionInvulnerabilityArmorClassBonus { get; set; }
    public int PotionInvulnerabilitySaveBonus { get; set; }
    public int BroochOfShieldingRemainingHitPoints { get; set; }
    public int ProtectionFromMagicScrollRoundsRemaining { get; set; }
    public bool RingInvisibilityActive { get; set; }
    public bool RingInvisibilityAppliedArmorClassBonus { get; set; }
    public bool RingInvisibilityInaudibilityActive { get; set; }
    public string RingWizardryProfileKey { get; set; } = string.Empty;
    public int RingProtectionArmorClassBonusApplied { get; set; }
    public int RingProtectionSelfSaveBonus { get; set; }
    public int RingProtectionAuraSaveBonus { get; set; }
    public int RingProtectionReceivedAuraSaveBonus { get; set; }
    public int MaxHitPoints { get; set; }
    public int CurrentHitPoints { get; set; }
    public int Experience { get; set; }

    // Coins
    private long _goldPieces;
    public long GoldPieces
    {
        get => _goldPieces;
        set => _goldPieces = Ruleset == Adnd.Core.Config.Ruleset.Wizardry
            ? Math.Clamp(value, 0L, Adnd.Core.Wizardry.WizardryRules.MaxGold)
            : value;
    }
    // Bought at a stable in Eldoria; the character rides in the overland view.
    public bool HasHorse { get; set; }
    public int CopperPieces { get; set; }
    public int SilverPieces { get; set; }
    public int ElectrumPieces { get; set; }
    public int PlatinumPieces { get; set; }

    public int ArmorClass { get; set; }
    public int Move { get; set; } = 12;
    public Gender Gender { get; set; }

    /// <summary>Chosen looks for Eldoria; null until the player designs them.</summary>
    public CharacterAppearance? Appearance { get; set; }
    public Alignment Alignment { get; set; }
    public int Age { get; set; }
    public int AgeDays { get; set; }

    /// <summary>Age for display: years and weeks in Wizardry, years and days in AD&amp;D.</summary>
    public string FormatAge(int? years = null, int? days = null)
    {
        var y = Math.Max(0, years ?? Age);
        var d = Math.Max(0, days ?? AgeDays);
        return Ruleset == Adnd.Core.Config.Ruleset.Wizardry ? $"{y}y {d / 7}w" : $"{y}y {d}d";
    }
    public int? MaximumNaturalAgeYears { get; set; }
    public bool DiedOfOldAge { get; set; }
    public List<LevelDrainRecord> LevelDrainHistory { get; set; } = new();
    public int DaysSinceLevelDrain { get; set; }
    public bool HasLifeExtensionProtection { get; set; }
    public List<Item> Inventory { get; set; } = new();
    public List<string> WeaponProficiencies { get; set; } = new();
    public List<string> KnownLanguages { get; set; } = new();
    public Dictionary<EquipmentSlot, Item?> Equipment { get; set; } = new();
    public int? ExceptionalStrengthPercentile { get; set; }
    public List<SpellcastingState> Spellcasting { get; set; } = new();

    // Combat stats (AD&D)
    [JsonIgnore]
    public int Thac0
    {
        get
        {
            var primary = Classes.Count > 0 ? Classes[0] : default;
            var baseLevel = GetClassLevel(primary);
            var effectiveLevel = baseLevel + (PotionHeroismActiveUntilDungeonExit ? PotionHeroismLevelBonus : 0);
            return Thac0Calculator.GetThac0(primary, Math.Max(1, effectiveLevel));
        }
    }
    [JsonIgnore]
    public string Thac0Display
    {
        get
        {
            var strengthAttackBonus = HasMonkClass()
                ? 0
                : AbilitiesTables.StrengthTHModifier(Abilities.Strength, ExceptionalStrengthPercentile);
            var baseThac0 = Thac0 - strengthAttackBonus - GetMainWeaponToHitBonus();

            if (TryGetDualWieldPenalties(out var mainHandPenalty, out var offHandPenalty))
            {
                var mainHandThac0 = baseThac0 + mainHandPenalty;
                var offHandThac0 = baseThac0 + offHandPenalty;
                return $"{mainHandThac0}/{offHandThac0}";
            }

            return baseThac0.ToString();
        }
    }

    [JsonIgnore]
    public int Thac0StrengthModifier => HasMonkClass()
        ? 0
        : AbilitiesTables.StrengthTHModifier(Abilities.Strength, ExceptionalStrengthPercentile);

    [JsonIgnore]
    public int Thac0ItemModifier => GetMainWeaponToHitBonus();

    [JsonIgnore]
    public bool HasDualWieldOffHandWeapon => TryGetDualWieldPenalties(out _, out _);

    [JsonIgnore]
    public int DualWieldPrimaryThac0Penalty
    {
        get
        {
            return TryGetDualWieldPenalties(out var mainHandPenalty, out _) ? mainHandPenalty : 0;
        }
    }

    [JsonIgnore]
    public int DualWieldSecondaryThac0Penalty
    {
        get
        {
            return TryGetDualWieldPenalties(out _, out var offHandPenalty) ? offHandPenalty : 0;
        }
    }

    [JsonIgnore]
    public string DamageDisplay => GetDamageDisplay();

    [JsonIgnore]
    public int DamageStrengthModifier => GetStrengthDamageBonus();

    [JsonIgnore]
    public int MainHandItemDamageModifier => GetWeaponItemDamageModifier(EquipmentSlot.MainHand);

    [JsonIgnore]
    public int OffHandItemDamageModifier => GetWeaponItemDamageModifier(EquipmentSlot.OffHand);

    [JsonIgnore]
    public string DamageTotalDisplay => GetDamageDisplay(includeItemDamageModifiers: true);
   // public int NumberOfAttacks { get; set; } = 1; // Base attacks per round; can be modified by level/class/weapon
    public float NumberOfAttacks { get; set; } = 1; // Base attacks per round; can be modified by level/class/weapon
    public string Damage { get; set; } = "1d6"; // Base damage or equipped weapon damage

    // Status conditions (can be combined as flags)
    private CharacterStatus _status = CharacterStatus.None;

    private const CharacterStatus FinalStatuses = CharacterStatus.Dead | CharacterStatus.Ashes | CharacterStatus.Lost;

    /// <summary>A dead, ashes or lost character can have no other condition (poisoned, paralyzed, ...); only Out is kept.</summary>
    public CharacterStatus Status
    {
        get => _status;
        set
        {
            if ((value & FinalStatuses) != 0)
            {
                value &= FinalStatuses | CharacterStatus.Out;
                ParalyzedRoundsRemaining = 0;
            }

            _status = value;
        }
    }

    [JsonIgnore]
    public bool HasActiveProtectionFromFire => FireProtectionRoundsRemaining > 0 || FireProtectionAbsorptionRemaining > 0;

    [JsonIgnore]
    public bool HasActiveProtectionFromLightning => LightningProtectionRoundsRemaining > 0 || LightningProtectionAbsorptionRemaining > 0;

    [JsonIgnore]
    public bool HasActiveResistCold => ColdResistanceActive && ColdResistanceRoundsRemaining > 0;

    [JsonIgnore]
    public bool HasActivePotionFireResistance => PotionFireResistanceRoundsRemaining > 0;

    [JsonIgnore]
    public bool HasActivePotionInvulnerability => PotionInvulnerabilityRoundsRemaining > 0;
    public bool HasActiveProtectionFromMagicScroll => ProtectionFromMagicScrollRoundsRemaining > 0;

    [JsonIgnore]
    public bool HasActivePotionLevitation => PotionLevitationActiveUntilDungeonExit;

    [JsonIgnore]
    public bool HasActiveRingInvisibility => RingInvisibilityActive;

    [JsonIgnore]
    public bool HasActiveRingInvisibilityInaudibility => RingInvisibilityActive && RingInvisibilityInaudibilityActive;

    public bool TryGetEquippedRingOfInvisibility(out Item? ring)
    {
        ring = null;

        if (Equipment.TryGetValue(EquipmentSlot.Ring1, out var ring1)
            && ring1 != null
            && string.Equals(ring1.Name, "Ring of Invisibility", StringComparison.OrdinalIgnoreCase))
        {
            ring = ring1;
            return true;
        }

        if (Equipment.TryGetValue(EquipmentSlot.Ring2, out var ring2)
            && ring2 != null
            && string.Equals(ring2.Name, "Ring of Invisibility", StringComparison.OrdinalIgnoreCase))
        {
            ring = ring2;
            return true;
        }

        return false;
    }

    public static bool EnsureRingOfInvisibilityTrait(Item ring, Random? rng = null)
    {
        if (ring == null || !string.Equals(ring.Name, "Ring of Invisibility", StringComparison.OrdinalIgnoreCase))
            return false;

        ring.SpecialAbilities ??= new List<string>();

        if (!ring.SpecialAbilities.Any(a => string.Equals(a, "Invisibility trait rolled", StringComparison.OrdinalIgnoreCase)))
        {
            var roller = rng ?? Random.Shared;
            var hasInaudibility = roller.Next(1, 11) == 1; // 10%
            ring.SpecialAbilities.Add("Invisibility trait rolled");
            if (hasInaudibility
                && !ring.SpecialAbilities.Any(a => string.Equals(a, "Inaudibility", StringComparison.OrdinalIgnoreCase)))
            {
                ring.SpecialAbilities.Add("Inaudibility");
            }
        }

        return ring.SpecialAbilities.Any(a => string.Equals(a, "Inaudibility", StringComparison.OrdinalIgnoreCase));
    }

    public bool ActivateRingInvisibility()
    {
        if (!TryGetEquippedRingOfInvisibility(out var ring) || ring == null)
            return false;

        RingInvisibilityActive = true;
        RingInvisibilityInaudibilityActive = EnsureRingOfInvisibilityTrait(ring);

        if (!HasStatus(CharacterStatus.Invisible))
        {
            AddStatus(CharacterStatus.Invisible);
            ArmorClass -= 4;
            RingInvisibilityAppliedArmorClassBonus = true;
        }
        else
        {
            RingInvisibilityAppliedArmorClassBonus = false;
        }

        return true;
    }

    public void DeactivateRingInvisibility()
    {
        RingInvisibilityActive = false;
        RingInvisibilityInaudibilityActive = false;

        if (RingInvisibilityAppliedArmorClassBonus)
        {
            RemoveStatus(CharacterStatus.Invisible);
            ArmorClass += 4;
        }

        RingInvisibilityAppliedArmorClassBonus = false;
    }

    public bool BreakRingInvisibilityOnHostileAction()
    {
        if (!RingInvisibilityActive)
            return false;

        DeactivateRingInvisibility();
        return true;
    }

    public bool BreakRingInaudibilityForSpeaking()
    {
        if (!RingInvisibilityInaudibilityActive)
            return false;

        RingInvisibilityInaudibilityActive = false;
        return true;
    }

    private static bool IsRingOfWizardry(Item? item)
        => item != null && string.Equals(item.Name, "Ring of Wizardry", StringComparison.OrdinalIgnoreCase);

    private bool HasMagicUserClass()
        => Classes.Contains(CharacterClass.MagicUser) || Class == CharacterClass.MagicUser;

    private static string RollRingWizardryProfileKey(Random roller)
    {
        var roll = roller.Next(1, 101);
        if (roll <= 50) return "W1";
        if (roll <= 75) return "W2";
        if (roll <= 82) return "W3";
        if (roll <= 88) return "W12";
        if (roll <= 92) return "W4";
        if (roll <= 95) return "W5";
        if (roll <= 99) return "W123";
        return "W45";
    }

    private static int[] ParseRingWizardryDoubledLevels(string profileKey)
    {
        return profileKey.ToUpperInvariant() switch
        {
            "W1" => new[] { 1 },
            "W2" => new[] { 2 },
            "W3" => new[] { 3 },
            "W12" => new[] { 1, 2 },
            "W4" => new[] { 4 },
            "W5" => new[] { 5 },
            "W123" => new[] { 1, 2, 3 },
            "W45" => new[] { 4, 5 },
            _ => new[] { 1 }
        };
    }

    private static string EnsureRingWizardryProfile(Item ring, Random? rng = null)
    {
        ring.SpecialAbilities ??= new List<string>();

        var existing = ring.SpecialAbilities
            .FirstOrDefault(a => a.StartsWith("RingWizardryProfile:", StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(existing))
        {
            var idx = existing.IndexOf(':');
            if (idx >= 0 && idx < existing.Length - 1)
                return existing[(idx + 1)..].Trim().ToUpperInvariant();
        }

        var roller = rng ?? Random.Shared;
        var rolled = RollRingWizardryProfileKey(roller);
        ring.SpecialAbilities.Add($"RingWizardryProfile:{rolled}");
        return rolled;
    }

    private static List<int> ApplyRingWizardryDoubling(List<int> baseSlots, string profileKey)
    {
        var doubledLevels = ParseRingWizardryDoubledLevels(profileKey);
        var result = new List<int>(baseSlots);
        foreach (var spellLevel in doubledLevels)
        {
            var idx = spellLevel - 1;
            if (idx < 0 || idx >= result.Count)
                continue;

            result[idx] = Math.Max(0, result[idx] * 2);
        }

        return result;
    }

    /// <summary>Armour class points currently granted to an unarmed Wizardry Ninja.</summary>
    public int WizardryNinjaArmorClassApplied { get; set; }

    /// <summary>Keeps the unarmed Ninja armour class bonus in step with equipment and level.</summary>
    public void RefreshWizardryNinjaArmorClass()
    {
        var wanted = Adnd.Core.Wizardry.WizardryRules.UnarmedNinjaArmorClassBonus(this);
        ArmorClass += WizardryNinjaArmorClassApplied - wanted;
        WizardryNinjaArmorClassApplied = wanted;
    }

    public void RefreshRingWizardryEffects(Random? rng = null)
    {
        var muState = Spellcasting.FirstOrDefault(s => s.SpellClass == SpellClass.MagicUser);
        if (muState == null)
            return;

        if (!HasMagicUserClass())
            return;

        var magicUserLevel = Math.Max(1, GetClassLevel(CharacterClass.MagicUser));
        // A Wizardry Bishop casts as a Mage of half his level, not at his full level.
        var baseSlots = Adnd.Core.Wizardry.WizardryIdentification.IsBishop(this)
            ? SpellProgression.GetWizardryBishopTracks(Level).FirstOrDefault(t => t.SpellClass == SpellClass.MagicUser).SlotsPerDay
                ?? new List<int>()
            : SpellProgression.GetSlotsPerDay(SpellClass.MagicUser, magicUserLevel);
        var desiredSlots = new List<int>(baseSlots);
        var profileKeyApplied = string.Empty;

        var wizardryRings = new List<Item>();
        if (Equipment.TryGetValue(EquipmentSlot.Ring1, out var ring1) && IsRingOfWizardry(ring1))
            wizardryRings.Add(ring1!);
        if (Equipment.TryGetValue(EquipmentSlot.Ring2, out var ring2) && IsRingOfWizardry(ring2))
            wizardryRings.Add(ring2!);

        if (wizardryRings.Count > 0)
        {
            var bestTotal = desiredSlots.Sum();
            foreach (var ring in wizardryRings)
            {
                var profileKey = EnsureRingWizardryProfile(ring, rng);
                var candidate = ApplyRingWizardryDoubling(baseSlots, profileKey);
                var candidateTotal = candidate.Sum();
                if (candidateTotal > bestTotal)
                {
                    bestTotal = candidateTotal;
                    desiredSlots = candidate;
                    profileKeyApplied = profileKey;
                }
            }
        }

        RingWizardryProfileKey = profileKeyApplied;
        muState.SlotsPerDay = desiredSlots;

        while (muState.SlotsUsed.Count < muState.SlotsPerDay.Count)
            muState.SlotsUsed.Add(0);

        for (int i = 0; i < muState.SlotsPerDay.Count; i++)
        {
            if (muState.SlotsUsed[i] > muState.SlotsPerDay[i])
                muState.SlotsUsed[i] = muState.SlotsPerDay[i];
        }
    }

    private static bool IsRingOfProtection(Item? item)
        => item != null && string.Equals(item.Name, "Ring of Protection", StringComparison.OrdinalIgnoreCase);

    private static bool IsMagicalArmor(Item? item)
        => item != null
           && item.Type == ItemType.Armor
           && (item.Name?.Contains('+') ?? false);

    private static string RollRingProtectionProfileKey(Random roller)
    {
        var roll = roller.Next(1, 101);
        if (roll <= 70) return "P1";
        if (roll <= 82) return "P2";
        if (roll == 83) return "P2A";
        if (roll <= 90) return "P3";
        if (roll == 91) return "P3A";
        if (roll <= 97) return "P4A2S";
        return "P6A1S";
    }

    private static (int ArmorClassBonus, int SaveBonus, int AuraSaveBonus) ParseRingProtectionProfile(string profileKey)
    {
        return profileKey switch
        {
            "P1" => (1, 1, 0),
            "P2" => (2, 2, 0),
            "P2A" => (2, 2, 2),
            "P3" => (3, 3, 0),
            "P3A" => (3, 3, 3),
            "P4A2S" => (4, 2, 0),
            "P6A1S" => (6, 1, 0),
            _ => (1, 1, 0)
        };
    }

    private static string EnsureRingProtectionProfile(Item ring, Random? rng = null)
    {
        ring.SpecialAbilities ??= new List<string>();

        var existing = ring.SpecialAbilities
            .FirstOrDefault(a => a.StartsWith("RingProtectionProfile:", StringComparison.OrdinalIgnoreCase));

        if (!string.IsNullOrWhiteSpace(existing))
        {
            var idx = existing.IndexOf(':');
            if (idx >= 0 && idx < existing.Length - 1)
                return existing[(idx + 1)..].Trim().ToUpperInvariant();
        }

        var roller = rng ?? Random.Shared;
        var rolled = RollRingProtectionProfileKey(roller);
        ring.SpecialAbilities.Add($"RingProtectionProfile:{rolled}");
        return rolled;
    }

    public void RefreshRingProtectionEffects(Random? rng = null)
    {
        var equippedRings = new List<(Item Ring, int ArmorClassBonus, int SaveBonus, int AuraSaveBonus)>();

        if (Equipment.TryGetValue(EquipmentSlot.Ring1, out var ring1) && IsRingOfProtection(ring1))
        {
            var profileKey = EnsureRingProtectionProfile(ring1!, rng);
            var profile = ParseRingProtectionProfile(profileKey);
            equippedRings.Add((ring1!, profile.ArmorClassBonus, profile.SaveBonus, profile.AuraSaveBonus));
        }

        if (Equipment.TryGetValue(EquipmentSlot.Ring2, out var ring2) && IsRingOfProtection(ring2))
        {
            var profileKey = EnsureRingProtectionProfile(ring2!, rng);
            var profile = ParseRingProtectionProfile(profileKey);
            equippedRings.Add((ring2!, profile.ArmorClassBonus, profile.SaveBonus, profile.AuraSaveBonus));
        }

        var wearingMagicalArmor = Equipment.TryGetValue(EquipmentSlot.Body, out var bodyArmor)
                                 && IsMagicalArmor(bodyArmor);

        var bestArmorClassBonus = 0;
        var bestSaveBonus = 0;
        var bestAuraSaveBonus = 0;

        if (equippedRings.Count > 0)
        {
            var bestRing = wearingMagicalArmor
                ? equippedRings
                    .OrderByDescending(r => r.SaveBonus)
                    .ThenByDescending(r => r.ArmorClassBonus)
                    .ThenByDescending(r => r.AuraSaveBonus)
                    .First()
                : equippedRings
                    .OrderByDescending(r => r.ArmorClassBonus)
                    .ThenByDescending(r => r.SaveBonus)
                    .ThenByDescending(r => r.AuraSaveBonus)
                    .First();

            bestArmorClassBonus = bestRing.ArmorClassBonus;
            bestSaveBonus = bestRing.SaveBonus;
            bestAuraSaveBonus = bestRing.AuraSaveBonus;
        }

        var desiredArmorClassBonusApplied = wearingMagicalArmor ? 0 : bestArmorClassBonus;
        var delta = desiredArmorClassBonusApplied - RingProtectionArmorClassBonusApplied;
        if (delta != 0)
            ArmorClass -= delta;

        RingProtectionArmorClassBonusApplied = desiredArmorClassBonusApplied;
        RingProtectionSelfSaveBonus = bestSaveBonus;
        RingProtectionAuraSaveBonus = bestAuraSaveBonus;
    }

    public void SetRingProtectionReceivedAuraSaveBonus(int auraSaveBonus)
    {
        RingProtectionReceivedAuraSaveBonus = Math.Max(0, auraSaveBonus);
    }

    public void SetProtectionFromFireSelf(int rounds, int absorptionPool)
    {
        FireProtectionRoundsRemaining = Math.Max(0, rounds);
        FireProtectionAbsorptionRemaining = Math.Max(0, absorptionPool);
        FireProtectionSaveBonusVsFire = 0;
        FireProtectionHalfDamageFromMagicalFire = false;
        FireProtectionNormalFireImmunity = true;
    }

    public void SetProtectionFromEvil(int rounds)
    {
        ClearProtectionFromEvil();

        ProtectionFromEvilRoundsRemaining = Math.Max(1, rounds);
        ProtectionFromEvilSaveBonusVsEvil = 2;
        ProtectionFromEvilArmorClassBonusVsEvil = 2;
    }

    public void ClearProtectionFromEvil()
    {
        ProtectionFromEvilRoundsRemaining = 0;
        ProtectionFromEvilSaveBonusVsEvil = 0;
        ProtectionFromEvilArmorClassBonusVsEvil = 0;
    }

    public void SetProtectionFromFireOther(int rounds)
    {
        FireProtectionRoundsRemaining = Math.Max(0, rounds);
        FireProtectionAbsorptionRemaining = 0;
        FireProtectionSaveBonusVsFire = 4;
        FireProtectionHalfDamageFromMagicalFire = true;
        FireProtectionNormalFireImmunity = true;
    }

    public void ClearProtectionFromFire()
    {
        FireProtectionRoundsRemaining = 0;
        FireProtectionAbsorptionRemaining = 0;
        FireProtectionSaveBonusVsFire = 0;
        FireProtectionHalfDamageFromMagicalFire = false;
        FireProtectionNormalFireImmunity = false;
    }

    public void SetProtectionFromLightningSelf(int rounds, int absorptionPool)
    {
        LightningProtectionRoundsRemaining = Math.Max(0, rounds);
        LightningProtectionAbsorptionRemaining = Math.Max(0, absorptionPool);
        LightningProtectionSaveBonusVsLightning = 0;
        LightningProtectionHalfDamageFromMagicalLightning = false;
        LightningProtectionNormalLightningImmunity = true;
    }

    public void SetProtectionFromLightningOther(int rounds)
    {
        LightningProtectionRoundsRemaining = Math.Max(0, rounds);
        LightningProtectionAbsorptionRemaining = 0;
        LightningProtectionSaveBonusVsLightning = 4;
        LightningProtectionHalfDamageFromMagicalLightning = true;
        LightningProtectionNormalLightningImmunity = true;
    }

    public void ClearProtectionFromLightning()
    {
        LightningProtectionRoundsRemaining = 0;
        LightningProtectionAbsorptionRemaining = 0;
        LightningProtectionSaveBonusVsLightning = 0;
        LightningProtectionHalfDamageFromMagicalLightning = false;
        LightningProtectionNormalLightningImmunity = false;
    }

    public void SetResistCold(int rounds)
    {
        ColdResistanceRoundsRemaining = Math.Max(0, rounds);
        ColdResistanceSaveBonus = 3;
        ColdResistanceActive = ColdResistanceRoundsRemaining > 0;
    }

    public void ClearResistCold()
    {
        ColdResistanceRoundsRemaining = 0;
        ColdResistanceSaveBonus = 0;
        ColdResistanceActive = false;
    }

    public void SetPotionFireResistanceFullDose()
    {
        PotionFireResistanceRoundsRemaining = 10; // 1 turn
        PotionFireResistanceSaveBonusVsFire = 4;
        PotionFireResistanceDamageReductionPerDie = 2;
        PotionFireResistanceNormalFireImmunity = true;
    }

    public void ClearPotionFireResistance()
    {
        PotionFireResistanceRoundsRemaining = 0;
        PotionFireResistanceSaveBonusVsFire = 0;
        PotionFireResistanceDamageReductionPerDie = 0;
        PotionFireResistanceNormalFireImmunity = false;
    }

    public void SetPotionInvulnerability(int rounds)
    {
        PotionInvulnerabilityRoundsRemaining = Math.Max(1, rounds);
        PotionInvulnerabilityArmorClassBonus = 2;
        PotionInvulnerabilitySaveBonus = 2;
    }

    public void SetPotionLevitation()
    {
        PotionLevitationActiveUntilDungeonExit = true;
    }

    public void ClearPotionLevitation()
    {
        PotionLevitationActiveUntilDungeonExit = false;
    }

    public void ClearPotionInvulnerability()
    {
        PotionInvulnerabilityRoundsRemaining = 0;
        PotionInvulnerabilityArmorClassBonus = 0;
        PotionInvulnerabilitySaveBonus = 0;
    }

    public void SetProtectionFromMagicScroll(int rounds)
    {
        ProtectionFromMagicScrollRoundsRemaining = Math.Max(1, rounds);
    }

    public void ClearProtectionFromMagicScroll()
    {
        ProtectionFromMagicScrollRoundsRemaining = 0;
    }

    public bool IsFighterClassed()
    {
        return Classes.Contains(CharacterClass.Fighter)
               || Classes.Contains(CharacterClass.Paladin)
               || Classes.Contains(CharacterClass.Ranger)
               || Class is CharacterClass.Fighter or CharacterClass.Paladin or CharacterClass.Ranger;
    }

    public void SetPotionGiantStrength(
        string giantType,
        int carryWeightBonus,
        int damageBonus,
        int rockRangeInches,
        string rockDamage,
        int bendBarsLiftGatesPercent)
    {
        PotionGiantStrengthActiveUntilDungeonExit = true;
        PotionGiantStrengthType = giantType ?? string.Empty;
        PotionGiantStrengthCarryWeightBonus = Math.Max(0, carryWeightBonus);
        PotionGiantStrengthDamageBonus = Math.Max(0, damageBonus);
        PotionGiantStrengthRockRangeInches = Math.Max(0, rockRangeInches);
        PotionGiantStrengthRockDamage = rockDamage ?? string.Empty;
        PotionGiantStrengthBendBarsLiftGatesPercent = Math.Max(0, bendBarsLiftGatesPercent);
    }

    public void ClearPotionGiantStrength()
    {
        PotionGiantStrengthActiveUntilDungeonExit = false;
        PotionGiantStrengthType = string.Empty;
        PotionGiantStrengthCarryWeightBonus = 0;
        PotionGiantStrengthDamageBonus = 0;
        PotionGiantStrengthRockRangeInches = 0;
        PotionGiantStrengthRockDamage = string.Empty;
        PotionGiantStrengthBendBarsLiftGatesPercent = 0;
    }

    public void SetPotionHeroism(int levelBonus, int bonusHitPoints)
    {
        ClearPotionHeroism();

        PotionHeroismActiveUntilDungeonExit = true;
        PotionHeroismLevelBonus = Math.Max(0, levelBonus);
        PotionHeroismBonusHitPoints = Math.Max(0, bonusHitPoints);

        MaxHitPoints = Math.Max(1, MaxHitPoints + PotionHeroismBonusHitPoints);
        CurrentHitPoints = Math.Max(0, CurrentHitPoints + PotionHeroismBonusHitPoints);
    }

    public void ClearPotionHeroism()
    {
        if (PotionHeroismBonusHitPoints > 0)
        {
            MaxHitPoints = Math.Max(1, MaxHitPoints - PotionHeroismBonusHitPoints);
            CurrentHitPoints = Math.Min(CurrentHitPoints, MaxHitPoints);
        }

        PotionHeroismActiveUntilDungeonExit = false;
        PotionHeroismLevelBonus = 0;
        PotionHeroismBonusHitPoints = 0;
    }

    public override string ToString()
    {
        EnsureClassProgressions();

        var classes = Classes.Count > 0 ? string.Join("/", Classes.Select(c => c.ToDisplayString())) : Class.ToDisplayString();
        var classLevels = Classes.Count > 1
            ? " | " + string.Join(" ", Classes.Select(c => $"{c.ToDisplayString()} L{GetClassLevel(c)} XP {GetClassExperience(c)}"))
            : string.Empty;

        var dualInfo = IsDualClassed && DualClass.HasValue
            ? $" (dual: {DualClass.Value.ToDisplayString()}, from {DualClassOriginalClass?.ToDisplayString() ?? "?"} L{DualClassOriginalLevel}, {DualClassState})"
            : string.Empty;
        var alignment = AlignmentDisplayName;
        var statusInfo = Status != CharacterStatus.None ? $" [{GetStatusDisplay()}]" : string.Empty;

        var levelPart = Classes.Count > 1 ? string.Empty : $"Lvl {Level}, ";

        if (Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
        {
            // Wizardry has no movement rate or languages, and its own six attributes.
            return $"{Name} - {RaceDisplayName} {alignment} {GetClassesDisplayText("/")} (Lvl {Level}, HP {CurrentHitPoints}/{MaxHitPoints}, XP {Experience}, GP {GoldPieces}, AC {ArmorClass}, Attacks {NumberOfAttacks}, Dmg {DamageDisplay}){statusInfo}\n" +
                   $"STR {Abilities.Strength}, IQ {Abilities.Intelligence}, PIE {Abilities.Wisdom}, VIT {Abilities.Constitution}, AGI {Abilities.Dexterity}, LUCK {Abilities.Charisma}";
        }

        return $"{Name} - {Race.ToDisplayString()} {alignment} {classes}{dualInfo} ({levelPart}HP {CurrentHitPoints}/{MaxHitPoints}, XP {Experience}, GP {GoldPieces}, SP {SilverPieces}, EP {ElectrumPieces}, CP {CopperPieces}, PP {PlatinumPieces}, AC {ArmorClass}, MV {Move}, THAC0 {Thac0Display}, Attacks {NumberOfAttacks}, Dmg {DamageDisplay}, Languages {GetKnownLanguagesDisplay()}){statusInfo}{classLevels}\n" +
               $"STR {GetStrengthDisplay()}, INT {Abilities.Intelligence}, WIS {Abilities.Wisdom}, DEX {Abilities.Dexterity}, CON {Abilities.Constitution}, CHA {Abilities.Charisma}";
    }

    public Character()
    {
        foreach (EquipmentSlot slot in Enum.GetValues(typeof(EquipmentSlot)))
            Equipment[slot] = null;
    }

    public int GetClassLevel(CharacterClass cls)
    {
        EnsureClassProgressions();
        var entry = ClassProgressions.FirstOrDefault(x => x.Class == cls);
        return entry?.Level ?? 0;
    }

    public int GetClassExperience(CharacterClass cls)
    {
        EnsureClassProgressions();
        var entry = ClassProgressions.FirstOrDefault(x => x.Class == cls);
        return entry?.Experience ?? 0;
    }

    public bool HasPaladinClass() => (Classes.Contains(CharacterClass.Paladin) || HasUnlockedOriginalClassFeature(CharacterClass.Paladin))
                                     && !IsOriginalClassFeatureLocked(CharacterClass.Paladin);

    public bool IsFallenPaladin() => HasPaladinClass() && Alignment != Alignment.LawfulGood;

    public bool IsPaladin() => HasPaladinClass() && !IsFallenPaladin();

    public bool HasRangerClass() => (Classes.Contains(CharacterClass.Ranger) || HasUnlockedOriginalClassFeature(CharacterClass.Ranger))
                                    && !IsOriginalClassFeatureLocked(CharacterClass.Ranger);

    public bool IsExRanger() => HasRangerClass() && !IsGoodAlignment();

    public bool IsRanger() => HasRangerClass() && !IsExRanger();

    public bool HasMonkClass() => (Classes.Contains(CharacterClass.Monk) || HasUnlockedOriginalClassFeature(CharacterClass.Monk))
                                  && !IsOriginalClassFeatureLocked(CharacterClass.Monk);

    private bool HasUnlockedOriginalClassFeature(CharacterClass cls)
    {
        return IsDualClassed
               && DualClassState == DualClassState.SurpassedOriginal
               && DualClassOriginalClass == cls;
    }

    private bool IsOriginalClassFeatureLocked(CharacterClass cls)
    {
        return IsDualClassed
               && DualClassState == DualClassState.TrainingNewClass
               && DualClassOriginalClass == cls;
    }

    public static bool IsLawfulAlignment(Alignment alignment)
        => alignment is Alignment.LawfulGood or Alignment.LawfulNeutral or Alignment.LawfulEvil;

    public bool IsMonk() => HasMonkClass() && IsLawfulAlignment(Alignment);

    public bool IsExMonk() => HasMonkClass() && !IsLawfulAlignment(Alignment);

    public bool IsGoodAlignment()
        => Alignment is Alignment.LawfulGood or Alignment.NeutralGood or Alignment.ChaoticGood;

    public string GetClassDisplayName(CharacterClass cls)
    {
        if (cls == CharacterClass.Paladin && IsFallenPaladin())
            return "Fallen Paladin";

        if (cls == CharacterClass.Ranger && IsExRanger())
            return "Ex-Ranger";

        if (cls == CharacterClass.Monk && IsExMonk())
            return "Ex-Monk";

        return cls.ToDisplayString();
    }

    public string GetClassesDisplayText(string separator = "/")
    {
        if (WizardryClass.HasValue)
            return WizardryClass.Value.ToString();

        if (Classes == null || Classes.Count == 0)
            return GetClassDisplayName(Class);

        if (IsDualClassed && DualClassOriginalClass.HasValue && Classes.Count >= 2)
        {
            var currentClass = DualClass.HasValue ? GetClassDisplayName(DualClass.Value) : GetClassDisplayName(Classes[0]);
            var formerClass = GetClassDisplayName(DualClassOriginalClass.Value);
            return $"{currentClass}{separator}({formerClass})";
        }

        return string.Join(separator, Classes.Select(GetClassDisplayName));
    }

    public bool IsMonkImmuneToDiseaseSlowHaste() => IsMonk() && GetMonkLevel() >= 5;

    public void ApplyAlignmentBasedClassConsequences()
    {
        if (!IsExRanger())
            return;

        _ = new Adnd.Core.Characters.Progression.SpellProgressionService().RecalculateFromClassProgressions(this);
    }

    public string GetAgeCategoryDisplay()
    {
        return GetAgeCategory() switch
        {
            CharacterAgeCategory.YoungAdult => "Young Adult",
            CharacterAgeCategory.Mature => "Mature",
            CharacterAgeCategory.MiddleAged => "Middle Aged",
            CharacterAgeCategory.Old => "Old",
            _ => "Venerable"
        };
    }

    public void ApplyAgeCategoryAdjustmentsForCreation()
    {
        ApplyAgeCategoryAdjustment(GetAgeCategory());
    }

    private CharacterAgeCategory GetAgeCategory()
    {
        var age = Math.Max(0, Age);

        return Race switch
        {
            Race.Dwarf => GetAgeCategoryByUpperBounds(age, 50, 150, 250, 350),
            Race.Elf => GetAgeCategoryByUpperBounds(age, 150, 500, 1000, 1100),
            Race.Gnome => GetAgeCategoryByUpperBounds(age, 90, 400, 450, 600),
            Race.HalfElf => GetAgeCategoryByUpperBounds(age, 40, 90, 175, 250),
            Race.Halfling => GetAgeCategoryByUpperBounds(age, 33, 69, 104, 140),
            Race.HalfOrc => GetAgeCategoryByUpperBounds(age, 30, 45, 60, 80),
            _ => GetAgeCategoryByUpperBounds(age, 20, 40, 60, 90),
        };
    }

    private static CharacterAgeCategory GetAgeCategoryByUpperBounds(int age, int youngAdultMax, int matureMax, int middleAgedMax, int oldMax)
    {
        if (age <= youngAdultMax) return CharacterAgeCategory.YoungAdult;
        if (age <= matureMax) return CharacterAgeCategory.Mature;
        if (age <= middleAgedMax) return CharacterAgeCategory.MiddleAged;
        if (age <= oldMax) return CharacterAgeCategory.Old;
        return CharacterAgeCategory.Venerable;
    }

    private void ApplyAgeCategoryAdjustment(CharacterAgeCategory category)
    {
        Abilities ??= new AbilityScores();

        switch (category)
        {
            case CharacterAgeCategory.YoungAdult:
                Abilities.Wisdom = ClampAbility(Abilities.Wisdom - 1);
                Abilities.Constitution = ClampAbility(Abilities.Constitution + 1);
                break;
            case CharacterAgeCategory.Mature:
                Abilities.Strength = ClampAbility(Abilities.Strength + 1);
                Abilities.Wisdom = ClampAbility(Abilities.Wisdom + 1);
                break;
            case CharacterAgeCategory.MiddleAged:
                if (Abilities.Strength == 18 && ExceptionalStrengthPercentile.HasValue && ExceptionalStrengthPercentile.Value > 0)
                {
                    ExceptionalStrengthPercentile = Math.Max(1, ExceptionalStrengthPercentile.Value / 2);
                }
                else
                {
                    Abilities.Strength = ClampAbility(Abilities.Strength - 1);
                }

                Abilities.Constitution = ClampAbility(Abilities.Constitution - 1);
                Abilities.Intelligence = ClampAbility(Abilities.Intelligence + 1);
                Abilities.Wisdom = ClampAbility(Abilities.Wisdom + 1);
                break;
            case CharacterAgeCategory.Old:
                Abilities.Strength = ClampAbility(Abilities.Strength - 2);
                Abilities.Dexterity = ClampAbility(Abilities.Dexterity - 2);
                Abilities.Constitution = ClampAbility(Abilities.Constitution - 1);
                Abilities.Wisdom = ClampAbility(Abilities.Wisdom + 1);
                break;
            case CharacterAgeCategory.Venerable:
                Abilities.Strength = ClampAbility(Abilities.Strength - 1);
                Abilities.Dexterity = ClampAbility(Abilities.Dexterity - 1);
                Abilities.Constitution = ClampAbility(Abilities.Constitution - 1);
                Abilities.Intelligence = ClampAbility(Abilities.Intelligence + 1);
                Abilities.Wisdom = ClampAbility(Abilities.Wisdom + 1);
                break;
        }

        if (Abilities.Strength != 18)
            ExceptionalStrengthPercentile = null;
    }

    private static int ClampAbility(int value) => Math.Clamp(value, 1, 25);

    private static IEnumerable<CharacterAgeCategory> GetAgeCategoriesEntered(CharacterAgeCategory from, CharacterAgeCategory to)
    {
        for (var c = (int)from + 1; c <= (int)to; c++)
            yield return (CharacterAgeCategory)c;
    }

    public void AdvanceAgeByDays(int days)
    {
        if (days <= 0)
            return;

        var previousCategory = GetAgeCategory();

        if (LevelDrainHistory.Count > 0)
            DaysSinceLevelDrain += days;

        AgeDays = Math.Max(0, AgeDays) + days;
        var extraYears = AgeDays / 365;
        if (extraYears > 0)
        {
            Age = Math.Max(0, Age + extraYears);
            AgeDays %= 365;

            EnsureMaximumNaturalAgeRolledIfNeeded();
            TryApplyDeathDueToOldAge();

            var currentCategory = GetAgeCategory();
            if (currentCategory > previousCategory)
            {
                foreach (var entered in GetAgeCategoriesEntered(previousCategory, currentCategory))
                    ApplyAgeCategoryAdjustment(entered);

                RuleApplicationInfo.PublishLinked(
                    "DMG",
                    "13AgeCategoriesWithModifiers",
                    $"{Name} advanced in age category: {GetAgeCategoryDisplay()}. Applied age-based ability modifiers.");
            }
        }
    }

    private void EnsureMaximumNaturalAgeRolledIfNeeded()
    {
        if (MaximumNaturalAgeYears.HasValue)
            return;

        var category = GetAgeCategory();
        if (category < CharacterAgeCategory.Old)
            return;

        MaximumNaturalAgeYears = RollMaximumNaturalAgeYears();
    }

    private void TryApplyDeathDueToOldAge()
    {
        if (!MaximumNaturalAgeYears.HasValue)
            return;

        if (DiedOfOldAge)
            return;

        if (HasLifeExtensionProtection)
        {
            RuleApplicationInfo.PublishLinked(
                "DMG",
                "15DeathDuetoAge",
                $"{Name} reached the natural age limit ({MaximumNaturalAgeYears.Value}) but lifespan-extending magic delays death.");
            return;
        }

        if (Age < MaximumNaturalAgeYears.Value)
            return;

        DiedOfOldAge = true;
        CurrentHitPoints = 0;
        AddStatus(CharacterStatus.Dead);
        AddStatus(CharacterStatus.Lost);

        RuleApplicationInfo.PublishLinked(
            "DMG",
            "15DeathDuetoAge",
            $"{Name} reached maximum age ({MaximumNaturalAgeYears.Value}) and died of old age. Death is final; normal resurrection magic cannot restore permanent life.");
    }

    private int RollMaximumNaturalAgeYears()
    {
        var (_, _, middleAgedMax, oldMax) = GetAgeBounds();
        var oldLowest = middleAgedMax + 1;
        var oldHighest = oldMax;
        var oldSpan = Math.Max(1, oldHighest - oldLowest + 1);
        var venerableLowest = oldHighest + 1;
        var venerableHighest = venerableLowest + oldSpan - 1;
        var intervalYears = GetAgeRollIntervalYears(oldHighest);

        var percentile = Random.Shared.Next(1, 101);

        int rollValue;
        int computedMaxAge;
        string ruleBranch;

        if (percentile <= 10)
        {
            rollValue = RollScaledDieIncludingZero(8);
            computedMaxAge = oldLowest + (rollValue * intervalYears);
            ruleBranch = "01-10: Old, lowest age + d8";
        }
        else if (percentile <= 25)
        {
            rollValue = RollScaledDieIncludingZero(4);
            computedMaxAge = oldHighest - (rollValue * intervalYears);
            ruleBranch = "11-25: Old, highest age - d4";
        }
        else if (percentile <= 60)
        {
            rollValue = RollScaledDieIncludingZero(6);
            computedMaxAge = venerableLowest + (rollValue * intervalYears);
            ruleBranch = "26-60: Venerable, lowest age + d6";
        }
        else if (percentile <= 90)
        {
            rollValue = RollScaledDieIncludingZero(10);
            computedMaxAge = venerableHighest - (rollValue * intervalYears);
            ruleBranch = "61-90: Venerable, highest age - d10";
        }
        else
        {
            rollValue = RollScaledDieIncludingZero(20);
            computedMaxAge = venerableHighest + (rollValue * intervalYears);
            ruleBranch = "91-00: Venerable, highest age + d20";
        }

        computedMaxAge = Math.Max(oldLowest, computedMaxAge);

        RuleApplicationInfo.PublishLinked(
            "DMG",
            "15DeathDuetoAge",
            $"Maximum age roll for {Name} ({Race.ToDisplayString()}): d100={percentile}. {ruleBranch}. " +
            $"Old range {oldLowest}-{oldHighest}, venerable range {venerableLowest}-{venerableHighest}, interval {intervalYears} year(s), die roll {rollValue}. " +
            $"Maximum natural age = {computedMaxAge} years.");

        return computedMaxAge;
    }

    private (int YoungAdultMax, int MatureMax, int MiddleAgedMax, int OldMax) GetAgeBounds()
    {
        return Race switch
        {
            Race.Dwarf => (50, 150, 250, 350),
            Race.Elf => (150, 500, 1000, 1100),
            Race.Gnome => (90, 400, 450, 600),
            Race.HalfElf => (40, 90, 175, 250),
            Race.Halfling => (33, 69, 104, 140),
            Race.HalfOrc => (30, 45, 60, 80),
            _ => (20, 40, 60, 90),
        };
    }

    private static int GetAgeRollIntervalYears(int oldHighest)
    {
        if (oldHighest <= 100)
            return 1;

        if (oldHighest <= 350)
            return 10;

        return 20;
    }

    private static int RollScaledDieIncludingZero(int dieSides)
    {
        if (dieSides <= 0)
            return 0;

        return Random.Shared.Next(0, dieSides + 1);
    }

    public bool IsMonkImmuneToPoison() => IsMonk() && GetMonkLevel() >= 11;

    public bool IsBard() => Classes.Contains(CharacterClass.Bard)
                            || (IsDualClassed && DualClass == CharacterClass.Bard);

    public int GetBardLevel()
    {
        if (!IsBard())
            return 0;

        if (Classes.Contains(CharacterClass.Bard))
            return Math.Max(1, GetClassLevel(CharacterClass.Bard));

        return Math.Max(1, Level);
    }

    public string GetWeaponProficienciesDisplay()
    {
        WeaponProficiencies ??= new List<string>();
        if (WeaponProficiencies.Count == 0)
            return "-";

        return string.Join(", ", WeaponProficiencies
            .Where(p => !string.IsNullOrWhiteSpace(p))
            .Select(WeaponProficiencyRules.CanonicalizeProficiencyName)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(p => p, StringComparer.OrdinalIgnoreCase));
    }

    public string GetKnownLanguagesDisplay()
    {
        KnownLanguages ??= new List<string>();
        if (KnownLanguages.Count == 0)
            return "-";

        return string.Join(", ", KnownLanguages
            .Where(l => !string.IsNullOrWhiteSpace(l))
            .Select(l => l.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(l => l, StringComparer.OrdinalIgnoreCase));
    }

    public int GetPaladinLevel() => IsPaladin()
        ? (Classes.Contains(CharacterClass.Paladin)
            ? GetClassLevel(CharacterClass.Paladin)
            : Math.Max(1, DualClassOriginalLevel))
        : 0;

    public int GetMonkLevel() => IsMonk()
        ? (Classes.Contains(CharacterClass.Monk)
            ? GetClassLevel(CharacterClass.Monk)
            : Math.Max(1, DualClassOriginalLevel))
        : 0;

    public bool CanUseMonkBodyHeal() => IsMonk() && GetMonkLevel() >= 7 && !MonkBodyHealUsedToday;

    public int RollMonkBodyHealAmount(Random? rng = null)
    {
        var monkLevel = Math.Max(0, GetMonkLevel());
        var bonus = Math.Max(1, monkLevel - 6);
        var roller = rng ?? Random.Shared;
        return roller.Next(1, 5) + bonus;
    }

    public void EnsureClassProgressions()
    {
        if (Classes == null || Classes.Count == 0)
            return;

        ClassProgressions ??= new List<ClassProgression>();

        if (ClassProgressions.Count == 0)
        {
            if (Classes.Count == 1)
            {
                ClassProgressions.Add(new ClassProgression
                {
                    Class = Classes[0],
                    Level = Math.Max(1, Level),
                    Experience = Math.Max(0, Experience)
                });
            }
            else
            {
                var share = Math.Max(0, Experience) / Classes.Count;
                foreach (var cls in Classes)
                {
                    ClassProgressions.Add(new ClassProgression
                    {
                        Class = cls,
                        Level = Adnd.Core.Characters.Progression.ExperienceTable.GetLevelForClass(this, cls, share),
                        Experience = share
                    });
                }
            }
        }

        var rebuilt = new List<ClassProgression>();
        foreach (var cls in Classes)
        {
            var existing = ClassProgressions.FirstOrDefault(x => x.Class == cls);
            rebuilt.Add(existing ?? new ClassProgression
            {
                Class = cls,
                Level = 1,
                Experience = 0
            });
        }

        ClassProgressions = rebuilt;

        if (Classes.Count == 1)
        {
            Level = Math.Max(1, ClassProgressions[0].Level);
            Experience = Math.Max(0, ClassProgressions[0].Experience);
        }
        else
        {
            Level = Math.Max(1, ClassProgressions[0].Level);
            Experience = Math.Max(0, ClassProgressions.Sum(x => x.Experience));
        }
    }

    // Helper methods for status management
    public bool HasStatus(CharacterStatus status) => (Status & status) == status;
    public void AddStatus(CharacterStatus status) => Status |= status;
    public void RemoveStatus(CharacterStatus status) => Status &= ~status;
    public void ClearStatus() => Status = CharacterStatus.None;

    public void ApplyParalysis(int rounds)
    {
        AddStatus(CharacterStatus.Paralyzed);
        ParalyzedRoundsRemaining = Math.Max(1, rounds);
    }

    public int TickParalysisRound()
    {
        if (!HasStatus(CharacterStatus.Paralyzed))
        {
            ParalyzedRoundsRemaining = 0;
            return 0;
        }

        if (ParalyzedRoundsRemaining <= 0)
            ParalyzedRoundsRemaining = 1;

        ParalyzedRoundsRemaining = Math.Max(0, ParalyzedRoundsRemaining - 1);
        if (ParalyzedRoundsRemaining <= 0)
            ClearParalysis();

        return ParalyzedRoundsRemaining;
    }

    public void ClearParalysis()
    {
        RemoveStatus(CharacterStatus.Paralyzed);
        ParalyzedRoundsRemaining = 0;
    }

    public void ApplyDisease()
    {
        if (IsMonkImmuneToDiseaseSlowHaste())
            return;

        if (!HasStatus(CharacterStatus.Diseased))
        {
            ConstitutionBeforeDisease ??= Abilities.Constitution;
            AddStatus(CharacterStatus.Diseased);
        }
    }

    public void CureDiseaseAndRestoreConstitution()
    {
        RemoveStatus(CharacterStatus.Diseased);
        RotGrubFlamePromptPending = false;
        RotGrubDeathRoundsRemaining = 0;
        ClearParalysis();
        EarSeekerDeathOnNextDungeonEntry = false;
        InfestationDeathDaysRemaining = 0;
        TickDiseaseDeathDaysRemaining = 0;
        RottingDiseaseMonthsRemaining = 0;
        RottingDiseaseDaysIntoCurrentMonth = 0;
        if (MummyRotRaiseWindowRoundsRemaining > 0 || MummyRotRaiseExpired)
            MummyRotRaiseRequiresCureDisease = false;
        if (PoisonSporesRaiseWindowDaysRemaining > 0 || PoisonSporesRaiseExpired)
            PoisonSporesRaiseRequiresCureDisease = false;

        if (ConstitutionBeforeDisease.HasValue)
        {
            Abilities.Constitution = Math.Max(0, ConstitutionBeforeDisease.Value);
            ConstitutionBeforeDisease = null;
        }
    }

    public void InfectWithLycanthropy(string lycanthropeType, Alignment sourceAlignment, int daysUntilOnset)
    {
        LycanthropyInfected = true;
        LycanthropyDaysSinceInfection = 0;
        LycanthropyDaysUntilOnset = Math.Max(1, daysUntilOnset);
        LycanthropySourceType = lycanthropeType ?? string.Empty;
        LycanthropySourceAlignment = sourceAlignment;
        LycanthropyTriggeredByDamage = false;
        LycanthropyTriggeredByFullMoon = false;
    }

    public void AdvanceLycanthropyByOneDay()
    {
        if (!LycanthropyInfected)
            return;

        LycanthropyDaysSinceInfection = Math.Max(0, LycanthropyDaysSinceInfection + 1);
        if (!LycanthropyPermanent && LycanthropyDaysSinceInfection > 3)
            LycanthropyPermanent = true;
    }

    public bool CanBecomeLycanthropeNow()
    {
        if (!LycanthropyInfected)
            return false;

        return LycanthropyDaysSinceInfection >= Math.Max(1, LycanthropyDaysUntilOnset);
    }

    public bool IsLycanthropeTransformed() => HasStatus(CharacterStatus.LycanthropeTransformed);

    public bool TriggerLycanthropeTransformationByDamage()
    {
        if (!CanBecomeLycanthropeNow() || IsLycanthropeTransformed())
            return false;

        AddStatus(CharacterStatus.LycanthropeTransformed);
        LycanthropyTriggeredByDamage = true;
        LycanthropyTriggeredByFullMoon = false;
        if (LycanthropySourceAlignment.HasValue)
        {
            Alignment = LycanthropySourceAlignment.Value;
            ApplyAlignmentBasedClassConsequences();
        }

        var bonus = RollLycanthropeHpBonus();
        LycanthropyBonusHitPointsRemaining = bonus;
        LycanthropyArmorClassBeforeTransformation = ArmorClass;
        MaxHitPoints += bonus;
        CurrentHitPoints += bonus;
        ArmorClass = 4;
        return true;
    }

    public bool TriggerLycanthropeTransformationByFullMoon()
    {
        if (!CanBecomeLycanthropeNow() || IsLycanthropeTransformed())
            return false;

        AddStatus(CharacterStatus.LycanthropeTransformed);
        LycanthropyTriggeredByDamage = false;
        LycanthropyTriggeredByFullMoon = true;
        if (LycanthropySourceAlignment.HasValue)
        {
            Alignment = LycanthropySourceAlignment.Value;
            ApplyAlignmentBasedClassConsequences();
        }

        var bonus = RollLycanthropeHpBonus();
        LycanthropyBonusHitPointsRemaining = bonus;
        LycanthropyArmorClassBeforeTransformation = ArmorClass;
        MaxHitPoints += bonus;
        CurrentHitPoints += bonus;
        ArmorClass = 4;
        return true;
    }

    public bool EndLycanthropeTransformation()
    {
        if (!IsLycanthropeTransformed())
            return false;

        RemoveStatus(CharacterStatus.LycanthropeTransformed);
        LycanthropyTriggeredByDamage = false;
        LycanthropyTriggeredByFullMoon = false;

        if (LycanthropyBonusHitPointsRemaining > 0)
        {
            MaxHitPoints = Math.Max(1, MaxHitPoints - LycanthropyBonusHitPointsRemaining);
            CurrentHitPoints = Math.Min(CurrentHitPoints, MaxHitPoints);
            LycanthropyBonusHitPointsRemaining = 0;
        }

        if (LycanthropyArmorClassBeforeTransformation.HasValue)
        {
            ArmorClass = LycanthropyArmorClassBeforeTransformation.Value;
            LycanthropyArmorClassBeforeTransformation = null;
        }

        return true;
    }

    public bool TryCureLycanthropyFromCleric(int clericLevel)
    {
        if (!LycanthropyInfected)
            return false;

        if (clericLevel < 12)
            return false;

        if (LycanthropyPermanent)
            return false;

        ClearLycanthropy();
        return true;
    }

    public void ClearLycanthropy()
    {
        LycanthropyInfected = false;
        LycanthropyPermanent = false;
        LycanthropyDaysSinceInfection = 0;
        LycanthropyDaysUntilOnset = 0;
        LycanthropySourceType = string.Empty;
        LycanthropySourceAlignment = null;
        LycanthropyTriggeredByDamage = false;
        LycanthropyTriggeredByFullMoon = false;
        LycanthropyArmorClassBeforeTransformation = null;
        EndLycanthropeTransformation();
    }

    private static int RollLycanthropeHpBonus()
    {
        var rng = Random.Shared;
        return rng.Next(1, 9) + rng.Next(1, 9) + rng.Next(1, 9);
    }

    public void MarkRotGrubExposurePendingFlame()
    {
        if (RotGrubDeathRoundsRemaining > 0)
            return;

        RotGrubFlamePromptPending = true;
    }

    public void ApplyRotGrubInfestation(int deathInRounds)
    {
        ApplyDisease();
        RotGrubFlamePromptPending = false;
        RotGrubDeathRoundsRemaining = Math.Max(1, deathInRounds);
    }

    public void ApplyEarSeekerDisease()
    {
        ApplyDisease();
        EarSeekerDeathOnNextDungeonEntry = true;
    }

    public void ApplyInfestationDisease()
    {
        ApplyDisease();
        InfestationDeathDaysRemaining = Math.Max(1, InfestationDeathDaysRemaining);
    }

    public void ApplyTickDisease(int deathInDays)
    {
        ApplyDisease();
        TickDiseaseDeathDaysRemaining = Math.Max(1, deathInDays);
    }

    public void ApplyRottingDisease(int deathInMonths)
    {
        ApplyDisease();
        RottingDiseaseMonthsRemaining = Math.Max(1, deathInMonths);
        RottingDiseaseDaysIntoCurrentMonth = 0;
    }

    public void ApplyMummyRotDeathCurse(int roundsUntilRaiseImpossible)
    {
        ConstitutionBeforeDisease ??= Abilities.Constitution;
        AddStatus(CharacterStatus.Diseased);
        MummyRotRaiseRequiresCureDisease = true;
        MummyRotRaiseExpired = false;
        MummyRotRaiseWindowRoundsRemaining = Math.Max(MummyRotRaiseWindowRoundsRemaining, Math.Max(1, roundsUntilRaiseImpossible));
    }

    public int TickMummyRotRaiseWindowRound()
    {
        if (MummyRotRaiseWindowRoundsRemaining <= 0)
            return 0;

        MummyRotRaiseWindowRoundsRemaining = Math.Max(0, MummyRotRaiseWindowRoundsRemaining - 1);
        if (MummyRotRaiseWindowRoundsRemaining <= 0)
            MummyRotRaiseExpired = true;
        return MummyRotRaiseWindowRoundsRemaining;
    }

    public void ClearMummyRotDeathCurse()
    {
        MummyRotRaiseRequiresCureDisease = false;
        MummyRotRaiseWindowRoundsRemaining = 0;
        MummyRotRaiseExpired = false;
    }

    public void ApplyPoisonSporesDeathCurse(int daysUntilRaiseImpossible)
    {
        ConstitutionBeforeDisease ??= Abilities.Constitution;
        AddStatus(CharacterStatus.Diseased);
        PoisonSporesRaiseRequiresCureDisease = true;
        PoisonSporesRaiseExpired = false;
        PoisonSporesRaiseWindowDaysRemaining = Math.Max(PoisonSporesRaiseWindowDaysRemaining, Math.Max(1, daysUntilRaiseImpossible));
    }

    public int TickPoisonSporesRaiseWindowDay()
    {
        if (PoisonSporesRaiseWindowDaysRemaining <= 0)
            return 0;

        PoisonSporesRaiseWindowDaysRemaining = Math.Max(0, PoisonSporesRaiseWindowDaysRemaining - 1);
        if (PoisonSporesRaiseWindowDaysRemaining <= 0)
            PoisonSporesRaiseExpired = true;
        return PoisonSporesRaiseWindowDaysRemaining;
    }

    public void ClearPoisonSporesDeathCurse()
    {
        PoisonSporesRaiseRequiresCureDisease = false;
        PoisonSporesRaiseWindowDaysRemaining = 0;
        PoisonSporesRaiseExpired = false;
    }

    public int ApplyStrengthDrainUntilDungeonExit(int amount)
    {
        if (amount <= 0)
            return 0;

        StrengthBeforeDrainUntilDungeonExit ??= Math.Max(0, Abilities.Strength);

        var before = Math.Max(0, Abilities.Strength);
        Abilities.Strength = Math.Max(0, before - amount);
        return before - Abilities.Strength;
    }

    public bool RestoreStrengthDrainedUntilDungeonExit()
    {
        if (!StrengthBeforeDrainUntilDungeonExit.HasValue)
            return false;

        Abilities.Strength = Math.Max(0, StrengthBeforeDrainUntilDungeonExit.Value);
        StrengthBeforeDrainUntilDungeonExit = null;
        return true;
    }

    private string GetStatusDisplay()
    {
        var statuses = new List<string>();
        if (HasStatus(CharacterStatus.Dead)) statuses.Add("Dead");
        if (HasStatus(CharacterStatus.Poisoned)) statuses.Add("Poisoned");
        if (HasStatus(CharacterStatus.Paralyzed)) statuses.Add("Paralyzed");
        if (HasStatus(CharacterStatus.Webbed)) statuses.Add("Webbed");
        if (HasStatus(CharacterStatus.Petrified)) statuses.Add("Petrified");
        if (HasStatus(CharacterStatus.Asleep)) statuses.Add("Asleep");
        if (HasStatus(CharacterStatus.Ashes)) statuses.Add("Ashes");
        if (HasStatus(CharacterStatus.Lost)) statuses.Add("Lost");
        if (HasStatus(CharacterStatus.Invisible)) statuses.Add("Invisible");
        if (HasStatus(CharacterStatus.Swallowed)) statuses.Add("Swallowed");
        return string.Join(", ", statuses);
    }

    private bool TryGetDualWieldPenalties(out int mainHandPenalty, out int offHandPenalty)
    {
        mainHandPenalty = 0;
        offHandPenalty = 0;

        if (!Equipment.TryGetValue(EquipmentSlot.MainHand, out var mainHandItem)
            || !Equipment.TryGetValue(EquipmentSlot.OffHand, out var offHandItem)
            || mainHandItem == null
            || offHandItem == null
            || offHandItem.Type != ItemType.Weapon)
        {
            return false;
        }

        if (ReferenceEquals(mainHandItem, offHandItem) && mainHandItem.IsTwoHanded)
            return false;

        (mainHandPenalty, offHandPenalty) = GetDualWieldThac0Penalties(Abilities.Dexterity);
        return true;
    }

    private static (int MainHandPenalty, int OffHandPenalty) GetDualWieldThac0Penalties(int dexterity)
    {
        return dexterity switch
        {
            <= 3 => (5, 7),
            4 => (4, 6),
            5 => (3, 5),
            <= 15 => (2, 4),
            16 => (1, 3),
            17 => (0, 2),
            _ => (0, 1)
        };
    }

    private string GetStrengthDisplay()
    {
        if (Abilities.Strength == 18 && ExceptionalStrengthPercentile.HasValue)
        {
            var pct = ExceptionalStrengthPercentile.Value;
            if (pct >= 1 && pct <= 100)
            {
                var suffix = pct == 100 ? "00" : pct.ToString("00");
                return $"18/{suffix}";
            }
        }

        return Abilities.Strength.ToString();
    }

    private int GetStrengthDamageBonus()
    {
        if (HasMonkClass())
            return 0;

        if (PotionGiantStrengthActiveUntilDungeonExit && PotionGiantStrengthDamageBonus > 0)
            return PotionGiantStrengthDamageBonus;

        return AbilitiesTables.StrengthDamageModifier(Abilities.Strength, ExceptionalStrengthPercentile);
    }

    private string GetDamageDisplay(bool includeItemDamageModifiers = false)
    {
        var bonus = GetStrengthDamageBonus();
        if (bonus == 0)
            return includeItemDamageModifiers ? ApplyItemDamageModifiers(Damage) : Damage;

        if (string.IsNullOrWhiteSpace(Damage))
            return bonus > 0 ? $"+{bonus}" : bonus.ToString();

        var mainHandIsWeapon = Equipment.TryGetValue(EquipmentSlot.MainHand, out var mainHand)
            && mainHand != null
            && mainHand.Type == ItemType.Weapon;
        var offHandIsWeapon = Equipment.TryGetValue(EquipmentSlot.OffHand, out var offHand)
            && offHand != null
            && offHand.Type == ItemType.Weapon;

        var parts = Damage.Split('/');
        if (parts.Length >= 1 && mainHandIsWeapon)
        {
            parts[0] = ApplyDamageModifier(parts[0].Trim(), bonus);
        }

        if (parts.Length >= 2 && offHandIsWeapon)
        {
            parts[1] = ApplyDamageModifier(parts[1].Trim(), bonus);
        }

        var withStrength = string.Join("/", parts);
        return includeItemDamageModifiers ? ApplyItemDamageModifiers(withStrength) : withStrength;
    }

    private string ApplyItemDamageModifiers(string damageExpression)
    {
        if (string.IsNullOrWhiteSpace(damageExpression))
            return damageExpression;

        var mainHandBonus = GetWeaponItemDamageModifier(EquipmentSlot.MainHand);
        var offHandBonus = GetWeaponItemDamageModifier(EquipmentSlot.OffHand);

        if (mainHandBonus == 0 && offHandBonus == 0)
            return damageExpression;

        var parts = damageExpression.Split('/');
        if (parts.Length >= 1 && mainHandBonus != 0)
            parts[0] = ApplyDamageModifier(parts[0].Trim(), mainHandBonus);

        if (parts.Length >= 2 && offHandBonus != 0)
            parts[1] = ApplyDamageModifier(parts[1].Trim(), offHandBonus);

        return string.Join("/", parts);
    }

    private int GetWeaponItemDamageModifier(EquipmentSlot slot)
    {
        if (!Equipment.TryGetValue(slot, out var weapon)
            || weapon == null
            || weapon.Type != ItemType.Weapon)
        {
            return 0;
        }

        return Math.Max(0, weapon.MagicBonus);
    }

    private static string ApplyDamageModifier(string expression, int bonus)
    {
        var plusIdx = expression.LastIndexOf('+');
        var minusIdx = expression.LastIndexOf('-');
        var idx = Math.Max(plusIdx, minusIdx);

        if (idx > 0 && int.TryParse(expression[(idx + 1)..], out var existing))
        {
            var signedExisting = expression[idx] == '-' ? -existing : existing;
            var total = signedExisting + bonus;
            var core = expression[..idx];
            if (total == 0)
                return core;
            return total > 0 ? $"{core}+{total}" : $"{core}{total}";
        }

        return bonus > 0 ? $"{expression}+{bonus}" : $"{expression}{bonus}";
    }

    [JsonIgnore]
    public int MaxCarryWeight => GetMaxCarryWeight();

    [JsonIgnore]
    public int CurrentCarryWeight => GetCurrentCarryWeight();

    public const int WizardryMaxInventoryItems = 8;

    /// <summary>Wizardry limits the number of items carried, AD&amp;D the weight.</summary>
    public bool CanCarry(Item item)
    {
        if (Ruleset == Adnd.Core.Config.Ruleset.Wizardry)
            return Inventory.Count < WizardryMaxInventoryItems;

        var itemWeight = item == null ? 0 : Math.Max(0, item.Weight);
        return CurrentCarryWeight + itemWeight <= MaxCarryWeight;
    }

    public string CannotCarryMessage => Ruleset == Adnd.Core.Config.Ruleset.Wizardry
        ? $"{Name} cannot carry more than {WizardryMaxInventoryItems} items."
        : $"{Name} cannot carry more weight ({CurrentCarryWeight}/{MaxCarryWeight}).";

    public bool TryReceiveItem(Item item)
    {
        if (item == null)
            return false;

        if (!CanCarry(item))
            return false;

        Inventory.Add(item);
        return true;
    }

    private int GetMaxCarryWeight()
    {
        if (PotionLevitationActiveUntilDungeonExit)
            return 6000 * CarryCapacityFactor;

        if (PotionGiantStrengthActiveUntilDungeonExit && PotionGiantStrengthCarryWeightBonus > 0)
            return Math.Max(0, (baseCarryWeightWithoutPotion() + PotionGiantStrengthCarryWeightBonus) * CarryCapacityFactor);

        return baseCarryWeightWithoutPotion() * CarryCapacityFactor;
    }

    private int baseCarryWeightWithoutPotion()
    {
        var str = Abilities.Strength;
        return str switch
        {
            <= 3 => 35,
            <= 5 => 45,
            <= 7 => 55,
            <= 9 => 70,
            <= 11 => 85,
            <= 13 => 100,
            <= 15 => 120,
            16 => 140,
            17 => 160,
            18 => 180,
            19 => 220,
            20 => 260,
            21 => 300,
            22 => 350,
            23 => 400,
            _ => 500
        };
    }

    private int GetCurrentCarryWeight()
    {
        var inventoryWeight = Inventory.Sum(i => Math.Max(0, i?.Weight ?? 0));
        var equippedWeight = Equipment.Values.Where(v => v != null).Sum(v => Math.Max(0, v!.Weight));
        return inventoryWeight + equippedWeight;
    }

    private int GetMainWeaponToHitBonus()
    {
        if (!Equipment.TryGetValue(EquipmentSlot.MainHand, out var main) || main == null)
            return 0;

        return Math.Max(0, main.ToHitBonus);
    }

    public void RefreshMoveFromArmorAndClass()
    {
        EnsureClassProgressions();

        var primaryClass = Classes.Count > 0 ? Classes[0] : Class;
        var monkOriginalUnlocked = HasUnlockedOriginalClassFeature(CharacterClass.Monk) && IsMonk();
        var effectiveLevel = monkOriginalUnlocked
            ? Math.Max(1, DualClassOriginalLevel)
            : GetClassLevel(primaryClass);

        var baseMove = monkOriginalUnlocked
            ? GetClassRunSpeed(CharacterClass.Monk)
            : (Classes.Count > 0 ? Classes.Min(GetClassRunSpeed) : GetClassRunSpeed(primaryClass));

        var armorMove = GetArmorMoveLimit();
        Move = IsWearingBodyArmor() ? Math.Min(baseMove, armorMove) : baseMove;
    }

    /// <summary>
    /// Recomputes Armor Class from current character state (class/level, dexterity, equipment and dynamic effects).
    /// Intended for full refresh points such as dungeon entry.
    /// </summary>
    public void RecalculateArmorClassFromState()
    {
        EnsureClassProgressions();

        var primaryClass = Classes.Count > 0 ? Classes[0] : Class;
        var monkOriginalUnlocked = HasUnlockedOriginalClassFeature(CharacterClass.Monk) && IsMonk();
        var isMonkPrimary = (primaryClass == CharacterClass.Monk || monkOriginalUnlocked) && IsMonk();
        var effectiveLevel = isMonkPrimary
            ? (primaryClass == CharacterClass.Monk
                ? GetClassLevel(CharacterClass.Monk)
                : Math.Max(1, DualClassOriginalLevel))
            : GetClassLevel(primaryClass);

        var baseAc = isMonkPrimary
            ? GetMonkEffectiveArmorClass(effectiveLevel)
            : 10;

        var dexAcModifier = (isMonkPrimary && IsWearingBodyArmor())
            ? 0
            : DexterityArmorClassModifier;

        var equipmentAcBonus = GetStaticEquipmentArmorClassBonusExcludingRingOfProtection();

        ArmorClass = baseAc + dexAcModifier - equipmentAcBonus - TemporaryArmorClassBonusUntilDungeonExit;
        WizardryNinjaArmorClassApplied = 0;
        RefreshWizardryNinjaArmorClass();

        // Ring of Protection AC is profile-driven and handled dynamically.
        RingProtectionArmorClassBonusApplied = 0;
        RefreshRingProtectionEffects();

        // Preserve active invisibility AC bonus in a deterministic recalculation pass.
        if (RingInvisibilityAppliedArmorClassBonus)
            ArmorClass -= 4;
    }

    private int GetStaticEquipmentArmorClassBonusExcludingRingOfProtection()
    {
        int bonus = 0;

        foreach (var kv in Equipment)
        {
            var item = kv.Value;
            if (item == null)
                continue;

            if (string.Equals(item.Name, "Ring of Protection", StringComparison.OrdinalIgnoreCase))
                continue;

            bonus += item.ArmorClassBonus;
        }

        return bonus;
    }

    /// <summary>Dexterity adjusts AC in AD&amp;D only; Wizardry agility never does.</summary>
    public int DexterityArmorClassModifier => Ruleset == Adnd.Core.Config.Ruleset.Wizardry
        ? 0
        : AbilitiesTables.DexterityACModifier(Abilities.Dexterity);

    public void RefreshMonkProgressionStats()
    {
        EnsureClassProgressions();

        if (IsOriginalClassFeatureLocked(CharacterClass.Monk))
            return;

        var primaryClass = Classes.Count > 0 ? Classes[0] : Class;
        var monkOriginalUnlocked = HasUnlockedOriginalClassFeature(CharacterClass.Monk);
        if (primaryClass != CharacterClass.Monk && !monkOriginalUnlocked)
            return;

        if (!IsMonk())
        {
            var nonMonkDexterityAcModifier = DexterityArmorClassModifier;
            ArmorClass = 10 + nonMonkDexterityAcModifier - EquipmentManager.GetTotalArmorClassBonus(this);

            if (!HasEquippedWeapon())
            {
                NumberOfAttacks = 1f;
                Damage = "1d2";
            }

            return;
        }

        var effectiveLevel = primaryClass == CharacterClass.Monk
            ? GetClassLevel(CharacterClass.Monk)
            : Math.Max(1, DualClassOriginalLevel);

        var monkDexterityAcModifier = IsWearingBodyArmor() ? 0 : DexterityArmorClassModifier;
        ArmorClass = GetMonkEffectiveArmorClass(effectiveLevel) + monkDexterityAcModifier - EquipmentManager.GetTotalArmorClassBonus(this);

        if (!HasEquippedWeapon())
        {
            NumberOfAttacks = GetMonkOpenHandAttacks(effectiveLevel);
            Damage = GetMonkOpenHandDamage(effectiveLevel);
        }
    }

    private bool HasEquippedWeapon()
    {
        var mainHandWeapon = Equipment.TryGetValue(EquipmentSlot.MainHand, out var main)
                             && main != null
                             && main.Type == ItemType.Weapon;
        var offHandWeapon = Equipment.TryGetValue(EquipmentSlot.OffHand, out var off)
                            && off != null
                            && off.Type == ItemType.Weapon;
        return mainHandWeapon || offHandWeapon;
    }

    private bool IsWearingBodyArmor()
    {
        return Equipment.TryGetValue(EquipmentSlot.Body, out var body)
               && body != null
               && body.Type == ItemType.Armor;
    }

    private int GetArmorMoveLimit()
    {
        if (!Equipment.TryGetValue(EquipmentSlot.Body, out var body)
            || body == null
            || body.Type != ItemType.Armor)
        {
            return 12;
        }

        var name = body.Name ?? string.Empty;

        if (name.Contains("Full Plate", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Plate Mail", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Banded Mail", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Splint Mail", StringComparison.OrdinalIgnoreCase))
            return 6;

        if (name.Contains("Chain Mail", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Scale Mail", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Ring Mail", StringComparison.OrdinalIgnoreCase))
            return 9;

        return 12;
    }

    private static int GetMonkEffectiveArmorClass(int level)
    {
        return level switch
        {
            <= 1 => 10,
            2 => 9,
            3 => 8,
            4 => 7,
            5 => 7,
            6 => 6,
            7 => 5,
            8 => 4,
            9 => 3,
            10 => 3,
            11 => 2,
            12 => 1,
            13 => 0,
            14 => -1,
            15 => -1,
            16 => -2,
            _ => -3
        };
    }

    private static int GetClassRunSpeed(CharacterClass characterClass) => characterClass switch
    {
        CharacterClass.Cleric => 9,
        CharacterClass.Ranger => 9,
        CharacterClass.Fighter => 6,
        CharacterClass.Paladin => 6,
        _ => 12
    };

    private static int GetMonkMove(int level)
    {
        return level switch
        {
            <= 1 => 15,
            2 => 16,
            3 => 17,
            4 => 18,
            5 => 19,
            6 => 20,
            7 => 21,
            8 => 22,
            9 => 23,
            10 => 24,
            11 => 25,
            12 => 26,
            13 => 27,
            14 => 28,
            15 => 29,
            16 => 30,
            _ => 32
        };
    }

    private static float GetMonkOpenHandAttacks(int level)
    {
        return level switch
        {
            <= 3 => 1f,
            <= 5 => 1.25f,
            <= 8 => 1.5f,
            <= 10 => 2f,
            <= 13 => 2.5f,
            <= 15 => 3f,
            <= 17 => 4f,
            _ => 4f
        };
    }

    private static string GetMonkOpenHandDamage(int level)
    {
        return level switch
        {
            <= 1 => "1d3",
            2 => "1d4",
            3 or 4 => "1d6",
            5 => "1d6+1",
            6 => "1d7+1",
            7 => "1d8+1",
            8 or 9 => "1d11+1",
            10 => "1d11+2",
            11 => "1d11+3",
            12 => "1d13+3",
            13 => "1d13+4",
            14 => "1d15+5",
            15 => "1d19+5",
            16 => "1d24+6",
            _ => "1d25+7"
        };
    }
}
