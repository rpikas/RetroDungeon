# Eldorian Handbook

Eldoria is the 3D overland and dungeon view used by the AD&D setting. Rules, dice, gold and
hit points are always resolved by the game itself; the 3D page only shows what happened.

## Moving around

| Input | Action |
|---|---|
| W / A / S / D | Move the party |
| Shift | Run |
| Drag with the mouse | Look around / rotate the view |
| Mouse wheel | Zoom (or zoom a map when the pointer is over it) |
| C | Camp (outdoors, not during an encounter) |
| M | Open or close the big map |
| + / - | Zoom the map |
| F | Search for secret doors and traps (dungeon only) |
| Y / Enter, N / Esc | Answer prompts such as "Enter?" or the dragonfly flight box |
| Esc | Close a big map, or leave Eldoria |

While an encounter dialog is open you can still zoom and rotate the view, but not move.

## Buildings, stations and the dungeon

- Walk up to a functional house, the dungeon entrance or a dragonfly station and click it (or step
  on it) to get the Enter prompt.
- Dragonfly roosts fly the party to another roost for 10 gp each.
- The Dungeon of Mythgar is entered through its entrance; stairs lead between levels.

## Small views (HUD)

Each small view has a "-" button in its top-right corner. Click it to fold the view into an icon
placed where the view was; click the icon to expand it again. The choice is remembered.

| View | Icon | Contents |
|---|---|---|
| Party and position | 👥 | Party members, classes and your position / terrain |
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
| Bless | Golden halo, light column and rising motes |
| Barkskin | Brown bark shell with orbiting leaves |
| Strength | Red aura with rising rings, and the arms swell to huge muscled limbs |
| Haste | Blue speed streaks circling the body |
| Mirror Image | Two translucent copies circling the member |
| Invisibility | A pale ripple at the feet and the figure turns see-through (very faint for Improved Invisibility) |

The Invisibility cast itself plays a pale blue light on the target. Ring of invisibility and the
other invisibility spells use the same look.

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

## Wizardry setting

When the rules, monsters or items setting is Wizardry, Eldoria still shows the same effects; only
the rules behind them change. See the Wizardry Handbook for those rules.
