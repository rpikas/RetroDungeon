
# Copilot Instructions

## Project Guidelines
- Use the return-style arrow symbol (↵) instead of '<-' in UI labels where applicable.
- "wiz" means Wizardry. "in wiz" means the monsters, items or rules setting is Wizardry (context decides which).
- Every new or changed Wizardry rule must be documented in docs\Wizardry-Handbook.md and covered by a unit test in Adnd.Tests\WizardryRulesTests.cs in the same change.
- Animations (spell, combat, trap, creature and scenery effects) exist only in AD&D Eldoria (Adnd.Game\Eldoria), never in Wizardry.
## Game Mechanics
- At encounter start (before round 1 only), party and monsters roll surprise; if only one side is surprised, it cannot act in round 1. Surprise must be shown in AD&D rule/dice info and encounter dialog.
- When adjusting Blade Barrier in this project, use Cleric level 6 (not level 8).
- Finger of Death should be a Druid spell at level 7 (not a Magic-User spell).
- Slay Living is a level 5 Cleric spell: save vs spell or die; undead are unaffected; a "Death Resistance" ability percentage gives that chance to survive (also applies to Finger of Death).
- Monster spellcasting: a monster with "Level N Mage/Priest/Druid/Illusionist spells" always uses them (100%) for every class and level. Only age-related dragon magic has a configured chance (previously a 50% default applied to several levels).
- Wizardry monster abilities: Run (flees at ≤25% HP, 50%/turn), Help (25%/turn once per combat, calls 1d4 of its own kind; reinforcements can't call more), LvlDrain (drains N levels on hit), Decapitate (5% per hit, save vs Death or die), Stoning (petrify on hit, save vs Petrification), Breath Attack (X) (33%/turn, half current HP to the party, save for half), Fire/Cold Resistance (halves spell damage of that element). Slept is informational (Sleep already works on all non-undead).
- Cure Serious Wounds should exist as a level 4 Druid spell and work exactly like the Cleric version (same healing behavior).
- Improved Phantasmal Force should be configured as a level 2 Illusionist spell (not level 3).
- In combat event text, when a monster has the Paralyzed status, use 'is paralyzed' wording instead of 'is held'.
- InLair chance must be rolled once per encounter group, not once per individual monster.
- Monk open-hand attacks per melee round should be 1.25 at levels 4 and 5 (instead of 1.5); all other monk attack progression values remain unchanged.
- For attack cadence, when the number of attacks is 1.25, the character should get 2 attacks every 4th round.
- Monks of level 5 and above are immune to disease, slow, and haste effects.
- Monks at level 11 and above are immune to poison.
- Slowed monsters should only be able to attack every second round, not every round.

## Artwork Filenames
- When resolving monster artwork filenames, also try variants with commas removed from monster names (e.g., 'Ape, Carnevourus' -> 'ApeCarnevourus').
- AD&D monsters missing an encounter picture: prefer extracting the illustration from Adnd.Game\Assets\Rules\AD&D Monster Manual.pdf; otherwise create a PNG in the same style. Save as Adnd.Game\Assets\Monsters\MM1\<NameWithoutCommasOrSpaces>MM.png (e.g. PorcupineGiantMM.png).
## General Rules
- When asked to make a monster's 3D model more like its 2D picture, first list the visible differences between the current model and the reference, as for the Copper Dragon, Rust Monster and Goblin.
- For Eldoria 3D model and animation updates, aim for greater photorealism. Make 10 refinement passes, inspecting renders from multiple angles and comparing silhouettes to available references before settling for a result.
- Append every new instruction the user gives to "ai instructions" in the repo root, verbatim, separated by a blank line and hard-wrapped at 100 characters per line.
- When an implementation change affects the Wizardry comparison Excel (Adnd.Game\Assets\Rules\Wixardry rules\Wizardry-vs-RetroDungeon.xlsx), update the Excel in the same change.
- Every character appearance detail (face, hair, beard, tattoo, piercing, demeanor, body) must also be reflected in Eldoria (Adnd.Game\Eldoria\web\figure.js and the party data sent from EldoriaForm.SendParty).
- When a 3D model used in docs\Adnd-Monster-Manual-Eldorian.docx is updated, also update that doc (regenerate the Eldoria 3D picture for the affected monster).
- When a Wizardry rule changes, also update the player handbook docs\Wizardry-Player-Handbook.docx: edit docs\build-wizardry-player-handbook.py (and the Markdown handbooks it reads) and rerun it (python docs\build-wizardry-player-handbook.py).
- When a Wizardry monster or monster rule changes (Adnd.Data\Monsters\Wizardry.json, monster abilities, art), also rebuild the monster manual docs\Wizardry-Monster-Manual.docx with python docs\build-wizardry-monster-manual.py.
- Aliases: when the user types "alias <Alias name> <What it should do>" (e.g. "alias run <stop and then run>"), remember that alias; afterwards typing just the alias name must perform the defined action (e.g. "run" = stop the program, then run it). Persist aliases in this section.
- Typing "alias" with no arguments must list all defined aliases (name and action).
- Defined aliases (auto-loaded in every session): script aliases `run`, `cc`, `sync` live in aliases.json (run via .\alias.ps1 <name>); AI-handled alias `commit` is described below. When the user types an alias name, run it (or follow its description) instead of asking.
- Aliases are executed by the local script alias.ps1 (definitions in aliases.json, repo root) so no AI tokens are needed: when the user defines or changes an alias, update aliases.json (or run .\alias.ps1 alias <name> <command>) with a real PowerShell command, and run aliases via .\alias.ps1 <name>; `.\alias.ps1` lists them.
- AI-handled alias `commit` (needs a written message, so not in aliases.json): review the changes, stage all, commit with a clear descriptive message (with the Copilot co-author trailer), then run `.\alias.ps1 sync`. `cc` is the token-free version with an auto-generated message.
