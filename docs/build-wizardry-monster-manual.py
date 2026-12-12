"""Builds docs\\Wizardry-Monster-Manual.docx from Adnd.Data\\Monsters\\Wizardry.json.
Reuses the layout helpers of build-wizardry-player-handbook.py (everything before the cover page)."""
import json, os, re, tempfile
from PIL import Image

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
src = open(REPO + r"\docs\build-wizardry-player-handbook.py", encoding="utf-8").read()
src = src.split("# ------------------------------------------------------------------ cover")[0]
exec(compile(src, "player-helpers", "exec"))
OUT = REPO + r"\docs\Wizardry-Monster-Manual.docx"

MONSTERS = json.load(open(REPO + r"\Adnd.Data\Monsters\Wizardry.json", encoding="utf-8-sig"))["Monsters"]
ART = REPO + r"\Adnd.Game\Assets\Monsters"
FILES = {}
for root, _, fs in os.walk(ART):
    for f in fs:
        FILES.setdefault(f.lower(), []).append(os.path.join(root, f))
TMP = tempfile.mkdtemp()


def art_name(n):
    n = n.strip()
    if re.match(r"^(Lvl\s*\d+\s+|Master\s+)?Thief(\s*\(.*\))?$", n, re.I): return "Rogue"
    if re.match(r"^(Fire|Frost|Earth|Poison)\s+Giant$", n, re.I): return "Giant"
    if re.match(r"^((Lvl\s*\d+|High)\s+)?Priest(ess)?(\s*\(.*\))?$", n, re.I): return "Priest"
    return n


def find_picture(name):
    n = art_name(name)
    n = {"High Master": "The High Master"}.get(n, re.sub(r"^Lvl (\d+) Mage$", r"Level \1 Mage", n) if n == "Lvl 10 Mage" else n)
    base = re.sub(r"\s*\(.*\)", "", n).strip()
    cands = []
    for b in (n, base):
        for x in (b, b.replace(",", "").replace("?", "")):
            cands += [x, x.replace(" ", ""), x.lower().replace(" ", "_")]
    cands += [re.sub(r"[^A-Za-z0-9]", " ", base).strip(), re.sub(r"[^A-Za-z0-9]", " ", base).strip().replace(" ", "")]
    for c in cands:
        for suf in ("_wiz", ""):
            hit = FILES.get((c + suf + ".png").lower())
            if hit:
                return sorted(hit, key=lambda p: ("Wizardry" not in p, p))[0]
    return None


def scaled(path, key):
    im = Image.open(path).convert("RGBA")
    f = max(1, min(6, 300 // max(im.size)))
    im = im.resize((im.width * f, im.height * f), Image.NEAREST)
    out = os.path.join(TMP, key + ".png")
    im.save(out)
    return out


def hp_text(m):
    s = f"{m['HitDice']}d{m['HitDiceType']}"
    if m.get("ExtraHitPoints"):
        s += f" + {m['ExtraHitPoints']}"
    return s


def avg_hp(m):
    return round(m["HitDice"] * (m["HitDiceType"] + 1) / 2 + m.get("ExtraHitPoints", 0))


def where(m):
    lv = sorted(set(m["DungeonLevels"]))
    return "Dungeon level " + ", ".join(map(str, lv)) if lv else "Special encounter"


FREQ_TEXT = {"Common": "Common", "Uncommon": "Uncommon", "Rare": "Rare"}


def traits(m):
    """Returns (list of (title, text)) friendly descriptions for a monster."""
    out = []
    for a in m.get("SpecialAbilities", []):
        n = a["Name"]
        if n.startswith("Level ") and "Mage" in n:
            lv = re.search(r"Level (\d+)", n).group(1)
            out.append(("Mage spells", f"Casts mage spells (up to level {lv}), such as Halito and Katino at low levels and Mahalito, Lahalito, Madalto or Tiltowait at higher ones. It always uses them when it can."))
        elif n.startswith("Level ") and "Priest" in n:
            lv = re.search(r"Level (\d+)", n).group(1)
            out.append(("Priest spells", f"Casts priest spells (up to level {lv}), such as Badios, Montino, Badial, Badi, Lorto or Mabadi. It always uses them when it can."))
        elif n == "Death Resistance":
            pct = re.search(r"(\d+)%", a.get("Description", ""))
            if pct and int(pct.group(1)) > 0:
                out.append(("Death resistance", f"{pct.group(1)}% chance to survive Makanito. Badi and Lakanito are resisted according to the monster's level."))
        elif n == "Magic Resistance":
            out.append(("Magic resistance", "May shrug off spells completely (see the percentage above)."))
        elif n == "Fire Resistance":
            out.append(("Fire resistance", "Takes only half damage from fire spells such as Halito and Mahalito."))
        elif n == "Cold Resistance":
            out.append(("Cold resistance", "Takes only half damage from cold spells such as Dalto and Madalto."))
        elif n == "Run":
            out.append(("Cowardly", "May flee when your party is far stronger. A monster that runs away gives no experience."))
        elif n == "Help":
            out.append(("Calls for help", "When fewer than 5 are left it may call 1 to 4 more of its own kind."))
        elif n == "LvlDrain":
            out.append(("Level drain", "Each hit can drain experience levels from a character."))
        elif n == "Decapitate":
            out.append(("Decapitate", "5% chance on each hit to cut off a head. The victim dies unless it saves vs Death."))
        elif n == "Stoning":
            out.append(("Stoning", "A hit can turn a character to stone. Save vs Petrification. The Temple can cure stoning."))
        elif n == "Poison":
            out.append(("Poison", "A hit that fails its save poisons the victim, who then slowly loses hit points until cured."))
        elif n == "Paralyze":
            out.append(("Paralyze", "A hit can paralyze a character until cured by Dialko, Madi or the Temple."))
        elif n == "Autokill":
            out.append(("Instant kill", "A hit may kill a character outright."))
        elif n == "Backstab":
            out.append(("Backstab", "A sneaky thief-style attack that can strike for critical damage."))
        elif n == "Undead":
            out.append(("Undead", "Can be dispelled by priests (Dispell Undead). Immune to Sleep."))
        elif n == "Slept":
            out.append(("Slept", "Informational: Sleep spells already work on every non-undead monster."))
        elif n == "Dragon Fly Breath":
            out.append(("Fire breath", "Exhales fire at the whole party for 2 to 5 damage each (save for half)."))
        elif re.match(r"\d+ hp damage breath", n) or n.startswith("Breath Attack"):
            elem = re.search(r"\((\w+)\)", n)
            e = (elem.group(1).lower() + " ") if elem else (a.get("Description", "").split(" ")[0].lower() + " " if "Fire" in a.get("Description", "") else "")
            out.append(("Breath attack", f"Breathes {e}on the whole party 60% of its turns for half of its current hit points (save for half)."))
    for a in m.get("SpecialDefenses", []):
        if a["Name"].startswith("Regeneration"):
            n = re.search(r"(\d+)", a["Name"]).group(1)
            out.append(("Regeneration", f"Heals {n} hit point{'s' if n != '1' else ''} every round. Kill it fast."))
    for a in m.get("SpecialAttacks", []):
        if "Petrif" in a["Name"]:
            out.append(("Petrifying gaze", "Its gaze can turn characters to stone (save vs Petrification)."))
    return out


def add_monster(m):
    h3(m["Name"])
    pic = find_picture(m["Name"])
    t = doc.add_table(rows=1, cols=2)
    t.autofit = False
    left, right = t.cell(0, 0), t.cell(0, 1)
    left.width, right.width = Cm(5.2), Cm(11.2)
    shade(left, "F3EEF8")
    lp = left.paragraphs[0]
    lp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if pic:
        lp.add_run().add_picture(scaled(pic, re.sub(r"\W", "", m["Name"]) or "m"), width=Cm(4.4))
    else:
        r = lp.add_run("\n\n(no picture)"); r.italic = True; r.font.color.rgb = GREY
    rows = [
        ("Seen as", m["Unidentified"]),
        ("Kind", m["Type"] + (f" ({m['Size'].lower()})" if m.get("Size") else "")),
        ("Level", str(m["Level"])),
        ("Hit points", f"{hp_text(m)} (about {avg_hp(m)})"),
        ("Armor Class", str(m["ArmorClass"])),
        ("Appears in groups of", f"{m['NumberOfAppearancesMin']} to {m['NumberOfAppearancesMax']}" if m["NumberOfAppearancesMin"] != m["NumberOfAppearancesMax"] else str(m["NumberOfAppearancesMin"])),
        ("Found on", where(m) + (f" ({FREQ_TEXT.get(m['Frequency'], m['Frequency'])})" if m.get("Frequency") else "")),
        ("Experience", f"{m['BaseXPValue']:,} XP"),
    ]
    if m.get("MagicResistance"):
        rows.append(("Magic resistance", m["MagicResistance"]))
    atk = []
    for a in m["Attacks"]:
        atk.append(f"{a['Name']} {a['Damage']}" + (f" x{a['NumberOfAttacks']}" if a["NumberOfAttacks"] > 1 else ""))
    rows.append(("Attacks", ", ".join(atk) if atk else "None"))
    first = True
    for k, v in rows:
        p = right.paragraphs[0] if first else right.add_paragraph()
        first = False
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(k + ": "); r.bold = True; r.font.size = Pt(10); r.font.color.rgb = DARK
        r = p.add_run(v); r.font.size = Pt(10)
    tr = t.rows[0]._tr.get_or_add_trPr()
    cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true"); tr.append(cs)
    tr = traits(m)
    if tr:
        for title, text in tr:
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(1)
            runs(p, f"**{title}.** {text}", size=10)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


# ------------------------------------------------------------------ cover
banner = doc.add_table(rows=1, cols=1)
bc = banner.cell(0, 0)
shade(bc, HEAD_FILL)
bc.width = Cm(16.6)
for _ in range(5):
    bc.add_paragraph()
for text, size, color, name, italic in (
    ("RETRODUNGEON", 14, RGBColor(0xE6, 0xC2, 0x5C), None, False),
    ("Wizardry", 44, RGBColor(255, 255, 255), "Georgia", False),
    ("Monster Manual", 26, RGBColor(0xE6, 0xC2, 0x5C), "Georgia", False),
    ("Know your enemy: every creature of the Proving Grounds, what it does and how to survive it", 12, RGBColor(0xDD, 0xD0, 0xEE), None, True),
):
    p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text); r.font.size = Pt(size); r.font.color.rgb = color; r.bold = not italic; r.italic = italic
    if name: r.font.name = name
for _ in range(6):
    bc.add_paragraph()
doc.add_paragraph()
para("Use this manual when **Monsters = Wizardry** is chosen in Settings. It lists all %d kinds of monster, their statistics, "
     "special powers and the rules that govern how they fight." % len(MONSTERS), size=11, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER)

doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
p = doc.add_paragraph()
r = p.add_run("Contents"); r.bold = True; r.font.size = Pt(24); r.font.name = "Georgia"; r.font.color.rgb = DARK
p = doc.add_paragraph()
field(p, 'TOC \\o "1-2" \\h \\z \\u')

# ------------------------------------------------------------------ 1
h1("1  How to read a monster entry")
para("Every entry shows a picture and a block of statistics. This is what each line means.")
table([
    ["Line", "Meaning"],
    ["Seen as", "The vague name shown until you identify the monster, for example \"Man in Robes\"."],
    ["Kind", "The monster family. It matters for weapons such as the Dragon Slayer and for spells such as Dispell Undead."],
    ["Level", "The monster's level. It drives its chance to hit you ((level + your AC) x 5%) and its chance to recover from sleep, paralysis and fear."],
    ["Hit points", "Dice rolled when the monster appears, with the average in brackets. Hit points never change its experience reward."],
    ["Armor Class", "Lower is harder to hit. Negative values are possible."],
    ["Appears in groups of", "How many of them can show up in one group."],
    ["Found on", "The dungeon levels where it can be met, and how common it is there."],
    ["Experience", "Fixed experience for defeating it. Monsters that flee, panic or are dispelled give none."],
    ["Attacks", "Each attack and its damage dice. A monster uses each listed attack once per turn."],
], widths=[4, 12.4])

# ------------------------------------------------------------------ 2
h1("2  Meeting monsters")
h2("How often and how many")
bullets([
    "Each dungeon level has its own list of monsters. Deeper levels hold tougher monsters, and the monsters of the levels above still turn up now and then.",
    "A group never has more than **4 plus the dungeon level** monsters, never more than 9 and never fewer than 1.",
    "Common monsters are met far more often than uncommon or rare ones. Murphy's Ghost, for example, is a 1-in-1000 surprise on level 1.",
    "Each encounter can hold several groups, and groups are numbered from 1 (nearest) to 4 (farthest).",
])
h2("Surprise, friends and identification")
bullets([
    "Both sides roll for **surprise** before round 1. A surprised side cannot act in round 1.",
    "If your party has a Good member some encounters are **friendly**. You can fight or leave in peace. Chance by kind: fighters 11%, mages 6%, priests 16%, thieves 4%, small folk 31%, dragons 26%, others 1%.",
    "Monsters appear under their vague \"Seen as\" name. Each round every conscious character may identify one group (I.Q. + Piety + level percent), and the priest spell **Latumapic** reveals all of them.",
])
h2("How monsters fight")
bullets([
    "**Initiative:** each monster group rolls 2 to 9 and the lowest number goes first. Your party acts at the speed of its quickest member.",
    "**Targets:** a monster picks a random living party member. Melee only reaches the **front three**, but spells and breath can hit anyone.",
    "**Who attacks:** in group number G only the first (5 minus G) monsters attack freely. Others must roll to join in, so rear groups attack less.",
    "**Spells:** a group with mage spells casts 75% of its turns. If it does not, a group with priest spells casts 75% of its turns. Casters sometimes lose a spell level during a fight.",
    "**Breath:** a monster with a breath attack breathes 60% of its turns. The breath deals half of the monster's current hit points to every party member, and a save halves it.",
    "**Calling for help:** a group with the Help ability and fewer than 5 left calls reinforcements 75% of the time.",
    "**Strong weapons:** if a monster targets a character holding an item strong against it (Dragon Slayer, Were Slayer, Mage Masher, Mace of Poison, Garb of Lords), it acts only half of the time. A character with the safe-attack trait makes a monster's spell or breath fail.",
    "**Recovering:** a sleeping, paralyzed or frightened monster may wake each round: 20%, 7% or 10% per monster level, at most 50%.",
    "**Regeneration:** some monsters heal a few hit points every round.",
    "**Running:** only monsters with the Run ability flee, and only when your party is far stronger.",
])

# ------------------------------------------------------------------ 3
h1("3  Special powers explained")
h2("Special attacks")
table([
    ["Power", "What it does", "How to cope"],
    ["Poison", "A hit that beats the save poisons the victim, who slowly loses hit points. It never kills outright.", "Latumofis, or return to town."],
    ["Paralyze", "A hit can paralyze a character, and the paralysis never expires on its own.", "Dialko, Madi or the Temple."],
    ["Stoning", "A hit can turn a character to stone (save vs Petrification).", "The Temple cures stoning."],
    ["Decapitate", "5% per hit to kill unless the character saves vs Death.", "Keep high Luck and kill it first."],
    ["Level drain", "Each hit drains experience levels.", "Kill it fast, keep it away from valuable characters."],
    ["Instant kill", "A hit may kill outright.", "Parry, use the weapon traits and keep the front line sturdy."],
    ["Backstab", "Thief-style critical strike.", "Armor and Armor Class."],
    ["Breath", "Fire, cold or poison breath on the whole party (half of its current hit points, save for half).", "Resistances, and kill it before it is hurt less."],
    ["Spells", "Monsters cast mage or priest spells, including the deadly Tiltowait and Mabadi.", "Magic resistance, silence and fast kills."],
], widths=[3, 8, 5.4])
h2("Defenses and weaknesses")
table([
    ["Trait", "Effect"],
    ["Magic resistance", "A percentage chance that a spell does nothing."],
    ["Death resistance", "A percentage chance to survive Makanito. Badi and Lakanito are resisted by level: 10% per level for Badi, 6% per level for Lakanito. Many monsters have a small value, big monsters a large one."],
    ["Fire resistance", "Halves damage from fire spells."],
    ["Cold resistance", "Halves damage from cold spells."],
    ["Undead", "Immune to Sleep, and priests can dispel them with Dispell Undead. Turn Undead never destroys them."],
    ["Regeneration", "Heals a fixed amount per round (Greater Demon 1, Maelific 3, Murphy's Ghost 1, Ogre Lord 1, Raver Lord 2, Spirit 1, Troll 3, Vampire 1, Vampire Lord 4, W*E*R*D*N*A 5, Were Bear 1, Weretiger 1)."],
    ["Sleep", "Works on all non-undead. A sleeping monster stays asleep until it wakes by itself, even when hit."],
    ["Weapons", "Dragon Slayer, Were Slayer, Mage Masher, Mace of Poison and Garb of Lords make the matching monsters act less often."],
], widths=[4, 12.4])
h2("Habits")
bullets([
    "**Cowardly (Run):** may flee when your party outclasses it. Fleeing monsters give no experience.",
    "**Pack callers (Help):** call more of their own kind when few are left.",
    "**Casters:** always use their spells, but gradually run low.",
])

# ------------------------------------------------------------------ 4
h1("4  The monsters, A to Z")
para("Monsters are listed alphabetically. \"Found on\" shows the dungeon levels, taken from the monster list used by the game.")
for m in sorted(MONSTERS, key=lambda x: x["Name"].lower()):
    add_monster(m)

# ------------------------------------------------------------------ 5
h1("5  Quick reference tables")
h2("Monsters by dungeon level")
by = {}
for m in MONSTERS:
    for l in set(m["DungeonLevels"]) or {0}:
        by.setdefault(l, []).append(m["Name"])
rows = [["Level", "Monsters"]]
for l in sorted(by):
    rows.append([str(l) if l else "Special", ", ".join(sorted(by[l]))])
table(rows, widths=[2, 14.4], size=9.5)
h2("Regenerating monsters")
reg = [(m["Name"], re.search(r"(\d+)", d["Name"]).group(1)) for m in MONSTERS for d in m.get("SpecialDefenses", []) if d["Name"].startswith("Regeneration")]
table([["Monster", "HP per round"]] + [[a, b] for a, b in sorted(reg)], widths=[8, 8])

doc.save(OUT)
print("saved", OUT, "pictures missing:", [m["Name"] for m in MONSTERS if not find_picture(m["Name"])])
