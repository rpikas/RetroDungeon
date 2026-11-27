# AD&D Monster Manual (RetroDungeon)

Generated from `Adnd.Data\Monsters\Level*.json` and `Outdoor.json`. It describes the monsters as they are implemented in the AD&D setting of RetroDungeon, not the printed Monster Manual.

**Reading the entries**

- **Appearing**: number of creatures met in one encounter.
- **AC / Move / HD**: armor class, movement in inches (1" = 10 feet indoors), hit dice (`+n` = extra hit points, `1/2` = half a hit die).
- **Lair**: chance that the group is encountered in its lair (rolled once per encounter group); treasure type letters follow the AD&D tables.
- **Dungeon level**: the dungeon level whose random monster table contains the monster. *Outdoor* monsters (level 0) are only met in the overland map.
- **XP**: base experience plus bonus per hit point.

Total monsters: **422**

## Contents

- [Outdoor](#outdoor) (30)
- [Dungeon level 1](#dungeon-level-1) (36)
- [Dungeon level 2](#dungeon-level-2) (18)
- [Dungeon level 3](#dungeon-level-3) (29)
- [Dungeon level 4](#dungeon-level-4) (43)
- [Dungeon level 5](#dungeon-level-5) (30)
- [Dungeon level 6](#dungeon-level-6) (37)
- [Dungeon level 7](#dungeon-level-7) (60)
- [Dungeon level 8](#dungeon-level-8) (27)
- [Dungeon level 9](#dungeon-level-9) (20)
- [Dungeon level 10](#dungeon-level-10) (26)
- [Dungeon level 11](#dungeon-level-11) (11)
- [Dungeon level 12](#dungeon-level-12) (11)
- [Dungeon level 13](#dungeon-level-13) (11)
- [Dungeon level 14](#dungeon-level-14) (11)
- [Dungeon level 15](#dungeon-level-15) (11)
- [Dungeon level 16](#dungeon-level-16) (11)

## Outdoor

### Bear, Brown

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-6 |
| AC | 6 |
| Move | 12" |
| HD | 5+5 |
| Lair | 25% |
| Treasure | Nil |
| Attacks | 2x Claw 1d6; 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 175 + 8/hp |

- **Special attacks: Hug** - If both claws hit (18 or better) the bear hugs for an additional 2d4 damage.
- *Notes:* Fights on for 1d4 rounds after reaching 0 to -8 hit points.

### Beaver, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Very rare |
| Appearing | 10-40 |
| AC | 6 |
| Move | Walk 6", Swim 12" |
| HD | 4 |
| Lair | 80% |
| Treasure | C |
| Attacks | 1x Bite 4d4 |
| Magic resistance | Standard |
| Intelligence | Low to average |
| Alignment | Neutral |
| Size | Medium |
| XP | 60 + 4/hp |


### Beetle, Bombardier

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Uncommon |
| Appearing | 3-12 |
| AC | 4 |
| Move | 9" |
| HD | 2+2 |
| Lair | 10% |
| Treasure | Nil |
| Attacks | 1x Bite 3d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 40 + 3/hp |

- **Special attacks: Acidic Cloud** - Every other round it can expel a burst of acidic vapour (2d6 damage, save vs. poison for half); affects 1d3 random characters within 1".
- *Notes:* Non-intelligent.

### Beetle, Stag

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Uncommon |
| Appearing | 2-12 |
| AC | 3 |
| Move | 6" |
| HD | 7 |
| Lair | 10% |
| Treasure | Nil |
| Attacks | 1x Bite 4d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 200 + 8/hp |

- *Notes:* Non-intelligent.

### Boar, Wild

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 1-12 |
| AC | 7 |
| Move | 15" |
| HD | 3+3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Tusk 3d4 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Medium |
| XP | 40 + 4/hp |

- *Notes:* Fights on for 2-5 rounds after reaching 0 to -6 hit points.

### Brownie

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 4-16 |
| AC | 3 |
| Move | 12" |
| HD | 1/2 |
| Lair | 20% |
| Treasure | O,P,Q |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful good |
| Size | Small |
| XP | 15 + 1/hp |

- **Special attacks: Magic** - Can become invisible, create illusions, ventriloquism and cast dimension door and confusion once a day.
- *Notes:* Half hit die; infravision 60'.

### Catoblepas

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1-3 |
| AC | 7 |
| Move | 6" |
| HD | 6+2 |
| Lair | 60% |
| Treasure | C |
| Attacks | 1x Tail 1d6 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 425 + 8/hp |

- **Special attacks: Death Gaze** - Gaze within 3" kills unless a saving throw vs. death is made.
- **Special attacks: Stunning Tail** - A tail hit stuns the victim unless a saving throw vs. paralysis is made.

### Cattle, Wild

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 20-200 |
| AC | 7 |
| Move | 15" |
| HD | 2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Horn 1d4 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 20 + 2/hp |

- **Special attacks: Stampede** - 25% chance a herd stampedes; each character in the path is trampled for 1d4 damage per creature, using two d4 to find how many trample him.
- *Notes:* Usually flees; 75% of the males attack if the herd is surprised. Bulls have 4 HD.

### Dog, Wild

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 4-24 |
| AC | 7 |
| Move | 15" |
| HD | 1+1 |
| Lair | 5% |
| Treasure | Nil |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Medium |
| XP | 15 + 2/hp |

- *Notes:* Pack animals.

### Dragonne

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 2 |
| Move | Walk 9", Fly 15" |
| HD | 9 |
| Lair | 40% |
| Treasure | B,S,T |
| Attacks | 2x Claw 1d8; 1x Bite 3d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Neutral |
| Size | Large |
| XP | 650 + 12/hp |

- **Special attacks: Roar** - Three times a day: weakens (-1 to hit and damage) those who fail a save vs. paralysis; those within 3" flee in panic.
- *Notes:* AC 6 on its body, AC 2 on its head and shoulders; 5' tall at the shoulder.

### Eagle, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1-20 |
| AC | 7 |
| Move | Walk 3", Fly 48" |
| HD | 4 |
| Lair | 20% |
| Treasure | Q,C |
| Attacks | 2x Claw 1d6; 1x Beak 2d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral good |
| Size | Medium |
| XP | 60 + 4/hp |

- **Special attacks: Dive** - Attacks from above with +4 to hit and doubled damage on its first pass.
- *Notes:* Aerial combat class D; 20' wingspan; magic treasure only.

### Frog, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 5-40 |
| AC | 7 |
| Move | Walk 3", Swim 9" |
| HD | 2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |

- **Special attacks: Tongue** - A frog can lash out its tongue to pull prey into its mouth.
- *Notes:* Hit dice range from 1 to 3 (bite 1d3, 1d6 or 2d4).

### Goat, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1-12 |
| AC | 7 |
| Move | 18" |
| HD | 3+1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Butt 2d8 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 40 + 4/hp |

- **Special attacks: Charge** - Charging doubles the damage of the butt.

### Griffon

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 2-12 |
| AC | 3 |
| Move | Walk 12", Fly 30" |
| HD | 7 |
| Lair | 25% |
| Treasure | C,S |
| Attacks | 2x Claw 1d4; 1x Beak 2d8 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 200 + 8/hp |

- *Notes:* Aerial combat class D; hates horses and attacks them first.

### Hippogriff

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 2-16 |
| AC | 5 |
| Move | Walk 18", Fly 36" |
| HD | 3+3 |
| Lair | 10% |
| Treasure | Q(x5) |
| Attacks | 2x Claw 1d6; 1x Beak 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 40 + 4/hp |

- *Notes:* Aerial combat class E.

### Horse, Wild

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 10-100 |
| AC | 7 |
| Move | 24" |
| HD | 3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 2x Hoof 1d6; 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 35 + 3/hp |

- *Notes:* Stallions defend the herd.

### Jackal

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 1-6 |
| AC | 7 |
| Move | 12" |
| HD | 1/2 |
| Lair | 5% |
| Treasure | Nil |
| Attacks | 1x Bite 1d2 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Small |
| XP | 5 + 1/hp |

- *Notes:* Pack scavengers; half hit die.

### Ki-rin

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1 |
| AC | -5 |
| Move | Walk 24", Fly 48" |
| HD | 12 |
| Lair | 5% |
| Treasure | I,S,T |
| Attacks | 2x Hoof 2d4; 1x Horn 3d6 |
| Magic resistance | 90% |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Large |
| XP | 1700 + 18/hp |

- **Special attacks: Spell-like Powers** - Can become ethereal, travel the planes, create food, walk on air and cast wind walk, control weather and summon an air elemental at will.
- *Notes:* Aerial combat class E.

### Leprechaun

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1-20 |
| AC | 8 |
| Move | 15" |
| HD | 1/2 |
| Lair | 10% |
| Treasure | F |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Neutral |
| Size | Small |
| XP | 15 + 1/hp |

- **Special attacks: Magic** - Can become invisible, create illusions, polymorph objects, ventriloquism and make confusion at will.
- *Notes:* Half hit die; 25% likely to carry a small hoard of gold.

### Leucrotta

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 4 |
| Move | 18" |
| HD | 6+1 |
| Lair | 40% |
| Treasure | Nil |
| Attacks | 2x Hoof 2d4; 1x Bite 3d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 175 + 8/hp |

- **Special attacks: Mimicry** - Can mimic voices to lure prey; retreats and then attacks again.
- *Notes:* Bite deals 3d6 damage; can run at 18" and has acute senses.

### Lion

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 2-12 |
| AC | 5 |
| Move | 12" |
| HD | 5+2 |
| Lair | 25% |
| Treasure | Nil |
| Attacks | 2x Claw 1d4; 1x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Large |
| XP | 100 + 6/hp |

- **Special attacks: Rear Claws** - If both front claws hit, the lion rakes with its rear claws for 2d4 more.
- *Notes:* Lions have a 25% lair chance; males 5+2 HD.

### Lynx, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 6 |
| Move | 12" |
| HD | 2+2 |
| Lair | 5% |
| Treasure | Nil |
| Attacks | 2x Claw 1d2; 1x Bite 1d4 |
| Magic resistance | Standard |
| Intelligence | Semi |
| Alignment | Neutral |
| Size | Medium |
| XP | 90 + 5/hp |

- **Special attacks: Rear Claws** - If both front claws hit, rakes with rear claws for 2d4 more.

### Owl, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | Walk 3", Fly 18" |
| HD | 4 |
| Lair | 5% |
| Treasure | Nil |
| Attacks | 2x Claw 2d5; 1x Beak 2d8 |
| Magic resistance | Standard |
| Intelligence | Low to average |
| Alignment | Neutral |
| Size | Medium |
| XP | 60 + 4/hp |

- *Notes:* Aerial combat class E; nocturnal.

### Pegasus

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1-10 |
| AC | 6 |
| Move | Walk 24", Fly 48" |
| HD | 4 |
| Lair | 15% |
| Treasure | Nil |
| Attacks | 2x Hoof 1d8; 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic good |
| Size | Large |
| XP | 60 + 4/hp |

- *Notes:* Aerial combat class E; will only carry a good rider.

### Porcupine, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 5 |
| Move | 6" |
| HD | 6 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Quill Lash 2d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 60 + 4/hp |

- **Special attacks: Quills** - Anyone striking it with a hand weapon in melee may be hit by a quill (save vs. poison or take 1d6 damage).

### Pseudo-Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 2 |
| Move | Walk 6", Fly 24" |
| HD | 2 |
| Lair | 5% |
| Treasure | Q(x10) |
| Attacks | 1x Sting 1d3 |
| Magic resistance | 35% |
| Intelligence | Average |
| Alignment | Neutral good |
| Size | Small |
| XP | 170 + 2/hp |

- **Special attacks: Poison Sting** - Save vs. poison or the victim is put into a catatonic state for 1d6 days.
- **Special defenses: Chameleon** - Can change colour to blend into surroundings.

### Skunk, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-4 |
| AC | 7 |
| Move | 12" |
| HD | 5 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 20 + 2/hp |

- **Special attacks: Musk** - Sprays a nauseating musk; targets within 1" are blinded and sickened for 1d6 rounds unless they save vs. poison. Affects 1d3 random characters.

### Stag

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 1-8 |
| AC | 7 |
| Move | 24" |
| HD | 3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Antlers 2d4; 2x Hoof 1d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 35 + 3/hp |

- *Notes:* Normally flees.

### Treant

| Property | Value |
|---|---|
| Type | Plant |
| Frequency | Rare |
| Appearing | 1-20 |
| AC | 0 |
| Move | 12" |
| HD | 8 |
| Lair | 10% |
| Treasure | Q(x5),S |
| Attacks | 2x Branch 4d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic good |
| Size | Large |
| XP | 400 + 10/hp |

- **Special attacks: Animate Trees** - Can animate 1-2 trees within 6" to fight for it.
- **Special defenses: Fire** - Takes double damage from fire attacks.
- *Notes:* Hit dice range from 7 to 12.

### Wasp, Giant

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Rare |
| Appearing | 1-20 |
| AC | 4 |
| Move | Walk 6", Fly 21" |
| HD | 4 |
| Lair | 25% |
| Treasure | Q(x20) |
| Attacks | 1x Sting 2d4; 1x Sting 1d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 120 + 4/hp |

- **Special attacks: Poison** - Save vs. poison or die.
- *Notes:* Non-intelligent; stings only once a victim is helpless.

## Dungeon level 1

### Badger

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 1+2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 2x Claw 1d2; 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 03-04 |

- *Notes:* Pelt worth 10–30 gp

### Bandit

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 20-200 |
| AC | 6 |
| Move | 9" |
| HD | 1 |
| Lair | 20% |
| Treasure | A,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Medium |
| XP | 5 + 1/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 01-25 |

- *Notes:* https://1eonline.info/1mm/bandit.htm

### Berserker

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 10-100 |
| AC | 7 |
| Move | 12" |
| HD | 1+1 (d6) |
| Lair | 10% |
| Treasure | B |
| Attacks | 1x Short Sword 1d6; 1x Hand Axe 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Medium |
| XP | 14 + 1/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 26-30 |

- *Notes:* https://1eonline.info/1mm/berserker.htm

### Demon, Manes

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Rare |
| Appearing | 4-16 |
| AC | 7 |
| Move | 3" |
| HD | 1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 2x Claw 1d2; 1x Bite 1d2 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Chaotic Evil |
| Size | Small |
| XP | 18 + 1/hp |
| Dungeon table | Level 1, Roll 15 |

- **Special defenses: +1 or better weapons to hit** - +1 or better weapons to hit
- *Notes:* https://1eonline.info/1mm/manes.htm

### Dwarf

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 40-400 |
| AC | 4 |
| Move | 6" |
| HD | 1 |
| Lair | 50% |
| Treasure | G, Q(x20), R |
| Attacks | 1x Battle Axe 1d8 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful Good |
| Size | Small |
| XP | 18 + 1/hp |
| Dungeon table | Level 1, Roll 16-17 |

- *Notes:* https://1eonline.info/1mm/dwarf.htm

### Ear Seeker

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 9 |
| Move | 1" |
| HD | 1 (d1) |
| Lair | 90% |
| Treasure | Nil |
| Attacks | 1x Burrow into ear 1d1 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 0 + 0/hp |
| Dungeon table | Level 1, Roll 18 |

- *Notes:* Burrows into ear; cure disease required to prevent death

### Elf

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 20-200 |
| AC | 5 |
| Move | 12" |
| HD | 1+1 |
| Lair | 10% |
| Treasure | G, S, T |
| Attacks | 1x Elven extra sharp Longsword 1d10 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic Good |
| Size | Medium |
| XP | 18 + 1/hp |
| Dungeon table | Level 1, Roll 19 |

- **Special defenses: 90% magic resistance vs sleep** - 90% magic resistance vs sleep
- *Notes:* https://1eonline.info/1mm/elf.htm

### Fire Beetle

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Uncommon |
| Appearing | 3-12 |
| AC | 4 |
| Move | 12" |
| HD | 1+2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 2d4 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 05-14 |

- *Notes:* https://1eonline.info/1mm/beetle.giant.htm

### Giant Ant

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Rare |
| Appearing | 1-100 |
| AC | 3 |
| Move | 18" |
| HD | 2 |
| Lair | 10% |
| Treasure | Q(x3),S |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 01-02 |

- *Notes:* Worker ant; 90% of all encounters are workers.

### Giant Rat

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 5-50 |
| AC | 7 |
| Move | 12" |
| HD | 1/2 |
| Lair | 10% |
| Treasure | C |
| Attacks | 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Small |
| XP | 7 + 1/hp |
| Dungeon table | Level 1, Roll 71-83 |

- **Special attacks: Disease** - 5% chance per wound of contracting a serious disease; save vs. poison to avoid infection.
- *Notes:* Fearful of fire; swim well; sacred to Gruumsh; often found in crypts and dungeons.

### Gnome

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 40-400 |
| AC | 5 |
| Move | 6" |
| HD | 1 |
| Lair | 50% |
| Treasure | C, Q(x20) |
| Attacks | 1x Short sword 1d6 |
| Magic resistance | Save at 4 levels higher |
| Intelligence | Very |
| Alignment | Neutral Good |
| Size | Small |
| XP | 22 + 1/hp |
| Dungeon table | Level 1, Roll 20-21 |

- *Notes:* Deity: Garl Glittergold; Morale 55%; Psionics Nil

### Goblin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 40-400 |
| AC | 6 |
| Move | 6" |
| HD | 1-1 |
| Lair | 40% |
| Treasure | C |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Evil |
| Size | Small |
| XP | 10 + 1/hp |
| Dungeon table | Level 1, Roll 22-26 |

- *Notes:* Suffer -1 to hit in sunlight; normal infravision 60'; fair miners; hate dwarves and gnomes.

### Halfling

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 30-300 |
| AC | 7 |
| Move | 9" |
| HD | 1 (d6) |
| Lair | 70% |
| Treasure | B |
| Attacks | 1x Short sword 1d6 |
| Magic resistance | Save at 4 levels higher |
| Intelligence | Very |
| Alignment | Lawful Good |
| Size | Small |
| XP | 22 + 1/hp |
| Dungeon table | Level 1, Roll 27-28 |

- **Special defenses: Magic & Poison Saves as 4 levels higher** - Magic & Poison Saves as 4 levels higher
- *Notes:* Deity: Yondalla; Psionics Nil; Surprise on 1–4; Invisible in vegetation; Shun water

### Hobgoblin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 20-200 |
| AC | 5 |
| Move | 9" |
| HD | 1+1 |
| Lair | 25% |
| Treasure | D, Q(x5) |
| Attacks | 1x Long Sword 1d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Evil |
| Size | Medium |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 29-33 |

- *Notes:* https://1eonline.info/1mm/hobgoblin.htm

### Kobold

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 40-400 |
| AC | 7 |
| Move | 6" |
| HD | 1/2 |
| Lair | 40% |
| Treasure | Q(x5), O |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Evil |
| Size | Small |
| XP | 5 + 1/hp |
| Dungeon table | Level 1, Roll 49-54, Human subtable , Roll 46-00 |

- *Notes:* Hate bright sunlight (-1 to hit); infravision 60'; tribal society; often accompanied by boars or giant weasels.

### Lvl 1 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 7 |
| Move | 12" |
| HD | 1 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 35 + 2/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 1 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 40 + 2/hp |


### Lvl 1 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 9" |
| HD | 1 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 25 + 1/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 7 |
| Move | 12" |
| HD | 1 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 35 + 2/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 6 |
| Move | 6" |
| HD | 1 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 25 + 1/hp |


### Lvl 1 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 9 |
| Move | 12" |
| HD | 1/2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 35 + 2/hp |


### Lvl 1 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 9 |
| Move | 12" |
| HD | 1/2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 25 + 0/hp |


### Lvl 1 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 9 |
| Move | 12" |
| HD | 1 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 35 + 2/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 6" |
| HD | 1 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 40 + 2/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 6 |
| Move | 9" |
| HD | 2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 50 + 2/hp |
| Dungeon table | Level 1, Roll 34-48, Human subtable , Roll 46-00 |


### Lvl 1 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 7 |
| Move | 12" |
| HD | 1 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 25 + 1/hp |


### Orc

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 30-300 |
| AC | 6 |
| Move | 9" |
| HD | 1 |
| Lair | 35% |
| Treasure | C,O,Q(x10), S |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Evil |
| Size | Medium |
| XP | 10 + 1/hp |
| Dungeon table | Level 1, Roll 53-66 |

- *Notes:* https://1eonline.info/1mm/orc.htm

### Piercer

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 1" |
| HD | 2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Drop Attack 2d6 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 67-70, should not be used, use the small, medium, large or Huge Piercer entries |

- **Special attacks: Surprise** - 95% likely to surprise
- *Notes:* (Medium) Piercers drop from ceilings; no further attacks after landing.

### Piercer Huge

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 1" |
| HD | 4 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Drop Attack 4d6 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 60 + 4/hp |
| Dungeon table | Level 1, Roll 67-70 |

- **Special attacks: Surprise** - 95% likely to surprise
- *Notes:* Piercers drop from ceilings; no further attacks after landing.

### Piercer Large

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 1" |
| HD | 3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Drop Attack 3d6 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 35 + 3/hp |
| Dungeon table | Level 1, Roll 67-70 |

- **Special attacks: Surprise** - 95% likely to surprise
- *Notes:* Piercers drop from ceilings; no further attacks after landing.

### Piercer Medium

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 1" |
| HD | 2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Drop Attack 2d6 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 67-70 |

- **Special attacks: Surprise** - 95% likely to surprise
- *Notes:* Piercers drop from ceilings; no further attacks after landing.

### Piercer Small

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 1" |
| HD | 1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Drop Attack 1d6 |
| Magic resistance | None |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 10 + 1/hp |
| Dungeon table | Level 1, Roll 67-70 |

- **Special attacks: Surprise** - 95% likely to surprise
- *Notes:* Piercers drop from ceilings; no further attacks after landing.

### Rot Grub

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Rare |
| Appearing | 5-20 |
| AC | 9 |
| Move | 1" |
| HD | 1 (d1) |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Burrow into Flesh 1d1 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 0 + 0/hp |
| Dungeon table | Level 1, Roll 84-85 |

- *Notes:* Rot grubs burrow into flesh; flame or cure disease required to survive

### Shrieker

| Property | Value |
|---|---|
| Type | Fungus |
| Frequency | Common |
| Appearing | 2-8 |
| AC | 7 |
| Move | 1" |
| HD | 3 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | None |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 5 + 1/hp |
| Dungeon table | Level 1, Roll 86-96 |

- *Notes:* Shriekers are ambulatory fungus that react to light or movement by shrieking, potentially attracting monsters.

### Skeleton

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 3-30 |
| AC | 7 |
| Move | 12" |
| HD | 1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Weapon Strike 1d6 |
| Magic resistance | Immune to charm, sleep, cold-based magic, and all willpower-affecting spells |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 14 + 1/hp |
| Dungeon table | Level 1, Roll 97-98 |

- **Special defenses: Half Damage from Sharp Weapons** - Slashing and Piercing weapons deal half damage.
- *Notes:* Holy water deals 2d4 damage; blunt weapons deal full damage; fire deals normal damage.

### Zombie

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 3-24 |
| AC | 8 |
| Move | 6" |
| HD | 2 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Slam 1d8 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 20 + 2/hp |
| Dungeon table | Level 1, Roll 99-100 |

- *Notes:* Always strikes last; holy water deals 2d8 damage.

## Dungeon level 2

### Devil, Lemure

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Common |
| Appearing | 5-30 |
| AC | 7 |
| Move | 3" |
| HD | 3 |
| Lair | 100% |
| Treasure | Nil |
| Attacks | 1x Claw 1d3 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Lawful Evil |
| Size | Medium |
| XP | 65 + 3/hp |
| Dungeon table | Level 2, Roll 28-29 |

- **Special defenses: Regeneration (1 HP/round)** - Regenerates 1 hp per melee round
- **Special defenses: Mind-affecting spells Immunity** - Immune to charm, sleep, and all mind-affecting spells
- *Notes:* Can only be permanently destroyed by blessed items such as holy water or holy swords.

### Giant Centipede

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Very Rare |
| Appearing | 2-24 |
| AC | 9 |
| Move | 15" |
| HD | 1 (d2) |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 0 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 30 + 1/hp |
| Dungeon table | Level 2, Roll 02-16 |

- **Special attacks: Poison** - Victim must save vs. poison or suffer effects
- *Notes:* Bite causes no damage; poison is the threat.

### Giant Toad

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 1-12 |
| AC | 6 |
| Move | 12" |
| HD | 2+4 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 50 + 3/hp |
| Dungeon table | Level 2, Roll 78-87 |

- *Notes:* Can hop its full movement distance; may attack mid-air or at landing.

### Gnoll

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 20-200 |
| AC | 5 |
| Move | 9" |
| HD | 2 |
| Lair | 20% |
| Treasure | D, Q(x5), S |
| Attacks | 1x Battle Axe 2d4 |
| Magic resistance | Standard |
| Intelligence | Low-Average |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 28 + 2/hp |
| Dungeon table | Level 2, Roll 31-32 |

- *Notes:* Hyena-like humanoids; aggressive and rapacious; often accompanied by flinds.

### Lvl 2 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 2 (d6) |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral Evil |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Assassins are stealthy killers trained in infiltration, disguise, and silent elimination.

### Lvl 2 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 2 (d6) |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Neutral |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Bards are versatile performers and storytellers; they blend combat skill with lore and subtle magical talent.

### Lvl 2 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 75 + 1/hp |


### Lvl 2 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Club 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 75 + 1/hp |


### Lvl 2 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 5 |
| Move | 6" |
| HD | 2 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |


### Lvl 2 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 8 |
| Move | 12" |
| HD | 2 |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Neutral |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Illusionists rely on deception and trickery; their magic manipulates sight, sound, and perception.

### Lvl 2 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 9 |
| Move | 12" |
| HD | 2 |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Neutral |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Magic-Users rely on spellcasting and knowledge; they are physically weak but dangerous when prepared.

### Lvl 2 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 8 |
| Move | 12" |
| HD | 2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 90 + 2/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |


### Lvl 2 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 6" |
| HD | 2 (d10) |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Good |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Paladins are holy warriors devoted to law and good; they possess minor divine abilities even at low levels.

### Lvl 2 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 3 |
| Lair | Nil |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral Good |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |

- *Notes:* Rangers are skilled wilderness fighters; they excel at tracking and hunting dangerous creatures.

### Lvl 2 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 2 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 75 + 1/hp |
| Dungeon table | Level 2, Roll 17-27, then roll charater table |


### Stirge

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 3-30 |
| AC | 8 |
| Move | 18" |
| HD | 1+1 |
| Lair | 60% |
| Treasure | D |
| Attacks | 1x Proboscis 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Small |
| XP | 36 + 2/hp |
| Dungeon table | Level 2, Roll 73-77 |

- **Special attacks: Stirge Blood drain** - After a successful hit, drains 1–4 HP per round until 12 HP total is drained.
- *Notes:* Attacks as if it had 4 HD; only way to detach is to kill the stirge.

### Troglodyte

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 10-100 |
| AC | 5 |
| Move | 12" |
| HD | 2 |
| Lair | 15% |
| Treasure | A |
| Attacks | 2x Claw 1d3; 1x Spear 1d4+1 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Medium |
| XP | 36 + 2/hp |
| Dungeon table | Level 2, Roll 88-100 |

- *Notes:* Surprise opponents on 1–4 due to chameleon coloration unless emitting odor.50% use weapons; armed half carry javelins (25%), stone axes (10%), stone morning stars (10%), swords (5%). Infravision 9".

### Wolf

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 2-20 |
| AC | 7 |
| Move | 18" |
| HD | 2+2 |
| Lair | 10% |
| Treasure | Wolf Stew |
| Attacks | 1x Bite 2d4+1 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Small |
| XP | 35 + 3/hp |
| Dungeon table | NA |

- **Special attacks: Howling** - Pack howling may attract additional wolves or cause morale effects depending on DM ruling.
- *Notes:* Wolves hunt in packs; found in forests from temperate to sub‑arctic regions.

## Dungeon level 3

### Black Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 3 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d4; 1x Bite 3d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 1300 + 3/hp |
| Dungeon table | Level 3, Roll 31-32, then Dragon table |

- *Notes:* Spell usage

### Boring Beetle

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Common |
| Appearing | 3-18 |
| AC | 3 |
| Move | 6" |
| HD | 5 |
| Lair | 40% |
| Treasure | C,R,S,T |
| Attacks | 1x Mandibles 5d4 |
| Magic resistance | Standard |
| Intelligence | Animal* |
| Alignment | Neutral |
| Size | Medium |
| XP | 90 + 5/hp |
| Dungeon table | Level 3, Roll 01-10 |

- *Notes:* Giant boring beetles inhabit rotting wood or unused tunnels, feeding on decaying organic matter.

### Brass Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 4 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | H |
| Attacks | 2x Claw 1d4; 1x Bite 4d4 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic good |
| Size | Medium |
| XP | 1300 + 3/hp |
| Dungeon table | Level 3, Roll 31-32, then Dragon table |


### Bugbear

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 6-36 |
| AC | 5 |
| Move | 9" |
| HD | 3+1 |
| Lair | 25% |
| Treasure | B |
| Attacks | 1x Polearm 2d4 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 135 + 4/hp |
| Dungeon table | Level 3, Roll 11-20 |

- *Notes:* Surprises on 1–3 due to stealth and natural cunning.Chain mail shirt improves AC to 3; bugbears are tall, stealthy ambushers often found in wooded hills.

### Gelatinous Cube

| Property | Value |
|---|---|
| Type | Ooze |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 8 |
| Move | 6" |
| HD | 4 |
| Lair | 100% |
| Treasure | J, K, L, M, N, Q |
| Attacks | 1x Engulf 2d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 150 + 4/hp |
| Dungeon table | Level 3, Roll 35-40 |

- **Special attacks: Paralyzation** - On hit, victim must save vs. paralyzation or be anesthetized for 5–20 rounds.
- **Special defenses: Immunity to Some Attacks** - Immune to electricity, fear, hold, paralyzation, polymorph, and sleep. Cold slows movement and reduces damage.
- *Notes:* Nearly transparent; sweeps up indigestible treasure; fire affects normally.

### Ghoul

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Uncommon |
| Appearing | 2-24 |
| AC | 6 |
| Move | 9" |
| HD | 2 |
| Lair | 20% |
| Treasure | B, T |
| Attacks | 2x Claw 1d3; 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Medium |
| XP | 65 + 2/hp |
| Dungeon table | Level 3, Roll 41-45 |

- **Special attacks: Paralyzation** - Victims struck must save vs. paralyzation or be paralyzed; elves are immune.
- *Notes:* Ghouls are undead who feed on corpses and paralyze living victims.Ghouls cannot be affected by sleep or charm spells just like other undead. Originally from the AD&D Monster Manual they can be affected by cold spells, but not in this implemenation..

### Giant Bat

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 8 |
| Move | 18" |
| HD | 1/2 |
| Lair | 50% |
| Treasure | Nil |
| Attacks | 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 5 + 1/hp |

- **Special defenses: Dexterity Penalty** - If Dexterity < 13, range attacks against giant bats are at -3.
- *Notes:* Flight maneuverability class C; often found in caves; neutral scavengers.

### Giant Beetle

| Property | Value |
|---|---|
| Type | Insect |
| Frequency | Uncommon |
| Appearing | 3-18 |
| AC | 3 |
| Move | 6" |
| HD | 5 |
| Lair | 40% |
| Treasure | C, R, S, T |
| Attacks | 1x Mandibles 5d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 90 + 5/hp |

- *Notes:* 9 ft long; powerful mandibles; often found underground or in lairs with treasure.

### Giant Lizard

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 2-12 |
| AC | 5 |
| Move | 15" |
| HD | 3+1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 125 + 4/hp |
| Dungeon table | Level 3, Roll 46-50 |

- **Special attacks: Double Damage on Natural 20** - A natural 20 indicates both jaws snap shut, dealing 2–16 damage.
- *Notes:* Prefers marshes and swamps; capable of engulfing prey due to large jaws.

### Giant Tick

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 3-12 |
| AC | 3 |
| Move | 3" |
| HD | 3 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 105 + 2/hp |
| Dungeon table | Level 3, Roll 94-95 |

- **Special attacks: Tick Blood Drain** - After attaching, drains 1–6 HP per round until total drained equals its hit points.
- **Special attacks: Tick Disease** - 50% chance of contracting a fatal disease; victim dies in 2–8 days unless cured.
- *Notes:* Must be killed, burned, or immersed in water to detach before satiation.

### Giant Weasel

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-8 |
| AC | 6 |
| Move | 15" |
| HD | 3+3 |
| Lair | 15% |
| Treasure | Nil |
| Attacks | 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 125 + 4/hp |
| Dungeon table | Level 3, Roll 96-100 |

- **Special attacks: Blood Drain** - On a successful bite, drains 2–12 hit points per round until victim is dead or the weasel is killed.
- *Notes:* Aggressive predator; often attacks larger prey by latching on and draining blood rapidly.

### Lvl 3 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 3 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 175 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 3 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 200 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 3 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 150 + 1/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 6 |
| Move | 12" |
| HD | 3 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 175 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 4 |
| Move | 6" |
| HD | 3 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 150 + 1/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 7 |
| Move | 12" |
| HD | 3+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 175 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 8 |
| Move | 12" |
| HD | 3+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 150 + 0/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 7 |
| Move | 12" |
| HD | 3 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 175 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 6" |
| HD | 3 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 200 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 4 |
| Move | 9" |
| HD | 4 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 200 + 2/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lvl 3 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 3 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 150 + 1/hp |
| Dungeon table | Level 3, Roll 21-30, then character table |


### Lycanthrope, Wererat

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Uncommon |
| Appearing | 4-24 |
| AC | 6 |
| Move | 12" |
| HD | 3+1 |
| Lair | 30% |
| Treasure | C |
| Attacks | 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful Evil |
| Size | Small |
| XP | 135 + 3/hp |
| Dungeon table | Level 3, Roll 51-54 |

- **Special attacks: Lycanthropy** - Victims bitten must save vs. lycanthropy or become Lycanthrope.
- **Special defenses: Silver or Magic Weapons Required** - Can only be hit by silver or +1 or better magic weapons.
- *Notes:* Wererats often command giant rats; prefer ambushes and stealth; can assume human, rat, or hybrid form.

### Ochre Jelly

| Property | Value |
|---|---|
| Type | Ooze |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | 8 |
| Move | 3" |
| HD | 6 |
| Lair | - |
| Treasure | None |
| Attacks | 1x Disolve flesh 3d4 |
| Magic resistance | Standard |
| Intelligence | Non-intelligent |
| Alignment | Neutral |
| Size | Medium |
| XP | 300 + 0/hp |
| Dungeon table | Level 3, Roll 55-60 |


### Ogre

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-20 |
| AC | 5 |
| Move | 9" |
| HD | 4+1 |
| Lair | 20% |
| Treasure | Q, B, S |
| Attacks | 1x Sword 1d10 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 90 + 5/hp |
| Dungeon table | Level 3, Roll 61-72 |

- *Notes:* Ogres are ugly-tempered, voracious, and cruel; leaders and chieftains gain additional bonuses to damage.

### Spider, Huge

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-12 |
| AC | 6 |
| Move | 18" |
| HD | 2+2 |
| Lair | 50% |
| Treasure | J, K, L, M, N, Q |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 145 + 3/hp |
| Dungeon table | Level 3, Roll 78-84 |

- **Special attacks: Huge Spider Poison** - Victim must save vs poison at +1 or suffer effects.
- *Notes:* Jumping spider variant; fast movement (18") and leap capability (3").

### Spider, Large

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 2-20 |
| AC | 8 |
| Move | 6" |
| HD | 1+1 |
| Lair | 60% |
| Treasure | J, K, L, N |
| Attacks | 1x Bite 1 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 65 + 2/hp |
| Dungeon table | Level 3, Roll 85-93 |

- **Special attacks: Weak Poison** - Victim must save vs poison at +2 or suffer effects.
- *Notes:* Common arachnid; often found in lairs with treasure types J, K, L, N.

### Violet Fungi

| Property | Value |
|---|---|
| Type | Fungus |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 7 |
| Move | 1" |
| HD | 3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 2x Branch 1d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 135 + 4/hp |
| Dungeon table | Level 3, Roll 33-34 |

- **Special attacks: Poison** - Save throw vs. poison or take damage. can be cured with cure disease.
- *Notes:* Often found with shriekers; branches lash out at close targets; stationary but dangerous.

### White Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1-4 |
| AC | 3 |
| Move | 12" |
| HD | 10 |
| Lair | 20% |
| Treasure | D |
| Attacks | 2x Claw 1d4; 1x Bite 2d8 |
| Magic resistance | Standard |
| Intelligence | Average (low) |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 1300 + 3/hp |
| Dungeon table | Level 3, Roll 31-32, then Dragon table |


## Dungeon level 4

### Blink Dog

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 4-16 |
| AC | 5 |
| Move | 12" |
| HD | 4 |
| Lair | 20% |
| Treasure | C |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful Good |
| Size | Medium |
| XP | 170 + 5/hp |
| Dungeon table | Level 4, Roll 09-14 |

- **Special defenses: Blink** - 50% miss chance vs most physical attacks; many targeted spells fail 50%; often half damage from area effects; attacks as partial invisibility (+2 to hit, opponent loses Dexterity AC bonus); own attacks have 20% miss chance.
- **Special defenses: Teleport Away** - If seriously threatened or injured, the blink dog teleports away and does not return.
- *Notes:* Blink dogs use instinctive teleportation to reposition in combat and avoid danger.

### Blue Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 9 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Large |
| XP | 1900 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Bronze Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x 25% Level Age related Magic Use every 4 agelevels ; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Large |
| XP | 1900 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Carnivorous Ape

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 2-8 |
| AC | 6 |
| Move | 12" |
| HD | 5 |
| Lair | 10% |
| Treasure | C |
| Attacks | 1x Claw 1d4; 1x Claw 1d4; 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Low (upper) |
| Alignment | Neutral |
| Size | Large |
| XP | 170 + 5/hp |
| Dungeon table | Level 4, Roll 01-08 |

- *Notes:* Due to keen senses, the ape is surprised only on a roll of 1. Very aggressive relative of the gorilla; cunning and hungers for human flesh.

### Copper Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 8 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic good |
| Size | Large |
| XP | 1900 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Gargoyle

| Property | Value |
|---|---|
| Type | Magical Creature |
| Frequency | Uncommon |
| Appearing | 2-16 |
| AC | 5 |
| Move | 9" |
| HD | 4+4 |
| Lair | 20% |
| Treasure | C |
| Attacks | 2x Claw 1d3; 1x Bite 1d6; 1x Horn 1d4 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 165 + 5/hp |
| Dungeon table | Level 4, Roll 25-30 |

- **Special defenses: +1 or better weapons to hit** - Only hit by magic weapons.
- *Notes:* If flying: either 1 horn attack OR 2 claw attacks. 20% found with margoyles.

### Ghast

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 1-6 |
| AC | 4 |
| Move | 15" |
| HD | 4 |
| Lair | 10% |
| Treasure | B, Q, R, S, T |
| Attacks | 2x Claw 1d4; 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 190 + 4/hp |
| Dungeon table | Level 4, Roll ¨31-36 |

- **Special attacks: Nausea** - Carrion stench in 10’ radius causes nausea unless save vs. poison is made; failure imposes -2 to hit.
- **Special attacks: Paralyzation** - Paralyzes like a ghoul, but duration is doubled (6–24 turns); affects elves.
- **Special defenses: Immune to Sleep & Charm** - As undead, ghasts cannot be affected by sleep or charm spells.
- **Special defenses: Cold Iron Vulnerability** - Cold iron weapons deal double damage.
- *Notes:* Often found with packs of ghouls; can be turned by clerics.

### Gold Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 11 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Genius |
| Alignment | Lawful good |
| Size | Large |
| XP | 2000 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Gray Ooze

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 8 |
| Move | 1" |
| HD | 3+3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Slam 2d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Medium |
| XP | 200 + 5/hp |
| Dungeon table | Level 4, Roll ¨37-40 |

- **Special attacks: Destroy Metal** - Touch with antennae rusts or corrodes metal instantly; magical items gain a saving throw.
- **Special defenses: Immunity to cold** - Immune to cold.
- **Special defenses: Immunity to fire and heat** - Immune to fire and heat.
- **Special defenses: Mind-affecting spells Immunity** - Immune to charm, sleep, and all mind-affecting spells
- **Special defenses: Hit on Monster Destroys Metal** - Weapons striking the monster corrode
- *Notes:* https://1eonline.info/1mm/grayooze.htm

### Green Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 8 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Average to very |
| Alignment | Lawful evil |
| Size | Large |
| XP | 1000 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Harpy

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-12 |
| AC | 7 |
| Move | 15" |
| HD | 3 |
| Lair | 25% |
| Treasure | C |
| Attacks | 2x Claw 1d3; 1x Weapon or Club 1d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 145 + 3/hp |

- **Special attacks: Charm** - A harpy’s touch charms creatures failing a save vs. Magic; charmed victims are tortured and devoured.
- *Notes:* Aerial combat class C; can plummet like an eagle.

### Hell Hound

| Property | Value |
|---|---|
| Type | Canine |
| Frequency | Very rare |
| Appearing | 2-8 |
| AC | 4 |
| Move | 12" |
| HD | 5 |
| Lair | 30% |
| Treasure | C |
| Attacks | 1x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 250 + 8/hp |
| Dungeon table | Level 4, Roll ¨41-44 |

- **Special attacks: Hell Hound Breathe Fire** - Breathes scorching fire that deals 1 HP per HD, half on save vs. Dragon Breath.
- **Special defenses: Exceptional Senses** - Locates hidden or invisible creatures 50% of the time.
- *Notes:* Surprises opponents on 1–4 out of 6; surprised only on 1. https://1eonline.info/1mm/hellhound.htm

### Hydra 5 Heads

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 5 |
| Lair | 20% |
| Treasure | B |
| Attacks | 5x Head Attacks 1d6 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 165 + 5/hp |
| Dungeon table | Level 4, Roll ¨45-46 |

- *Notes:* Hydras vary in head count; attack numbers scale with remaining heads (15–19).

### Hydra 6 Heads

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 6 |
| Lair | 20% |
| Treasure | B |
| Attacks | 6x Head Attacks 1d6 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 400 + 8/hp |
| Dungeon table | Level 4, Roll 47 |

- **Special attacks: Pyro hydra breath** - Once per battle, breathes fire for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.
- *Notes:* Hydras vary in head count; attack numbers scale with remaining heads (13–19).

### Hydra 7 Heads

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 7 |
| Lair | 20% |
| Treasure | B |
| Attacks | 7x Head Attacks 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 400 + 8/hp |

- *Notes:* Hydras vary in head count; attack numbers scale with remaining heads (13–19).

### Hydra, Pyro 5 Heads

| Property | Value |
|---|---|
| Type | Monstrous Beast |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 5 |
| Lair | - |
| Treasure | None |
| Attacks | 5x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi-intelligent |
| Alignment | Neutral |
| Size | Large |
| XP | 350 + 0/hp |
| Dungeon table | Level 4, Roll 48 |

- **Special attacks: Pyro hydra breath** - Once per battle, breathes fire for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.

### Lvl 4 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 4 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 350 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 4 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 400 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 4 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 300 + 1/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 5 |
| Move | 12" |
| HD | 4 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 350 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 4 |
| Move | 6" |
| HD | 4 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 300 + 1/hp |


### Lvl 4 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 4+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 350 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 7 |
| Move | 12" |
| HD | 4+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 300 + 0/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 6 |
| Move | 12" |
| HD | 4 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 350 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 6" |
| HD | 4 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 400 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 4 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 400 + 2/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Lvl 4 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 4 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 300 + 1/hp |
| Dungeon table | Level 4, Roll 15-22 then Character Subtable |


### Owlbear

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 5 |
| Move | 12" |
| HD | 5+2 |
| Lair | 30% |
| Treasure | C |
| Attacks | 1x Claw 2d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Neutral |
| Size | Large |
| XP | 225 + 8/hp |
| Dungeon table | Level 4, Roll 76-78 |

- **Special attacks: Hug** - If both claws hit, owlbear hugs for 2d8 damage.
- *Notes:* Ferocious hybrid of bear and owl; notorious for aggression and territorial behavior.

### Poisonous Toad

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-8 |
| AC | 7 |
| Move | 12" |
| HD | 2 |
| Lair | 0% |
| Treasure | None |
| Attacks | 1x Bite 1d4+1 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 155 + 2/hp |

- **Special attacks: Poison** - Victim must save vs. poison or die immediately.
- *Notes:* Indistinguishable from non-poisonous giant toads.

### Pyrohydra 5 Heads

| Property | Value |
|---|---|
| Type | Monstrous Beast |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 60" |
| HD | 5 |
| Lair | - |
| Treasure | C |
| Attacks | 5x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi-intelligent |
| Alignment | Neutral |
| Size | Large |
| XP | 450 + 0/hp |

- **Special attacks: Pyro hydra breath** - Once per battle, breathes fire for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.

### Red Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 9 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1950 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Rust Monster

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 18" |
| HD | 5 |
| Lair | 10% |
| Treasure | Q (x10) |
| Attacks | 2x Antennae Touch Nil |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 185 + 4/hp |
| Dungeon table | Level 4, Roll 79-80 |

- **Special attacks: Destroy Metal** - Touch with antennae rusts or corrodes metal instantly; magical items gain a saving throw.
- **Special defenses: Hit on Monster Destroys Metal** - Weapons striking the rust monster corrode as if touched by its antennae.
- *Notes:* Rust monsters inhabit subterranean places and feed on ferrous metals.

### Scorpion, Giant

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Uncommon |
| Appearing | 1-4 |
| AC | 3 |
| Move | 15" |
| HD | 5+5 |
| Lair | 50% |
| Treasure | D |
| Attacks | 2x Claw 1d10; 1x Sting 1d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 650 + 6/hp |

- **Special attacks: Deadly Poison** - Victim must save vs. poison or die.
- *Notes:* https://1eonline.info/1mm/scorpion.giant.htm

### Shadow

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 2-20 |
| AC | 7 |
| Move | 12" |
| HD | 3+3 |
| Lair | 40% |
| Treasure | F |
| Attacks | 1x Touch 1d4+1 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Medium |
| XP | 255 + 4/hp |
| Dungeon table | Level 4, Roll 81-82 |

- **Special attacks: Strength Drain** - Victim loses 1–4 points of Strength; if reduced to 0, they die.
- **Special defenses: Hit only by magic weapons** - Shadow can only be harmed by magic weapons.
- *Notes:* Shadow creatures drain strength and are difficult to detect. Shadow is immune to sleep, charm, hold, and cold-based attacks like many undeads

### Silver Dragon

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 10 |
| Lair | - |
| Treasure | D |
| Attacks | 2x Claw 1d6; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Large |
| XP | 1950 + 6/hp |
| Dungeon table | Level 4, Roll 23-24 then Dragon Subtable |


### Snake, Giant Constrictor

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 9" |
| HD | 3+2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 1; 1x Coil 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 85 + 4/hp |
| Dungeon table | Level 4, Roll 83-90 |

- **Special attacks: Constriction** - Snake coils around prey, dealing damage and restraining.
- *Notes:* Subterranean serpent; valued for meat and eggs.

### Snake, Poisonous

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-6 |
| AC | 6 |
| Move | 15" |
| HD | 2+1 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 1 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 255 + 3/hp |

- **Special attacks: Poison** - Snake bite delivers venom; save vs poison or suffer effects.
- *Notes:* Common serpent; sometimes harvested for stew, fried meat, or valuable eggs.

### Su-Monster

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 6 |
| Move | 9" |
| HD | 5+5 |
| Lair | 30% |
| Treasure | C, Y |
| Attacks | 4x Claw 1d4; 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic Neutral |
| Size | Medium |
| XP | 225 + 6/hp |
| Dungeon table | Level 4, Roll 91-94 |

- **Special attacks: Psionics** - Psionic ability score 120; attack/defense modes vary.
- *Notes:* Subterranean predator; vicious simian creature with psionic powers.

### Toad, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-12 |
| AC | 6 |
| Move | 6" |
| HD | 2+4 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 50 + 3/hp |

- *Notes:* Giant frogs can leap great distances and often inhabit swamps or marshes.

### Toad, Ice

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 5 |
| Lair | 40% |
| Treasure | C |
| Attacks | 1x Bite 3d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Large |
| XP | 205 + 4/hp |
| Dungeon table | Level 4, Roll 95-96 |

- **Special attacks: Cold Radiation** - Creatures within close proximity suffer cold damage; prolonged exposure can be lethal.
- *Notes:* Ice toads inhabit frozen caverns and lairs; their bodies radiate intense cold.

### Toad, Poisonous

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | 7 |
| Move | 6" |
| HD | 2 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d4+1 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Size | Medium |
| XP | 155 + 2/hp |
| Dungeon table | Level 4, Roll 97-100 |

- **Special attacks: Poison** - Victim must save vs. poison or die.
- *Notes:* Indistinguishable from non-poisonous giant toads.

### Werewolf

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 15" |
| HD | 4+3 |
| Lair | 25% |
| Treasure | B |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic Evil |
| Size | Medium |
| XP | 205 + 5/hp |
| Dungeon table | Level 4, Roll 49-62 |

- **Special defenses: Silver or Magic Weapons Required** - Can only be harmed by silver or magical weapons.
- *Notes:* Werewolves are swift predators; their alignment varies in folklore but is Chaotic Evil in AD&D.

### Yellow Mold

| Property | Value |
|---|---|
| Type | Fungus |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 9 |
| Move | 0" |
| HD | 0 |
| Lair | 0% |
| Treasure | None |
| Attacks | 1x Spore Burst 1d8 |
| Magic resistance | See Below |
| Intelligence | Non-Intelligent |
| Alignment | Neutral |
| Size | Medium |
| XP | 65 + 0/hp |
| Dungeon table | Level 4, Roll 63-75 |

- **Special attacks: Poison Spores** - Disturbing the mold releases deadly spores; inhalation can be fatal.
- **Special defenses: Affected only by fire based attacks** - Can only be harmed by fire-based attacks.
- *Notes:* Yellow mold grows in patches and is extremely dangerous when disturbed.

## Dungeon level 5

### Beetle, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Common |
| Appearing | 3-12 |
| AC | 4 |
| Move | 12" |
| HD | 1+2 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 20 + 2/hp |

- *Notes:* Approximately 2½ feet long; aggressive scavenger.

### Boar, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 2-8 |
| AC | 6 |
| Move | 12" |
| HD | 7 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Gore 3d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 225 + 8/hp |

- *Notes:* Stands 5 feet at the shoulder; extremely aggressive when wounded.

### Cockatrice

| Property | Value |
|---|---|
| Type | Magical Beast |
| Frequency | Uncommon |
| Appearing | 1-6 |
| AC | 6 |
| Move | 30" |
| HD | 5 |
| Lair | 30% |
| Treasure | D |
| Attacks | 1x Beak 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Small |
| XP | 315 + 5/hp |
| Dungeon table | Level 5, Roll 09-15 |

- **Special attacks: Petrification Touch** - Touch petrifies; save vs. stone or be turned to stone.
- *Notes:* https://1eonline.info/1mm/cockatrice.htm

### Displacer Beast

| Property | Value |
|---|---|
| Type | Beast |
| Frequency | Very rare |
| Appearing | 2-5 |
| AC | 4 |
| Move | 15" |
| HD | 6 |
| Lair | 25% |
| Treasure | D |
| Attacks | 2x Tentacle 2d4 |
| Magic resistance | Save as Lord (F12) with +2 bonus |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 475 + 8/hp |
| Dungeon table | Level 5, Roll 16-18 |

- **Special defenses: Displacement** - -2 on opponent's attack rolls due to optical distortion.
- *Notes:* https://1eonline.info/1mm/displacerbeast.htm

### Doppleganger

| Property | Value |
|---|---|
| Type | Shapechanger |
| Frequency | Very rare |
| Appearing | 3-12 |
| AC | 5 |
| Move | 9" |
| HD | 4 |
| Lair | 20% |
| Treasure | E |
| Attacks | 1x Slam 1d12 |
| Magic resistance | Standard |
| Alignment | Neutral |
| Size | Medium |
| XP | 190 + 4/hp |
| Dungeon table | Level 5, Roll 19-22 |


### Giant Spider

| Property | Value |
|---|---|
| Type | Arachnid |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 4 |
| Move | 12" |
| HD | 4+4 |
| Lair | 70% |
| Treasure | C |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 315 + 5/hp |
| Dungeon table | Level 5, Roll 87-100 |

- **Special attacks: Webs** - Constructs sticky horizontal or vertical webs functioning like a web spell; STR 18 breaks free in 1 round, STR 17 in 2 rounds, etc. Webs are highly flammable.
- **Special attacks: Poison** - Victim must save vs. poison or die.
- *Notes:* Web‑building ambush predator; may drop from above; flees from superior foes and hides.

### Imp

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Rare |
| Appearing | 1-2 |
| AC | 2 |
| Move | 12" |
| HD | 2+2 |
| Lair | 0% |
| Treasure | 0 |
| Attacks | 1x Tail 1d4 |
| Magic resistance | 25% |
| Intelligence | Average |
| Alignment | Lawful evil |
| Size | Small |
| XP | 275 + 3/hp |
| Dungeon table | Level 5, Roll 28 |

- **Special attacks: Poison** - Tail strike requires save vs. poison or die.
- **Special attacks: Magic Use** - Detect good, detect magic, invisibility at will, suggestion 1/day.
- **Special defenses: Magic Weapons Required** - Only silver or magical weapons can harm an imp.
- **Special defenses: Regeneration (1 HP/round)** - Regenerates 1 HP per melee round.
- **Special defenses: Magic Immunities** - Immune to cold, fire, electricity; saves as 7 HD creature.
- *Notes:* https://1eonline.info/1mm/imp.htm

### Lvl 5 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 5 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 600 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 4 |
| Move | 12" |
| HD | 5 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 700 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 5 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 500 + 1/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 5 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 600 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 5 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 500 + 1/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 5+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 600 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 7 |
| Move | 12" |
| HD | 5+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 500 + 0/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 5 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d10 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 600 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 2 |
| Move | 6" |
| HD | 5 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 700 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 3 |
| Move | 9" |
| HD | 5 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 700 + 2/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lvl 5 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 5 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 500 + 1/hp |
| Dungeon table | Level 5, Roll 01-08 then Character Subtable |


### Lycanthrope Wereboar

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Rare (dense woodlands and similar areas) |
| Appearing | 1-3 |
| AC | 7 |
| Move | 12" |
| HD | 5+2 |
| Lair | 20% |
| Treasure | B,S |
| Attacks | 1x Gore 2d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Large |
| XP | 275 + 6/hp |
| Dungeon table | Level 5, Roll 51-52 |

- **Special defenses: Silver or Magic Weapons Required** - Hit only by silver or magic weapons
- *Notes:* https://1eonline.info/1mm/wereboar.htm

### Minotaur

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 6 |
| Move | 12" |
| HD | 6+3 |
| Lair | 20% |
| Treasure | C |
| Attacks | 1x Butt 2d4; 1x Battle Axe 1d8 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 400 + 8/hp |
| Dungeon table | Level 5, Roll 53-60 |

- *Notes:* Can butt opponents 6' or taller (2–8 dmg) or bite shorter ones (1–4 dmg); typically wields huge axe or flail; tracks prey by scent; very aggressive and relentless.

### Ogre Mage

| Property | Value |
|---|---|
| Type | Lesser Spirit |
| Frequency | Very rare |
| Appearing | 1-6 |
| AC | 4 |
| Move | 9" |
| HD | 5+2 |
| Lair | 35% |
| Treasure | G, R, S |
| Attacks | 1x Weapon (Spear/Halberd) 1d12 |
| Magic resistance | Standard |
| Intelligence | Average to exceptional |
| Alignment | Lawful evil |
| Size | Large |
| XP | 900 + 6/hp |

- **Special attacks: Ogre Mage Sleep** - Once per day, sleep spell.
- **Special attacks: Ogre Mage Charm Person** - Once per day, charm person; save vs. spell negates.
- **Special attacks: Ogre Mage Cold Ray** - Once per day, ray of cold like a wand of cold, 8d8 damage; save for half.
- **Special attacks: Innate Magic** - Can fly (12 turns), become invisible, create darkness (1" radius), polymorph to humanoid form, and assume gaseous form.
- **Special defenses: Regeneration (1 HP/round)** - Regenerates 1 HP per melee round; severed limbs must be reattached.
- *Notes:* Stands 10.5 feet tall; uses huge spear/halberd; can fight with monk-style open-hand attacks depending on rank.

### Pyrohydra 6 Heads

| Property | Value |
|---|---|
| Type | Monstrous Beast |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 6 |
| Lair | - |
| Treasure | None |
| Attacks | 6x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi-intelligent |
| Alignment | Neutral |
| Size | Large |
| XP | 350 + 0/hp |
| Dungeon table | Level 5, Roll 27 |

- **Special attacks: Pyro hydra breath** - Once per battle, breathes fire for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.

### Quasit

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 2 |
| Move | 15" |
| HD | 3 |
| Lair | 0% |
| Treasure | Q(x3) |
| Attacks | 2x Claw 1d2; 1x Bite 1d4 |
| Magic resistance | 25% |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Small |
| XP | 325 + 3/hp |
| Dungeon table | Level 5, Roll 65 |

- **Special attacks: Poison** - Claw wounds drain 1 Dexterity unless save vs. poison is made.
- **Special attacks: Spell Use** - Detect good/magic, invisibility at will, fear 3" radius once/day.
- **Special defenses: Regeneration (1 HP/round)** - Regenerates 1 HP per melee round.
- **Special defenses: Unaffected by cold, fire, lightning; saves as 7 HD monster.** - Unaffected by cold, fire, lightning; saves as 7 HD monster.
- **Special defenses: Magic or Cold Iron Weapons** - Only harmed by magic or cold iron weapons.
- *Notes:* https://1eonline.info/1mm/quasit.htm

### Slithering Tracker

| Property | Value |
|---|---|
| Type | Ooze |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 5 |
| Lair | 10% |
| Treasure | C |
| Attacks | 0x Contact Nil |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Small |
| XP | 280 + 5/hp |
| Dungeon table | Level 5, Roll 71-72 |

- **Special attacks: Paralyzation** - Secretions paralyze unless save vs. paralyzation is made.
- **Special defenses: Transparency** - 95% undetectable.
- *Notes:* https://1eonline.info/1mm/slitheringtracker.htm

### Snake, Giant

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | 5 |
| Move | 12" |
| HD | 5 |
| Lair | - |
| Treasure | Nil |
| Attacks | 1x Bite 1d4 |
| Magic resistance | Standard |
| Size | Large |
| XP | 190 + 5/hp |


### Snake, Giant Amphisbaena

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 6 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 2x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 475 + 6/hp |
| Dungeon table | Level 5, Roll 73-74 |

- **Special attacks: Poison** - Both heads can bite; victims failing save vs. poison die instantly.
- **Special defenses: Cold Immunity** - Not harmed by cold-based attacks.
- *Notes:* Moves by grasping one neck with the other head and rolling like a hoop.

### Snake, Giant Poisonous

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 15" |
| HD | 4+2 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 390 + 5/hp |
| Dungeon table | Level 5, Roll 75-82 |

- **Special attacks: Giant Poisonous Snake Poison** - Victim takes 3–18 damage even on a successful save vs. poison.
- *Notes:* Large venomous serpent; extremely fast-moving.

### Snake, Giant Spitting

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 4+3 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 390 + 5/hp |
| Dungeon table | Level 5, Roll 83-86 |

- **Special attacks: Poison** - Victim must save vs. poison; bite is lethal.
- *Notes:* A giant spitting cobra variant.

### Subterranean Lizard

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Common |
| Appearing | 1-3 |
| AC | 5 |
| Move | 12" |
| HD | 6 |
| Lair | 20% |
| Treasure | O,P,Q(x5) |
| Attacks | 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 350 + 6/hp |
| Dungeon table | Level 5, Roll 32-50 |

- **Special attacks: Double Damage on Natural 20** - A natural 20 indicates the lizard clamps both jaws, dealing 4d6 damage.
- *Notes:* https://1eonline.info/1mm/lizard.subterranean.htm

### Troll

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1-12 |
| AC | 4 |
| Move | 12" |
| HD | 6+6 |
| Lair | 40% |
| Treasure | D |
| Attacks | 2x Claw 1d4+4; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 525 + 8/hp |

- **Special attacks: Multiattack** - Two claw attacks and one bite each round.
- **Special defenses: Regeneration (3 HP/round)** - Regenerates 3 hit points per round; only fire or acid prevents regeneration.
- *Notes:* Surprised only on a roll of 1. Voracious, cruel, and ugly-tempered; trolls are feared for their regenerative powers and ferocity.

## Dungeon level 6

### Basilisk

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 1-4 |
| AC | 4 |
| Move | 6" |
| HD | 6+1 |
| Lair | 40% |
| Treasure | F |
| Attacks | 1x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 1000 + 8/hp |
| Dungeon table | Level 6, Roll 01-03 |

- **Special attacks: Petrifying Gaze** - Any creature meeting its gaze must save or turn to stone.
- *Notes:* If its gaze is reflected back at it in bright light, the basilisk can petrify itself; can see into astral and ethereal planes.

### Brown Mold

| Property | Value |
|---|---|
| Type | Mold |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 9 |
| Move | 0" |
| HD | 0 (d0) |
| Lair | Nil |
| Treasure | Nil |
| Attacks | None |
| Magic resistance | See below |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 0 + 0/hp |
| Dungeon table | Level 6, Roll 56 |

- **Special attacks: Freezing Aura** - Drains heat from creatures within 5 feet. Each melee round inflicts 1d8 cold damage for every 10 degrees of body heat above 55 degrees.
- **Special attacks: Heat-Fed Growth** - Exposure to heat causes rapid expansion. Torches, flaming oil, and fire-based spells can increase its area by 2, 4, or 8 times.
- **Special defenses: Immune to Normal Attacks** - Unaffected by non-magical attacks.
- **Special defenses: Affected Only by Magical Cold** - Only magical cold has a significant effect on brown mold.
- **Special defenses: Dormancy** - Cold causes the mold to become dormant for 5-30 turns.
- **Special defenses: Cold Creature Immunity** - Its draining effect does not harm creatures that naturally use or embody cold.
- *Notes:* Brown mold feeds on radiant energy and body heat rather than light. It is not affected by light spells or faerie fire. White dragon breath or a wand of cold will kill it. Psionic Ability: Nil. Attack/Defense Modes: Nil.

### Carrion Crawler

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 1-6 |
| AC | 7 |
| Move | 12" |
| HD | 3+1 |
| Lair | 50% |
| Treasure | B |
| Attacks | 8x Tentacles 0 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 580 + 4/hp |
| Dungeon table | Level 6, Roll 04-10 |

- **Special attacks: Paralysis** - Tentacles cause paralysis for 3–12 turns.
- *Notes:* Climbs walls and ceilings; multiple tentacle hits require multiple saving throws.

### Devil, Erinyes

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | 2 |
| Move | 6" |
| HD | 6+6 |
| Lair | 20% |
| Treasure | R |
| Attacks | 1x Dagger 2d4 |
| Magic resistance | 30% |
| Intelligence | Average |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1425 + 10/hp |
| Dungeon table | Level 6, Roll 17 |

- **Special attacks: Venomous Dagger** - Magical venomous dagger causes painful wounds; victims must save vs. poison or faint for 1-6 rounds.
- **Special attacks: Rope of Entanglement** - Carries a rope of entanglement to restrain fallen victims.
- **Special attacks: Cause Fear** - Cause fear (as a fear wand)
- **Special attacks: Erinyes Fear** - Anyone who sees an erinyes must save vs. wand or be affected by fear.
- **Special attacks: Summon Erinyes** - Once per round may use one power: detect invisible, invisibility, or summon another erinyes (25% success).
- **Special defenses: Devil Traits** - Can be harmed by ordinary weapons.
- *Notes:* 7' tall; covered in barbs; extremely aggressive; serves higher devils as shock troops.

### Djinni

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 7+3 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Strike 2d8 |
| Magic resistance | Standard |
| Intelligence | Average-high |
| Alignment | Chaotic good |
| Size | Large |
| XP | 725 + 5/hp |
| Dungeon table | Level 6, Roll 18-19 |

- *Notes:* Can travel elemental and astral planes; rarely uses weapons (20% chance).

### Giant Crocodile

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-12 |
| AC | 4 |
| Move | 6" |
| HD | 7 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 3d6; 1x Tail 2d10 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 400 + 8/hp |

- *Notes:* Giant crocodiles are 21–30 feet long and extremely dangerous ambush predators.

### Giant Poisonous Snake

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Uncommon |
| Appearing | 1-6 |
| AC | 5 |
| Move | 15" |
| HD | 4+2 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 390 + 5/hp |

- **Special attacks: Giant Poisonous Snake Poison** - Victims take 3–18 damage even on a successful save.
- *Notes:* Attack range is 8 feet (half the snake’s length).

### Giant Warrior Ant

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-100 |
| AC | 3 |
| Move | 18" |
| HD | 3 |
| Lair | 10% |
| Treasure | Nil |
| Attacks | 1x Mandibles 2d8; 1x Poison Sting 3d12 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Small |
| XP | 40 + 3/hp |

- **Special attacks: Poison Sting** - If the sting hits, victim must save vs. poison; success reduces damage to 1–4.
- *Notes:* Warrior ants accompany worker ants; one warrior per five workers in lair.

### Green Slime

| Property | Value |
|---|---|
| Type | Fungus |
| Frequency | Rare |
| Appearing | 1-6 |
| AC | 9 |
| Move | 0" |
| HD | 2 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 0x None Nil |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Small |
| XP | 610 + 2/hp |
| Dungeon table | Level 6, Roll 22-25 |

- **Special attacks: Flesh Conversion** - Drops from above and attaches to living flesh; in 1-4 rounds the victim becomes green slime (no resurrection possible).
- **Special attacks: Corrosion** - Eats wood slowly (1 inch per hour) and metal quickly; plate armor is consumed in 3 rounds.
- **Special defenses: Immune to Weapons** - Weapons do it no harm; it can be scraped off, excised, frozen or burned.
- **Special defenses: Green Slime Spell Reaction** - Only fire, cold or Cure Disease harm it; other spells have no effect.
- *Notes:* Larger patches gain +1 HD per additional 3 square feet.

### Hydra 8 Heads

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 8 |
| Lair | 20% |
| Treasure | B |
| Attacks | 8x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 650 + 10/hp |
| Dungeon table | Level 6, Roll 26-28 |

- *Notes:* https://1eonline.info/1mm/hydra.htm

### Jackalwere

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 4 |
| Move | 12" |
| HD | 4 |
| Lair | 30% |
| Treasure | C |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Chaotic evil |
| Size | Small |
| XP | 800 + 4/hp |
| Dungeon table | Level 6, Roll 29-35 |

- **Special attacks: Sleep Gaze** - Gaze causes sleep on any unsuspecting creature that fails its save vs. magic.
- **Special defenses: Iron or Magic Weapons Required** - Jackalwere can only be hit by iron or magical weapons.
- *Notes:* Can assume human form; often uses human weapons; 20% chance to be accompanied by normal jackals.

### Lammasu

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 6 |
| Move | 12" |
| HD | 7+7 |
| Lair | 30% |
| Treasure | R,S,T |
| Attacks | 2x Claw 1d6 |
| Magic resistance | 30% |
| Intelligence | Genius |
| Alignment | Lawful good |
| Size | Large |
| XP | 1700 + 12/hp |
| Dungeon table | Level 6, Roll 36 |

- **Special attacks: Level 4 Cleric spells** - Can use clerical spells up to 4th level at 6th‑level proficiency.
- *Notes:* Can become invisible and dimension door at will; 10% can speak holy word; aerial combat class C.

### Lvl 6 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 6 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 750 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 6 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 850 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 6 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 650 + 1/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 6 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 750 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 6 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 650 + 1/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 6+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 750 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 6+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 650 + 0/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 6 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 1d12 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 750 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 6 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 850 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 9" |
| HD | 6 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 850 + 2/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lvl 6 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 6 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 650 + 1/hp |
| Dungeon table | Level 6, Roll 11-16 then Character Subtable |


### Lycanthrope Weretiger

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Rare |
| Appearing | 1-2 |
| AC | 3 |
| Move | 12" |
| HD | 6+2 |
| Lair | 15% |
| Treasure | D,Q(x5) |
| Attacks | 2x Claw 1d4; 1x Bite 1d12 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Large |
| XP | 525 + 8/hp |
| Dungeon table | Level 6, Roll 39-45 |

- **Special attacks: Rake** - If both claws hit, weretiger rakes for 2–5/2–5 additional damage.
- **Special defenses: Silver or Magic Weapons Required** - Weretigers can only be hit by silver or magical weapons.
- *Notes:* Weretigers are solitary and territorial; can assume human, tiger, or hybrid form.

### Lycanthrope Werewolf

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Common |
| Appearing | 3-18 |
| AC | 5 |
| Move | 15" |
| HD | 4+3 |
| Lair | 25% |
| Treasure | B |
| Attacks | 1x Bite 2d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 205 + 5/hp |

- **Special attacks: Surprise** - Can surprise opponents on a roll of 1–3.
- **Special defenses: Silver or Magic Weapons Required** - Werewolves can only be hit by silver or magical weapons.
- *Notes:* Often found in swamps; wolfwere variant exists; highly territorial and predatory.

### Lycanthrope, Werebear

| Property | Value |
|---|---|
| Type | Lycanthrope |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | C |
| Attacks | 2x Claw 2d4; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Neutral good |
| Size | Large |
| XP | 650 + 7/hp |
| Dungeon table | Level 6, Roll 37-38 |

- **Special defenses: Silver or Magic Weapons Required** - Can only be hit by silver or magical weapons.

### Manticore

| Property | Value |
|---|---|
| Type | Monstrous Beast |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 4 |
| Move | 12" |
| HD | 6+3 |
| Lair | 20% |
| Treasure | E |
| Attacks | 2x Claw 1d3; 1x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Lawful evil |
| Size | Large |
| XP | 525 + 8/hp |
| Dungeon table | Level 6, Roll 46-50 |

- **Special attacks: Tail Spikes** - Fires volleys of 6 iron spikes (18" range, 1–6 damage each). Can fire 4 volleys.

### Medusa

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 5 |
| Move | 9" |
| HD | 6 |
| Lair | 50% |
| Treasure | P,Q(x10),X,Y |
| Attacks | 1x Bite 1d4 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 725 + 6/hp |
| Dungeon table | Level 6, Roll 51-55 |

- **Special attacks: Medusa Gaze** - Creatures within 3" who meet the gaze must save vs. petrification or turn to stone.
- **Special attacks: Poisonous Hair Asps** - If the victim averts eyes, the medusa bites with asp‑hair; save vs. poison or die.
- *Notes:* Gaze works on astral and ethereal creatures; reflected gaze turns the medusa to stone.

### Ogre Magi

| Property | Value |
|---|---|
| Type | Giant |
| Appearing | 1-2 |
| AC | 5 |
| Move | Walk 30" |
| HD | 4+1 |
| Lair | - |
| Treasure | A |
| Attacks | 1x Club 2d6 |
| Magic resistance | Standard |
| Intelligence | Average to exceptional |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 400 + 5/hp |
| Dungeon table | Level 6, Roll 59-60 |


### Otyugh

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 3 |
| Move | 6" |
| HD | 7 |
| Lair | Nil |
| Treasure | Special |
| Attacks | 2x Tentacle 1d8; 1x Bite 1d4+1 |
| Magic resistance | Standard |
| Intelligence | Low to average |
| Alignment | Neutral |
| Size | Medium to Large |
| XP | 1500 + 15/hp |
| Dungeon table | Level 6, Roll 61-68 |

- **Special attacks: Disease** - A creature bitten has a 90% chance of being infected with disease (typhus).
- **Special defenses: Never Surprised** - The eyestalk thrust above the offal prevents the otyugh from being surprised.
- *Notes:* Omnivorous scavenger living in dung and rubbish; semi-telepathic; 90% of encounters are a single individual; no interest in treasure.

### Phase Spider

| Property | Value |
|---|---|
| Type | Arachnid |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 6 |
| Move | 6" |
| HD | 5+5 |
| Lair | 75% |
| Treasure | E |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Neutral |
| Size | Large |
| XP | 700 + 6/hp |
| Dungeon table | Level 6, Roll 74-77 |

- **Special attacks: Phase Spider Poison** - Victim must save vs. poison at -2.
- **Special attacks: Webs** - Webs are equal to those of giant spiders.
- **Special defenses: Phasing** - Shifts out of phase when attacking or attacked, returning only to deliver its bite; impervious to nearly all attacks while out of phase. A phase door spell holds it in phase for 7 melee rounds.
- *Notes:* Ambush predator; phases to strike and retreat; extremely dangerous due to poison and ethereal movement.

### Rakshasa

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Very rare |
| Appearing | 1-4 |
| AC | -4 |
| Move | 15" |
| HD | 7 |
| Lair | 25% |
| Treasure | F |
| Attacks | 2x Claw 1d3; 1x Bite 1d4+1 |
| Magic resistance | See below |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1700 + 12/hp |
| Dungeon table | Level 6, Roll 69-70 |

- **Special attacks: Illusion and ESP** - Uses ESP and creates the illusion of what its prey deems friendly, withholding attack until prey is off-guard.
- **Special attacks: Level 3 Magic-User spells** - Casts magic-user spells up to 3rd level
- **Special attacks: Level 1 Cleric spells** - Casts cleric spells of 1st level
- **Special defenses: Immune to Spells Below 8th Level** - Not affected by spells under the 8th level.
- **Special defenses: Rakshasa Weapon Defense** - Cannot be harmed by non-magical weapons; magical weapons below +3 do half damage; crossbow bolts blessed by a cleric kill it.
- *Notes:* Evil spirits encased in flesh, fond of human meat. If more than one is found in its lair, the group is a male and one or more females.

### Salamander

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 9" |
| HD | 7+7 |
| Lair | 75% |
| Treasure | F |
| Attacks | 1x Metal Spear 1d6; 1x Tail Constriction 2d6 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 1350 + 14/hp |
| Dungeon table | Level 6, Roll 71-73 |

- **Special attacks: Heat** - Each hit adds 1-6 points of heat damage; fire resistant creatures suffer no heat damage.
- **Special defenses: +1 or better weapons to hit** - Affected only by magical weaponry, magical creatures, or creatures of great strength.
- **Special defenses: Immunity to fire and heat** - Impervious to all fire-based attacks.
- **Special defenses: Immune to Sleep, Charm, and Hold** - Sleep, charm, and hold spells are ineffective.
- **Special defenses: Cold Vulnerability** - Cold based attacks cause an additional 1 point of damage per die.
- *Notes:* Creatures of the elemental plane of fire; upper body AC 5, lower body AC 3. They hate cold and prefer temperatures of 300 degrees or more.

### Wight

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Uncommon |
| Appearing | 2-16 |
| AC | 5 |
| Move | 30" |
| HD | 4+3 |
| Lair | 70% |
| Treasure | D |
| Attacks | 1x Energy Drain Touch 1d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 175 + 5/hp |
| Dungeon table | Level 6, Roll 89-93 |

- **Special attacks: Energy Drain** - Target loses 1 level unless save vs death.
- **Special defenses: Undead Traits** - Immune to charm, sleep, hold.

### Wind Walker

| Property | Value |
|---|---|
| Type | Elemental |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 7 |
| Move | 12" |
| HD | 6+3 |
| Lair | 20% |
| Treasure | C, R |
| Attacks | 1x Strike 3d6 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Neutral |
| Size | Medium |
| XP | 0 + 0/hp |
| Dungeon table | Level 6, Roll 94-95 |


### Wraith

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Uncommon |
| Appearing | 2-12 |
| AC | 4 |
| Move | 12" |
| HD | 5+3 |
| Lair | 25% |
| Treasure | E |
| Attacks | 1x Touch 1d6 |
| Magic resistance | See below |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 575 + 6/hp |
| Dungeon table | Level 6, Roll 96-98 |

- **Special attacks: Energy Drain** - Touch drains 1 life level from the victim.
- **Special defenses: Silver or Magic Weapons Required** - Wraiths can only be hit by silver or magical weapons.
- **Special defenses: Silver Weapons Half Damage** - Silver weapons cause only half damage; magically enchanted weapons score full damage.
- **Special defenses: Limited Spell Immunity** - Unaffected by sleep, charm, hold, or cold-based spells.
- **Special defenses: Poison & Paralysis Immunity** - Immune to all poison and paralysis effects.
- **Special defenses: Holy Water and Raise Dead Vulnerability** - Holy water causes 2-8 hit points of damage per vial that hits; a raise dead spell slays a wraith.
- *Notes:* Semi‑material undead; can drain levels even through armor; often found in catacombs or ruined cities.

### Wyvern

| Property | Value |
|---|---|
| Type | Dragonkin |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 24" |
| HD | 7+7 |
| Lair | 30% |
| Treasure | E |
| Attacks | 1x Bite 2d8; 1x Sting 1d4 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Neutral evil |
| Size | Large |
| XP | 925 + 10/hp |
| Dungeon table | Level 6, Roll 99-100 |

- **Special attacks: Deadly Poison** - Victim must save or die; delivered by the tail stinger.
- *Notes:* Aerial predator; clumsy flyer (MC E); extremely aggressive; tail can strike over its back to hit opponents.

## Dungeon level 7

### Black Pudding

| Property | Value |
|---|---|
| Type | Ooze |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 6 |
| Move | 6" |
| HD | 10 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Corrosive Touch 3d8 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Medium |
| XP | 1350 + 14/hp |
| Dungeon table | Level 7, Roll 01-05 |

- **Special attacks: Dissolve Wood** - Can dissolve 2 inches of wood equal to its diameter in 1 round.
- **Special attacks: Destroy Metal** - Chainmail in 1 round; plate mail in 2; magical armor requires +1 round per plus.
- **Special defenses: Immunity to Blows** - Physical blows split it into multiple attacking puddings.
- **Special defenses: Immunity to Cold** - Cold has no effect.
- **Special defenses: Immunity to Lightning** - Lightning splits it into multiple attacking puddings.
- *Notes:* Flows through 1" cracks; moves on walls and ceilings; fire deals normal damage; color variants include grey, brown, and white; size correlates with hit points.

### Chimera

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 5 |
| Move | 18" |
| HD | 9 |
| Lair | 40% |
| Treasure | F |
| Attacks | 2x Claw 1d3; 2x Goat Horns 1d4; 1x Lion Bite 3d12; 1x Dragon Bite 3d12 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1000 + 12/hp |
| Dungeon table | Level 7, Roll 11-14 |

- **Special attacks: Breath Weapon** - Dragon head breathes fire for 3–24 damage, range 5", 50% chance to use.
- *Notes:* Three-headed monster: goat hindquarters, lion forequarters, dragon wings and head; clumsy flyer (18", class E); speaks limited red dragon tongue.

### Demon, Succubus

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 18" |
| HD | 6 |
| Lair | 5% |
| Treasure | I,Q |
| Attacks | 2x Claw 1d3 |
| Magic resistance | 70% |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 2100 + 6/hp |
| Dungeon table | Level 7, Roll 15 |

- **Special attacks: Energy Drain** - Drains life energy; see DMG 54.22.
- **Special attacks: Charm Person** - May cast charm person at will; save vs. spell negates.
- **Special attacks: Succubus Gate** - May gate in a type IV demon (70%), type VI (25%), or a demon lord or prince (5%); only a 40% chance that the gate opens.
- **Special attacks: Psionics** - Psionic ability 200; attack/defense modes D/G, I.
- **Special defenses: Hit only by magic weapons** - Cannot be harmed by any sort of normal weaponry.
- *Notes:* 6' tall; seductive infiltrator demon; often found in forest wilderness; highly dangerous due to charm and energy drain.

### Demon, Type I

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 0 |
| Move | 18" |
| HD | 8 |
| Lair | 5% |
| Treasure | B |
| Attacks | 2x Claw 1d4; 2x Claw (Rear) 1d8; 1x Bite 1d6 |
| Magic resistance | 50% |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1275 + 10/hp |
| Dungeon table | Level 7, Roll 16 |

- **Special attacks: Vrock Gate** - May gate in another type I demon (10% chance of success).
- **Special attacks: Telekinesis** - Weapon is thrown 20 feet away. Victim can R)un and get the weapon for 2 rounds, E)quip weapon from inventory, or F)ight with bare hands.
- *Notes:* (Vrock) 8.5' tall; vulture-like demon; vicious melee attacker with five natural attacks.

### Demon, Type II 

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | -2 |
| Move | 12" |
| HD | 9 |
| Lair | 10% |
| Treasure | C |
| Attacks | 2x Claw 1d3; 1x Bite 4d4 |
| Magic resistance | 55% |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 2000 + 12/hp |
| Dungeon table | Level 7, Roll 17 |

- **Special attacks: Hezrou Gate** - May gate in another type II demon (20% chance of success).
- **Special attacks: Cause Fear** - Cause fear (as a fear wand): save vs. wand or flee in terror for 6 rounds.
- **Special attacks: Telekinesis** - Weapon is thrown 20 feet away. Victim can R)un and get the weapon for 2 rounds, E)quip weapon from inventory, or F)ight with bare hands.
- **Special defenses: Demon Traits** - Includes immunities and resistances typical of Type II demons.
- *Notes:* (Hezrou) 7'+ tall; hulking, toad-like demon; extremely strong and durable.

### Demon, Type III

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | -4 |
| Move | 9" |
| HD | 10 |
| Lair | 15% |
| Treasure | D |
| Attacks | 2x Pincer 2d12; 2x Arm Strike 1d3; 1x Bite 2d5 |
| Magic resistance | 60% |
| Intelligence | Average |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 2400 + 14/hp |
| Dungeon table | Level 7, Roll 18 |

- **Special attacks: Cause Fear** - Cause fear (as a fear wand): save vs. wand or flee in terror for 6 rounds.
- **Special attacks: Telekinesis** - Weapon is thrown 20 feet away. Victim can R)un and get the weapon for 2 rounds, E)quip weapon from inventory, or F)ight with bare hands.
- **Special attacks: Psionics** - Psionic ability 100; attack/defense modes E/F.
- **Special attacks: Seize & Teleport** - If both pincers grasp for 1 full round, can teleport victim away.
- **Special defenses: Demon Traits** - Normal attacks affect this demon type; additional resistances typical of Type III demons.
- *Notes:* (Glabrezu) 9.5' tall; goat‑horned dog‑like head; massive pincers; two small human arms on chest; extremely dangerous melee and spell‑using demon.

### Devil, Barbed

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Uncommon |
| Appearing | 1-12 |
| AC | 0 |
| Move | 12" |
| HD | 8 |
| Lair | 50% |
| Treasure | Nil |
| Attacks | 2x Claw 2d4; 1x Tail 3d4 |
| Magic resistance | 35% |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1425 + 10/hp |
| Dungeon table | Level 7, Roll 19 |

- **Special attacks: Barbed Fear** - Generates fear upon striking an opponent; save vs. wand or flee in terror.
- **Special attacks: Hold Person** - Holds 1d3 party members unless they save vs. spell.
- **Special attacks: Summon Barbed Devil** - May summon another barbed devil (30% chance of success).
- **Special defenses: Never Surprised** - Always aware of surroundings; cannot be caught off guard.
- *Notes:* 7' tall; covered in barbs; extremely aggressive; serves higher devils as shock troops.

### Devil, Bone

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Uncommon |
| Appearing | 1-8 |
| AC | -1 |
| Move | 15" |
| HD | 9 |
| Lair | 55% |
| Treasure | Nil |
| Attacks | 1x Strike 3d4 |
| Magic resistance | 40% |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Large |
| XP | 2800 + 12/hp |
| Dungeon table | Level 7, Roll 20 |

- **Special attacks: Cause Fear** - Generates fear in a 5' radius sphere (as a fear wand)
- **Special attacks: Bone Hook** - Bane hook; any creature hit by it has a 50% chance of being stuck fast.
- **Special attacks: Tail** - Against stuck victims: tail strike deals 2-8 damage and drains 1-4 Strength for 10 melee rounds unless a save vs. poison is made.
- **Special attacks: Summon Bone Devil** - Can summon another bone devil (40% chance of success).
- **Special attacks: Create Illusion** - At will, once per turn or melee round: create illusion.
- **Special attacks: Wall of Ice** - Once per day it is able to create a wall of ice.
- **Special defenses: Ultravision (60')** - Sees light in the ultra-violet spectrum at 60' range.
- **Special defenses: Invisibility** - At will, once per turn or melee round: become invisible, detect invisible, fly.
- *Notes:* 9½' tall; extremely cruel; powerful enforcer among devils.

### Devil, Horned

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Uncommon |
| Appearing | 1-5 |
| AC | -5 |
| Move | 18" |
| HD | 5+5 |
| Lair | 55% |
| Treasure | I |
| Attacks | 2x Claw 1d4; 1x Bite 1d4+1; 1x Tail 1d3 |
| Magic resistance | 50% |
| Intelligence | High |
| Alignment | Lawful evil |
| Size | Large |
| XP | 1320 + 6/hp |
| Dungeon table | Level 7, Roll 21 |

- **Special attacks: Cause Fear** - Exudes fear in a 5' radius (saving throw versus wand applies).
- **Special attacks: Horned Weapon** - If armed (fork 75%: 2-12 damage; barbed whip 25%: 1-4 damage plus stun for the same number of rounds unless save vs. magic). Tail strike (1-3) causes a wound that bleeds 1 HP until bound or cured.
- **Special attacks: Summon Horned Devil** - Can summon another horned devil (50% chance of success).
- **Special attacks: Wall of Fire** - Once per day: wall of fire of triple normal strength (3-24 hit points).
- **Special defenses: +1 or better weapon to hit** - Can only be hit by +1 or better magic weapons.
- *Notes:* 9' tall; extremely powerful greater devil; feared enforcer of the Nine Hells.

### Dragon, Green

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Rare |
| Appearing | 1 |
| AC | -1 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | H |
| Attacks | 2x Claw 1d8; 1x Bite 3d10; 1x Breath Weapon 12d6 (chlorine gas) |
| Magic resistance | Standard |
| Intelligence | Average to very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 6000 + 14/hp |
| Dungeon table | Level 7, Roll 22-23 then Dragon Subtable |


### Dragon, Red

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | -1 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | H |
| Attacks | 2x Claw 1d8; 1x Bite 3d10; 1x Breath Weapon 12d6 (fire cone) |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 7000 + 15/hp |
| Dungeon table | Level 7, Roll 22-23 then Dragon Subtable |


### Dragon, Silver

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | -1 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | H |
| Attacks | 2x Claw 1d8; 1x Bite 3d10; 1x Breath Weapon 12d6 (cold or paralyzing gas) |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Medium |
| XP | 7000 + 15/hp |
| Dungeon table | Level 7, Roll 22-23 then Dragon Subtable |


### Efreeti

| Property | Value |
|---|---|
| Type | Genie |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 2 |
| Move | 24" |
| HD | 10 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Fist 3d8 |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Neutral |
| Size | Large |
| XP | 1950 + 14/hp |
| Dungeon table | Level 7, Roll 24 |

- **Special attacks: Wall of Fire (Normal)** - Once per encounter an efreeti may raise a wall of fire: 1d8 fire damage to every party member (save vs. spell for half).
- **Special attacks: Grant Wishes** - A hostile efreeti may grant a wish, twisting it to the letter (HP halved, item lost, ability -1 or 10 years of aging), and then goes free.
- **Special attacks: Create Illusion** - Can create a lasting illusion with visual and audial components (listed only).
- **Special defenses: Magical Fire -1 Per Die** - Normal fire does no harm; magical fire attacks do 1 less damage per die.
- *Notes:* 12' tall; native to the City of Brass; extremely strong and dangerous; can fly using fiery propulsion.

### Elemental, Air

| Property | Value |
|---|---|
| Type | Elemental |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 2 |
| Move | 36" |
| HD | 12 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Air Slam 2d10 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Neutral |
| Size | Large |
| XP | 2850 + 15/hp |
| Dungeon table | Level 7, Roll 25-26 |

- **Special attacks: Whirlwind** - Takes a turn to form (height in inches equals its HD), then sweeps the party for one round: creatures under 3 HD are killed, all others take 2d8. Takes a further turn to dissipate. Once per encounter.
- **Special defenses: +2 or better weapon to hit** - Requires +2 or better weapon to hit.
- *Notes:* Gains +1 to hit and +2 damage per die when fighting in the air; moves like a djinni.

### Ettin

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 3 |
| Move | 12" |
| HD | 10 |
| Lair | 20% |
| Treasure | O,C,Y |
| Attacks | 1x Left Arm 2d16; 1x Right Arm 3d18 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1950 + 14/hp |
| Dungeon table | Level 7, Roll 27-30 |

- **Special defenses: Alertness** - Surprised only on a roll of 1 due to two heads.
- *Notes:* Two-headed nocturnal giant; lairs underground; uses spiked clubs; one head always alert; strength 19 grants +6 damage bonus.

### Fire Giant

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Uncommon |
| Appearing | 1-8 |
| AC | 3 |
| Move | 12" |
| HD | 11+3 |
| Lair | 35% |
| Treasure | E |
| Attacks | 1x Strike 5d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Lawful evil |
| Size | Large |
| XP | 2700 + 16/hp |
| Dungeon table | Level 7, Roll 36-37 |

- **Special attacks: Hurl Rocks (2d10)** - Hurls rocks from 1" to 20" for 2-20 damage; opens a fight by throwing a rock, then occasionally throws instead of striking.
- **Special defenses: Immunity to fire and heat** - Impervious to fire, even red dragon breath.
- *Notes:* Typically 12 feet tall; weighs about 1,510 lbs; chest size 80 inches; torso length 38 inches; often found in volcanic or mountainous regions.

### Fire Lizard

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 3 |
| Move | 9" |
| HD | 10 |
| Lair | 50% |
| Treasure | B,Q(x10),S,T |
| Attacks | 2x Claw 1d8; 1x Bite 2d16 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 1350 + 14/hp |
| Dungeon table | Level 7, Roll 53-56 |

- **Special attacks: Fire Puff** - Breathes a short cone of flame (2–12 damage, or 1–6 on save).
- **Special defenses: Fire Immunity** - Unaffected by all fire‑based attacks.
- *Notes:* Often called 'false dragons'; resemble red dragons; sleep 50% of the time; collect metals and gems; lair may contain 1–4 eggs worth 5,000 gp each.

### Flesh Golem

| Property | Value |
|---|---|
| Type | Golem |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 9 |
| Move | 8" |
| HD | 9 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 2x Slam 2d8 |
| Magic resistance | See below |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 2380 + 0/hp |
| Dungeon table | Level 7, Roll 39 |

- **Special attacks: Berserk** - 1% cumulative chance per melee round to go berserk and attack anything in sight.
- **Special defenses: Magic Weapon Immunity** - Normal weapons do not harm flesh golems; magical weapons have normal effect.
- **Special defenses: Flesh Golem Spell Reaction** - Most spells have no effect; fire or cold spells slow the golem by 50% for 2–12 rounds; electrical attacks heal damage equal to the number of dice rolled.
- *Notes:* 7.5' tall; created by high-level magic-users; extremely strong; can smash through doors and wooden structures.

### Frost Giant

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Rare |
| Appearing | 1-8 |
| AC | 4 |
| Move | 12" |
| HD | 10+3 |
| Lair | 30% |
| Treasure | E |
| Attacks | 1x Strike 4d6 |
| Magic resistance | Standard |
| Intelligence | Average to low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 2250 + 14/hp |
| Dungeon table | Level 7, Roll 38 |

- **Special attacks: Hurl Rocks (2d10)** - Hurls rocks from 1" to 20" for 2-20 damage; opens a fight by throwing a rock, then occasionally throws instead of striking.
- **Special defenses: Immunity to cold** - Impervious to cold, including white dragon breath.
- *Notes:* Typically 15 feet tall; often accompanied by 1–6 winter wolves; females fight as stone giants; young vary by size; can catch missiles 40% of the time.

### Giant Hyena

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Very rare |
| Appearing | 2-8 |
| AC | 7 |
| Move | 12" |
| HD | 5 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Bite 3d4 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 90 + 5/hp |

- *Notes:* Found in tropical wilderness swamps and plains; aggressive scavenger and pack hunter.

### Giant Snake

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 5 |
| Move | 9" |
| HD | 6+1 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d4; 1x Constrict 2d8 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 225 + 8/hp |

- **Special attacks: Constriction** - On a successful hit, the snake coils around the target and deals constriction damage each round.
- *Notes:* Typically 15' long; aggressive when hungry; often found in warm climates, jungles, or underground caverns.

### Giant Troll

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Rare |
| Appearing | 1-12 |
| AC | 4 |
| Move | 12" |
| HD | 8 |
| Lair | 30% |
| Treasure | C |
| Attacks | 1x Spiked Club 2d8 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 725 + 10/hp |

- **Special defenses: Regeneration (2 HP/round)** - Regenerates 2 HP per melee round; cannot re-bond severed limbs.
- **Special defenses: Fire Vulnerability** - Requires at least 10 HP of fire damage before it can be killed.
- **Special defenses: Missile Catching** - Can catch missiles 25% of the time if within reach.
- *Notes:* Hill giant/troll crossbreed; red-brown skin; red-rimmed eyes; extremely strong; acute smell; 90' infravision; found in nearly every clime except extreme arctic/tropical.

### Giant, Hill

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Common |
| Appearing | 1-10 |
| AC | 4 |
| Move | 12" |
| HD | 8+1 |
| Lair | 25% |
| Treasure | D |
| Attacks | 1x Club 2d8 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1400 + 12/hp |
| Dungeon table | Level 7, Roll 31-33 |

- **Special attacks: Hurl Rocks (2d8)** - Hurls rocks from 1" to 20" for 2-16 damage; opens a fight by throwing a rock, then occasionally throws instead of striking.
- *Notes:* Adult hill giants can hurl rocks from 1” to 20” range ; lairs are caves or similar underground places ; often accompanied by dire wolves, giant lizards, or ogres as guards .

### Giant, Stone

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Uncommon |
| Appearing | 1-8 |
| AC | 0 |
| Move | 12" |
| HD | 9+2 |
| Lair | 30% |
| Treasure | D |
| Attacks | 1x Strike 3d6 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Large |
| XP | 1800 + 14/hp |
| Dungeon table | Level 7, Roll 34-35 |

- **Special attacks: Hurl Rocks (3d10)** - Hurls rocks from 1" to 30" for 3-30 damage; opens a fight by throwing a rock, then occasionally throws instead of striking.
- **Special defenses: Camouflage** - Gray skin and rock-colored garments allow blending into stony terrain.
- *Notes:* Fond of cave bears (75% chance of 1–4 in lair); can catch thrown boulders 90% of the time; females fight as hill giants; young vary by size.

### Gorgon

| Property | Value |
|---|---|
| Type | Magical Beast |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 8 |
| Lair | 40% |
| Treasure | E |
| Attacks | 1x Trample 2d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Large |
| XP | 1750 + 10/hp |
| Dungeon table | Level 7, Roll 40-41 |

- **Special attacks: Petrifying Breath** - Breath weapon turns creatures to stone; truncated cone ½" at mouth, 6" long, 2" wide at end; usable 4 times per day.
- **Special defenses: None** - No special defensive abilities.
- *Notes:* Bull-like creature covered in thick metal scales; awareness and breath weapon effects extend into astral and ethereal planes.

### Groaning Spirit

| Property | Value |
|---|---|
| Type | Spirit |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 0 |
| Move | 15" |
| HD | 7 |
| Lair | 10% |
| Treasure | D |
| Attacks | 1x Chilling Touch 1d8 |
| Magic resistance | 50% |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 2450 + 10/hp |
| Dungeon table | Level 7, Roll 42-43 |

- **Special attacks: Death Groan** - Once per day, during darkness, emits a wail; creatures within 3" must save vs magic or die.
- **Special attacks: Fear Aura** - The sight of a groaning spirit causes fear unless a save vs. magic is made.
- **Special defenses: Magic Weapons Only** - Can only be harmed by magic weapons.
- **Special defenses: Spell Immunity** - Immune to charm, sleep, and hold spells.
- **Special defenses: Immunity to cold** - Impervious to cold and electricity.
- *Notes:* Spirit of an evil female elf; not subject to clerical turning; exorcism destroys them.

### Huge Spider

| Property | Value |
|---|---|
| Type | Arachnid |
| Frequency | Uncommon |
| Appearing | 1-12 |
| AC | 6 |
| Move | 18" |
| HD | 2+2 |
| Lair | 50% |
| Treasure | J,K,L,M,N,Q |
| Attacks | 1x Bite 1d6 |
| Magic resistance | Standard |
| Intelligence | Animal |
| Alignment | Neutral |
| Size | Medium |
| XP | 145 + 3/hp |

- **Special attacks: Surprise** - Surprises on a roll of 1–5 due to silent movement and ambush behavior.
- **Special attacks: Poison** - Victim must save at +1 or die.
- *Notes:* Fast-moving hunting spider; capable of jumping 3'; often found in dark ruins, forests, or caverns.

### Hydra 11 Heads

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 11 |
| Lair | 20% |
| Treasure | B |
| Attacks | 11x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 2150 + 16/hp |
| Dungeon table | Level 7, Roll 44-46 |

- **Special attacks: Multi‑Headed Assault** - Up to 4 heads may attack the same opponent simultaneously.
- *Notes:* https://1eonline.info/1mm/hydra.htm

### Hydra, pyro-, 8 heads

| Property | Value |
|---|---|
| Type | Hydra |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 8 |
| Lair | 20% |
| Treasure | B |
| Attacks | 8x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 1850 + 10/hp |
| Dungeon table | Level 7, Roll 47 |

- **Special attacks: Multi‑Attack** - Up to 4 heads may attack the same opponent.
- **Special attacks: Pyro hydra breath** - Once per battle, breathes fire for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.
- **Special defenses: Multiple Heads** - All heads must be killed to slay the hydra.
- *Notes:* Damage per attack depends on head count; 8‑headed hydra deals 1–8 damage per bite.

### Intellect Devourer

| Property | Value |
|---|---|
| Type | Lamia |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 15" |
| HD | 6+6 |
| Lair | 60% |
| Treasure | D |
| Attacks | 4x Claw 1d4 |
| Magic resistance | See below |
| Intelligence | Very |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 1510 + 8/hp |
| Dungeon table | Level 7, Roll 48-49 |

- **Special attacks: Hide in Shadows** - Can conceal itself exceptionally well, surprising opponents.
- **Special attacks: Psionics** - Psionic ability 200; attack/defense modes C, E/F, G.
- **Special defenses: Weapon & Magic Immunity** - Immune to most weapons and magical effects.
- *Notes:* Highly dangerous variant of lamia; combines stealth, psionics, and strong resistances.

### Invisible Stalker

| Property | Value |
|---|---|
| Type | Elemental |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 8 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Strike 4d4 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Neutral |
| Size | Medium |
| XP | 0 + 0/hp |
| Dungeon table | Level 7, Roll 50 |


### Lamia

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 3 |
| Move | 24" |
| HD | 9 |
| Lair | 60% |
| Treasure | D |
| Attacks | 1x Touch 1d4 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 1700 + 12/hp |
| Dungeon table | Level 7, Roll 51-52 |

- **Special attacks: Wisdom Drain** - Touch drains 1 point of WIS per hit.
- **Special attacks: Spell Use** - Can cast charm person, suggestion, mirror image, and illusionary abilities depending on variant.
- *Notes:* Found in tropical wilderness deserts; lion‑body with human female torso; highly deceptive and predatory.

### Lurker Above

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Rare |
| Appearing | 1 |
| AC | 6 |
| Move | 9" |
| HD | 10 |
| Lair | 50% |
| Treasure | C,Y |
| Attacks | 1x Smother 1d6 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 1500 + 14/hp |
| Dungeon table | Level 7, Roll 57-59 |

- **Special attacks: Smother Prey** - Surprises on a roll of 1–4 due to camouflage. Drops onto victims and smothers them in 2–5 rounds.
- *Notes:* Camouflages as a ceiling; drops onto prey; leathery body; often found in caverns and ruins.

### Lvl 7 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 7 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1000 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 7 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1100 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 7 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 900 + 1/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1000 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 7 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 900 + 1/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 7+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1000 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 7+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 900 + 0/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 4 |
| Move | 12" |
| HD | 7 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1000 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 7 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1100 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 9" |
| HD | 7 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1100 + 2/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Lvl 7 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 7 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 900 + 1/hp |
| Dungeon table | Level 7, Roll 06-10 then Character Subtable |


### Mezzodaemon

| Property | Value |
|---|---|
| Type | Daemon |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | -3 |
| Move | 15" |
| HD | 10+40 |
| Lair | 0% |
| Treasure | Q(x5), X |
| Attacks | 2x Claw 1d6+6; 1x Weapon Weapon +6 |
| Magic resistance | Special |
| Intelligence | High–Exceptional |
| Alignment | Neutral Evil |
| Size | Medium |
| XP | 2700 + 14/hp |
| Dungeon table | Level 7, Roll 60 |

- **Special attacks: Innate Spell‑Like Abilities** - Dimension door (2/day), become ethereal (1/day), magic jar (1/day), passwall (4/day), repulsion (1/day), wind walk (1/day), word of recall (1/day).
- **Special attacks: At‑Will Abilities** - Comprehend languages, detect invisibility, detect magic, ESP, invisibility, levitate, polymorph self, read magic.
- **Special defenses: Weapon Immunity** - Unaffected by non-magical weapons including iron and silver.
- **Special defenses: Elemental Resistances** - Acid, cold, and fire deal half damage.
- **Special defenses: Spell Immunities** - Cannot be charmed; suggestion never works.
- **Special defenses: Magic Resistance** - 95% vs 1st level spells, decreasing by 5% per spell level to 55% vs 9th level spells.
- *Notes:* 18(00) Strength; often uses magical weapons and shields; can use most magical items; sees infrared and ultraviolet; limited telepathy; keeps true names secret.

### Mimic

| Property | Value |
|---|---|
| Type | Shapechanging Creature |
| Frequency | Rare |
| Appearing | 1 |
| AC | 7 |
| Move | 3" |
| HD | 7 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Pseudopod 3d4 |
| Magic resistance | Standard |
| Intelligence | Semi- to average |
| Alignment | Neutral |
| Size | Large |
| XP | 1000 + 10/hp |
| Dungeon table | Level 7, Roll 61-63 |

- **Special attacks: Glue** - When touched, the mimic lashes out with a pseudopod and excretes glue that holds fast the touched limb.
- **Special defenses: Camouflage** - Perfectly mimics stonework, doors, chests, or other objects.
- *Notes:* Subterranean; cannot stand sunlight; intelligent mimics speak several languages; killer mimics are larger and carnivorous.

### Mind Flayer

| Property | Value |
|---|---|
| Type | Psionic Aberration |
| Frequency | Rare |
| Appearing | 1-2 |
| AC | 5 |
| Move | 12" |
| HD | 8+4 |
| Lair | 50% |
| Treasure | B, S, T, X |
| Attacks | 4x Tentacle 2 |
| Magic resistance | 90% |
| Intelligence | Genius |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1800 + 12/hp |
| Dungeon table | Level 7, Roll 64-65 |

- **Special attacks: Mind Blast** - Psionic blast in a 6" cone; identical to psionic attack mode A; usable once per round.
- **Special attacks: Psionics** - Psionic ability 241–340; attack/defense modes A/F, G, H.
- **Special attacks: Brain Extraction** - Tentacle hit reaches the victim’s brain in 1–4 rounds, killing instantly.
- **Special defenses: None** - No special defensive abilities.
- *Notes:* Detests sunlight; subterranean only; speaks its own arcane tongue and several deep-underdark languages.

### Mummy

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 2-8 |
| AC | 3 |
| Move | 6" |
| HD | 6+3 |
| Lair | 80% |
| Treasure | D |
| Attacks | 1x Smash 1d12 |
| Magic resistance | See text |
| Intelligence | Low |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1050 + 8/hp |
| Dungeon table | Level 7, Roll 66-69 |

- **Special attacks: Paralyzation from Fear** - Creatures within must save vs magic or be paralyzed for 1–4 rounds.
- **Special attacks: Rotting Disease** - Victim rots; loses 2 CHA per month; dies in 1–6 months; cure disease required.
- **Special defenses: Magic Weapons Only** - Takes half damage from magical weapons; immune to sleep, charm, hold, cold.
- **Special defenses: Fire Vulnerability** - Takes extra damage from fire; torches 1–3, burning oil 1–8 then double.
- **Special defenses: Holy Water Vulnerability** - Holy water deals 2–8 damage per vial.
- *Notes:* Created as tomb guardians; negative energy animates them; victims killed by mummies rot and require both cure disease and raise dead within 6 turns.

### Naga Spirit

| Property | Value |
|---|---|
| Type | Naga |
| Frequency | Rare |
| Appearing | 1-2 |
| AC | 4 |
| Move | 12" |
| HD | 9 |
| Lair | 60% |
| Treasure | B, T, X |
| Attacks | 2x Bite 1d3 |
| Magic resistance | Standard |
| Intelligence | High |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 2700 + 14/hp |
| Dungeon table | Level 7, Roll 70 |

- **Special attacks: Poison Bite** - Bite deals 1–3 damage and delivers lethal poison.
- **Special attacks: Spell Use** - Uses magic-user spells at 5th level and cleric spells at 4th level.
- **Special attacks: Gaze Charm** - Gaze permanently charms humanoids unless they save vs. paralyzation.
- *Notes:* Black-scaled with crimson bands; bulbous human-like head; prefers ruined or subterranean lairs.

### Neo-Otyugh

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 6" |
| HD | 12 |
| Lair | Nil |
| Treasure | Special |
| Attacks | 1x Bite 3d6; 2x Tentacle 1d8 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Large |
| XP | 1500 + 15/hp |
| Dungeon table | Level 7, Roll 71-73 |

- **Special attacks: Disease** - Tentacle wounds can transmit disease.
- **Special defenses: Never Surprised** - Neo-otyugh are never surprised.
- *Notes:* More intelligent and aggressive than standard otyughs; slightly better telepathic communication; specimens reach 8' diameter and 3'+ height; hide is tougher than otyugh.

### Night Hag

| Property | Value |
|---|---|
| Type | Fiend |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 9 |
| Move | 9" |
| HD | 8 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Claw 2d6 |
| Magic resistance | 65% |
| Intelligence | Exceptional |
| Alignment | Neutral |
| Size | Medium |
| XP | 1750 + 10/hp |
| Dungeon table | Level 7, Roll 74 |

- **Special attacks: Night Hag Sleep Magic** - Powerful sleep spell affecting even 12th‑level humans unless they save vs. magic.
- **Special attacks: Night Hag Magic missile** - Magic missile (3/day, 2–16 damage).
- **Special attacks: Ray of Enfeeblement** - Ray of enfeeblement (3/day). 41% Strength reduction when HD 8
- **Special attacks: Dream Riding** - If sleep fails, hag becomes ethereal, invades dreams, forces victim to become ethereal, then rides them nightly draining 1 CON permanently.
- **Special attacks: Strangulation** - If victim is asleep, hag strangles them immediately.
- **Special attacks: Night Hag Gate** - May attempt to gate in a Type I demon or barbed devil (50% chance).
- **Special defenses: Weapon Immunity** - Only harmed by silver, iron, or +3 weapons.
- **Special defenses: Spell Immunities** - Totally invulnerable to sleep, charm, fear, fire, and cold spells.
- **Special defenses: Etherealness** - Can become ethereal at will.
- *Notes:* Requires a special periapt to astrally project; periapt grants disease immunity and +2 saves; decays in hands of good creatures.

### Roper

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 0 |
| Move | 3" |
| HD | 11 |
| Lair | 90% |
| Treasure | Qx5 |
| Attacks | 1x Bite 5d4 |
| Magic resistance | 80% |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 2750 + 16/hp |
| Dungeon table | Level 7, Roll 75-78 |

- **Special attacks: Poisonous Strands** - Six strands (2"–5" range) cause weakness, reducing Strength by 50% in 1–3 rounds.
- **Special defenses: Disguise** - Can appear as a pillar, stalagmite, or floor hump.
- **Special defenses: Lightning Immunity** - Unaffected by lightning.
- **Special defenses: Cold Resistance** - Takes half damage from cold.
- **Special defenses: Fire Vulnerability** - Very susceptible to fire; –4 on saving throws.
- *Notes:* Has a gizzard-like organ containing 3–18 platinum pieces and possibly 5–20 gems (35% chance); cigar-shaped, 9' long and 3' thick; drags victims 10' per round once ensnared.

### Shambling Mound

| Property | Value |
|---|---|
| Type | Plant Creature |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | 0 |
| Move | 6" |
| HD | 10 |
| Lair | 30% |
| Treasure | B,T,X |
| Attacks | 2x Slam 2d8 |
| Magic resistance | See text |
| Intelligence | Low |
| Alignment | Neutral |
| Size | Large |
| XP | 1800 + 10/hp |
| Dungeon table | Level 7, Roll 79-82 |

- **Special attacks: Suffocation** - On a successful hit, can envelop and suffocate a victim in 2–5 rounds.
- **Special defenses: Magic Resistance** - Partially immune to magic; electrical attacks cause growth instead of damage.
- **Special defenses: Spell Immunity** - Immune to fire, cold, and many control spells.
- *Notes:* Can move through dense vegetation; electrical attacks increase its size; extremely tough and difficult to kill; often found in swamps and jungles.

### Shedu

| Property | Value |
|---|---|
| Type | Outsider |
| Frequency | Rare |
| Appearing | 2-8 |
| AC | 4 |
| Move | 12" |
| HD | 9+9 |
| Lair | 25% |
| Treasure | G |
| Attacks | 2x Hoof 1d6 |
| Magic resistance | 25% |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Large |
| XP | 1950 + 14/hp |
| Dungeon table | Level 7, Roll 83-86 |

- **Special attacks: Psionics** - Full psionic ability; attack and defense modes: all/all.
- **Special defenses: Etherealness** - Can become ethereal at will.
- *Notes:* If 6 or more appear, one is a greater shedu.

### Slug Giant

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 8 |
| Move | 6" |
| HD | 12 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d12 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 2000 + 16/hp |
| Dungeon table | Level 7, Roll 87 |

- **Special attacks: Acid Spit** - Spits acid for 4d8 damage; save vs. breath weapon for half damage.
- **Special defenses: Blunt Weapon Immunity** - Unaffected by blunt weapons; must be harmed by edged or magical weapons.
- *Notes:* Can squeeze through narrow openings; first acid spit has only 10% chance to hit; thick rubbery hide; spit range up to 6" with variable accuracy.

### Spectre

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 15" |
| HD | 7+3 |
| Lair | 20% |
| Treasure | Q (x3), X, Y |
| Attacks | 1x Touch 1d8 |
| Magic resistance | See below |
| Intelligence | High |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 1650 + 10/hp |
| Dungeon table | Level 7, Roll 88-91 |

- **Special attacks: Energy Drain** - Touch drains 2 life levels from the victim.
- **Special defenses: Magic Weapon Immunity** - Can only be hit by magic weapons.
- **Special defenses: Partial Spell Immunity** - Immune to sleep, charm, hold, cold-based spells, poison, and paralysis.
- *Notes:* Daylight renders spectres powerless; holy water deals 2–8 damage; raise dead destroys them unless they save; humans drained become half-strength spectres.

### Trapper

| Property | Value |
|---|---|
| Type | Monster |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 3" |
| HD | 12 |
| Lair | 85% |
| Treasure | G |
| Attacks | 1x Crush 3d4 |
| Magic resistance | Standard |
| Intelligence | Highly |
| Alignment | Neutral |
| Size | Large |
| XP | 2850 + 16/hp |
| Dungeon table | Level 7, Roll 92-93 |

- **Special attacks: Undetectable** - 95% undetectable due to stone‑like body and coloration.
- **Special attacks: Smother** - Victims are smothered in 6 rounds regardless of damage.
- **Special attacks: Weapon Prevention** - Entrapped victims cannot use weapons.
- **Special defenses: Cold & Fire Resistance** - Partial immunity to cold and fire (half or no damage).
- *Notes:* Covers up to 400 sq ft (600 sq ft for giant specimens); mimics stone floors; creates chest‑like lure to attract prey.

### Umber Hulk

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 6" |
| HD | 8+8 |
| Lair | 30% |
| Treasure | G |
| Attacks | 2x Claw 3d4; 1x Mandibles 2d5 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1300 + 12/hp |
| Dungeon table | Level 7, Roll 94-95 |

- **Special attacks: Confusing Gaze** - Creatures viewing all four eyes must save or be confused for 3–12 rounds.
- *Notes:* Burrows through solid stone at 1” per turn; through loam at 6× that rate; often mistaken for humanoids at 40’ distance; powerful claws and mandibles; subterranean predator.

### Will-o-Wisp

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Very Rare |
| Appearing | 1-3 |
| AC | -8 |
| Move | 18" |
| HD | 9 |
| Lair | - |
| Treasure | I |
| Attacks | 1x Shock 2d8 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Small |
| XP | 1350 + 9/hp |
| Dungeon table | Level 7, Roll 96-97 |


### Xorn

| Property | Value |
|---|---|
| Type | Elemental |
| Frequency | Very rare |
| Appearing | 1-3 |
| AC | -2 |
| Move | 9" |
| HD | 7+7 |
| Lair | 40% |
| Treasure | O, P, Q(x5), X |
| Attacks | 3x Claw 1d3; 1x Bite 6d4 |
| Magic resistance | Standard |
| Intelligence | Average |
| Alignment | Neutral |
| Size | Medium |
| XP | 1275 + 10/hp |
| Dungeon table | Level 7, Roll 98-100 |

- **Special defenses: Earth Glide** - Can pass through earth and stone as easily as air.
- **Special defenses: Immunity to fire and heat** - Immune to fire.
- **Special defenses: Immunity to cold** - Immune to cold; lightning does half or no damage.
- *Notes:* Xorn surprises opponents on a roll of 1–5 due to its ability to move through earth and stone. Xorn are attracted to precious metals and gems; often negotiate rather than fight.

## Dungeon level 8

### Aerial Servant

| Property | Value |
|---|---|
| Type | Elemental |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 3 |
| Move | 24" |
| HD | 16 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 1x Grasp 8d4 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Medium |
| XP | 0 + 0/hp |
| Dungeon table | Level 8, Roll 01 |

- **Special attacks: Invisible Grasp** - Normally invisible; surprises on 1-4. A grasped victim breaks free only by a percentile strength roll (18/xx%). If frustrated it goes insane and attacks as a double-strength invisible stalker.
- **Special defenses: Hit only by magic weapons** - Can be struck only by magic weapons.

### Clay Golem

| Property | Value |
|---|---|
| Type | Golem |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 7 |
| Move | 7" |
| HD | 11 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Fist 3d10 |
| Magic resistance | See below |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 2380 + 0/hp |
| Dungeon table | Level 8, Roll 22-23 |

- **Special attacks: Berserk** - 1% cumulative chance per melee round that a chaotic evil spirit takes over; it then attacks any living thing and control is never regained.
- **Special attacks: Golem Haste** - Once per day, after at least one round of combat, hastes for 3 rounds (two attacks per round).
- **Special defenses: Hit only by magic weapons** - Struck only by blunt magical weapons.
- **Special defenses: Clay Golem Spell Reaction** - Move earth drives it back and deals 3-36; disintegrate slows it and deals 1-12; earthquake deals 5-50; all other spells have no effect.
- *Notes:* 7' tall; sculpted clay animated by a high-level cleric.

### Demon, Type IV

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | -1 |
| Move | 12" |
| HD | 11 |
| Lair | 15% |
| Treasure | E |
| Attacks | 2x Claw 1d4; 1x Bite 2d8 |
| Magic resistance | 65% |
| Intelligence | Very |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 3000 + 16/hp |
| Dungeon table | Level 8, Roll 07 |

- **Special attacks: Cause Fear** - Cause fear (as a fear wand)
- **Special attacks: Telekinesis** - Weapon is thrown 20 feet away (5,000 gp weight).
- **Special attacks: Nalfeshnee Gate** - Gate in a type I-IV demon; 60% chance of success.
- **Special attacks: Magic Use** - At will: darkness 10' radius, create illusion, levitate, dispel magic, polymorph self, project image, symbol of fear or discord.
- **Special attacks: Psionics** - Psionic ability 150; attack/defense modes B, D/F, G, H.
- **Special defenses: +1 or better weapons to hit** - Can only be hit by magical weapons of +1 or better.
- *Notes:* https://1eonline.info/1mm/demon.type4.htm

### Demon, Type V

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | -7 |
| Move | 12" |
| HD | 7+7 |
| Lair | 10% |
| Treasure | G |
| Attacks | 6x Weapon 2d4; 1x Tail 1d6 |
| Magic resistance | 80% |
| Intelligence | High |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1275 + 10/hp |
| Dungeon table | Level 8, Roll 08 |

- **Special attacks: Charm Person** - Charm person at will; save vs. spell negates.
- **Special attacks: Marilith Gate** - Gate in another demon (type I 30%, II 25%, III 15%, IV 15%, VI 10%, lord 5%); 50% chance of success.
- **Special attacks: Magic Use** - At will: darkness 5' radius, levitate, read languages, detect invisible, polymorph self, project image.
- **Special attacks: Psionics** - Psionic ability 130.
- **Special defenses: +1 or better weapons to hit** - Can only be hit by magical weapons of +1 or better.
- *Notes:* Marilith; serpent-bodied demon with six arms, each wielding a weapon, and a constricting tail.

### Demon, Type VI

| Property | Value |
|---|---|
| Type | Demon |
| Frequency | Uncommon |
| Appearing | 1-3 |
| AC | -2 |
| Move | 15" |
| HD | 8+8 |
| Lair | 20% |
| Treasure | F |
| Attacks | 1x Sword 1d12+1 |
| Magic resistance | 75% |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Large |
| XP | 1275 + 10/hp |
| Dungeon table | Level 8, Roll 09 |

- **Special attacks: Flame Whip** - 4 in 6 chance each round to immolate and lash with a flame whip for 2-12, 3-18 or 4-24 damage.
- **Special attacks: Cause Fear** - Cause fear (as a fear wand)
- **Special attacks: Telekinesis** - Weapon is thrown 20 feet away (6,000 gp weight).
- **Special attacks: Balor Gate** - Gate in a type III (80%) or type IV (20%) demon; 70% chance of success.
- **Special attacks: Magic Use** - At will: darkness 10' radius, dispel magic, suggestion, symbols.
- **Special defenses: +1 or better weapons to hit** - Can only be hit by magical weapons of +1 or better.
- *Notes:* Balor; huge winged demon with a flaming whip and sword.

### Devil, Ice

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Uncommon |
| Appearing | 1-4 |
| AC | -4 |
| Move | 6" |
| HD | 11 |
| Lair | 60% |
| Treasure | Q, R |
| Attacks | 2x Claw 1d4; 1x Mandibles 2d4; 1x Tail 3d4 |
| Magic resistance | 55% |
| Intelligence | High |
| Alignment | Lawful evil |
| Size | Large |
| XP | 2800 + 12/hp |
| Dungeon table | Level 8, Roll 10 |

- **Special attacks: Cause Fear** - Cause fear (as a fear wand)
- **Special attacks: Great Spear** - 25% carry a great spear (2d6 extra damage) whose cold numbs the victim: slowed unless a save vs. paralyzation is made.
- **Special attacks: Radiate Fear** - Radiates fear in a 10' radius; save vs. wand or flee in terror.
- **Special attacks: Ice Devil Gate** - May gate in two bone devils (70%) or another ice devil (30%); 60% chance of success.
- **Special attacks: Ice Storm** - Once per day can cause an ice storm (3d10 damage to the party).
- **Special attacks: Magic Use** - At will: fly, wall of ice, detect magic, detect invisible, polymorph self. Ultravision 60'; grasping strength 18/76.
- **Special attacks: Psionics** - Psionic ability 166; attack/defense modes C, D/F, G, H.
- **Special defenses: +2 or better weapons to hit** - Can only be hit by magical weapons of +2 or better.
- **Special defenses: Regeneration (1 HP/round)** - Regenerates 1 hit point per melee round.
- *Notes:* 10½' tall; greater devil from the frigid eighth plane of Hell; has a personal name.

### Ghost

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 0 |
| Move | 9" |
| HD | 10 |
| Lair | 25% |
| Treasure | E, S |
| Attacks | 1x Touch Nil |
| Magic resistance | Standard |
| Intelligence | Very |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 3000 + 0/hp |
| Dungeon table | Level 8, Roll 13-17 |

- **Special attacks: Ghost Touch** - Touch ages the victim 10-40 years.
- **Special attacks: Ghost Fear** - Sight ages 10 years and the viewer flees for 2-12 turns unless a save vs. magic is made; clerics above level 6 are immune, other classes above level 8 save at +2.
- **Special attacks: Magic Jar** - Attempts a magic jar within 6"; a failed attempt leaves the ghost semi-materialised.
- **Special defenses: Hit Only by Silver or Magic Weapons** - Semi-material ghosts are harmed only by silver (half damage) or magic weapons.
- *Notes:* A human killed by a ghost is permanently dead; spells work only from the ethereal state.

### Giant Cave Bear

| Property | Value |
|---|---|
| Type | Animal |
| Frequency | Uncommon |
| Appearing | 1-2 |
| AC | 6 |
| Move | 12" |
| HD | 6+6 |
| Lair | Nil |
| Treasure | Nil |
| Attacks | 2x Claw 1d8; 1x Bite 1d12 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 475 + 8/hp |

- **Special attacks: Hug** - If both claws hit, the bear hugs for 2d8 damage.
- *Notes:* Typically 12'+ tall; extremely aggressive; found in hills and rugged terrain.

### Giant, Cloud

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Rare |
| Appearing | 1-6 |
| AC | 2 |
| Move | 15" |
| HD | 12+4 |
| Lair | 40% |
| Treasure | E, Q (x5) |
| Attacks | 1x Weapon 6d6 |
| Magic resistance | Standard |
| Intelligence | Average to exceptional |
| Alignment | Neutral (good or evil) |
| Size | Large |
| XP | 1400 + 12/hp |
| Dungeon table | Level 8, Roll 18-21 |

- **Special attacks: Hurl Rocks (2d12)** - Hurls rocks from 1" to 24" for 2-24 damage; catches missiles 60% of the time.
- **Special defenses: Hard to Surprise** - Surprised only on a roll of 1.
- *Notes:* Adult hill giants can hurl rocks from 1” to 20” range ; lairs are caves or similar underground places ; often accompanied by dire wolves, giant lizards, or ogres as guards .

### Guardian Naga

| Property | Value |
|---|---|
| Type | Naga |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 3 |
| Move | 15" |
| HD | 11 |
| Lair | 75% |
| Treasure | H |
| Attacks | 1x Bite 1d6; 1x Constrict/Tail 2d8 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Lawful good |
| Size | Large |
| XP | 0 + 0/hp |
| Dungeon table | Level 8, Roll 48-50 |

- **Special attacks: Poison spit** - Spit poison at an individual creature; and if the victim fails to make its saving throw versus poison the spittle will kill.
- **Special attacks: Poisonous Bite** - Bite is poisonous; save vs. poison or die.
- *Notes:* Guardian naga; length approximately 20 feet. Hit Dice listed as 11-12. Special attacks described elsewhere in the source text.

### Hydra 13 Heads

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 13 |
| Lair | 20% |
| Treasure | B |
| Attacks | 13x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 3000 + 18/hp |
| Dungeon table | Level 8, Roll 24-26 |

- **Special attacks: Multi‑Headed Assault** - Up to 4 heads may attack the same opponent simultaneously.
- *Notes:* https://1eonline.info/1mm/hydra.htm

### Hydra 14 Heads

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 14 |
| Lair | 20% |
| Treasure | B |
| Attacks | 14x Bite 1d12 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 3950 + 18/hp |

- **Special attacks: Multi‑Headed Assault** - Up to 4 heads may attack the same opponent simultaneously.
- *Notes:* https://1eonline.info/1mm/hydra.htm

### Hydra, pyro-, 12 heads

| Property | Value |
|---|---|
| Type | Hydra |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 12 |
| Lair | 20% |
| Treasure | B |
| Attacks | 12x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 1850 + 10/hp |
| Dungeon table | Level 8, Roll 27 |

- **Special attacks: Multi‑Attack** - Up to 4 heads may attack the same opponent.
- **Special attacks: Pyro hydra breath** - Each head breathes fire twice per day (modelled as two volleys per battle) for 8 damage per head; a successful save vs. breath weapon reduces damage to 4 per head.
- **Special defenses: Multiple Heads** - All heads must be killed to slay the hydra.
- *Notes:* 12 heads; each head breathes fire twice per day.

### Lvl 8 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 8 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1400 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 8 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 8 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1200 + 1/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 8 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1400 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 8 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1200 + 1/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 8+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1400 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 8+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1200 + 0/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 12" |
| HD | 8 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1400 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 8 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 9" |
| HD | 8 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 2/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Lvl 8 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 8 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1200 + 1/hp |
| Dungeon table | Level 8, Roll 02-06 then Character Subtable |


### Purple Worm

| Property | Value |
|---|---|
| Type | Monstrous Beast |
| Frequency | Rare |
| Appearing | 1-2 |
| AC | 6 |
| Move | 9" |
| HD | 15 |
| Lair | - |
| Treasure | B,Q(x5),X |
| Attacks | 1x Bite 2d12; 1x Sting 2d4 |
| Magic resistance | Standard |
| Intelligence | Non-intelligent |
| Alignment | Neutral |
| Size | Medium |
| XP | 5000 + 15/hp |
| Dungeon table | Level 8, Roll 57-64 |


### Slug, Giant

| Property | Value |
|---|---|
| Type | Vermin |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 8 |
| Move | 6" |
| HD | 12 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Bite 1d12 |
| Magic resistance | Standard |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 1200 + 10/hp |
| Dungeon table | Level 8, Roll 70-73 |

- **Special attacks: Acid Spit** - Spits acid for 4d8 damage; save vs. Breath for half damage.
- **Special defenses: Blunt Weapon Immunity** - Not affected by blunt weapons; must be harmed by edged or magical weapons.
- *Notes:* Can squeeze through narrow openings; inaccurate on first acid spit; thick rubbery hide; can break down doors; spits acid up to 6" range with variable accuracy.

### Vampire

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Very Rare |
| Appearing | 1-4 |
| AC | 1 |
| Move | 12" |
| HD | 8+3 |
| Lair | 25% |
| Treasure | F |
| Attacks | 1x Touch 1d6+4 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 5000 + 10/hp |
| Dungeon table | Level 8, Roll 79-86 |

- **Special attacks: Energy Drain** - Each hit drains two levels.
- **Special attacks: Charm Gaze** - Gaze charms unless a save vs. spell at -2 is made.
- **Special attacks: Summon Creatures** - Calls 10-100 rats or 3-18 wolves, which arrive in 2-12 rounds.
- **Special attacks: Gaseous Form** - Becomes gaseous at 0 hp and must reach its coffin within 12 turns (not yet modelled).
- **Special defenses: +1 or better weapons to hit** - Affected only by magic weapons.
- **Special defenses: Regeneration (3 HP/round)** - Regenerates 3 hit points per melee round.
- **Special defenses: Undead Traits** - Immune to charm, sleep, hold, poison and paralysis; cold and electricity do half damage.
- *Notes:* Garlic, mirrors and holy symbols cause hesitation; sunlight and running water destroy it.

## Dungeon level 9

### Devil, Pit Fiend

| Property | Value |
|---|---|
| Type | Devil |
| Frequency | Rare |
| Appearing | 1-3 |
| AC | -3 |
| Move | 6" |
| HD | 13 |
| Lair | 65% |
| Treasure | J, R |
| Attacks | 1x Weapon 1d4+4; 1x Tail 1d6+6 |
| Magic resistance | 65% |
| Intelligence | Exceptional |
| Alignment | Lawful evil |
| Size | Large |
| XP | 7000 + 15/hp |
| Dungeon table | Level 9, Roll 10-12 |

- **Special attacks: Pit Fiend Gate** - Gates in 1-3 barbed devils (60%) or another pit fiend (70%).
- **Special attacks: Symbol of Pain** - Once per day; save vs. spell or -4 to hit and -2 dexterity for 2-20 rounds.
- **Special attacks: Fear Aura** - Fear in a 20' radius; save applies.
- **Special attacks: Pit Fiend Constrict** - Tail hit holds the victim, 2-8 constriction damage per round.
- **Special attacks: Wall of Fire** - Wall of fire at will.
- **Special defenses: +2 or better weapons to hit** - Hit only by +2 or better weapons.
- **Special defenses: Regeneration 2** - Regenerates 2 hit points per round.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Giant Scorpion (Huge)

| Property | Value |
|---|---|
| Type | Vermin |
| Appearing | 1 |
| AC | 2 |
| Move | Walk 30" |
| HD | 8 |
| Lair | - |
| Treasure | None |
| Attacks | 2x Claw 1d6; 1x Sting 1d8 |
| Magic resistance | Standard |
| Intelligence | Non-intelligent |
| Alignment | Neutral |
| Size | Medium |
| XP | 2300 + 0/hp |


### Giant, Storm

| Property | Value |
|---|---|
| Type | Giant |
| Frequency | Rare |
| Appearing | 1-4 |
| AC | 1 |
| Move | 15" |
| HD | 15+5 |
| Lair | 25% |
| Treasure | E, Q (x10), S |
| Attacks | 1x Weapon 7d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic good |
| Size | Large |
| XP | 1400 + 12/hp |
| Dungeon table | Level 9, Roll 16-21 |

- **Special attacks: Storm Lightning Bolt** - Once per day, 8d8 lightning bolt.
- **Special attacks: Call Lightning** - Up to 3 bolts of 10-15d6 per day.
- **Special defenses: Immunity to electricity** - Immune to electricity, even blue dragon breath.
- *Notes:* Adult hill giants can hurl rocks from 1” to 20” range ; lairs are caves or similar underground places ; often accompanied by dire wolves, giant lizards, or ogres as guards .

### Hill Giant Chief

| Property | Value |
|---|---|
| Type | Giant |
| Appearing | 1 |
| AC | 4 |
| Move | Walk 40" |
| HD | 9 |
| Lair | - |
| Treasure | K |
| Attacks | 1x Club 2d8 |
| Magic resistance | Standard |
| Intelligence | Low |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 2200 + 0/hp |


### Hydra 17 Heads

| Property | Value |
|---|---|
| Type | Reptile |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 9" |
| HD | 17 |
| Lair | 20% |
| Treasure | B |
| Attacks | 17x Bite 1d10 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 6250 + 12/hp |
| Dungeon table | Level 9, Roll 24-30 |

- **Special attacks: Multi‑Headed Assault** - Up to 4 heads may attack the same opponent simultaneously.
- *Notes:* https://1eonline.info/1mm/hydra.htm

### Lvl 9 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 9 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1800 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 9 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 9 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 1/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 9 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1800 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 9 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 1/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 9+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1800 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 9+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 0/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 2 |
| Move | 12" |
| HD | 9 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d10 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1800 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 9 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 9" |
| HD | 9 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 2/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Lvl 9 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 9 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 1600 + 1/hp |
| Dungeon table | Level 9, Roll 01-09 then Character Subtable |


### Nycadaemon

| Property | Value |
|---|---|
| Type | Daemon |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | -4 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | H |
| Attacks | 2x Claw 1d8; 1x Bite 2d6 |
| Magic resistance | Standard |
| Intelligence | Exceptional to genius |
| Alignment | Evil (neutral) |
| Size | Large |
| XP | 5000 + 15/hp |
| Dungeon table | Level 9, Roll 51-52 |


### Stone Golem

| Property | Value |
|---|---|
| Type | Golem |
| Frequency | Very rare |
| Appearing | 1 |
| AC | 5 |
| Move | 6" |
| HD | 14 |
| Lair | 0% |
| Treasure | Nil |
| Attacks | 1x Fist 3d8 |
| Magic resistance | Standard |
| Intelligence | Semi- |
| Alignment | Neutral |
| Size | Large |
| XP | 2380 + 0/hp |
| Dungeon table | Level 9, Roll 22-23 |

- **Special attacks: Golem Slow** - Casts slow on an opponent every other round.
- **Special defenses: +2 or better weapons to hit** - Hit only by +2 or better weapons.
- **Special defenses: Stone Golem Spell Reaction** - Rock to mud slows 50%; mud to rock heals all; stone to flesh makes it vulnerable; other spells have no effect.
- *Notes:* 7.5' tall; created by high-level magic-users; extremely strong; can smash through doors and wooden structures.

### Titan, Lesser

| Property | Value |
|---|---|
| Type | Outer Planar Being |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | -2 |
| Move | 15" |
| HD | 14 |
| Lair | - |
| Treasure | E,Q(x10),R |
| Attacks | 2x Weapon or Fist 2d10 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7000 + 14/hp |
| Dungeon table | Level 9, Roll 68-69 |


### Titan, Minor

| Property | Value |
|---|---|
| Type | Outer Planar Being |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 12" |
| HD | 10 |
| Lair | - |
| Treasure | E,Q(x10),R |
| Attacks | 2x Weapon or Fist 2d8 |
| Magic resistance | Standard |
| Size | Large |
| XP | 4500 + 10/hp |
| Dungeon table | Level 9, Roll 70-73 |


## Dungeon level 10

### Asmodeus

| Property | Value |
|---|---|
| Type | Devil, Arch |
| Frequency | Very rare |
| Appearing | 1 |
| AC | -7 |
| Move | 12" |
| HD | 44 |
| Lair | - |
| Treasure | I, R, U, V |
| Attacks | 1x Weapon 1d11+3 |
| Magic resistance | 90% |
| Intelligence | Supra-genius |
| Alignment | Lawful evil |
| Size | Large |
| XP | 11500 + 25/hp |
| Dungeon table | Level 10, Roll 29-30 |

- **Special attacks: Arch-devil Fear Gaze** - Gaze causes fear (save vs. magic).
- **Special attacks: Arch-devil Chill Gaze** - Gaze chills: slows 50% (save vs. magic).
- **Special attacks: Arch-devil Symbols** - Once per day: symbol of pain, insanity or hopelessness.
- **Special attacks: Arch-devil Summon** - Summons 2 lesser or 1 greater devil.
- **Special defenses: +3 or better weapons to hit** - Hit only by +3 or better weapons.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Baalzebul

| Property | Value |
|---|---|
| Type | Devil, Archfiend |
| Frequency | Very rare |
| Appearing | 1 |
| AC | -5 |
| Move | 9" |
| HD | 37 |
| Lair | 80% |
| Treasure | E, R, V |
| Attacks | 1x Bite 2d6 |
| Magic resistance | 85% |
| Intelligence | Genius |
| Alignment | Lawful evil |
| Size | Large |
| XP | 9500 + 20/hp |
| Dungeon table | Level 10, Roll 29-30 |

- **Special attacks: Poison Attack (-4)** - Bite is poisonous; save at -4 or die.
- **Special attacks: Arch-devil Fear Gaze** - Gaze causes fear and weakness.
- **Special attacks: Arch-devil Symbols** - Once per day: symbol of pain or insanity.
- **Special attacks: Arch-devil Summon** - Summons 1-4 horned devils.
- **Special defenses: +3 or better weapons to hit** - Hit only by +3 or better weapons.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Beholder

| Property | Value |
|---|---|
| Type | Aberration |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 3" |
| HD | 13 |
| Lair | 80% |
| Treasure | I, S, T |
| Attacks | 1x Bite 2d4 |
| Magic resistance | Special |
| Intelligence | Exceptional |
| Alignment | Lawful evil |
| Size | Large |
| XP | 12900 + 20/hp |
| Dungeon table | Level 10, Roll 01-12 |

- **Special attacks: Beholder Eye Rays** - 1-4 eyes (central eye plus eyestalks) fire each round: charm person, charm monster, sleep, telekinesis, flesh to stone, disintegrate, fear, slow, cause serious wounds, death ray.
- **Special defenses: Anti-magic Ray** - Central eye's anti-magic ray nullifies spells cast at it.
- *Notes:* Hateful, aggressive, avaricious; floats by natural levitation.

### Demogorgon

| Property | Value |
|---|---|
| Type | Demon Lord |
| Frequency | Unique |
| Appearing | 1 |
| AC | -8 |
| Move | 15" |
| HD | 44 |
| Lair | 50% |
| Treasure | R, S, J, V |
| Attacks | 1x Tail 1d1; 2x Tentacle 1d6 |
| Magic resistance | 95% |
| Intelligence | Supra-genius |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 74000 + 0/hp |
| Dungeon table | Level 10, Roll 21-28 |

- **Special attacks: Tail Level Drain** - Forked tail drains 1-4 levels.
- **Special attacks: Tentacle Rot** - Tentacle hits rot flesh: permanent loss of 25% of hit points.
- **Special attacks: Demogorgon Gaze** - Both heads hypnotize many victims, or the right head causes insanity.
- **Special attacks: Demogorgon Gate** - 85% chance to gate in a demon of type I-VI.
- **Special defenses: +2 or better weapons to hit** - Hit only by +2 or better weapons.
- *Notes:* Dual heads; hypnotic gaze; rotting tentacles; supreme demon lord of the Abyss.

### Dispater

| Property | Value |
|---|---|
| Type | Devil, Archfiend |
| Frequency | Unique |
| Appearing | 1 |
| AC | -2 |
| Move | 15" |
| HD | 32 |
| Lair | 80% |
| Treasure | Q (x10), S |
| Attacks | 1x Staff of striking 4d6 |
| Magic resistance | 80% |
| Intelligence | Genius |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 8500 + 18/hp |
| Dungeon table | Level 10, Roll 29-30 |

- **Special attacks: Arch-devil Fear Gaze** - Stare causes fear.
- **Special attacks: Arch-devil Chill Gaze** - Stare causes chill.
- **Special attacks: Arch-devil Symbols** - Once per day: symbol of pain.
- **Special attacks: Arch-devil Summon** - Summons 1-3 erinyes (75%) or a pit fiend (25%, 90% success).
- **Special defenses: +2 or better weapons to hit** - Hit only by +2 or better weapons.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Dragon, Chromatic

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | 0 |
| Move | 12" |
| HD | 15 |
| Lair | - |
| Treasure | Special |
| Attacks | 2x Claw 2d10; 1x Bite (Black Head) 3d10 (acid breath); 1x Bite (Blue Head) 3d10 (lightning breath); 1x Bite (Green Head) 3d10 (chlorine gas breath); 1x Bite (Red Head) 3d10 (fire breath); 1x Bite (White Head) 3d10 (cold breath) |
| Magic resistance | Standard |
| Intelligence | Genius |
| Alignment | Lawful evil |
| Size | Medium |
| XP | 15000 + 20/hp |
| Dungeon table | Level 10, Roll 31-40 then Dragon Subtable |


### Dragon, Platinum (Bahamut)

| Property | Value |
|---|---|
| Type | Dragon |
| Frequency | Very rare |
| Appearing | 1-2 |
| AC | -3 |
| Move | 12" |
| HD | 15 |
| Lair | 75% |
| Treasure | Special |
| Attacks | 2x Claw 2d10; 1x Bite 4d10; 1x Breath Weapon 15d6 (cold or radiant) |
| Magic resistance | Standard |
| Intelligence | Supra-genius |
| Alignment | Lawful good |
| Size | Medium |
| XP | 16000 + 20/hp |
| Dungeon table | Level 10, Roll 31-40 then Dragon Subtable |


### Geryon

| Property | Value |
|---|---|
| Type | Devil, Archfiend |
| Frequency | Very rare |
| Appearing | 1 |
| AC | -3 |
| Move | 3" |
| HD | 30 |
| Lair | 70% |
| Treasure | H, R |
| Attacks | 2x Claw 3d6; 1x Tail 2d4 |
| Magic resistance | 75% |
| Intelligence | Exceptional |
| Alignment | Lawful evil |
| Size | Large |
| XP | 10000 + 22/hp |
| Dungeon table | Level 10, Roll 29-30 |

- **Special attacks: Poison Attack (-4)** - Tail sting is poisonous; save at -4 or die.
- **Special attacks: Arch-devil Symbols** - Once per day: symbol of pain.
- **Special defenses: +2 or better weapons to hit** - Hit only by +2 or better weapons.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Hydra (7-Headed)

| Property | Value |
|---|---|
| Type | Monstrous |
| Appearing | 1 |
| AC | 4 |
| Move | 20" |
| HD | 10 |
| Lair | - |
| Treasure | None |
| Attacks | 7x Bite 1d8 |
| Magic resistance | Standard |
| Intelligence | Semi-intelligent |
| Alignment | Neutral |
| Size | Medium |
| XP | 3500 + 0/hp |


### Iron Golem

| Property | Value |
|---|---|
| Type | Construct |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 6" |
| HD | 18 |
| Lair | - |
| Treasure | Nil |
| Attacks | 1x Fist 4d10 |
| Magic resistance | See below |
| Intelligence | Non- |
| Alignment | Neutral |
| Size | Large |
| XP | 8000 + 20/hp |
| Dungeon table | Level 10, Roll 41-50 |

- **Special attacks: Iron Golem Poison Breath** - Poison gas cloud every 7th round; save vs. poison or die.
- **Special defenses: +3 or better weapons to hit** - Hit only by +3 or better weapons.
- **Special defenses: Iron Golem Spell Reaction** - Electricity slows it 50% for 3 rounds; magical fire heals it 1 hp per hp of damage; other spells have no effect.

### Lich

| Property | Value |
|---|---|
| Type | Undead |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 6" |
| HD | 11 |
| Lair | - |
| Treasure | A |
| Attacks | 1x Touch 1d10 |
| Magic resistance | Standard |
| Intelligence | Supra-genius |
| Alignment | Neutral (evil) |
| Size | Medium |
| XP | 5000 + 10/hp |
| Dungeon table | Level 10, Roll 51-60 |

- **Special attacks: Lich Paralyzing Touch** - Touch paralyzes unless a save is made.
- **Special attacks: Lich Fear** - Creatures below 5th level flee in panic at the sight of a lich.
- **Special defenses: +1 or better weapons to hit** - Hit only by +1 or better weapons.
- **Special defenses: Immune to Sleep & Charm** - Immune to charm and sleep.
- **Special defenses: Immunity to cold** - Immune to cold.
- **Special defenses: Immunity to electricity** - Immune to electricity.

### Lvl 10 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 10 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2300 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 10 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2600 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 4 |
| Move | 9" |
| HD | 10 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 1/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 5 |
| Move | 12" |
| HD | 10 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2300 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 6" |
| HD | 10 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 1/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 10+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2300 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 2-5 |
| AC | 4 |
| Move | 12" |
| HD | 10+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 0/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 1 |
| Move | 12" |
| HD | 10 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d12 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2300 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 2-5 |
| AC | 3 |
| Move | 6" |
| HD | 10 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2600 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 5 |
| Move | 9" |
| HD | 10 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2600 + 2/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Lvl 10 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 2-5 |
| AC | 6 |
| Move | 12" |
| HD | 10 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2000 + 1/hp |
| Dungeon table | Level 10, Roll 13-20 then Character Subtable |


### Orcus

| Property | Value |
|---|---|
| Type | Demon Prince |
| Frequency | Very rare |
| Appearing | 1 |
| AC | -6 |
| Move | 9" |
| HD | 27 |
| Lair | 50% |
| Treasure | P, S, T, U |
| Attacks | 1x Fist 1d11+2; 1x Tail 1d7+1 |
| Magic resistance | 85% |
| Intelligence | Supra-genius |
| Alignment | Chaotic Evil |
| Size | Large |
| XP | 19500 + 30/hp |
| Dungeon table | Level 10, Roll 21-28 |

- **Special attacks: Poison Attack (-4)** - Tail sting is poisonous; save vs. poison at -4 or die.
- **Special attacks: Wand of Orcus** - Death touch; a save vs. death at -4 is allowed (house rule).
- **Special attacks: Orcus Lightning** - 12-die lightning bolt, once per day.
- **Special attacks: Orcus Gate** - 80% chance to gate in a demon of type I-V.
- **Special defenses: +3 or better weapons to hit** - Hit only by +3 or better weapons.
- **Special defenses: Immunity to fire and heat** - Immune to fire.

### Red Dragon (Young Adult)

| Property | Value |
|---|---|
| Type | Dragon |
| Appearing | 1-2 |
| AC | -1 |
| Move | 24" |
| HD | 10 |
| Lair | - |
| Treasure | Hoard |
| Attacks | 2x Claw 1d8; 1x Bite 3d8 |
| Magic resistance | Standard |
| Intelligence | Exceptional |
| Alignment | Chaotic evil |
| Size | Medium |
| XP | 5000 + 0/hp |
| Dungeon table | Level 10, Roll 31-40 then Dragon Subtable |


### Titan (Elder)

| Property | Value |
|---|---|
| Type | Titan |
| Frequency | Very Rare |
| Appearing | 1 |
| AC | -3 |
| Move | 15" |
| HD | 22 (d0) |
| Lair | 10% |
| Treasure | E, Q(x10), R |
| Attacks | 1x Weapon 8d6 |
| Magic resistance | 60% |
| Intelligence | Supra-genius |
| Alignment | Chaotic good |
| Size | Large |
| XP | 11000 + 35/hp |
| Dungeon table | Level 10, Roll 61-70 |

- *Notes:* Elder titans are the most powerful of their kind, often dwelling in cloud castles.

### WERDNA

| Property | Value |
|---|---|
| Type | Demon |
| Appearing | 1 |
| AC | -7 |
| Move | 0" |
| HD | 10 |
| Lair | - |
| Treasure | F |
| Attacks | 1x Spell 8d5; 1x Spell 8d5 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 10000 + 0/hp |

- **Special defenses: Immunity to fire and heat** - Immune to fire.
- **Special defenses: Cold Immunity** - Immune to cold.

## Dungeon level 11

### Lvl 11 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 11 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 11 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 11 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2400 + 2/hp |


### Lvl 11 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 11 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1-2 |
| AC | 3 |
| Move | 6" |
| HD | 11 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2400 + 2/hp |


### Lvl 11 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 11+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 11+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2400 + 2/hp |


### Lvl 11 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 1 |
| Move | 12" |
| HD | 11 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d12 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 6" |
| HD | 11 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3000 + 2/hp |


### Lvl 11 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 9" |
| HD | 11 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2700 + 2/hp |


### Lvl 11 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 11 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 2400 + 2/hp |


## Dungeon level 12

### Lvl 12 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 12 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 12 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 9" |
| HD | 12 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3300 + 2/hp |


### Lvl 12 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 2 |
| Move | 6" |
| HD | 12 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3300 + 2/hp |


### Lvl 12 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 12+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 12+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3300 + 2/hp |


### Lvl 12 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 12" |
| HD | 12 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 2d12 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 1 |
| Move | 6" |
| HD | 12 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3900 + 2/hp |


### Lvl 12 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 9" |
| HD | 12 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3600 + 2/hp |


### Lvl 12 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 5 |
| Move | 12" |
| HD | 12 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 3300 + 2/hp |


## Dungeon level 13

### Lvl 13 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 13 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 13 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 9" |
| HD | 13 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4200 + 2/hp |


### Lvl 13 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 13 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 2 |
| Move | 6" |
| HD | 13 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4200 + 2/hp |


### Lvl 13 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 13+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 13+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4200 + 2/hp |


### Lvl 13 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 12" |
| HD | 13 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 3d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 1 |
| Move | 6" |
| HD | 13 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4800 + 2/hp |


### Lvl 13 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 9" |
| HD | 13 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4500 + 2/hp |


### Lvl 13 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 13 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 4200 + 2/hp |


## Dungeon level 14

### Lvl 14 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 14 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 14 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 9" |
| HD | 14 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5100 + 2/hp |


### Lvl 14 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 14 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 1 |
| Move | 6" |
| HD | 14 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5100 + 2/hp |


### Lvl 14 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 14+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 14+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5100 + 2/hp |


### Lvl 14 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | -1 |
| Move | 12" |
| HD | 14 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 3d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 0 |
| Move | 6" |
| HD | 14 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5700 + 2/hp |


### Lvl 14 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 9" |
| HD | 14 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5400 + 2/hp |


### Lvl 14 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 4 |
| Move | 12" |
| HD | 14 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 5100 + 2/hp |


## Dungeon level 15

### Lvl 15 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 15 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 15 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 2 |
| Move | 9" |
| HD | 15 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6000 + 2/hp |


### Lvl 15 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 15 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 0 |
| Move | 6" |
| HD | 15 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6000 + 2/hp |


### Lvl 15 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 15+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 15+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6000 + 2/hp |


### Lvl 15 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | -2 |
| Move | 12" |
| HD | 15 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 3d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | -1 |
| Move | 6" |
| HD | 15 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6600 + 2/hp |


### Lvl 15 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 1 |
| Move | 9" |
| HD | 15 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6300 + 2/hp |


### Lvl 15 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 15 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6000 + 2/hp |


## Dungeon level 16

### Lvl 16 Assassin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 16 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Bard

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 16 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Cleric

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 1 |
| Move | 9" |
| HD | 16 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Mace 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6900 + 2/hp |


### Lvl 16 Druid

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 1 |
| Move | 12" |
| HD | 16 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Staff 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Fighter

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | -1 |
| Move | 6" |
| HD | 16 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6900 + 2/hp |


### Lvl 16 Illusionist

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | 2 |
| Move | 12" |
| HD | 16+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Magic-User

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Common |
| Appearing | 1 |
| AC | 1 |
| Move | 12" |
| HD | 16+2 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Dagger 1d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6900 + 2/hp |


### Lvl 16 Monk

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | -3 |
| Move | 12" |
| HD | 16 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Unarmed Strike 3d4 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Paladin

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Rare |
| Appearing | 1 |
| AC | -2 |
| Move | 6" |
| HD | 16 (d10) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Longsword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7500 + 2/hp |


### Lvl 16 Ranger

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 0 |
| Move | 9" |
| HD | 16 |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Long sword 1d8 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 7200 + 2/hp |


### Lvl 16 Thief

| Property | Value |
|---|---|
| Type | Humanoid |
| Frequency | Uncommon |
| Appearing | 1 |
| AC | 3 |
| Move | 12" |
| HD | 16 (d6) |
| Lair | - |
| Treasure | J,WornEquipment |
| Attacks | 1x Short Sword 1d6 |
| Magic resistance | Standard |
| Size | Medium |
| XP | 6900 + 2/hp |



## Appendix A: Treasure types

Every monster has a lair treasure type (`TreasureType`, for example `Q(x5),S`) and optionally an individual treasure type (`IndividualTreasure`, for example `L` or `J,M`). Treasure is rolled by the `TreasureService` after combat, once per monster group.

**Lair treasure** is only rolled when the group was met in its lair (the % in lair chance is rolled once per encounter group). **Individual treasure** is rolled for every single monster, lair or not.

A treasure type string is split on `,` `;` `/` `|`, trimmed, upper-cased and de-duplicated. `None` is ignored. A token such as `Q(x5)` means the table is rolled 5 times.

Each table is rolled independently: every coin type, the gems, the jewelry and every magic rule has its own percentage chance and amount expression (`NdS`, `NdS+K`, `NdS-K`, optionally `*multiplier`, for example `1d6*1000`). A chance of 0 never rolls and 100 or more always rolls.

**Lootfactor.** Lair treasure is scaled by the size of the group that was actually met: Lootfactor = monsters in group / ((min appearing + max appearing) / 2). Coin amounts, the number of gems and jewelry pieces, the chance of gems, jewelry and magic items, and the number of repeats (`(xN)`) are all multiplied by the Lootfactor. Individual treasure is never scaled.

If a monster has a `TreasureChanceOverride` (0.0-1.0), each lair table must first pass that chance before it is rolled.

Wizardry monsters do not use these tables; they use the Wizardry chest rules instead.

### A.1 Treasure type tables

Each cell shows the amount rolled and, in brackets, the chance that it is found.

| Type | CP | SP | EP | GP | PP | Gems | Jewelry | Magic items |
|---|---|---|---|---|---|---|---|---|
| A | 1d6×1000 (25%) | 1d6×1000 (30%) | 1d6×1000 (35%) | 1d10×1000 (40%) | 1d4×100 (25%) | 4d10 (60%) | 3d10 (50%) | Any x3 (30%) |
| B | 1d8×1000 (50%) | 1d6×1000 (25%) | 1d4×1000 (25%) | 1d3×1000 (25%) | - | 1d8 (30%) | 1d4 (20%) | Weapon x1 (3%); Sword x1 (3%); Armor x1 (4%) |
| C | 1d12×1000 (20%) | 1d6×1000 (30%) | 1d4×1000 (10%) | - | - | 1d6 (25%) | 1d3 (20%) | Any x2 (10%) |
| D | 1d8×1000 (10%) | 1d12×1000 (15%) | 1d8×1000 (15%) | 1d6×1000 (50%) | - | 1d10 (30%) | 1d6 (25%) | Any x2 (15%); Potion x1 (15%) |
| E | 1d10×1000 (5%) | 1d12×1000 (25%) | 1d6×1000 (25%) | 1d8×1000 (25%) | - | 1d12 (15%) | 1d8 (10%) | Any x3 (25%); Scroll x1 (25%) |
| F | - | 1d20×1000 (10%) | 1d12×1000 (15%) | 1d10×1000 (40%) | 1d8×100 (35%) | 3d10 (20%) | 1d10 (10%) | Any except weapons x3 (30%); Potion x1 (30%); Scroll x1 (30%) |
| G | - | - | - | 10d4×1000 (50%) | 1d20×100 (50%) | 5d4 (30%) | 1d10 (25%) | Any x4 (35%); Scroll x1 (35%) |
| H | 5d6×1000 (25%) | 1d100×1000 (40%) | 10d4×1000 (40%) | 10d6×1000 (55%) | 5d10×100 (25%) | 1d100 (50%) | 10d4 (50%) | Any x4 (15%); Potion x1 (15%); Scroll x1 (15%) |
| I | - | - | - | - | 3d6×100 (30%) | 2d10 (55%) | 1d12 (50%) | Any x1 (15%) |
| J | 3d8 (100%) | - | - | - | - | - | - | - |
| K | - | 3d6 (100%) | - | - | - | - | - | - |
| L | - | - | 2d6 (100%) | - | - | - | - | - |
| M | - | - | - | 2d4 (100%) | - | - | - | - |
| N | - | - | - | - | 1d6 (100%) | - | - | - |
| O | 1d4×1000 (25%) | 1d3×1000 (20%) | - | - | - | - | - | - |
| P | - | 1d6×1000 (30%) | 1d2×1000 (25%) | - | - | - | - | - |
| Q | - | - | - | - | - | 1d4 (50%) | - | - |
| R | - | - | - | 2d4×1000 (40%) | 10d6×100 (50%) | 4d8 (55%) | 1d12 (45%) | - |
| S | - | - | - | - | - | - | - | Potions x2d4 (40%) |
| T | - | - | - | - | - | - | - | Scrolls x1d4 (50%) |
| U | - | - | - | - | - | 10d8 (90%) | 5d6 (80%) | Ring x1 (70%); Rod x1 (70%); Misc x1 (70%); Armor x1 (70%); Sword x1 (70%); Weapon x1 (70%) |
| V | - | - | - | - | - | - | - | Ring x2 (85%); Rod x2 (85%); Misc x2 (85%); Armor x2 (85%); Sword x2 (85%); Weapon x2 (85%) |
| W | - | - | - | 5d6×1000 (60%) | 1d8×100 (15%) | 10d8 (60%) | 5d8 (50%) | Map x1 (55%) |
| X | - | - | - | - | - | - | - | Misc x1 (60%); Potion x1 (60%) |
| Y | - | - | - | 2d6×1000 (70%) | - | - | - | - |
| Z | 1d3×1000 (20%) | 1d4×1000 (25%) | 1d4×1000 (25%) | 1d4×1000 (30%) | 1d6×100 (30%) | 10d6 (55%) | 5d6 (50%) | Any x3 (50%) |
| BadgerPelt | - | - | - | - | - | - | - | BadgerPelts x1 (100%) |
| WeaselPelt | - | - | - | - | - | - | - | WeaselPelts x1 (100%) |

### A.2 Special treasure types

- `WornEquipment`: instead of a table, the monster carries equipment. The encounter level (1-13, taken from the dungeon level) gives a base chance that the monster has anything; if it passes, the number of rolls on worn-equipment tables I-IV below is made, plus the bonus rolls with their own chances. Table I holds potions, scrolls and +1 items; II better rings, wands and armor; III stronger items such as Boots of Speed or Plate Mail +3; IV the rarest items such as Rings of Spell Turning and Horn of Valhalla.
- `BadgerPelt` and `WeaselPelt`: custom tables with no coins, gems or jewelry, only a 100% magic rule `BadgerPelts` / `WeaselPelts`. The code has no mapping for those rule names yet, so they currently yield nothing.
- Types J-N are individual coins at 100% (J 3d8 cp, K 3d6 sp, L 2d6 ep, M 2d4 gp, N 1d6 pp).

### A.3 Gem values (d100)

| d100 | Base value |
|---|---|
| 01-25 | 10 gp |
| 26-50 | 50 gp |
| 51-70 | 100 gp |
| 71-90 | 500 gp |
| 91-99 | 1,000 gp |
| 00 | 5,000 gp |

### A.4 Jewelry values (d100)

| d100 | Value range |
|---|---|
| 01-10 | 100-1,000 gp |
| 11-20 | 200-1,200 gp |
| 21-40 | 300-1,800 gp |
| 41-50 | 500-3,000 gp |
| 51-70 | 1,000-6,000 gp |
| 71-90 | 2,000-8,000 gp |
| 91-00 | 2,000-12,000 gp |

### A.5 Magic items

Magic rules with the table name `Any` roll d100 on this table for every item:

| d100 | Item table |
|---|---|
| 01-20 | Potions (A) |
| 21-35 | Scrolls (B) |
| 36-40 | Rings (C) |
| 41-45 | Rods, Staves & Wands (D) |
| 46-48 | Miscellaneous Magic E.1 |
| 49-51 | Miscellaneous Magic E.2 |
| 52-54 | Miscellaneous Magic E.3 |
| 55-57 | Miscellaneous Magic E.4 |
| 58-60 | Miscellaneous Magic E.5 |
| 61-75 | Armor & Shields (F) |
| 76-86 | Swords (G) |
| 87-00 | Miscellaneous Weapons (H) |

A magic rule can also name a table directly:

| Table name | Rolls on |
|---|---|
| Potion / Potions | Potions (A) |
| Scroll / Scrolls | Scrolls (B) |
| Ring / Rings | Rings (C) |
| Rod, Staff, Wand (and plural, or 'Rods, Staves & Wands') | Rods, Staves & Wands (D) |
| E1 / E.1 ... E5 / E.5 | Miscellaneous Magic E.1 - E.5 |
| Armor / Armour / Shield(s) | Armor & Shields (F) |
| Sword / Swords | Swords (G) |
| Weapon(s) / Miscellaneous Weapon(s) | Miscellaneous Weapons (H) |
| Any / empty | d100 on the table above, once per item |
| Any except weapons | same, but d100 limited to 01-75 |
| Misc / Miscellaneous Magic | random one of E.1-E.5 |
| Map | a 'Treasure map' item |

### A.6 Worn equipment

| Encounter level | Chance | Table I | Table II | Table III | Table IV | Bonus Table II | Bonus Table III | Bonus Table IV |
|---|---|---|---|---|---|---|---|---|
| 1 | 10% | 1 | - | - | - | - | - | - |
| 2 | 20% | 2 | - | - | - | - | - | - |
| 3 | 30% | 2 | - | - | - | 1 (10%) | - | - |
| 4 | 40% | 2 | - | - | - | 1 (20%) | - | - |
| 5 | 50% | 2 | - | - | - | 1 (30%) | - | - |
| 6 | 60% | 3 | 2 | - | - | - | - | - |
| 7 | 70% | 3 | 2 | - | - | - | - | - |
| 8 | 80% | - | 3 | - | - | - | 1 (20%) | - |
| 9 | 90% | - | 3 | - | - | 2 (70%) | 1 (30%) | - |
| 10 | 80% | 3 | - | - | - | 2 (80%) | 1 (40%) | - |
| 11 | 90% | 3 | - | - | - | 2 (90%) | 1 (50%) | 1 (10%) |
| 12 | 100% | 3 | 2 | - | - | 1 (60%) | - | 1 (20%) |
| 13 | 100% | 3 | 2 | 1 | - | - | - | 1 (60%) |

### A.7 Differences from the printed rules

- The A-Z tables now match the printed Monster Manual treasure table (amounts and percentages). Printed ranges are converted to dice (for example 10-80 becomes 10d8, 5-30 becomes 5d6); platinum is in 100s, the other coins in 1,000s.
- The printed table makes one percentage roll for the whole magic column (for example type D: 15% for 'Any 2 plus 1 potion'). RetroDungeon rolls each magic rule on its own with the same percentage, so the extra potion or scroll (types D, E, F, G, H, X) and each 'of each magic' item (types U, V) can appear independently of the main items.
- Type B ('sword, armor, or misc. weapon: 10%') is split into three single-item rules at 3%, 3% and 4%, which together give about 10%.
- Types F and U-V: `Any except weapons` rerolls d100 only on 01-75 (no swords or miscellaneous weapons). Types U and V roll one Ring, Rod/Staff/Wand, Miscellaneous Magic (random E.1-E.5), Armor, Sword and Weapon table each (two of each for V).
- Map (type W) is a placeholder item named 'Treasure map'; Miscellaneous Magic picks one of E.1-E.5 at random.
- Art objects are not rolled (the art rule is disabled in the code); only gems and jewelry are.
- Gem and jewelry values come from the d100 gem and jewelry tables above (the `MinValueGp`/`MaxValueGp` fields in the files are not used for them) and, for lair treasure, are multiplied by the Lootfactor value scale.
- Magic rule table names that are not mapped to a subtable are skipped and logged; `BadgerPelts` and `WeaselPelts` are currently unmapped.
