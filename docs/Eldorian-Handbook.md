# Eldorian Handbook

Eldoria is the 3D overland and dungeon view used by the AD&D setting. Rules, dice, gold and
hit points are always resolved by the game itself; the 3D page only shows what happened.

## Moving around

The party walks in a 3+3 formation. While moving, the spacing between members drifts a little, and the party closes up when walls or obstacles are in the way, then spreads out again.

| Input | Action |
|---|---|
| W / A / S / D | Move the party |
| Shift | Run |
| Drag with the mouse | Look around / rotate the view |
| Mouse wheel | Zoom (or zoom a map when the pointer is over it) |
| C | Camp (outdoors, not during an encounter): the same menu as in the dungeon - 1-6 or I inspects a member, R reorders the party, E equips (one member or all), L leaves |
| M | Open or close the big map |
| + / - | Zoom the map |
| F | Search for secret doors and traps (dungeon only) |
| Y / Enter, N / Esc | Answer prompts such as "Enter?" or the dragonfly flight box |
| Esc | Close a big map, or leave Eldoria |

`RunspeedFactor` in the main Settings menu multiplies Eldoria's running speed (default 1), including
mounted running but not walking or flying. The Eldoria settings panel's **Autorun** checkbox makes
movement run without holding Shift; it does not move the party by itself.

While an encounter dialog is open you can still zoom and rotate the view, but not move.

## Buildings, stations and the dungeon

- Walk up to a functional house, the dungeon entrance or a dragonfly station and click it (or step
  on it) to get the Enter prompt.
- Dragonfly roosts fly the party to another roost for 10 gp each.
- A stable stands a short way east of every dragonfly roost. Step in front of it (or click the barn)
  to buy horses: 10 gp each, per character (keys 1-6) or for everyone without one (A). The party's
  gold pays, split evenly with the richest covering any shortfall. Horses are saved with the
  character.
- A character with a horse rides it in the overland view; the party spreads out wider. When every
  living member is mounted the party walks 1.6x faster and runs (Shift) 2x faster. Press H to dismount or mount (remounting
  needs the horses within 8 units). A dismounted horse stands where it was left. Riders dismount
  automatically during fights, at chests, underground and while flying, and the horse reappears
  afterwards. When the party enters the dungeon, the horses wait outside the entrance. A fallen
  character's horse is not shown.
- The Dungeon of Mythgar is entered through its entrance; stairs lead between levels. During a fight the stones above the doors are hidden so they do not block the view of the battle.
- Blackburrow is south of Everfrost Peaks, near the end of the southern road. Its three cave levels
  have marked connections; the level 1 pit-trap marker is a selectable passage rather than an
  automatic fall. The Qeynos Hills and Jaggedpine Forest exits are marked but unavailable. Cave
  pools are visual, traversable water; wandering encounters use the existing dungeon tables.
  The cave layouts are simplified from the supplied maps and the
  [EQ Atlas Blackburrow reference](https://eqatlas.ca/map/blackburrow).
- Click the **Black burrow** book on the pedestal just outside the west side of Mythgar's south gate
  to travel directly to Blackburrow. The Everfrost exit returns the party to the cave entrance.
- **Fly spell** (Magic-User level 3, cast from the camp screen with C): the whole party flies for 1d6 turns
  + 1 turn per caster level (1 turn = 30 seconds in Eldoria; the time left is saved with the party). Hold
  Space to climb and X or Ctrl to descend, and W/A/S/D to fly at 12" (faster than running). Climbing
  slows the party down and diving speeds it up. The party can cross water and, above 6 m, city walls, and
  no random encounters happen above 2 m. Entering buildings, roosts, stables or the dungeon needs a
  landing. If the spell ends while the party is in the air, everyone falls and takes 1d6 damage per full
  3 m fallen (maximum 20d6).

## Monster models

Monsters are built from species-specific models so they read at a glance:

- **Big cats**: lions have a shaggy mane and a tufted tail; tigers have stripes; leopards have spots;
  panthers are black; lynxes have ear tufts and a stub tail. All have the lean, low-headed build of a cat
  (not a bear).
- **Beetles**: a domed, glossy wing case split by a seam, a shield-like thorax, short spiked legs and
  clubbed antennae. Stag beetles have huge toothed mandibles, rhinoceros beetles a horn, fire beetles
  glow orange on the thorax.
- **Scorpions** (pincers and a stinger arched over the back), **centipedes** (long wavering segmented
  body, many legs, fangs) and **wasps/bees** (striped abdomen, big eyes, beating wings, hovering) have
  their own models as well. Ants, mantises, spiders and other insects keep the generic insect model.

## Wildlife (decoration)

Squirrels, rabbits and hedgehogs live in forests and meadows, frogs sit at the water's edge, small
birds hop on the ground and flit away when you come near, crows circle at medium height and
eagles glide high up. They are only decoration: you cannot click, fight or meet them, and they have
no effect on the game. They are not shown in the dungeon.

## Small views (HUD)

Each small view has a "-" button in its top-right corner. Click it to fold the view into an icon
placed where the view was; click the icon to expand it again. The choice is remembered.

The party/position view, the event log and the controls help can also be resized: drag the small grip in
the corner away from the screen edge (bottom-right, top-right and top-left respectively). The size is remembered.

| View | Icon | Contents |
|---|---|---|
| Party and position | 👥 | Party table as in the maze (number, name, class, level, AC, HP, status; updated after fights, spells and traps) and your position / terrain |
| Event log | 📜 | Recent messages |
| Battle simulation | ⚔ | Speed, skip and show/hide for the battle animation |
| Help | ❓ | Key reminders |
| Map | 🗺 | Minimap (overland) or dungeon map |

## Encounters

- Monsters appear in front of the party. In a dungeon they are never placed inside walls.
- The first three party members step forward and fight; the last three stay back while the front
  three are alive and fighting. Neither side runs back and forth: each monster fights one front
  party member until one of them falls.
- The Battle simulation bar controls the animation: `[` slower, `]` faster, Space skip, V show or
  hide the simulation.
- Dead monsters lie on the floor or ground until the party has walked about 45 units away from
  them (or changes dungeon level).
- Humans, humanoids, gnomes and halflings are drawn with the same body, face, armour and weapon
  pipeline as party members. Other creatures use their own models or art.
- Treasure chests found after a lair fight are shown as a 3D chest in the scene while the chest
  dialog is open. Chest, trap and message dialogs can all be moved: press on the background and
  drag (a plain click still dismisses them).
- When a character inspects the chest for traps, they step up to it, go down on one knee and sweep a magnifier over it
  (about 2.5 s). Disarming shows the character working with a tool, sparks and a progress bar for
  3.5 s before the result is announced.
- **Opening the chest:** whoever opens it (or disarmed it) walks up, kneels and lifts the lid, and a
  golden glow pours out. Coins then arc out of the chest to every party member, each getting a
  floating label with their share. Each magic item rises out of the chest, turns in the air and
  flies to the member who receives it; they reach out to catch it and a label shows its name. The
  chest stays until everything has been handed out, then the opener stands up.

## Spell effects

Every spell cast in a round is animated. Spells that last several rounds keep their effect on
screen until the game says they have ended.

### Instant effects

| Spell | What you see |
|---|---|
| Magic Missile | Large glowing darts with trails fly one after another from the caster, one per missile the spell fires, each to the creature it hits |
| Call Lightning | A storm cloud gathers and thick forked bolts strike each monster in turn, with a flash, sparks and a ground ring |
| Lightning / shock spells | A thin bolt from above |
| Fire spells | An orange fireball burst with sparks |
| Ice / cold spells | A pale blue burst |
| Acid / poison / cloud bursts | A green burst |
| Meteor Swarm | Meteors fall on the area |
| Web | A big spider web is thrown from the caster, spins over the encounter group, drapes down over it and sticky strands rise from the ground to entangle everyone |
| Finger of Death | The caster stretches out a straight arm and points a visible finger at the victim; a violet-black beam with travelling rings stabs from the fingertip into the monster's heart, which pulses twice and goes still |
| Fire Storm | A dark, boiling cloud gathers over the whole group and pours down teardrop-shaped flames, with flickering flame tongues licking up from the ground and a fiery glow |
| Ice Storm | A grey storm cloud hails ice shards over the whole group, with a cold glow on the ground |
| Thorn / briar spells | Tall thorny vines burst from the ground |
| Healing spells | Green light on the target and a floating "+N" |
| Other spells | Rings of violet magic rising from the target |

### Effects that last (area spells)

| Spell | What you see | Lasts |
|---|---|---|
| Wall of Fire | A thin wall of dense flames and a glowing ground strip across the monsters | The whole duration |
| Insect Plague / Summon Insects | Swarms of tiny insects over the monsters | The whole duration |
| Stinking Cloud / Death Fog | A green rolling cloud | The whole duration |
| Incendiary Cloud | A fiery cloud | The whole duration |
| Blade Barrier | Spinning blades | The cast only |

In AD&D the duration is counted in rounds (often one per caster level), so a low-level caster's
wall can be gone almost at once.

### Status marks on monsters

A mark floats on or around each monster while it has the status, and fades when the status ends or
the monster dies.

| Status | Mark |
|---|---|
| Charmed | Pink hearts rising |
| Asleep / Unconscious | Floating Z's |
| Confused | Orbiting "?" |
| Mazed | Orbiting "@" |
| Stunned | Orbiting stars |
| Panicked / Feared | Red "!" |
| Held (paralyzed) | Yellow translucent cage |
| Webbed | White translucent cage |
| Entangled | Roots grow out of the ground and coil around the feet and legs |
| Snared | Brown translucent cage |
| Slowed | Blue rings at the feet |
| Cursed | Purple aura and a skull |
| Faerie Fire | Pink glow |
| Poisoned | Green bubbles rising |
| Silenced | Grey cross |
| Feebleminded | Grey ellipsis |
| Blinded (Cause Blindness) | A dark band covering the eyes |

### Buffs on party members

Shown around the party member for as long as the game keeps the buff active.

| Buff | Look |
|---|---|
| Bless | Golden halo, light column and rising motes, with golden ✦ sparkles circling and a ✦ above the head |
| Barkskin | The legs, body, arms and head are covered in rough, furrowed tree bark; leaves orbit and a 🌳 floats above the head |
| Strength | Red aura with rising rings, a 💪 above the head, and the arms swell to huge muscled limbs |
| Haste | Blue speed streaks circling the body with » arrows racing round it |
| Mirror Image | Three shimmering, translucent copies of the caster fade in and circle him, mirroring his pose; a 👥 above the head |
| Invisibility | A pale ripple at the feet and the figure is almost gone, only a faint shimmer is left (fainter still for Improved Invisibility); a 👁 above the head. It also shows when the spell was cast at camp. The spell ends as soon as the character attacks (not Improved Invisibility), and the party table (Status, AC, HP) is refreshed after every combat round and every cast |

### Spells cast at camp

Spells with a duration that are cast from the character dialog show their effect on the target for as
long as they last, and a countdown under the party table (spell, character, time left in game time).
One round outside combat counts as one minute.

| Spell | Lasts | Look |
|---|---|---|
| Shield (Magic-User / Illusionist) | 5 rounds per level | A pale blue dome with three glowing heater shields (white rim, blue face, cross) circling the caster; AC is 2 until it ends |
| Protection from Evil | 3 rounds per level (Cleric), 2 (Magic-User) | A glowing golden holy cross turning above the head, a pale dome and a ring of light on the ground |
| Resist Cold | 10 rounds per level | Frosty haze with ❄ snowflakes drifting down and a ❄ above the head |
| Bless (Cleric) | 6 rounds + 1 per level | Everyone in the party gets -1 AC (the THAC0 bonus only applies to a Bless cast in combat); golden ✦ sparkles and halo |
| Barkskin | 4 rounds + 1 per level | -1 AC; bark shell with leaves and a 🌳 |
| Strength | 6 turns per level (60 rounds) | STR rises by the rolled 1d(class die) for the time; red aura, swollen arms and a 💪 |
| Haste | 3 rounds + 1 per level | Move is doubled and goes back at the end; blue streaks with » arrows. Cannot be recast on a hasted character |
| Mirror Image | 2 rounds per level | 1d4 shimmering copies circle the caster and a 👥 floats above the head |

Durations of the combat-only parts (attacks, THAC0) are not tracked at camp. A recast of Bless, Barkskin
or Strength replaces the old effect instead of stacking on it.

Resting skips time, so a spell can run out during a rest. The Armor Class tooltip in the character dialog
lists a running Shield (the AC it replaces, that it sets AC to 2, and the time left) and Protection from
Evil (+2 AC against evil attackers only). When a spell ends, the effect is removed (Shield's AC
goes back to what it was) and the AC in the party table is updated. The countdown is kept between visits.
Spells cast from the older camp-screen inspect window are not tracked.

The Invisibility cast itself plays a pale blue light on the target. Ring of invisibility and the
other invisibility spells use the same look. Invisibility, 10' Radius (3rd-level Illusionist, combat or
camp) makes the whole party invisible like Mass Invisibility (also a 4th-level Magic-User spell); existing
Illusionists and Magic-Users with slots of that level get it added to their known spells on load;
each one breaks when that character attacks.

## Traps (dungeon)

- Traps are hidden in corridors and rooms: pits, dart traps, fire traps and gas traps.
- Press F to search. A found trap is marked on the floor; a hidden one is sprung when stepped on.
- Effects are rolled by the game: a pit hurts one member (1d6 plus level - 1), a dart hurts one
  member (1d3) and may poison, fire hurts everyone (1d6 plus level, half on a breath save), gas
  poisons everyone who fails a poison save.

## Treasure chest traps

When a chest trap goes off (after a failed disarm or opening), the effect is shown for about 2.4 s
before the result dialog:

- **Crossbow bolt:** a bolt flies from the chest and sticks in the opener.
- **Poison needle:** a needle flies to the opener's hand; green puffs appear and the opener's face
  stays sickly green, throbbing, for as long as they are poisoned (the face skin itself is tinted).
- **Gas bomb:** a green cloud spreads from the chest and envelops every member's head; those who
  fail the save turn green.
- **Exploding box:** a fireball, smoke, a shock ring and sparks; everyone is flashed with fire.
- **Mage blaster / priest blaster:** violet (mage) or golden (priest) beams hit each affected class;
  mages are circled by orbs, priests by a pillar of light.
- **Alarm:** red rings pulse from the chest with an "ALARM!" text.

## Character dialog

Click a party member in the 3D view (a gold ring marks the selection) to open a resizable dialog
with four tabs. Esc closes it. Hover a field for a tooltip.

- **Overview:** abilities, vitals and the equipped items. Ability tooltips start with the bonus the
  current score gives (for example STR: to-hit and damage) and explain the AD&D rule behind it. The
  Armor Class tooltip lists how the AC is built: base, Dexterity modifier and each item.
- **Inventory:** the backpack lists equippable items first. Each such item has one button per slot it
  fits (Body, Main hand, ...): press it to equip the item there; Unequip on the right takes it off.
  Cursed items cannot be removed. The current AC is shown above the equipped list.
- **Spells:** known spells by class and level, with the free slots. Self and ally spells can be cast
  (ally spells ask for a target). Enemy-target spells have a disabled Cast button ("Enemy-target spells
  require combat."). Locate Object (Cleric 3, Magic-User 2) can be cast here: the Cast button opens a
  list of the characters left in the dungeon (with level and square), and the result is shown in the
  note line. Kandi and Malor, and memorising spells, are only available from the camp screen.
- **Character Sheet:** the full sheet (combat, saves, thieving skills, equipment).

## Calendar and settings

A clock above the party table shows the in-game time of day (day and night follow it) and the
date in the Greyhawk calendar of Gary Gygax's World of Greyhawk: Year (CY, Common Year, start 576 CY),
Month (12 months of 28 days, festival weeks omitted) and Date. Game time runs `EldoriaTimeScale`
times faster than real time (default 100; the settings panel has a Time speed box to change it, 1-5000, and a Default button) and resting at camp skips hours. Hover the clock for a tooltip
explaining this. The settings panel can show or hide the year, the month, the date and the small
name tags above the characters; the choices are remembered, and with all three date parts hidden the
tooltip is not shown.

**Combat and rewards.** The text of each combat round, the combat result and the victory rewards
normally appears in separate dialogs. The settings panel has two checkboxes: "Show in separate
dialogs" (on by default) and "Show in Eldoria combat log". The log is a panel at the top right with
the exact same text (it has a Clear button). Drag its title bar to move it and its lower right corner to resize it; the place and size are remembered. Use either, both or neither.
## Wizardry setting

When the rules, monsters or items setting is Wizardry, Eldoria still shows the same effects; only
the rules behind them change. See the Wizardry Handbook for those rules.

## Creature models

Horses, wolves, foxes, dogs, deer, stags, bulls, cows, donkeys, rats, spiders, wasps, snakes and dinosaur-like
monsters use real animated 3D models (Quaternius, CC0). They idle, walk and gallop depending on how fast
they move. Other creatures still use the built-in shapes, which are also used if a model fails to load.


**Moving views.** Every HUD view (party table, log, controls help, map) has a ✥ handle in its top-right corner: drag it to reposition the view. Positions are remembered between sessions.

Weapon hands are drawn as a closed fist (wrist block, four finger rings and a thumb) wrapped round the handle.

Mounted characters now sit on the horse's back (thighs forward over the flanks, shins hanging down).

**Resizing the map.** The minimap (and the dungeon map) has a resize grip in its top-left corner; drag it to make the map larger or smaller (it stays square). The size is remembered.
