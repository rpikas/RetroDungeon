# I6 Ravenloft Implementation Specification

## Purpose

This specification defines a generic, data-driven adventure system for RetroDungeon and a first
implementation target for I6 Ravenloft. The implementation must let RetroDungeon load, run, save,
and resume an adventure without containing Ravenloft-specific classes or JSON.

The original Ravenloft module is copyrighted. This specification describes implementation
architecture and gameplay concepts only. Do not copy boxed text, maps, illustrations, or module
art into source control or generated distributions. A private implementation may use licensed or
owned source material, but public releases require permission for module text, maps, and artwork.

## Source and Scope

The implementation target is:

- Adventure module: I6 Ravenloft
- Original design: character levels 5-7
- Source PDF: `Adnd.Game/Assets/Rules/tsr09075 - I6 Ravenloft.pdf`
- Region: Lands of Barovia
- Dungeon: Castle Ravenloft
- Main antagonist: Count Strahd von Zarovich

The module has three broad map types:

1. The Barovia overland and road/woods/village locations.
2. The castle courtyard and exterior approach.
3. The keyed castle interior, including the keep, towers, larders, dungeon, and catacombs.

The castle is keyed by named areas K1-K88 on the module maps. The overland map uses named areas
such as the old road, Barovia gates, Svalich Woods, village, mansion, church, and gypsy camp.

The PDF's original castle encounter tables and keyed descriptions provide the minimum source
catalogue. The JSON files should contain IDs and structured rules rather than long copyrighted
transcriptions.

## Existing Systems to Reuse

The adventure engine must coordinate existing RetroDungeon systems rather than duplicate them.

| Adventure concern | Existing RetroDungeon system |
|---|---|
| Grid movement and first-person display | `MazeForm`, `MazeForm.Movement.cs`, `WallGrid` |
| Wall maps and secret doors | `DungeonLayoutRepository`, `Data/Dungeon/*.json` |
| Monster templates | `MonsterRepository`, `Adnd.Data/Monsters/*.json` |
| Encounter groups | `EncounterRepository`, `CombatCoordinator.StartEncounter*` |
| Combat | `CombatCoordinator`, `CombatSession`, `CombatResolver` |
| Party and characters | `PartyRepository`, `CharacterRepository` |
| Saving throws and spells | existing core spell and saving throw services |
| Treasure and items | `TreasureService`, item repositories |
| Progress and victory rewards | existing combat reward and XP code |

The existing dungeon uses `WallGrid` for edge walls and doors, but wraps at map boundaries.
Ravenloft outdoor areas and castle regions may use a separate region/movement model even when they
reuse the same UI surface. The adventure engine must not assume every location is a 20x20 square
grid.

## Architecture

### 1. AdventureDefinition

Static, read-only configuration loaded from JSON. It describes one complete adventure.

Responsibilities:

- Identity and display name.
- Recommended levels.
- Starting region and location.
- Map/region references.
- Initial flags.
- Encounter tables.
- Event references.
- Victory and failure conditions.
- References to existing monster and item IDs.

### 2. AdventureState

Mutable, saveable runtime state.

Responsibilities:

- Active adventure ID.
- Current region and location.
- Visited locations.
- Open, closed, locked, or trapped locations.
- Defeated encounters.
- Collected items and treasures.
- NPC state.
- Generic string/number/boolean flags.
- Randomized initial configuration.
- Time elapsed and active timed effects.
- Complete or failed status.

`AdventureState` must never be embedded in static adventure JSON. Static content and runtime state
must round-trip independently.

### 3. AdventureLocation

A logical place, not simply a map coordinate.

Properties:

- `Id`
- `RegionId`
- `MapId`
- `Name`
- `X` and `Y`, optional
- `DescriptionId`, optional
- `EntryEvents`, `ExitEvents`, and `InteractionEvents`
- `EncounterId`, optional
- `RegionLinks`

A location may represent an outdoor named area, a castle courtyard, or a keyed K-area. Multiple
locations may map to the same visual square. Duplicate module areas must be represented by shared
region or location IDs as appropriate.

### 4. AdventureEvent

Generic data-driven event records.

Supported triggers:

- `OnEnter`
- `OnExit`
- `OnSearch`
- `OnInteract`
- `OnDayChanged`
- `OnTurnElapsed`
- `OnCombatStart`
- `OnCombatEnd`
- `OnItemUsed`
- `OnItemCollected`
- `OnNpcTalk`
- `OnAntagonistCheck`

Supported conditions:

- Boolean, integer, string, or time flag comparisons.
- Item possession.
- Location or region.
- Party level/alignment/class checks.
- Encounter completion.
- Random probability.
- One-time event status.

Supported actions:

- `DisplayText`
- `SetFlag`
- `IncrementFlag`
- `ClearFlag`
- `MoveParty`
- `GrantItem`
- `RemoveItem`
- `StartEncounter`
- `StartDialogue`
- `SetLocked`
- `RevealLocation`
- `HideLocation`
- `SetAntagonistState`
- `ScheduleAction`
- `CompleteAdventure`
- `FailAdventure`

Every event action must be deterministic once the state and random seed are supplied. Event records
must not call UI classes or mutate static definitions directly.

### 5. AdventureManager

One coordinator owns all adventure behavior.

Its responsibilities are:

- Load and validate definitions.
- Load and save state.
- Dispatch triggers.
- Evaluate conditions.
- Execute actions.
- Coordinate combat through `CombatCoordinator`.
- Schedule timed encounters.
- Pause and resume Strahd behavior.
- Complete or fail the adventure.

`AdventureManager` receives a party, character repository, monster repository, and combat
coordinator through constructor parameters or existing application services. It must not depend on
Ravenloft-specific names or data files.

### 6. AdventureRepository

Loads and validates JSON definitions and state files.

Recommended data location:

```text
Adnd.Game/Assets/Adventures/
  I6_Ravenloft/
    adventure.json
    regions.json
    locations.json
    maps/
      barovia.json
      castle.json
    encounters.json
    events.json
    npcs.json
    treasures.json
    dialogue.json
    antagonists.json
    doors.json
    encounter-tables.json
```

`adventure.json`, `regions.json`, and `locations.json` are required. `events.json`,
`encounters.json`, `antagonists.json`, `doors.json`, `treasures.json`, `npcs.json`,
`encounter-tables.json`, `fortune.json`, and `dialogue.json` (the text pack: text ID to wording) are optional.
`maps/` is not read yet.

### World state

- **Time:** a turn is 10 minutes. `adventure.json` sets `Time` (`StartingHour`, `SunriseHour`,
  `SunsetHour`); a region sets `TurnsPerMove`. Searching takes 1 turn and waiting takes 1 hour.
  `OnDayChanged` and `OnTurnElapsed` events fire as time passes, and the `TimeOfDay` condition
  takes `Day` or `Night`.
- **Temporary flags:** `SetFlag` with `Amount` clears the flag after that many turns.
- **Doors:** `doors.json` connects `From` and `To` in both directions, optionally `Secret`
  (`DetectOnD6`, +1 with an elf or half-elf in the party) or `Locked` (`KeyItem`, used by
  interacting). Events can use `SetDoorLocked` and `RevealDoor`.
- **Treasures:** `treasures.json` gives items and dice gold once, found by searching
  (`RequiresSearch`) or interacting, optionally only after `GuardEncounterId` is beaten.
- **NPCs:** `npcs.json` sets place, attitude, and default dialogue. `OnNpcTalk` events may set
  `NpcId`; `SetNpcAttitude`, `MoveNpc`, and `SetNpcFollowing` change the state.
- **Wandering monsters:** each table in `encounter-tables.json` has `ChancePercent` and weighted
  `Entries`. A region names `RandomEncounterTableId`, optionally `NightEncounterTableId`, and the
  check cadence `EncounterCheckEveryTurns`. Locations marked `Safe` are not checked. Winning a
  wandering fight does not count as defeating a scripted encounter.
- **Fight results:** an encounter may list `VictoryActions`, `EscapeActions`, and `DefeatActions`;
  the state counts each result per encounter.
- **Fortune reading:** `fortune.json` defines `Ranks` (location and goal), `Suits` (`ToHit` and
  `ArmorClass`), `Goals`, and `Slots` in dealing order. A slot sets an `ItemId` (found by searching
  the card's location), an `AntagonistId` (lair), or a `GoalForAntagonistId`. No card is dealt
  twice; two cards of one rank may share a location, and their modifiers add up. A new or older
  state gets a silent reading; the `ReadFortune` action (the gypsy camp) replaces all five cards at
  once. `AdventureState.FortuneConfiguration` stores slot ID to card. Modifiers apply to weapon
  attacks and monster attacks in grouped encounters fought at that location.
- **Area folders:** each `areas/<name>/` folder of an adventure may hold its own `regions.json`,
  `locations.json`, `events.json`, `encounters.json`, `doors.json`, `treasures.json`, `npcs.json`,
  `encounter-tables.json`, and `dialogue.json`. They are merged in folder-name order; a repeated
  text ID is an error. A later area connects to an earlier one with its own doors. An `OnExit`
  event may set `ToLocationId` to fire only when leaving towards that location.
- **Endings:** `VictoryCondition` and optional `FailureCondition` are evaluated after adventure
  actions, with failure taking precedence. A transition caused by either a condition or an explicit
  action runs the applicable `OnVictory` or `OnFailure` events once; their conditions and actions
  are data-defined. A saved terminal state remains terminal after loading.
- **Antagonists:** `antagonists.json` sets `CheckPhases` (`Dawn`, `Noon`, `Dusk`, `Midnight`),
  `KnowledgeCheckChancePercent`, and `AttackWithinTurns`. A report that succeeds plans one of the
  `Attacks` (each made once, in random order) wherever the party is. `EncounterId` is the fight at
  the lair dealt by the fortune. An encounter may set `AntagonistId`, `SinglePartyMember`,
  `MaxRounds`, and `WithdrawAtHitPointPercent`. A wounded antagonist retreats for `RetreatTurns`,
  described by one of `RetreatForms`. One beaten in combat lies at `TombLocationId` for `TombHours`;
  interacting there in time (with `DestroyConditions` met) destroys it and runs `DestroyActions`,
  otherwise it rises again. `AntagonistController` holds these rules and uses the adventure's dice.
  Strahd's ambush involves the whole party and lasts at most five rounds.
  Not yet used: goals do not steer behavior, and no guards are summoned to cover a retreat.

Not yet supported: special castle encounters and party-size or flag modifiers to the chance.

Locations may also set `Locked`, `LockedTextId`, and `Hidden` as their initial condition.
`AdventureManager` lives in `Adnd.Core/Adventures/` and reaches the game through `IAdventureHost`;
`Adnd.Game/Adventures/AdventureBridge.cs` is the host: it routes commands to the manager, runs
combat, and writes only the adventure state (party and characters are saved by the game itself).
`AdventureMenu.cs` draws the screen; story text uses the framed message box. A party that does not
win an encounter on arrival is moved back to where it came from.

Runtime state:

```text
Data/Adventures/I6_RAVENLOFT/adventure-state.json
```

The `Adnd.Game/Assets/Adventures/I6_Ravenloft/` content must not be overwritten at runtime.

## JSON Schema

The schemas below are starting points and are intentionally not transcription of module text.

### AdventureDefinition

```json
{
  "Id": "I6_RAVENLOFT",
  "Name": "Ravenloft",
  "RecommendedLevels": {
    "Minimum": 5,
    "Maximum": 7
  },
  "StartingRegionId": "BAROVIA_LANDS",
  "StartingLocationId": "START_INN",
  "VictoryCondition": {
    "Flag": "StrahdDestroyed",
    "Equals": true
  },
  "InitialFlags": {
    "CastleEntered": false,
    "FortuneReadingCompleted": false,
    "StrahdDestroyed": false
  }
}
```

### Region

```json
{
  "Id": "CASTLE_RAVENLOFT",
  "Name": "Castle Ravenloft",
  "MovementType": "Grid",
  "MapId": "CASTLE_MAIN",
  "RandomEncounterTableId": "CASTLE_RANDOM_ENCOUNTERS",
  "EncounterCheckEveryTurns": 3
}
```

Valid movement types should initially include `Linear`, `Grid`, and `NodeGraph`. `Linear` is enough
for a small vertical slice. `Grid` is sufficient for Barovia and castle maps. `NodeGraph` is useful
for teleporters, stairs, doors, and castle rooms that do not fit a physical grid.

### Location

```json
{
  "Id": "K1_FRONT_COURTYARD",
  "RegionId": "CASTLE_RAVENLOFT",
  "MapId": "CASTLE_COURTYARD",
  "X": 10,
  "Y": 2,
  "Name": "Front Courtyard",
  "DescriptionId": "K1_DESCRIPTION",
  "EntryEventIds": ["K1_ENTER"],
  "Interactions": [
    {
      "ActionId": "SEARCH_COURTYARD",
      "Trigger": "OnSearch"
    }
  ]
}
```

`X` and `Y` are optional. Outdoor and castle locations should use stable IDs even if coordinates
change.

### Event

```json
{
  "Id": "CASTLE_ENTER_FIRST_TIME",
  "Trigger": "OnEnter",
  "LocationId": "K1_FRONT_COURTYARD",
  "Repeatable": false,
  "Conditions": [
    {
      "Flag": "CastleEntered",
      "Equals": false
    }
  ],
  "Actions": [
    {
      "Type": "DisplayText",
      "TextId": "CASTLE_ENTER_TEXT"
    },
    {
      "Type": "SetFlag",
      "Flag": "CastleEntered",
      "Value": true
    }
  ]
}
```

The `TextId` should resolve to a separately stored, consent-controlled text pack rather than
copying module text into code.

### Encounter

```json
{
  "Id": "CASTLE_GROUP_WRAITHS",
  "Groups": [
    {
      "MonsterId": "Wraith",
      "CountExpression": "2d6"
    }
  ],
  "DungeonLevel": null,
  "CannotRun": false,
  "SpecialRules": ["ENERGY_LEVEL_DRAIN"]
}
```

The engine should call existing `CombatCoordinator.StartEncounterWithGroupCounts` or the appropriate
existing overload. A future scripted encounter may add reinforcements, allies, or pre/post combat
actions through event records.

### AdventureState

```json
{
  "AdventureId": "I6_RAVENLOFT",
  "Version": 1,
  "Status": "InProgress",
  "CurrentRegionId": "BAROVIA_LANDS",
  "CurrentLocationId": "START_INN",
  "ElapsedTurns": 0,
  "RandomSeed": 1258407,
  "FortuneConfiguration": null,
  "Flags": {
    "CastleEntered": false,
    "StrahdDestroyed": false
  },
  "CompletedEvents": [],
  "DefeatedEncounters": [],
  "CollectedItems": []
}
```

## Required Ravenloft Mechanics

### Fortune Reading

The module uses a randomized gypsy-card setup called Fortunes of Ravenloft. Before the first play,
and again if the party receives a fortune at the gypsy camp, the system must:

- Produce the five-card setup exactly once.
- Store the result in `AdventureState.FortuneConfiguration`.
- Assign important locations and items according to the card rules.
- Assign Strahd's location and goal.
- Apply location-specific to-hit and armor-class modifiers.
- Remain unchanged across save/load.

The setup must support rerunning or replaying the fortune reading at the gypsy camp. Re-running
replaces the old result only after all five cards have resolved, and the replacement is atomic:
save no partial configuration.

The card implementation should use data tables, for example:

```text
PlaceCard -> Location ID
ArtifactCard -> Item/goal slot
ModifierCard -> to-hit and AC modifiers
GoalCard -> Strahd goal ID
SwordCard -> Sunsword slot
```

The exact card-to-location and card-to-effect mapping should be in JSON and unit-tested. The module
text may not be hardcoded into C#.

### Strahd Controller

Strahd must be a generic `ActiveAntagonist` record in the adventure engine, parameterized by data.
The Strahd module configuration supplies location, abilities, retreat behavior, servants, and goals.

The controller must maintain:

- Known or unknown party location.
- Daily/phase location reports.
- `Dawn`, `Noon`, `Dusk`, and `Midnight` check windows.
- A location used for the fortune-determined encounter.
- Calls for zombies or worg wolves.
- Timed attacks outside the castle.
- Temporary retreat into gaseous, bat, or wolf form.
- The 8-hour/true-destruction tomb state.
- One-use special attack scheduling.

Strahd is not allowed to act at a fixed 50% fallback. The module rules specify 60% intelligence
checks at report times. The controller must use an injectable random source and log the roll.

The generic engine should expose hooks such as:

- `ReportPartyLocation(region, location)`
- `TryLearnPartyLocation(timePhase)`
- `TryAntagonistAction()`
- `OnDefeatedInCombat()`
- `TryRetreat()`

Strahd's module configuration determines the effects and conditions.

### Random Encounters

There must be separate tables for:

- Barovia daytime.
- Barovia nighttime.
- Castle random encounters.
- Castle special encounters.

The encounter check cadence is module data: every 3 turns outside/inside as indicated in the module.
The table roll probability and result range are data, not C# constants.

Castle random encounters can increase due to party accompaniment, as described in the module.
The generic encounter engine must support a party-size or flag modifier.

Angry villagers in the castle are a scripted condition: while they accompany the party, the chance
of random encounters is increased. The event engine must set and clear that state.

### Persistent World State

The saved state must preserve:

- Secret doors revealed.
- Portcullis and gate state.
- Doors and latches.
- Defeated monsters and encounter groups.
- Collected and consumed items.
- NPC relationships and movement.
- Ghost, spirit, and trap one-time events.
- Fortune cards and card-dependent treasures.
- Strahd's tomb/retreat state.
- Any NPCs following or opposing the party.

Static room JSON must not include mutable fields such as `Visited`, `Opened`, or `Defeated`.

### Castle Regions

The castle implementation should be split into module regions that match the source:

- Courtyard and outer gate.
- K7-K18 main/entry/chapel/tower access.
- K19-K34 audience, staff, and upper halls.
- K35-K53 count's dining and bedchamber areas.
- K54-K60 rooftop and tower areas.
- K61-K72 larders and servant/guard areas.
- K73-K83 dungeon, torture, and teleport/slide areas.
- K84-K88 catacombs.

This does not require implementing all 89 keyed areas in the first milestone. It gives later work a
stable location and region taxonomy.

The castle is built as six area folders under `areas/`: courtyard (6 rooms), main floor (12), upper
halls and towers (39), larders and guards (19), dungeon (12), and catacombs (8). Each region's room
graph, fights, events, and saved progress are covered by `AdventureCastleTests`. Some keys are
grouped differently from the list above, and not every keyed area or secondary stair is modelled.
Simplifications: no drawn map, no damage traps (trap doors and the elevator only move the party),
and some monsters use the nearest stat block in the game data.

## Integration Design

### Movement

Create `IAdventureRegion` implementations or one region provider supporting:

- `GridRegion`: map coordinate plus `WallGrid`.
- `NodeRegion`: location-to-location links.
- `OutdoorRegion`: named connected areas.

Do not extend `MazeForm` with a K-room switch statement. `MazeForm` or a new region-aware form
should ask `AdventureManager` what location the party entered.

`AdventureManager.OnLocationChanged(oldLocation, newLocation)` runs:

1. Update `AdventureState`.
2. Dispatch `OnExit` for the old location.
3. Dispatch `OnEnter` for the new location.
4. Run encounter processing if the region specifies it.
5. Publish UI state.

### Combat

For a scripted or random encounter:

1. Adventure event selects monster IDs and count expressions.
2. Combat receives existing party and character data.
3. `CombatCoordinator` runs existing combat.
4. `CombatOutcome` is returned.
5. The event engine dispatches `OnCombatEnd`.
6. World state records defeat, escape, or retreat.

Combat must not receive adventure JSON objects. It receives existing monster names/groups and
existing character objects. An encounter may pass flags and dungeon metadata back to the adventure
manager.

### UI

The first UI should use existing RetroDungeon forms and dialog patterns. A Ravenloft-specific form
is optional and should only be an event consumer. The generic UI-facing contract should include:

- `DisplayNarrative(textId)`
- `PromptChoice(promptId, choices)`
- `PromptYesNo(promptId)`
- `StartCombat(encounterId)`
- `UpdateLocation(locationId)`
- `UpdateAdventureState(state)`

No JSON event handler may reference `MazeForm` or WinForms controls.

### Save and Load

Add:

- `AdventureRepository.LoadDefinition(adventureId)`
- `AdventureRepository.LoadState(adventureId)`
- `AdventureRepository.SaveState(adventureId, state)`

Use schema versioning. Unknown fields should be ignored or explicitly reported; missing required
fields should fail validation with a useful file/ID error.

The party save and adventure state save must remain independent. A character can save successfully
even if adventure state validation fails, and vice versa only as a deliberate atomic save operation.

For a robust implementation, create a versioned `AdventureSaveEnvelope` containing:

- Adventure ID.
- State schema version.
- Random seed.
- State.
- Optional snapshot of party location and time.

## Incremental Implementation Plan

### Phase 1: Adventure Loader

Add the core classes and JSON repository.

Deliverables:

- Load and validate `AdventureDefinition`.
- Load and validate `AdventureState`.
- Save and reload state.
- Unit tests for missing file, invalid schema, and round-trip state.

### Phase 2: Region and Location System

Add location lookup and region transitions.

Deliverables:

- Outdoor node region vertical slice.
- Castle grid or node region vertical slice.
- On-enter and on-exit dispatch.
- Visited-location state.

### Phase 3: Map Integration

Integrate a small Barovia/castle map with the existing viewer and movement code.

Deliverables:

- One Barovia map or node graph.
- One castle courtyard map.
- Several connected castle locations.
- Door and secret-door state.

Do not implement all of Castle Ravenloft in this phase.

### Phase 4: Event Engine

Implement conditions and actions for the vertical slice.

Deliverables:

- Data-driven enter text.
- Boolean flag set/clear.
- Item grant/remove.
- Locked-door action.
- One scripted encounter.
- Save/reload completed events.

### Phase 5: Encounter Tables and Combat Integration

Add data-driven tables and connect results to `CombatCoordinator`.

Deliverables:

- Barovia day table.
- Barovia night table.
- Castle random table.
- Castle special table.
- Multi-group combat support.
- Post-combat state update.

### Phase 6: Fortune Reading

Implement the randomized setup and persistent configuration.

Deliverables:

- Replayable card setup.
- Atomic save of selected cards.
- Suit modifier application.
- Fortune-dependent item and Strahd locations.
- Repeat-at-gypsy-camp behavior.

### Phase 7: Strahd and Timed Rules

Add the active antagonist controller.

Deliverables:

- Scheduled location reports.
- 60% location-knowledge check.
- Zombie and wolf summons.
- Retreat behavior.
- Tomb state and 8-hour rule.

### Phase 8: Castle Content

Populate the region in controlled milestones:

1. Courtyard and main floor.
2. Chapel and upper halls.
3. Towers and familiar areas.
4. Larder/guards.
5. Dungeon.
6. Catacombs.

Each milestone must include its map, locations, events, encounters, one-time state, and tests.

### Phase 9: Final Event and Ending

Defeating Strahd sends him to his coffin for eight hours. Interacting there while he is in the
coffin destroys him, sets the flag named in the victory condition, and completes the adventure.
Optionally, Ireena can join at the inn as a noncombat follower; talking to her at Sergei's crypt
lets her wait there. If Strahd is then destroyed, a victory event records and describes their
reunification. Reaching the crypt alone, or choosing not to speak to her there, leaves the ordinary
ending unchanged.

## Vertical Slice

The first playable slice should be:

1. Load `I6_RAVENLOFT`.
2. Start at `START_INN`.
3. Navigate through at least one Barovia area and one castle courtyard location.
4. Enter a location that displays one narrative event.
5. Start one existing monster encounter.
6. Collect or grant one adventure item.
7. Set and persist one event flag.
8. Save and reload.
9. Verify the event does not repeat unless repeatable.

No full castle, complete module map, or copyright-sensitive text is required for this slice.

## Testing

Add tests in `Adnd.Tests` for adventure behavior.

Required test categories:

- Definition loading and validation.
- State save/load and schema migration.
- Enter/exit event dispatch.
- Condition evaluation.
- Action execution.
- Random seed reproducibility.
- Fortune setup produces no duplicate five-card result.
- Fortune setup persists after save/load.
- Barovia day/night encounter table probabilities are reproducible.
- Castle table and special table dispatch.
- Strahd report check uses injected 60% probability.
- Strahd tomb state blocks normal placement until the data-defined condition is met.
- One-time events do not repeat.
- Door and secret-door state round-trip.
- Encounter victory sets post-combat state.
- Combat escape/defeat does not incorrectly mark victory.
- Castle location movement dispatches no K-room logic in `MazeForm`.

Use `Random`/`IDice` injection for every probability test. Do not test random outcomes by sleeping or
running repeated nondeterministic checks.

## Acceptance Criteria

The system is complete for a playable Ravenloft implementation when:

1. RetroDungeon loads the adventure through generic JSON repositories.
2. No class in `Adnd.Core` or `Adnd.Data` contains Ravenloft-specific behavior.
3. Static and runtime state are separate.
4. The party can travel through Barovia and the keyed castle.
5. Entering locations dispatches generic events.
6. Random and scripted encounters use existing combat.
7. Fortune configuration is rerunnable and persists.
8. Strahd schedules and retreat behavior follow data configuration.
9. Doors, items, encounters, NPC state, and fortune state survive save/load.
10. Strahd destruction ends the adventure with a valid completion state.
11. Tests cover state, events, cards, encounters, and the Strahd controller.
12. Public distribution excludes copyrighted maps, text, and artwork unless licensed.

## Implementation Order

Start with a vertical slice and generic JSON, not the Strahd controller or complete castle.

Recommended first code changes:

1. `Adnd.Core/Adventures/` - definition/state/event interfaces and models.
2. `Adnd.Data/Adventures/` - JSON repository and schema validation.
3. `Adnd.Game/Adventures/` - `AdventureManager` and WinForms bridge.
4. `Adnd.Game/Adventures/AdventureLocationForm.cs` - minimal narrative/location UI.
5. `Adnd.Tests/AdventureSystemTests.cs` - loader, state, and event tests.

Only after this foundation passes tests should Ravenloft-specific JSON and map content be added.
