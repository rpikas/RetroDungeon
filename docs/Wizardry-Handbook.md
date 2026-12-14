# Wizardry Player's Handbook

Rules for characters when **Rules = Wizardry** in Settings. AD&D characters and rules are not affected.
Each rule names the code that implements it and the test that guards it. When a Wizardry rule is added or changed,
update this file and its test in the same change.

Code: `Adnd.Core\Wizardry\WizardryRules.cs`, `Adnd.Core\Wizardry\WizardryCharacterFactory.cs`.
Tests: `Adnd.Tests\WizardryRulesTests.cs`.

Source of the numbers: https://datadrivengamer.blogspot.com/2019/08/the-not-so-basic-mechanics-of-wizardry.html

## 1. Ruleset and party

- Settings has a `Rules` option: `ADND` (default) or `Wizardry`.
- Every character belongs to one ruleset. Characters saved before this option existed are ADND.
- Changing `Rules` removes party members of the other ruleset from the party. They stay in the roster.
- The Training Grounds and the Party menu only list characters of the active ruleset.
- In Wizardry, "Halfling" is shown as **Hobbit**.
- Party alignment: Good and Evil characters cannot be in the same party; Neutral characters can party with any alignment (`WizardryRules.CanJoinParty`). The Party menu refuses the character, and the tavern does not offer or auto-pick conflicting ones.
- There is no multiclassing or dual-classing. Instead the Training Grounds offers **U) Change class** (`WizardryClassChange`): level returns to 1 and XP to 0, HP and known spells are kept, stats drop to the racial base and no bonus points are rolled or distributed (the classes offered are evaluated on the character's current stats, before they are reset, plus alignment; if none qualify, the change is refused), items the new class cannot use are unequipped, and the character ages (52 * random 0..2) + 252 weeks.

## 2. Creating a character

Order: race, alignment, bonus points (with the live class list), class, name.

### Races: base stats

| Stat     | Human | Elf | Dwarf | Gnome | Hobbit |
|----------|------:|----:|------:|------:|-------:|
| Strength |     8 |   7 |    10 |     7 |      5 |
| I.Q.     |     8 |  10 |     7 |     7 |      7 |
| Piety    |     5 |  10 |    10 |    10 |      7 |
| Vitality |     8 |   6 |    10 |     8 |      6 |
| Agility  |     8 |   9 |     5 |    10 |     10 |
| Luck     |     9 |   6 |     6 |     7 |     12 |

### Bonus points

- Bonus points to assign: **95%** 5-9 points, **4.75%** 15-19 points, **0.25%** 25-29 points (`WizardryRules.RollBonusPoints`).
- No stat can exceed **18**, and no stat can go below the race base.
- All points must be spent before finishing (unless every stat is at 18).
- Screen: ↵ moves the pointer (wraps from Luck to Strength), ↑ adds a point, ↓ removes one, Esc finishes.
  The classes you can pick are shown live and update as points change.

### Class requirements

`--` means no minimum. **Lord and Ninja are not offered when creating a character**; they can only be chosen through Training Grounds **U) Change class** (`WizardryRules.EligibleClasses`, `classChange` flag).

| Class   | STR | IQ | PIE | VIT | AGI | LUC | Alignment       |
|---------|----:|---:|----:|----:|----:|----:|-----------------|
| Priest  |  -- | -- |  11 |  -- |  -- |  -- | Good or Evil    |
| Fighter |  11 | -- |  -- |  -- |  -- |  -- | Any             |
| Lord    |  15 | 12 |  12 |  15 |  14 |  15 | Good only       |
| Mage    |  -- | 11 |  -- |  -- |  -- |  -- | Any             |
| Ninja   |  17 | 17 |  17 |  17 |  17 |  17 | Evil only       |
| Samurai |  15 | 11 |  10 |  14 |  10 |  -- | Good or Neutral |
| Thief   |  -- | -- |  -- |  -- |  11 |  -- | Neutral or Evil |
| Bishop  |  -- | 12 |  12 |  -- |  -- |  -- | Good or Evil    |

### Starting values (level 1)

- **HP and max HP: always 8**, whatever the class. The class hit dice work from level 2.
- Gold: **1d100 + 89**.
- Age: 14 to 17 years.
- AC 10. Damage 2d2 (Ninja 2d4).
- Stats are stored in the ability fields: Strength, I.Q. = Intelligence, Piety = Wisdom, Vitality = Constitution,
  Agility = Dexterity, Luck = Charisma.
- The character also keeps the nearest AD&D class (for example Priest = Cleric) so shared systems keep working.

## 3. Experience

XP needed to go from level N to the next level. Level 13 and beyond needs the same amount for every level.
`TotalXpForLevel` is the sum of the earlier steps.

| Class   |     1 |     2 |     3 |     4 |      5 |      6 |      7 |
|---------|------:|------:|------:|------:|-------:|-------:|-------:|
| Priest  | 1,050 | 1,810 | 3,120 | 5,379 |  9,274 | 15,989 | 27,567 |
| Fighter | 1,000 | 1,724 | 2,972 | 5,124 |  8,834 | 15,231 | 26,260 |
| Lord    | 1,300 | 2,280 | 4,000 | 7,017 | 12,310 | 21,596 | 37,887 |
| Mage    | 1,100 | 1,896 | 3,268 | 5,634 |  9,713 | 16,746 | 28,872 |
| Ninja   | 1,450 | 2,543 | 4,461 | 7,826 | 13,729 | 24,085 | 42,254 |
| Samurai | 1,200 | 2,105 | 3,677 | 6,477 | 11,363 | 19,935 | 34,973 |
| Thief   |   900 | 1,551 | 2,674 | 4,610 |  7,948 | 13,703 | 23,625 |
| Bishop  | 1,200 | 2,105 | 3,677 | 6,477 | 11,363 | 19,935 | 34,973 |

| Class   |      8 |       9 |      10 |      11 |      12 | 13 and beyond (per level) |
|---------|-------:|--------:|--------:|--------:|--------:|--------------------------:|
| Priest  | 47,529 |  81,946 | 141,286 | 243,596 | 419,993 |                   304,132 |
| Fighter | 45,275 |  78,060 | 134,586 | 232,044 | 400,075 |                   289,709 |
| Lord    | 66,468 | 116,610 | 204,578 | 358,908 | 629,663 |                   475,008 |
| Mage    | 49,779 |  85,825 | 147,974 | 255,127 | 439,874 |                   318,529 |
| Ninja   | 74,129 | 130,050 | 228,157 | 400,275 | 702,236 |                   529,756 |
| Samurai | 61,356 | 107,642 | 188,845 | 331,307 | 581,240 |                   428,479 |
| Thief   | 40,732 |  70,227 | 121,081 | 208,760 | 359,931 |                   260,639 |
| Bishop  | 61,356 | 107,642 | 188,845 | 331,307 | 581,240 |                   428,479 |

**Gaining levels:** killing monsters only adds experience. A Wizardry character gains the earned level(s) (HP, spell slots) only when resting at the Adventures Inn. AD&D characters still level straight after combat. When several levels are pending, the inn gains one level, and while more are pending the level screen shows "↵ TO GAIN ANOTHER LEVEL" (or L to leave the inn), switching back to "↵ TO LEAVE" on the last one, and these lines can be clicked as well as typed; leaving keeps the remaining experience for the next rest.

**Level tables:** Wizardry characters always level with the table above (`ExperienceTable` defers to `WizardryRules`), with no AD&D racial level limits and no AD&D XP table, so a Fighter keeps advancing past level 7 up to level 13 and beyond.

**Inn rooms** (`WizardryRules.InnRooms`, per week): Stables 0 HP / free, Barracks 1 HP / 10 gp, Double Occupancy 3 HP / 50 gp, Private Room 7 HP / 200 gp, Royal Suite 10 HP / 500 gp. The Stables heal nothing and cost nothing. AD&D keeps its own rooms.

**Attributes on level-up** (`WizardryAttributeChanges`, `WizardryPeekAge` in game-rules.json, default 25): for each level gained and each of Strength, I.Q., Piety, Vitality, Agility and Luck there is a 75% chance it changes. Roll 0 to (2 x WizardryPeekAge) - 1. If age is higher than the roll the attribute loses 1 (at 18 there is only a 1 in 6 chance of losing 1); if age is lower and the attribute is under 18 it gains 1. A Vitality below 3 kills the character. The inn shows "YOU GAINED/LOST ..." for each change.

**Luck and saving throws** (`WizardryRules.SaveLuckBonus`, applied in `CharacterSavingThrowService.GetSaveTarget`): Luck modifies every saving throw of a Wizardry character (death, petrification, wand, breath and spell), not only saves vs spells. The bonus lowers the number the d20 must reach: Luck 3-4 gives -1 (worse, the number goes up by 1), Luck 5-14 gives 0, Luck 15-16 gives +1, Luck 17 gives +2 and Luck 18 gives +3 (the save target never drops below 1). Each save in combat writes a log line such as "Luck 17 gives +2 to the save, so the target changes from 12 to 10", plus the usual roll against the target.

**Learning spells on level-up:** for each level gained, every unknown spell of a circle the character has slots for is learned with chance IQ/30 (Piety/30 for priest spells). The first spell of each circle is always learned.

**Monster size:** every monster from the Wizardry source is size Medium (set in `MonsterImporter`), so weapons use their normal damage (Long Sword 1d8), never the "vs Large" damage (1d12).

**Paralyze attack:** a Wizardry monster's Paralyze special attack only applies to the character it actually hits (never on a miss). The paralysis does not expire, not even in town, and lasts until cured with Dialko or Madi (or by the temple).

**Temple fees** (`WizardryRules.TempleCost`, used by `Temple`): cure paralysis 100 gp x level, cure stoned 200 gp x level, raise dead 250 gp x level, raise from ashes 500 gp x level. **Temple raise** (`WizardryRules.TempleRaiseChancePercent`, `Temple.ResolveWizardryRaise`): like the original Temple of Radiant Cant, the fee is paid first, then 0-99 is rolled. Dead succeed on a roll of 50 + 3 x Vitality (Constitution) or less and return with 1 HP, otherwise they turn to Ashes. Ashes succeed on 40 + 3 x Vitality or less and return with full HP, otherwise they are Lost. There is no Constitution loss. Chance and roll appear only in the rule log. **Temple aging:** every Wizardry temple treatment (cure or raise, successful or not) ages the character by RANDOM MOD 52 + 1 weeks (`WizardryRules.TempleAgingWeeks`, `Temple.ApplyWizardryTempleAging`); the roll is shown only in the rule log. There is no attribute loss. The Wizardry temple only treats Paralyzed, Stoned, Dead and Ashes (like the original Temple of Radiant Cant): poison, disease and feeblemind are neither listed, charged nor cured there (`Temple.NeedsHealing`, `Temple.CostToHeal`). The Wizardry temple never heals hit points (`WizardryRules.TempleHealsHitPoints`): there is no HP fee or healing, and the menu only offers curing status ailments; resting at the Adventures Inn restores HP. The Wizardry temple's party list only shows members who need a cure or a raise (numbered by that list), and says "Nobody needs healing." when there are none. Poison needs no temple visit: it is cured automatically whenever the party is back in town (`MainMenu.CureWizardryPoisonInTown`). Monster poison never kills a Wizardry character outright (spit, snake venom, deadly poison, poisonous bite, hair asps, poison attacks): a failed save only sets the Poisoned status, so the victim loses HP over time exactly as after a poison needle trap.

## 4. Hit points after level 1

Max HP is re-rolled at each level up (`WizardryRules.RollLevelUpMaxHitPoints`): the whole total is rolled again for the new level; if it is higher than the current max HP that becomes the new max, otherwise the character gains only +1 HP. AD&D keeps adding one die per level.

- Hit die: Fighter and Lord d10; Priest and Samurai d8; Thief, Bishop and Ninja d6; Mage d4.
- Number of dice: the character's level. A Samurai rolls one extra.
- Vitality modifier per die: 3 = -2, 4-5 = -1, 6-15 = 0, 16 = +1, 17 = +2, 18 = +3.

## 5. Spells

Spells are tagged Wizardry and kept apart from AD&D spells. Characters and monsters only use spells of their own ruleset: Wizardry characters and monsters with source Wizardry use these spells, AD&D ones use the AD&D spells.

- Mage spells (22) are cast by Mage-school characters (Mage, Bishop); Priest spells (29) by Priest-school characters (and the Bishop, see below). Circles 1-7.
- Bishop: casts as a Mage of half his level (at least level 1) and as a Priest of a third of his level (no priest spells below level 3). Circles and slots per day come from the normal Mage and Priest tables at those effective levels, up to circle 7. Examples: level 1 = Mage circle 1 only; level 6 = Mage level 3 (circles 1-2) and Priest level 2 (circle 1).
- Samurai: casts Mage spells only, from level 4. Highest circle = level / 4 (L4 circle 1, L8 circle 2, L12 circle 3, L16 circle 4, L20 circle 5, L24 circle 6, L28 circle 7). Slots per day are those of the Mage who first reaches that circle (circle N = Mage level 2N-1).
- Lord: casts Priest spells only, on the same schedule as the Samurai (circle = level / 4, up to 7). Slots per day are those of the Priest who first reaches that circle (circle N = Priest level 2N-1). Lords do not use the AD&D Paladin spell table.
- Spell slots per day still come from the AD&D memorize-and-slots system for now (Mage = Magic-User slots, Priest = Cleric slots).
- Starting spells: Mage and Bishop know Halito and Katino; Priest knows Dios and Badios.
- Di (raise dead): succeeds when a 0-99 roll is at most 4 x Vitality (shown as Constitution; chance capped at 100%). Success gives status OK, 1 HP and -1 Vitality; a Vitality of 3 means the character is Lost instead ("EXCELSIOR"). Failure turns Dead into Ashes ("OOPPS!"). Di on an Ashes character says "KADORTO" NEEDED and a living character says NOT DEAD (`WizardryRules.DiRaiseChancePercent`, `WizardrySpellHandler.ResolveDi`). Kadorto is unchanged.
- The first spell of each circle is always learned once the character has slots for that circle.
- Enemy targeting (ENATTACK): a monster's melee hits a random living party member whose position is taken mod 3, so only the front three can be hit (rear characters are reached only by spells and breath). A monster melees only if it is among the first (5 - group number) living monsters of its group (group 1 = four, group 4 = one); otherwise a 0-99 roll of at least 60 - 10 x group number lets it attack, and if the roll fails it does nothing that turn and the log says so (`WizardryRules.EnemyMeleeVictimIndex`, `MonsterInMeleeRange`, `MonsterMeleeRollAllows`). Reinforcements join their caller's group.
- Strong weapon (CANATTCK): before a monster acts, its victim is chosen; if the victim has an equipped item that is strong against the monster's class, the monster acts (spell, breath, help or melee) only on a 0-99 roll below 50, otherwise it loses its turn. The log shows the item, the roll and the target. Items: Dragon Slayer (dragons), Were Slayer (were-creatures), Mage Masher (mages), Mace of Poison (insects) and Garb of Lords (were, undead, demons). The monster class is derived from type, spells and name (`WizardryRules.StrongItemAgainst`, `MonsterMayActAgainstStrongItem`). The chosen victim is also the melee target.
- Safe attacker (WEPVSTY3[6]): if the chosen victim wears an item with the "protection vs mythical" trait (Garb of Lords), a monster's spell, breath or call for help fails and the monster does nothing that turn; its melee is not affected when it picks melee (`WizardryRules.ProtectsAgainstMonsterSpecials`).
- Enemy status recovery (HEAL): at the start of its turn, an Asleep, Paralyzed or Afraid monster returns to normal if a 0-99 roll is <= 20 (Asleep), 7 (Paralyzed) or 10 (Afraid) x its level, capped at 50%. Chance and roll are logged only (`WizardryRules.MonsterStatusRecoveryChance`).
- Party status recovery (HEAL): at the start of its turn a sleeping Wizardry character wakes if a 0-99 roll is <= 10 x level (capped at 50%). Afraid characters would use 5 x level, but the party has no Afraid status yet. Chance and roll are logged only (`WizardryRules.PartyStatusRecoveryChance`).
- Monster regeneration (HEALPTS): a monster with a "Regeneration N HP/Round" special defense regains N hit points every round at the start of its turn (never above its maximum, and not while Sword of Wounding bleeds). The twelve regenerating Wizardry monsters are Greater Demon +1, Maelific +3, Murphy's Ghost +1, Ogre Lord +1, Raver Lord +2, Spirit +1, Troll +3, Vampire +1, Vampire Lord +4, W*E*R*D*N*A +5, Were Bear +1 and Weretiger +1 (Adnd.Data\Monsters\Wizardry.json).
- Monster Breath (BREATHES): a monster with a "Breath Attack (X)" ability breathes with a 60% chance per turn (`WizardryRules.MonsterBreathes`; previously 33%). Damage is half its current HP to the whole party, save vs Breath for half.
- Monster Help (YELLHELP): a group with the Help ability and fewer than 5 monsters alive has a 75% chance per round (rolled once per group) to call 1d4 more of its own kind, who join the same group (`WizardryRules.MonsterMayCallHelp`, `MonsterCallsHelp`). This replaces the old 25%-once-per-combat rule.
- Monster spellcasting (as in the original): a group with "Level N Mage spells" has a 75% chance per turn to cast a mage spell; if it does not (or has none), a group with "Level N Priest spells" has a 75% chance to cast a priest spell. The spell level drops by one while above 1 and a 0-99 roll is above 70; a 2/3 chance then picks the stronger variant. Mage: L1 Katino/Halito, L2 Halito (Dilto has no effect on a party, so Halito stands in), L3 Molito/Mahalito, L4 Dalto/Lahalito, L5 Lahalito/Madalto, L6 Madalto, L7 Tiltowait. Priest: L1 Badios, L2 Montino, L3 Badios/Badial, L4 Badial, L5 Badialma/Badi, L6 Lorto/Mabadi, L7 Mabadi. After a cast the group loses one spell level of that school with chance 1/(monsters alive in the group + 2) for the rest of the battle (`WizardryRules.MonsterMageSpell`, `MonsterPriestSpell`, `LowerMonsterSpellLevel`, `MonsterLosesSpellSlot`). Monsters no longer heal each other.
- Implemented effects: damage (single target, group, all enemies; a successful save halves it; sleeping or paralyzed targets take double), healing (Dios, Dial, Dialma, Madi), sleep (Katino), paralyze (Manifo), silence (Montino), fear (Morlis, Mamorlis), Makanito (kills enemies below 35 HP), Badi and Lakanito (instant kill), Zilwan (kills one undead), Mabadi (reduces to 1d8 HP).
- Badi (Priest 5) kills one monster: undead are unaffected; otherwise the monster resists with a chance of 10 x its level % (see the status-spell saving throw below); magic resistance can still negate the spell.
- Monsters cast damage, sleep, silence, Badi and Lakanito (status-spell saving throw below) and Mabadi (d20 save avoids the HP reduction).
- Malor in combat (original SMALOR): the battle ends and the party lands at random coordinates (0-19, 0-19). A 30% roll (repeating) and then a 10% roll (repeating) each lift the party one floor; above floor 1 it ends up in town. The original could bury the party in rock; here a closed destination is rerolled to open ground. Chosen-coordinate Malor still works outside combat (`WizardryRules.CombatMalorDestination`).
- Status-spell saving throw (original ISISNOT): sleep, hold, silence and the kill spells are resisted when a 0-99 roll is below the resist chance. Hold: party 50 + 10 x level, monster 50 + 5 x level. Silence: party 100 - 5 x luck skill (as in the original), monster 10 x level. Sleep: 20 x level. Badi: 10 x level. Lakanito: 6 x monster level. The chance and roll are written only to the rule log; the combat dialog only says that the target resists or is affected. The luck skill is derived from the spell save target (21 - target). Monster HEAL and party sleep recovery follow the same rule: numbers in the log only (`WizardryRules.StatusSpellResisted`, `HoldResistChance`, `SilenceResistChance`, `SleepResistChance`, `SlainResistChance`).
- Other spells (armor class buffs, light, detection, resurrection, teleport, divine intervention, cures) can be learned but report "not implemented" when cast.

Agility never changes Armor Class in Wizardry (in AD&D, Dexterity does).

Dispell Undead: a Priest dispells at his level; a Lord can dispell only above level 8 and a Bishop from level 4 (when priest spellcasting starts), both as a Priest three levels lower (`WizardryIdentification.LordDispellLevel`, `BishopDispellLevel`). A successful dispell makes the undead vanish (counts as defeated, but a dispelled monster gives no XP; in AD&D dispelled/disintegrated undead still give XP); a failure leaves it completely unaffected. There is no "turned for N rounds" state (that is AD&D only).

Fled monsters: a monster that runs away (Run ability, panic, banished) gives no XP in Wizardry; in AD&D players still get its XP (`CombatSession.MonsterGivesXp`).

Montino: when an encountered priest casts Montino, each party member must save vs spell or be silenced for 2-5 rounds and cannot cast spells (`CombatSession.SilencedPartyRounds`, applied in `CombatResolver.ApplyWizardrySpellToCharacter`; the silence ticks down at the end of each round).

Bishop spell points: a Bishop's mage and priest spell points always follow the effective caster levels (mage = half level, priest = a third), also after equipping or inspecting rings (`Character.RefreshRingWizardryEffects` no longer uses the full level for a Bishop). A level 5 Bishop therefore has mage circle 1 only, not circle 3.

Monster XP: a Wizardry monster is worth its fixed XP value from the monster list (chapter 13); its hit points never change it. In AD&D the XP is base value plus XP per hit point (`CombatSession.GetMonsterXp`).

Monster fleeing: in Wizardry only monsters with the "May Run Away" (Run) ability ever flee. Monsters are demoralized when the party's total level exceeds the combined morale of all monster groups (each group's morale = monster level * number of healthy monsters in it). While demoralized, each monster with Run has a 65% chance per turn to flee (`CombatSession.AreMonstersDemoralized`, `CombatResolver.TryResolveWizardryRun`). This replaces the earlier "flees at 25% HP" rule.

Running away: in Wizardry the run chance follows the original: 38 - 3 x dungeon level, plus 20 - 5 x party size when the party has fewer than 4 members, plus 20 when the party is stronger than the enemy (party strength = total level of healthy members, enemy strength = healthy monsters x level per group); on dungeon level 10 a run never succeeds. A 0-99 roll must be at most the chance (`WizardryRules.RunChance`, `RunSucceeds`). The run is decided when orders are given: on success the party escapes, on failure every character loses the round (the monsters still act). Dungeon level, chance and roll are written only to the rule log; no message is shown to the player.

Initiative: in Wizardry each character rolls 0-9 plus an Agility modifier (3: +3, 4-5: +2, 6-7: +1, 15: -1, 16: -2, 17: -3, 18: -4), kept within 1-10. **The lowest number acts first** (the original melee loop runs from 1 to 10), so high Agility is good and low Agility is bad. A parrying character does not act. An unarmed Ninja (nothing equipped) subtracts level / 3 from the roll, so it acts earlier (`WizardryRules.UnarmedNinjaInitiativeBonus`). Each monster group rolls 2-9. Every actor then acts one at a time in initiative order across the party and all monster groups (original COMBAT5 melee loop, 1 to 10): a fast monster group can act between two slow characters. Ties go to the party first and then to the groups in order. An actor only acts if it is still able to when its turn comes (not dead, asleep or held by then) (`WizardryRules.CharacterInitiative`, `MonsterInitiative`). Surprise still overrides this in round 1.

Party wipe (cemetery): in Wizardry every character's gold is halved, each non-cursed item breaks when a d21-1 roll is higher than the character's Luck, and the body is lost for good (status Dead + Lost, cannot be rescued or raised) when a d50-1 roll is lower than the dungeon level; otherwise the character is left OUT at the spot (`WizardryRules.ApplyPartyDeathPenalty`). Details go to the rule log. AD&D keeps the plain OUT behaviour.

Amulet of Werdna reward: each time the party carries the amulet back to town in Wizardry it earns 50,000 XP each and 50,000 GP (repeatable, the amulet is handed over every time), and every member is inducted into the Overlord's honor guard: a `>` chevron is shown in front of the name in party lists (`Character.HasHonorGuardChevron`, `Character.RankedName`).

Typed text: in Wizardry, entered names are forced to upper case, only characters from space to Z are kept (digits, punctuation, capitals; no lower case or braces), and typed strings are limited to 23 characters (character names to 15) as in the original GETSTR (`WizardryRules.NormalizeEnteredText`). Applies to creating and renaming Wizardry characters; AD&D names are unchanged.

Gold cap: in Wizardry a character's gold can never exceed 999,999,999,999 (the original ADDLONGS limit) or drop below 0 (`WizardryRules.MaxGold`, enforced by the `Character.GoldPieces` setter, which is a 64-bit value). AD&D gold is not capped.

Player hit chance: in Wizardry the number needed on 1d20 gets a group modifier of 3 x group - 6 (group 1: -3, 2: 0, 3: +3, 4: +6), so monsters in the back groups are harder to hit. The result is kept between 2 and 20 (5%-95% chance). Chance and roll are written only to the rule log.

Player critical hit: a Ninja hit has 2% x level (max 50%) to decapitate; the monster then avoids it when (monster level + 10) is at least a 0-34 roll, otherwise it dies instantly. This is unchanged and matches the original.

Reinforcements (Help): after the 75% / fewer-than-5-alive check, the call is only heard when a 0-199 roll is at most 10 x monster level. A group never grows beyond 9 monsters; new monsters arrive with full hit points. The roll goes to the log only.

Dispell Undead: the chance per undead monster is 50 + 5 x character level - 10 x monster level percent (Lord -40, Bishop -20); a 0-99 roll below the chance dispels it. Only undead are affected. Chance and roll go to the log only.

Age: in Wizardry a character's age is shown to the player as years and weeks (for example `18y 2w`; `Character.FormatAge`), as in the original where age is counted in weeks. AD&D keeps years and days.

Enemy group size: in Wizardry a single enemy group never has more than 4 + the dungeon level monsters, never more than 9, and never fewer than 1 (`WizardryRules.CapEnemyGroupSize`, applied when an encounter starts). AD&D group sizes are unchanged.

Friendly groups: as in the original, a Wizardry encounter can be friendly only if the party has a good member. A number 0..99 is rolled; the group is friendly if the roll is 50 or more and not above a limit set by the monster class of the first group (fighter 60, mage 55, priest 65, thief 53, midget 80, dragon 75, all other classes 50 so only a roll of exactly 50). The party is then told the group is friendly and may fight or leave in peace; there is no surprise round. Fighting gives each good member a 1 in 2000 chance to turn evil. This replaces the old configurable leave-alone chance (`WizardryMonstersWillLeaveYouAloneChanse` is no longer used). RetroDungeon has no stored monster class, so it is derived (`WizardryRules.FriendlyMonsterClass`): dragons are 7; humanoids with Mage or Priest spells are 1 or 2; names with Thief/Ninja/Rogue are 3; Kobold/Gnome/Hobbit/Dwarf are 4; other humanoids are 0; everything else uses 50. The original's "resists befriending" flag is not modelled.

Matu (Priest 2) lowers the whole party's AC by 2 and Bamatu (Priest 3) by 4, and Kalki (Priest 1) by 1, for the rest of the battle only. Repeated casts add up. Implemented as `CombatSession.WizardryPartyArmorClassBonus`, applied when monsters attack.

Mogref (Mage 1, caster AC -2) and Sopic (Mage 2, caster AC -4) improve only the caster's AC for the battle (`CombatSession.WizardryCasterArmorClassBonus`). Dilto (Mage 2) hits an enemy group with darkness: their AC worsens by 2 for the battle. Dumapic (Mage 1, camp) reports the level, coordinates and facing.

Maporfic (Priest 4) lowers the whole party's AC by 2 until the party leaves the dungeon (it does not stack with itself). It is stored on each member as `TemporaryArmorClassBonusUntilDungeonExit`, cleared on leaving the dungeon, and a PROTECT sign is shown at the top of the dungeon view while it is active.

Latumofis (Priest 4) cures the poison of one chosen party member, in combat or in camp.

## 5b. Attacks per round

- Fighter, Samurai and Lord: 1 attack plus 1 more every 5 levels (L1-4: 1, L5-9: 2, L10-14: 3 ...), at most 10.
- Ninja: 2 attacks plus 1 more every 5 levels (L1-4: 2, L5-9: 3 ...), at most 10.
- Priest, Bishop, Mage and Thief stay at 1.
- Many weapons have a swing count (Sword +1 = 2, Sword +2 = 3, Blade Cusinart = 4, Dagger of Speed = 7). It is a minimum: attacks = the higher of the class attacks and the weapon swings, never the sum.

## 5b-1. To-hit and damage modifiers (original UTILITIE2 HPCALCMD)

- Hit modifier: Priest, Fighter, Samurai, Lord and Ninja get 2 + level / 3; Mage, Bishop and Thief get level / 5. Strength above 15 adds Strength - 15; Strength below 6 subtracts 6 - Strength (`WizardryRules.HitModifier`).
- Hit chance is 10 + monster AC + hit modifier (+ weapon bonus) out of 20, adjusted by the monster group, so the roll needed is 11 - AC - modifier. THAC0 and the AD&D Strength table are not used in Wizardry.
- Melee damage: Strength above 15 adds Strength - 15 (never negative), also unarmed.
- Unarmed damage is 2d2, or 2d8 for a Ninja (`WizardryRules.UnarmedDamage`).
- An unarmed Ninja (nothing equipped) lowers his Armor Class by his level (`WizardryRules.UnarmedNinjaArmorClassBonus`, applied by `Character.RefreshWizardryNinjaArmorClass`).

## 5b-2. Parry

- Parry lowers the character's Armor Class by 2 for that combat round only (`WizardryRules.ParryArmorClassBonus`). A monster's melee hit chance is (monster level + AC) x 5%, so parrying cuts it by 10 percentage points (level 5 vs AC 2: 35% becomes 25%).

## 5c-0. Monster identification

- Wizardry monsters are shown by their `Unidentified` name (Monsters\Wizardry.json, e.g. "Man in Robes") in the encounter dialog, group lists and combat log until the group is identified.
- At the end of every combat round each conscious character has (IQ + Piety + Level)% to identify one still-hidden monster group (`WizardryRules.MonsterIdentifyChancePercent`). A level 8 character with IQ 16 and Piety 18 has 42% per round; the checks repeat each round, and every party member gets a check. Identified groups show their real name from then on. The priest spell Latumapic (combat only) reveals every hidden group in the battle at once.

## 5c. Ninja critical hit

- After a successful melee hit a Ninja has a 2% x level chance (maximum 50%) of a critical (`WizardryRules.NinjaCriticalChancePercent`). The critical is an instant kill (decapitation), not extra damage.
- The monster avoids it when (monster level + 10) >= a roll of 0-34 (`WizardryRules.MonsterAvoidsNinjaCritical`); monsters above about level 24 can never be critically hit. Monster level is its hit dice.

## 5d. Unidentified items

- Items found in the Proving Grounds start unidentified and show a generic name (Sword, Staff, Armour, Shield, Helm, Potion...) marked with "?". Swings and other stats still apply.
- A Bishop can identify an item from the Identify action. Chance = Bishop level x 5% + 10% (max 100%). A failure leaves the item unidentified and the Bishop may try again.
- Each attempt first risks a cursed item being equipped by accident: 35% - 3% per level (0% from level 12). It only matters if the item is cursed; the Bishop then wears it.
- The shop identifies any item for half its value (A)ppraise Items).
- A cursed item cannot be unequipped until it is uncursed. The shop lifts the curse for half the item's value (R) Remove curse, `WizardryIdentification.ShopUncurseCost`) but, like the original Boltac, takes the cursed item away; the Remove Curse spell lifts the curse and keeps the item.
- **Boltac's Trading Post** (like the original BOLTAC): buying checks stock first ("YOU BOUGHT THE LAST ONE"), then the 8-item limit ("YOU CANNOT CARRY ANYTHING MORE"), then price ("YOU CANNOT AFFORD IT"). Stock of -1 is unlimited; buying takes one from the stock and selling adds one back (unless unlimited). If the buyer's class cannot use the item, the shop asks "UNUSABLE ITEM - CONFIRM BUY (Y/N)" and answers "WE ALL MAKE MISTAKES" on No. Bought items are identified and uncursed. Boltac pays half the item's value when selling, only 1 gp for an unidentified item (`WizardryIdentification.ShopSellPriceSilverPieces`), and never buys cursed items ("** WE DO NOT BUY CURSED ITEMS **", `ShopBuysItem`).
- **No two-handed weapons:** every weapon (staves included) is wielded in the main hand and every shield sits in the off hand, so a weapon never blocks a shield (EquipmentManager.IsTwoHandedItem). The inspect screen lists weapons as MainHand only.
- **Breakage:** after a successful use these items may break and are lost: Ring of Shielding (Porfic) 5%, Ring of Rigidity (Manifo) 10%, Rod of Flame (Mahalito) 10%, Ring of Suffocation (Makanito) 5% (`WizardryRules.ItemBreakChancePercent`, `TryBreakItemAfterUse`; combat, camp and party menu).
- **Alignment mismatch:** Evil Sword +3, Evil S-Sword +3, Evil Chain +2, Evil Shield +3, Helm +2 (E), Evil Plate +3 (Evil) and Neutral Plate +2 (Neutral) can be equipped by anyone, but equipping one with the wrong alignment makes it cursed (`WizardryClassChange.EquipCursesItem`), so it stays on until uncursed.

## 5d. Who can use which item

- Class access follows WizardryItems.json ("allowed classes": f=Fighter, m=Mage, p=Priest, t=Thief, b=Bishop, s=Samurai, l=Lord, n=Ninja), so Samurai, Bishop and Ninja are told apart. Example: Long Sword is fsln (no Thief), Short Sword ftsln.
- The table is `WizardryItemClasses` in Adnd.Core; items it does not list fall back to their AD&D class list.

## 5e. Carrying and weapon skill

- A character carries at most 8 items in the inventory. Weight does not matter, and carry weight is not shown.
- Weapon proficiencies do not exist: they are not shown, and there is no to-hit penalty for an unfamiliar weapon.
- There is no Character Sheet action; the inspect screen is all there is.
- Monsters put to sleep stay asleep when damaged (AD&D wakes them); they wake only when the sleep runs out. Hits and spells on a sleeping monster still get their sleeping bonuses. The same goes for sleeping Wizardry party members: damage does not wake them.
- Turn Undead never destroys the undead in Wizardry: a result that would disintegrate it (D) turns it instead, shown as Turned.
- A Dead, Ashes or Lost character can have no other status (poisoned, paralyzed, ...); `Character.Status` drops them. This holds for AD&D too.
- The Priest Blaster chest trap hurts and paralyzes Priests and Bishops (AD&D: Clerics and Druids). The Mage Blaster hurts and paralyzes Mages and Samurais (AD&D: Magic-Users and Illusionists); its message reads "Mages and Samurais are blasted and paralyzed."
- Monsters with Death Resistance (N%) have an N% chance to resist Makanito. Badi and Lakanito use the status-spell saving throw based on the monster's level instead.
- Monsters with Fire Resistance take half damage from the fire spells Halito, Mahalito, Lahalito and Litokan; monsters with Cold Resistance take half damage from the cold spells Dalto and Madalto (before the save for half).
- The temple has no Restoration in Wizardry (it is AD&D only); its menu option and key are hidden.
- When the party surprises the monsters in Wizardry, its members cannot cast spells in round 1 (the surprise round); they can still fight, use items and run.
- When the monsters surprise the party, they cannot cast spells in round 1 either; they can only attack and use their other abilities.
- Murphy's Ghost is very rare on dungeon level 1: 1 in 1000 per random encounter (not an equal share of the level 1 table). Its fixed encounter at Murphy's shrine is unchanged.

## 6. Not implemented yet

Level-up, learning spells by chance on level-up, spell points per circle, hit and damage calculation, armor class, initiative, aging, statuses and temple costs.
