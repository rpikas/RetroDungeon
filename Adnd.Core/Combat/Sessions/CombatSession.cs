using Adnd.Core.Characters;

namespace Adnd.Core.Combat.Sessions;

public sealed class CombatSession
{
    public CombatSession(List<Character> party, List<MonsterInstance> monsters)
    {
        Party = party;
        Monsters = monsters;
        foreach (var monster in monsters)
            monster.BeginEncounter();
    }

    public List<Character> Party { get; }
    public List<MonsterInstance> Monsters { get; }
    public int DungeonDay { get; set; } = 0;
    public int DungeonLevel { get; set; } = 1;
    public bool CannotRun { get; set; }
    public int RoundNumber { get; set; } = 1;
    public bool IsSpaciousArea { get; set; }
    public Dictionary<MonsterInstance, HashSet<Character>> RearAttackers { get; } = new();
    public Dictionary<string, SwallowedCharacter> SwallowedCharacters { get; } = new(StringComparer.OrdinalIgnoreCase);
    public List<string> SwallowingOutcomeMessages { get; } = new();
    public bool IsSwallowed(string characterName) => SwallowedCharacters.ContainsKey(characterName);
    public IEnumerable<Character> ExposedParty => AliveParty.Where(p => !IsSwallowed(p.Name));

    private CombatOutcome _outcome = CombatOutcome.InProgress;
    public CombatOutcome Outcome
    {
        get => _outcome;
        set
        {
            _outcome = value;
            if (value != CombatOutcome.InProgress)
            {
                NauseaExposedMonsterGroups.Clear();
                NauseatedPartyByMonsterGroup.Clear();
                foreach (var swallowed in SwallowedCharacters.Values)
                {
                    swallowed.Victim.RemoveStatus(CharacterStatus.Swallowed);
                    if (swallowed.Worm.IsAlive || swallowed.Worm.HasFled)
                    {
                        swallowed.Victim.CurrentHitPoints = 0;
                        swallowed.Victim.AddStatus(CharacterStatus.Dead | CharacterStatus.Lost);
                        SwallowingOutcomeMessages.Add($"{swallowed.Victim.Name} is left inside {swallowed.Worm.DisplayName} and is permanently lost; the body cannot be recovered or raised.");
                    }
                    else
                    {
                        SwallowingOutcomeMessages.Add($"{swallowed.Victim.Name} is recovered from {swallowed.Worm.DisplayName}.");
                    }
                }
                SwallowedCharacters.Clear();
                RearAttackers.Clear();
                ActiveHornOfValhallaSummons.Clear();
                HostileHornOfValhallaGroups.Clear();
            }
        }
    }

    // Temporary round-combat effects only (not persisted).
    public HashSet<string> BlessedPartyMembers { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> InvisiblyBuffedPartyMembers { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> ImprovedInvisibilityRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> BarkskinRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> BarkskinBonuses { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> StrengthBuffRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> StrengthBuffBonuses { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> PartySlowRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> PartySlowOriginalMove { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> HasteRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> HasteOriginalMove { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MirrorImageRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MirrorImageCounts { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterMirrorImageRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterMirrorImageCounts { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterBarkskinRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterBarkskinBonuses { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> AcidArrowPartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> VeryHotFireExposurePartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> VeryHotFireExposurePartyDamagePerRound { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, List<int>> ThunderboltsThrowRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> ThunderboltsRestRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> DrainBloodRemaining { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> DrainBloodDieSides { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, string> DrainBloodEffectNames { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> AsleepPartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    // Wizardry Montino: silenced party members cannot cast spells.
    public Dictionary<string, int> SilencedPartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);

    public void SetPartySilenced(string characterName, int rounds)
    {
        if (rounds <= 0)
            SilencedPartyRounds.Remove(characterName);
        else
            SilencedPartyRounds[characterName] = rounds;
    }

    public bool IsPartySilenced(string characterName) =>
        SilencedPartyRounds.TryGetValue(characterName, out var rounds) && rounds > 0;

    public void TickPartySilenced()
    {
        foreach (var name in SilencedPartyRounds.Keys.ToList())
            SetPartySilenced(name, SilencedPartyRounds[name] - 1);
    }
    public Dictionary<string, int> WebbedPartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> ConfusedPartyRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> NauseaExposedMonsterGroups { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, HashSet<string>> NauseatedPartyByMonsterGroup { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> FaerieFiredPartyMembers { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> MonsterLayOnHandsUsed { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> MonsterBodyHealUsed { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterColdRadiationLastRoundUsed { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, ConstrictionEffect> ActiveConstrictions { get; } = new(StringComparer.OrdinalIgnoreCase);
    public List<HornOfValhallaSummon> ActiveHornOfValhallaSummons { get; } = new();
    public Dictionary<string, int> HostileHornOfValhallaGroups { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<MonsterInstance> PyroHydraBreathUsed { get; } = new();
    public Dictionary<string, int> PiercerClimbRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MummyBurningOilSecondRoundDamage { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterWebTrappedRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, List<int>> MonsterWoundingRounds { get; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, int> MonsterWoundingUnhealableDamage { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> NoXpMonsterGroupIds { get; } = new(StringComparer.OrdinalIgnoreCase);
    // Wizardry: monsters are demoralized when the party's total level exceeds the combined morale
    // of all monster groups (monster level * number of healthy monsters in the group).
    public bool AreMonstersDemoralized()
    {
        var partyLevel = Party.Where(c => c.CurrentHitPoints > 0).Sum(c => c.Level);
        var monsterMorale = Monsters
            .Where(m => m.IsAlive && !m.HasFled)
            .Sum(m => Math.Max(1, m.InstanceHitDice));
        return partyLevel > monsterMorale;
    }

    // AD&D: base XP plus XP per hit point rolled. Wizardry: the fixed base XP only; HP never matters.
    public static int GetMonsterXp(MonsterInstance monster, int xpPerHitPoint)
    {
        if (monster.Template.Source == Adnd.Core.Config.Sources.Wizardry)
            return Math.Max(0, monster.Template.BaseXPValue);

        return Math.Max(0, monster.Template.BaseXPValue + xpPerHitPoint * monster.MaxHitPoints);
    }

    // Wizardry only: monsters removed by Dispell Undead give no XP.
    public HashSet<MonsterInstance> DispelledMonsters { get; } = new();

    // Wizardry: dispelled or fled monsters give no XP. AD&D: they still do.
    public bool MonsterGivesXp(MonsterInstance monster)
    {
        if (DispelledMonsters.Contains(monster))
            return false;

        return !(monster.HasFled && Party.Any(c => c.Ruleset == Adnd.Core.Config.Ruleset.Wizardry));
    }
    public HashSet<string> MaceOfDisruptionBacklashApplied { get; } = new(StringComparer.OrdinalIgnoreCase);
    public HashSet<string> CloakOfDisplacementFirstMissUsed { get; } = new(StringComparer.OrdinalIgnoreCase);
    public int Level1PriestSpellCastsUsed { get; set; }
    public Dictionary<string, int> ProducedFlameExpiresRound { get; } = new(StringComparer.OrdinalIgnoreCase);
    public bool PyrotechnicsCast { get; set; }
    public bool HasProducedFlame => ProducedFlameExpiresRound.Values.Any(r => r >= RoundNumber);
    public bool SurpriseResolved { get; set; }
    public bool PartySurprisedRound1 { get; set; }
    public bool MonstersSurprisedRound1 { get; set; }
    public string? SurpriseSummary { get; set; }
    public HashSet<string> EncounterSleepingMonstersRound1 { get; } = new(StringComparer.OrdinalIgnoreCase);
    public string? ActiveChantCasterName { get; private set; }
    public string? ActivePrayerCasterName { get; private set; }
    public int ActivePrayerRounds { get; private set; }

    public bool IsChantActive => !string.IsNullOrWhiteSpace(ActiveChantCasterName);
    public bool IsPrayerActive => ActivePrayerRounds > 0;

    public void StartChant(string casterName)
    {
        ActiveChantCasterName = string.IsNullOrWhiteSpace(casterName) ? null : casterName;
    }

    public int GetPartyThunderboltsRestRounds(string memberName)
    {
        return ThunderboltsRestRounds.TryGetValue(memberName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickPartyThunderboltsRest(string memberName)
    {
        if (!ThunderboltsRestRounds.TryGetValue(memberName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            ThunderboltsRestRounds.Remove(memberName);
            return 0;
        }

        ThunderboltsRestRounds[memberName] = rounds;
        return rounds;
    }

    public bool RegisterPartyThunderboltsThrow(string memberName, int roundNumber)
    {
        if (!ThunderboltsThrowRounds.TryGetValue(memberName, out var rounds))
        {
            rounds = new List<int>();
            ThunderboltsThrowRounds[memberName] = rounds;
        }

        var minRound = Math.Max(1, roundNumber - 19);
        rounds.RemoveAll(r => r < minRound);
        rounds.Add(roundNumber);

        if (rounds.Count < 5)
            return false;

        ThunderboltsRestRounds[memberName] = 10;
        rounds.Clear();
        return true;
    }

    public void BreakChant()
    {
        ActiveChantCasterName = null;
    }

    public void StartPrayer(string casterName, int rounds)
    {
        if (rounds <= 0)
        {
            EndPrayer();
            return;
        }

        ActivePrayerCasterName = string.IsNullOrWhiteSpace(casterName) ? null : casterName;
        ActivePrayerRounds = Math.Max(1, rounds);
    }

    public int TickPrayer()
    {
        if (ActivePrayerRounds <= 0)
            return 0;

        ActivePrayerRounds -= 1;
        if (ActivePrayerRounds <= 0)
        {
            EndPrayer();
            return 0;
        }

        return ActivePrayerRounds;
    }

    public void EndPrayer()
    {
        ActivePrayerRounds = 0;
        ActivePrayerCasterName = null;
    }

    public bool HasMonsterUsedLayOnHands(MonsterInstance monster)
    {
        return MonsterLayOnHandsUsed.Contains(MonsterKey(monster));
    }

    public void MarkMonsterLayOnHandsUsed(MonsterInstance monster)
    {
        MonsterLayOnHandsUsed.Add(MonsterKey(monster));
    }

    public bool HasMonsterUsedBodyHeal(MonsterInstance monster)
    {
        return MonsterBodyHealUsed.Contains(MonsterKey(monster));
    }

    public void MarkMonsterBodyHealUsed(MonsterInstance monster)
    {
        MonsterBodyHealUsed.Add(MonsterKey(monster));
    }

    public bool HasActiveConstriction(MonsterInstance monster, Character victim)
    {
        return ActiveConstrictions.ContainsKey(GetConstrictionKey(monster, victim));
    }

    public void StartConstriction(MonsterInstance monster, Character victim)
    {
        ActiveConstrictions[GetConstrictionKey(monster, victim)] = new ConstrictionEffect(victim, monster);
    }

    public IReadOnlyList<ConstrictionEffect> GetConstrictionsForVictim(string victimName)
    {
        return ActiveConstrictions
            .Where(kv => string.Equals(kv.Value.Victim.Name, victimName, StringComparison.OrdinalIgnoreCase))
            .Select(kv => kv.Value)
            .ToList();
    }

    public void RemoveConstriction(MonsterInstance monster, Character victim)
    {
        ActiveConstrictions.Remove(GetConstrictionKey(monster, victim));
    }

    private string GetConstrictionKey(MonsterInstance monster, Character victim)
    {
        return $"{MonsterKey(monster)}->{victim.Name}";
    }

    public bool CanMonsterUseColdRadiation(MonsterInstance monster, int currentRound)
    {
        var key = MonsterKey(monster);
        if (!MonsterColdRadiationLastRoundUsed.TryGetValue(key, out var lastRound))
            return true;

        return currentRound - lastRound >= 2;
    }

    public void MarkMonsterColdRadiationUsed(MonsterInstance monster, int currentRound)
    {
        MonsterColdRadiationLastRoundUsed[MonsterKey(monster)] = Math.Max(1, currentRound);
    }

    public int GetPiercerClimbRounds(MonsterInstance monster)
    {
        return PiercerClimbRounds.TryGetValue(MonsterKey(monster), out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public void SetPiercerClimbRounds(MonsterInstance monster, int rounds)
    {
        var key = MonsterKey(monster);
        if (rounds <= 0)
        {
            PiercerClimbRounds.Remove(key);
            return;
        }

        PiercerClimbRounds[key] = rounds;
    }

    public void AddMonsterWoundingWound(MonsterInstance monster, int rounds = 10)
    {
        if (monster == null || rounds <= 0)
            return;

        var key = MonsterKey(monster);
        if (!MonsterWoundingRounds.TryGetValue(key, out var woundRounds))
        {
            woundRounds = new List<int>();
            MonsterWoundingRounds[key] = woundRounds;
        }

        woundRounds.Add(Math.Max(1, rounds));
    }

    public int GetMonsterWoundingActiveCount(MonsterInstance monster)
    {
        if (monster == null)
            return 0;

        var key = MonsterKey(monster);
        if (!MonsterWoundingRounds.TryGetValue(key, out var woundRounds) || woundRounds.Count == 0)
            return 0;

        woundRounds.RemoveAll(r => r <= 0);
        if (woundRounds.Count == 0)
        {
            MonsterWoundingRounds.Remove(key);
            return 0;
        }

        return woundRounds.Count;
    }

    public int TickMonsterWounding(MonsterInstance monster)
    {
        if (monster == null)
            return 0;

        var key = MonsterKey(monster);
        if (!MonsterWoundingRounds.TryGetValue(key, out var woundRounds) || woundRounds.Count == 0)
            return 0;

        for (int i = 0; i < woundRounds.Count; i++)
            woundRounds[i] = Math.Max(0, woundRounds[i] - 1);

        woundRounds.RemoveAll(r => r <= 0);
        if (woundRounds.Count == 0)
        {
            MonsterWoundingRounds.Remove(key);
            return 0;
        }

        return woundRounds.Count;
    }

    public void AddMonsterWoundingUnhealableDamage(MonsterInstance monster, int damage)
    {
        if (monster == null || damage <= 0)
            return;

        var key = MonsterKey(monster);
        var current = MonsterWoundingUnhealableDamage.TryGetValue(key, out var existing) ? Math.Max(0, existing) : 0;
        MonsterWoundingUnhealableDamage[key] = Math.Max(0, current + damage);
    }

    public int GetMonsterWoundingUnhealableDamage(MonsterInstance monster)
    {
        if (monster == null)
            return 0;

        var key = MonsterKey(monster);
        return MonsterWoundingUnhealableDamage.TryGetValue(key, out var damage) ? Math.Max(0, damage) : 0;
    }

    public int TickPiercerClimbRounds(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        if (!PiercerClimbRounds.TryGetValue(key, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            PiercerClimbRounds.Remove(key);
            return 0;
        }

        PiercerClimbRounds[key] = rounds;
        return rounds;
    }

    public void SetMummyBurningOilSecondRoundDamage(MonsterInstance monster, int damage)
    {
        var key = MonsterKey(monster);
        if (damage <= 0)
        {
            MummyBurningOilSecondRoundDamage.Remove(key);
            return;
        }

        MummyBurningOilSecondRoundDamage[key] = Math.Max(1, damage);
    }

    public int ConsumeMummyBurningOilSecondRoundDamage(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        if (!MummyBurningOilSecondRoundDamage.TryGetValue(key, out var damage) || damage <= 0)
            return 0;

        MummyBurningOilSecondRoundDamage.Remove(key);
        return Math.Max(1, damage);
    }

    public void ResetMonsterWebTrappedRounds(MonsterInstance monster)
    {
        MonsterWebTrappedRounds.Remove(MonsterKey(monster));
    }

    public int IncrementMonsterWebTrappedRounds(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        var rounds = MonsterWebTrappedRounds.TryGetValue(key, out var existing) ? Math.Max(0, existing) : 0;
        rounds += 1;
        MonsterWebTrappedRounds[key] = rounds;
        return rounds;
    }

    private static string MonsterKey(MonsterInstance monster)
    {
        return $"{monster.GroupId}#{monster.Index}";
    }

    public bool IsBlessed(string characterName) => BlessedPartyMembers.Contains(characterName);

    public void SetPartyAsleep(string characterName, int rounds)
    {
        if (rounds <= 0)
        {
            AsleepPartyRounds.Remove(characterName);
            return;
        }

        AsleepPartyRounds[characterName] = rounds;
    }

    public void SetImprovedInvisibility(string characterName, int rounds)
    {
        if (rounds <= 0)
        {
            ImprovedInvisibilityRounds.Remove(characterName);
            return;
        }

        ImprovedInvisibilityRounds[characterName] = rounds;
    }

    public int GetImprovedInvisibilityRounds(string characterName)
    {
        return ImprovedInvisibilityRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickImprovedInvisibility(string characterName)
    {
        if (!ImprovedInvisibilityRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            ImprovedInvisibilityRounds.Remove(characterName);
            return 0;
        }

        ImprovedInvisibilityRounds[characterName] = rounds;
        return rounds;
    }

    /// <summary>Wizardry party-wide AC improvement (Matu, Bamatu) that lasts for this battle only.</summary>
    public int WizardryPartyArmorClassBonus { get; set; }

    /// <summary>The monsters break off after this many rounds; 0 for no limit.</summary>
    public int MaxRounds { get; set; }

    /// <summary>The monsters flee when all left are at or below this percentage of hit points; 0 for never.</summary>
    public int WithdrawAtHitPointPercent { get; set; }

    public EnemyWithdrawal Withdrawal { get; set; }

    /// <summary>Added to party to-hit rolls because of where the fight takes place.</summary>
    public int AreaToHitModifier { get; set; }

    /// <summary>Added to party armor class because of where the fight takes place; negative is better.</summary>
    public int AreaArmorClassModifier { get; set; }

    /// <summary>Malor cast in combat: the party leaves the battle for random coordinates, possibly some floors higher.</summary>
    public (int X, int Y, int LevelsUp)? WizardryMalorDestination { get; set; }

    /// <summary>Haman/Mahaman "augmented magic": Wizardry damage and healing spells hit 50% harder for the rest of the battle.</summary>
    public bool WizardryAugmentedMagic { get; set; }

    /// <summary>Wizardry single-character AC improvement (Mogref, Sopic) for this battle, by character name.</summary>
    public Dictionary<string, int> WizardryCasterArmorClassBonus { get; } = new(StringComparer.OrdinalIgnoreCase);

    public void SetBarkskin(string characterName, int bonus, int rounds)
    {
        if (rounds <= 0 || bonus <= 0)
        {
            BarkskinRounds.Remove(characterName);
            BarkskinBonuses.Remove(characterName);
            return;
        }

        BarkskinBonuses[characterName] = bonus;
        BarkskinRounds[characterName] = rounds;
    }

    public int GetBarkskinRounds(string characterName)
    {
        return BarkskinRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int GetBarkskinBonus(string characterName)
    {
        return BarkskinBonuses.TryGetValue(characterName, out var bonus) ? Math.Max(0, bonus) : 0;
    }

    public int TickBarkskin(string characterName)
    {
        if (!BarkskinRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            BarkskinRounds.Remove(characterName);
            return 0;
        }

        BarkskinRounds[characterName] = rounds;
        return rounds;
    }

    public void ClearBarkskin(string characterName)
    {
        BarkskinRounds.Remove(characterName);
        BarkskinBonuses.Remove(characterName);
    }

    public void SetStrengthBuff(string characterName, int bonus, int rounds)
    {
        if (rounds <= 0 || bonus <= 0)
        {
            StrengthBuffRounds.Remove(characterName);
            StrengthBuffBonuses.Remove(characterName);
            return;
        }

        StrengthBuffBonuses[characterName] = bonus;
        StrengthBuffRounds[characterName] = rounds;
    }

    public int GetStrengthBuffRounds(string characterName)
    {
        return StrengthBuffRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int GetStrengthBuffBonus(string characterName)
    {
        return StrengthBuffBonuses.TryGetValue(characterName, out var bonus) ? Math.Max(0, bonus) : 0;
    }

    public int TickStrengthBuff(string characterName)
    {
        if (!StrengthBuffRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            StrengthBuffRounds.Remove(characterName);
            return 0;
        }

        StrengthBuffRounds[characterName] = rounds;
        return rounds;
    }

    public bool IsHasted(string characterName) => HasteRounds.TryGetValue(characterName, out var rounds) && rounds > 0;

    public void SetHaste(string characterName, int rounds, int originalMove)
    {
        if (rounds <= 0)
        {
            HasteRounds.Remove(characterName);
            HasteOriginalMove.Remove(characterName);
            return;
        }

        if (!HasteOriginalMove.ContainsKey(characterName))
            HasteOriginalMove[characterName] = Math.Max(1, originalMove);

        HasteRounds[characterName] = rounds;
    }

    public int GetHasteRounds(string characterName)
    {
        return HasteRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int GetHasteOriginalMove(string characterName)
    {
        return HasteOriginalMove.TryGetValue(characterName, out var move) ? Math.Max(1, move) : 0;
    }

    public int TickHaste(string characterName)
    {
        if (!HasteRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            HasteRounds.Remove(characterName);
            return 0;
        }

        HasteRounds[characterName] = rounds;
        return rounds;
    }

    public void ClearHaste(string characterName)
    {
        HasteRounds.Remove(characterName);
        HasteOriginalMove.Remove(characterName);
    }

    public void ClearStrengthBuff(string characterName)
    {
        StrengthBuffRounds.Remove(characterName);
        StrengthBuffBonuses.Remove(characterName);
    }

    public bool IsPartySlowed(string characterName) => PartySlowRounds.TryGetValue(characterName, out var rounds) && rounds > 0;

    public void SetPartySlow(string characterName, int rounds, int originalMove)
    {
        if (rounds <= 0)
        {
            PartySlowRounds.Remove(characterName);
            PartySlowOriginalMove.Remove(characterName);
            return;
        }

        if (!PartySlowOriginalMove.ContainsKey(characterName))
            PartySlowOriginalMove[characterName] = Math.Max(1, originalMove);

        PartySlowRounds[characterName] = rounds;
    }

    public int GetPartySlowRounds(string characterName)
    {
        return PartySlowRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int GetPartySlowOriginalMove(string characterName)
    {
        return PartySlowOriginalMove.TryGetValue(characterName, out var move) ? Math.Max(1, move) : 0;
    }

    public int TickPartySlow(string characterName)
    {
        if (!PartySlowRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            PartySlowRounds.Remove(characterName);
            return 0;
        }

        PartySlowRounds[characterName] = rounds;
        return rounds;
    }

    public void ClearPartySlow(string characterName)
    {
        PartySlowRounds.Remove(characterName);
        PartySlowOriginalMove.Remove(characterName);
    }

    public bool HasPartyNauseaAgainstGroup(string characterName, string groupId) =>
        NauseatedPartyByMonsterGroup.TryGetValue(groupId, out var members) && members.Contains(characterName);

    public void SetMirrorImage(string characterName, int imageCount, int rounds)
    {
        if (imageCount <= 0 || rounds <= 0)
        {
            MirrorImageCounts.Remove(characterName);
            MirrorImageRounds.Remove(characterName);
            return;
        }

        MirrorImageCounts[characterName] = imageCount;
        MirrorImageRounds[characterName] = rounds;
    }

    public Dictionary<string, GreenSlimeAttachment> GreenSlimeAttachments { get; } = new(StringComparer.OrdinalIgnoreCase);

    // Cure Disease kills the slime stuck to the character.
    public bool TryCureGreenSlime(string characterName)
    {
        if (!GreenSlimeAttachments.TryGetValue(characterName, out var attachment))
            return false;

        attachment.Monster.CurrentHitPoints = 0;
        GreenSlimeAttachments.Remove(characterName);
        return true;
    }

    public string? TimeStopCaster { get; private set; }
    public int TimeStopRounds { get; set; }
    public int TimeStopCastRound { get; private set; }

    public void StartTimeStop(string casterName, int extraRounds)
    {
        TimeStopCaster = casterName;
        TimeStopRounds = Math.Max(0, extraRounds);
        TimeStopCastRound = RoundNumber;
    }

    public bool IsTimeStopExtraRound => TimeStopRounds > 0 && RoundNumber > TimeStopCastRound;

    public bool IsFrozenByTimeStop(Character c) =>
        IsTimeStopExtraRound && !string.Equals(c.Name, TimeStopCaster, StringComparison.OrdinalIgnoreCase);

    public void EndTimeStop()
    {
        TimeStopCaster = null;
        TimeStopRounds = 0;
    }

    public Dictionary<string, int> BlinkRounds { get; } = new(StringComparer.OrdinalIgnoreCase);

    public void SetBlink(string characterName, int rounds)
    {
        if (rounds <= 0)
            BlinkRounds.Remove(characterName);
        else
            BlinkRounds[characterName] = rounds;
    }

    public bool IsBlinking(string characterName) => BlinkRounds.TryGetValue(characterName, out var r) && r > 0;

    public int TickBlink(string characterName)
    {
        if (!BlinkRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            BlinkRounds.Remove(characterName);
            return 0;
        }

        BlinkRounds[characterName] = rounds;
        return rounds;
    }

    public int GetMirrorImageCount(string characterName)
    {
        return MirrorImageCounts.TryGetValue(characterName, out var count) ? Math.Max(0, count) : 0;
    }

    public int GetMirrorImageRounds(string characterName)
    {
        return MirrorImageRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickMirrorImage(string characterName)
    {
        if (!MirrorImageRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            MirrorImageRounds.Remove(characterName);
            MirrorImageCounts.Remove(characterName);
            return 0;
        }

        MirrorImageRounds[characterName] = rounds;
        return rounds;
    }

    public int RemoveOneMirrorImage(string characterName)
    {
        if (!MirrorImageCounts.TryGetValue(characterName, out var count) || count <= 0)
            return 0;

        count -= 1;
        if (count <= 0)
        {
            MirrorImageCounts.Remove(characterName);
            MirrorImageRounds.Remove(characterName);
            return 0;
        }

        MirrorImageCounts[characterName] = count;
        return count;
    }

    public void SetMonsterMirrorImage(MonsterInstance monster, int imageCount, int rounds)
    {
        var key = MonsterKey(monster);
        if (imageCount <= 0 || rounds <= 0)
        {
            MonsterMirrorImageCounts.Remove(key);
            MonsterMirrorImageRounds.Remove(key);
            return;
        }

        MonsterMirrorImageCounts[key] = imageCount;
        MonsterMirrorImageRounds[key] = rounds;
    }

    public int GetMonsterMirrorImageCount(MonsterInstance monster)
    {
        return MonsterMirrorImageCounts.TryGetValue(MonsterKey(monster), out var count) ? Math.Max(0, count) : 0;
    }

    public int TickMonsterMirrorImage(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        if (!MonsterMirrorImageRounds.TryGetValue(key, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            MonsterMirrorImageRounds.Remove(key);
            MonsterMirrorImageCounts.Remove(key);
            return 0;
        }

        MonsterMirrorImageRounds[key] = rounds;
        return rounds;
    }

    public int RemoveOneMonsterMirrorImage(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        if (!MonsterMirrorImageCounts.TryGetValue(key, out var count) || count <= 0)
            return 0;

        count -= 1;
        if (count <= 0)
        {
            MonsterMirrorImageCounts.Remove(key);
            MonsterMirrorImageRounds.Remove(key);
            return 0;
        }

        MonsterMirrorImageCounts[key] = count;
        return count;
    }

    public void SetMonsterBarkskin(MonsterInstance monster, int bonus, int rounds)
    {
        var key = MonsterKey(monster);
        if (bonus <= 0 || rounds <= 0)
        {
            MonsterBarkskinBonuses.Remove(key);
            MonsterBarkskinRounds.Remove(key);
            return;
        }

        MonsterBarkskinBonuses[key] = bonus;
        MonsterBarkskinRounds[key] = rounds;
    }

    public int GetMonsterBarkskinBonus(MonsterInstance monster)
    {
        return MonsterBarkskinBonuses.TryGetValue(MonsterKey(monster), out var bonus) ? Math.Max(0, bonus) : 0;
    }

    public int GetMonsterBarkskinRounds(MonsterInstance monster)
    {
        return MonsterBarkskinRounds.TryGetValue(MonsterKey(monster), out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickMonsterBarkskin(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        if (!MonsterBarkskinRounds.TryGetValue(key, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            MonsterBarkskinRounds.Remove(key);
            return 0;
        }

        MonsterBarkskinRounds[key] = rounds;
        return rounds;
    }

    public void ClearMonsterBarkskin(MonsterInstance monster)
    {
        var key = MonsterKey(monster);
        MonsterBarkskinBonuses.Remove(key);
        MonsterBarkskinRounds.Remove(key);
    }

    public void SetPartyAcidArrow(string characterName, int rounds)
    {
        if (rounds <= 0)
        {
            AcidArrowPartyRounds.Remove(characterName);
            return;
        }

        AcidArrowPartyRounds[characterName] = rounds;
    }

    public void SetPartyVeryHotFireExposure(string characterName, int rounds, int damagePerRound = 10)
    {
        if (rounds <= 0)
        {
            VeryHotFireExposurePartyRounds.Remove(characterName);
            VeryHotFireExposurePartyDamagePerRound.Remove(characterName);
            return;
        }

        VeryHotFireExposurePartyRounds[characterName] = rounds;
        VeryHotFireExposurePartyDamagePerRound[characterName] = Math.Max(1, damagePerRound);
    }

    public int GetPartyVeryHotFireExposureRounds(string characterName)
    {
        return VeryHotFireExposurePartyRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int GetPartyVeryHotFireExposureDamagePerRound(string characterName)
    {
        return VeryHotFireExposurePartyDamagePerRound.TryGetValue(characterName, out var damage) ? Math.Max(1, damage) : 10;
    }

    public int TickPartyVeryHotFireExposure(string characterName)
    {
        if (!VeryHotFireExposurePartyRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            VeryHotFireExposurePartyRounds.Remove(characterName);
            VeryHotFireExposurePartyDamagePerRound.Remove(characterName);
            return 0;
        }

        VeryHotFireExposurePartyRounds[characterName] = rounds;
        return rounds;
    }

    public int TickPartyAcidArrow(string characterName)
    {
        if (!AcidArrowPartyRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            AcidArrowPartyRounds.Remove(characterName);
            return 0;
        }

        AcidArrowPartyRounds[characterName] = rounds;
        return rounds;
    }

    public void SetPartyDrainBlood(string characterName, int totalToDrain)
    {
        SetPartyDrainBlood(characterName, totalToDrain, 4, "Drain Blood");
    }

    public void SetPartyDrainBlood(string characterName, int totalToDrain, int dieSides, string effectName)
    {
        if (totalToDrain <= 0)
        {
            DrainBloodRemaining.Remove(characterName);
            DrainBloodDieSides.Remove(characterName);
            DrainBloodEffectNames.Remove(characterName);
            return;
        }

        DrainBloodRemaining[characterName] = totalToDrain;
        DrainBloodDieSides[characterName] = Math.Max(1, dieSides);
        DrainBloodEffectNames[characterName] = string.IsNullOrWhiteSpace(effectName) ? "Drain Blood" : effectName.Trim();
    }

    public int GetPartyDrainBloodRemaining(string characterName)
    {
        return DrainBloodRemaining.TryGetValue(characterName, out var remaining) ? Math.Max(0, remaining) : 0;
    }

    public int GetPartyDrainBloodDieSides(string characterName)
    {
        return DrainBloodDieSides.TryGetValue(characterName, out var dieSides) ? Math.Max(1, dieSides) : 4;
    }

    public string GetPartyDrainBloodEffectName(string characterName)
    {
        return DrainBloodEffectNames.TryGetValue(characterName, out var effectName) && !string.IsNullOrWhiteSpace(effectName)
            ? effectName
            : "Drain Blood";
    }

    public int ConsumePartyDrainBlood(string characterName, int attemptedDrain)
    {
        if (!DrainBloodRemaining.TryGetValue(characterName, out var remaining) || remaining <= 0)
            return 0;

        var actual = Math.Max(0, Math.Min(remaining, attemptedDrain));
        remaining -= actual;

        if (remaining <= 0)
        {
            DrainBloodRemaining.Remove(characterName);
            DrainBloodDieSides.Remove(characterName);
            DrainBloodEffectNames.Remove(characterName);
        }
        else
            DrainBloodRemaining[characterName] = remaining;

        return actual;
    }

    public int GetPartyAsleepRounds(string characterName)
    {
        return AsleepPartyRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public void SetPartyWebbed(string characterName, int rounds)
    {
        if (rounds <= 0)
        {
            WebbedPartyRounds.Remove(characterName);
            return;
        }

        WebbedPartyRounds[characterName] = rounds;
    }

    public int GetPartyWebbedRounds(string characterName)
    {
        return WebbedPartyRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickPartyWebbed(string characterName)
    {
        if (!WebbedPartyRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            WebbedPartyRounds.Remove(characterName);
            return 0;
        }

        WebbedPartyRounds[characterName] = rounds;
        return rounds;
    }

    public void SetPartyConfused(string characterName, int rounds)
    {
        if (rounds <= 0)
        {
            ConfusedPartyRounds.Remove(characterName);
            return;
        }

        ConfusedPartyRounds[characterName] = rounds;
    }

    public int GetPartyConfusedRounds(string characterName)
    {
        return ConfusedPartyRounds.TryGetValue(characterName, out var rounds) ? Math.Max(0, rounds) : 0;
    }

    public int TickPartyConfused(string characterName)
    {
        if (!ConfusedPartyRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            ConfusedPartyRounds.Remove(characterName);
            return 0;
        }

        ConfusedPartyRounds[characterName] = rounds;
        return rounds;
    }

    public int TickPartyAsleep(string characterName)
    {
        if (!AsleepPartyRounds.TryGetValue(characterName, out var rounds) || rounds <= 0)
            return 0;

        rounds -= 1;
        if (rounds <= 0)
        {
            AsleepPartyRounds.Remove(characterName);
            return 0;
        }

        AsleepPartyRounds[characterName] = rounds;
        return rounds;
    }

    public IEnumerable<Character> AliveParty => Party.Where(p => p.CurrentHitPoints > 0 && !p.HasStatus(CharacterStatus.Dead));

    /// <summary>True when no one can act any more: everyone is dead, or every survivor is permanently (Wizardry) paralyzed.</summary>
    public bool IsPartyDefeated
    {
        get
        {
            var alive = AliveParty.ToList();
            return alive.Count == 0
                || alive.All(p => p.Ruleset == Adnd.Core.Config.Ruleset.Wizardry && p.HasStatus(CharacterStatus.Paralyzed));
        }
    }
    public IEnumerable<MonsterInstance> AliveMonsters => Monsters.Where(m => m.IsAlive);

    // Helper methods for group-based monster tracking
    public IEnumerable<string> GetDistinctGroupIds() => Monsters.Select(m => m.GroupId).Distinct();

    public IEnumerable<MonsterInstance> GetMonstersByGroup(string groupId) => Monsters.Where(m => m.GroupId == groupId);

    public IEnumerable<MonsterInstance> GetAliveMonstersByGroup(string groupId) => AliveMonsters.Where(m => m.GroupId == groupId);

    public int GetAliveCountByGroup(string groupId) => GetAliveMonstersByGroup(groupId).Count();

    /// <summary>
    /// Where the next spread attack should land. Lives on the session so a whole party asking to spread
    /// their blows takes one monster each in turn, rather than each attacker separately picking "the next
    /// one" and all landing on the same unlucky monster.
    /// </summary>
    public int SpreadCursor { get; set; }

    /// <summary>The monster matching "group#index", alive or not, or null if nothing answers to it.</summary>
    public MonsterInstance? FindMonster(string? key)
    {
        if (string.IsNullOrEmpty(key)) return null;

        var cut = key.LastIndexOf('#');
        if (cut <= 0 || cut == key.Length - 1) return null;

        var groupId = key.Substring(0, cut);
        if (!int.TryParse(key.Substring(cut + 1), out var index)) return null;

        return Monsters.FirstOrDefault(m => m.Index == index && m.GroupId == groupId);
    }
}
