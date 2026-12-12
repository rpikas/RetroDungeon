import re, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
OUT = REPO + r"\docs\Wizardry-Player-Handbook.docx"
MD = open(REPO + r"\docs\Wizardry-Handbook.md", encoding="utf-8-sig").read()
SPELLS = open(REPO + r"\docs\Wizardry-Spell-Handbook.md", encoding="utf-8-sig").read()

DARK = RGBColor(0x2B, 0x1B, 0x3D)      # deep purple
GOLD = RGBColor(0xB8, 0x86, 0x0B)
GREY = RGBColor(0x55, 0x55, 0x55)
HEAD_FILL = "2B1B3D"
ALT_FILL = "F3EEF8"
TIP_FILL = "FFF6DD"
WARN_FILL = "FBE9E7"

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(2.2)
sec.top_margin, sec.bottom_margin = Cm(2.2), Cm(2.0)

st = doc.styles["Normal"]
st.font.name = "Calibri"
st.font.size = Pt(11)
st.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
st.paragraph_format.space_after = Pt(6)
st.paragraph_format.line_spacing = 1.1

for name, size, color, before, after in (("Heading 1", 24, DARK, 0, 10), ("Heading 2", 16, GOLD, 16, 4), ("Heading 3", 13, DARK, 10, 2)):
    s = doc.styles[name]
    s.font.name = "Georgia"
    s.element.rPr.rFonts.set(qn("w:ascii"), "Georgia")
    s.element.rPr.rFonts.set(qn("w:hAnsi"), "Georgia")
    s.font.size = Pt(size)
    s.font.bold = True
    s.font.color.rgb = color
    s.paragraph_format.space_before = Pt(before)
    s.paragraph_format.space_after = Pt(after)
    s.paragraph_format.keep_with_next = True


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def cell_borders(cell, **kw):
    tcPr = cell._tc.get_or_add_tcPr()
    b = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        spec = kw.get(edge)
        el = OxmlElement(f"w:{edge}")
        if spec:
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), str(spec[0]))
            el.set(qn("w:color"), spec[1])
        else:
            el.set(qn("w:val"), "nil")
        b.append(el)
    tcPr.append(b)


def runs(p, text, size=None, color=None, bold_all=False):
    for i, part in enumerate(re.split(r"\*\*(.+?)\*\*", text)):
        if not part:
            continue
        r = p.add_run(part)
        r.bold = bold_all or (i % 2 == 1)
        if size:
            r.font.size = Pt(size)
        if color:
            r.font.color.rgb = color


def para(text, size=None, color=None, align=None, after=None, italic=False):
    p = doc.add_paragraph()
    runs(p, text, size, color)
    if italic:
        for r in p.runs:
            r.italic = True
    if align:
        p.alignment = align
    if after is not None:
        p.paragraph_format.space_after = Pt(after)
    return p


def bullets(items):
    for t in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(2)
        runs(p, t)
    doc.paragraphs[-1].paragraph_format.space_after = Pt(8)


def h1(text):
    p = doc.add_paragraph(style="Heading 1")
    p.paragraph_format.page_break_before = True
    p.add_run(text)
    # gold rule under chapter title
    pPr = p._p.get_or_add_pPr()
    bd = OxmlElement("w:pBdr")
    bt = OxmlElement("w:bottom")
    bt.set(qn("w:val"), "single"); bt.set(qn("w:sz"), "12"); bt.set(qn("w:space"), "4"); bt.set(qn("w:color"), "B8860B")
    bd.append(bt); pPr.append(bd)


def h2(text):
    doc.add_paragraph(text, style="Heading 2")


def h3(text):
    doc.add_paragraph(text, style="Heading 3")


def table(rows, widths=None, align_right_from=None, size=10):
    t = doc.add_table(rows=len(rows), cols=len(rows[0]))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            c = t.cell(ri, ci)
            c.text = ""
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.space_before = Pt(1)
            runs(p, str(val), size=size, color=RGBColor(255, 255, 255) if ri == 0 else None, bold_all=(ri == 0 or ci == 0))
            if align_right_from is not None and ci >= align_right_from:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if ri else WD_ALIGN_PARAGRAPH.RIGHT
            if widths:
                c.width = Cm(widths[ci])
            if ri == 0:
                shade(c, HEAD_FILL)
            elif ri % 2 == 0:
                shade(c, ALT_FILL)
            cell_borders(c, bottom=(4, "D9D2E3"))
    if True:
        # repeat header row
        trPr = t.rows[0]._tr.get_or_add_trPr()
        h = OxmlElement("w:tblHeader"); h.set(qn("w:val"), "true"); trPr.append(h)
    for row in t.rows:
        trPr = row._tr.get_or_add_trPr()
        cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true"); trPr.append(cs)
    if len(rows) <= 14:
        for row in t.rows[:-1]:
            for c in row.cells:
                for pp in c.paragraphs:
                    pp.paragraph_format.keep_with_next = True
    doc.add_paragraph().paragraph_format.space_after = Pt(4)
    return t


def callout(title, text, kind="tip"):
    fill, edge = (TIP_FILL, "B8860B") if kind == "tip" else (WARN_FILL, "B23A2E")
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    c = t.cell(0, 0)
    c.width = Cm(16.4)
    shade(c, fill)
    cell_borders(c, left=(36, edge))
    p = c.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(title)
    r.bold = True
    r.font.color.rgb = RGBColor.from_string(edge)
    p2 = c.add_paragraph()
    p2.paragraph_format.space_after = Pt(4)
    runs(p2, text, size=10.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def md_tables(src):
    out, cur = [], []
    for line in src.splitlines():
        if line.strip().startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
                continue
            cur.append(cells)
        elif cur:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out


def clean(s):
    return s.replace("`", "")


def field(paragraph, instr):
    r = paragraph.add_run()
    for kind, text in (("begin", None), (None, instr), ("separate", None), (None, "Right-click and choose Update field to build the table of contents."), ("end", None)):
        if kind:
            el = OxmlElement("w:fldChar"); el.set(qn("w:fldCharType"), kind); r._r.append(el)
        elif text == instr:
            el = OxmlElement("w:instrText"); el.set(qn("xml:space"), "preserve"); el.text = text; r._r.append(el)
        else:
            el = OxmlElement("w:t"); el.text = text; r._r.append(el)


# ------------------------------------------------------------------ cover
banner = doc.add_table(rows=1, cols=1)
bc = banner.cell(0, 0)
shade(bc, HEAD_FILL)
bc.width = Cm(16.6)
for _ in range(5):
    bc.add_paragraph()
p = bc.paragraphs[0]
p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("RETRODUNGEON"); r.font.size = Pt(14); r.font.color.rgb = RGBColor(0xE6, 0xC2, 0x5C); r.bold = True
p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Wizardry"); r.font.size = Pt(44); r.font.name = "Georgia"; r.font.color.rgb = RGBColor(255, 255, 255); r.bold = True
p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Player's Handbook"); r.font.size = Pt(26); r.font.name = "Georgia"; r.font.color.rgb = RGBColor(0xE6, 0xC2, 0x5C)
p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("Everything you need to know to build a party, survive the Proving Grounds and come home rich"); r.italic = True; r.font.size = Pt(12); r.font.color.rgb = RGBColor(0xDD, 0xD0, 0xEE)
for _ in range(6):
    bc.add_paragraph()

doc.add_paragraph()
para("Use this handbook when **Rules = Wizardry** is chosen in Settings. Characters, monsters, items and spells then follow the "
     "classic Wizardry rules described here. AD&D characters and rules are not affected.", size=11, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER)

# ------------------------------------------------------------------ contents
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
p = doc.add_paragraph()
r = p.add_run("Contents"); r.bold = True; r.font.size = Pt(24); r.font.name = "Georgia"; r.font.color.rgb = DARK
p = doc.add_paragraph()
field(p, 'TOC \\o "1-2" \\h \\z \\u')

# ------------------------------------------------------------------ 1
h1("1  Welcome, adventurer")
para("Wizardry is a harsh game. Your characters start weak, monsters are deadly and death can be permanent. "
     "In return you get a deep, strategic game where every spell, every item and every choice of class matters. "
     "This handbook explains the rules from a player's point of view: what to do, what to expect and how to stay alive.")
h2("Switching to Wizardry")
bullets([
    "Open **Settings** and set **Rules** to **Wizardry**. The default is AD&D.",
    "Every character belongs to one ruleset. Characters saved before this option existed are AD&D characters.",
    "When you change the rules, party members of the other ruleset leave your party. They stay in your roster and come back when you switch back.",
    "The Training Grounds and the Party menu only list characters of the active ruleset.",
    "In Wizardry the halfling race is called **Hobbit**.",
])
h2("The golden rules")
bullets([
    "**Rest at the Adventures Inn** to gain the levels you have earned. Experience from monsters is only counted when you rest.",
    "**Good and Evil do not mix.** A party cannot hold both. Neutral characters can join anyone.",
    "**Lower is better.** For Armor Class and for initiative, the smaller number wins.",
    "**Running is risky.** Escape is never certain, and on dungeon level 10 it is impossible.",
    "**Identify before you equip.** Unknown items can be cursed and then stick to you.",
])
callout("Tip", "A balanced starting party is two fighters in front, a priest, a mage, a thief and a bishop or another caster. Only the front three characters can be hit by melee, so keep your fragile spellcasters in the back.")

# ------------------------------------------------------------------ 2
h1("2  Your party")
h2("Party alignment")
para("Good and Evil characters cannot adventure together. Neutral characters can join any party. The Party menu refuses a conflicting character, and the tavern will not offer or automatically pick one.")
h2("Marching order")
para("The order of your party matters. In melee, monsters can only reach the **first three** characters. Rear characters are only in danger from spells and breath attacks, so place your strongest fighters in front and your mages and priests behind them.")
h2("Changing class")
para("Training Grounds option **U) Change class** lets a character start over in a new class. This is the only way to become a **Lord** or a **Ninja**.")
bullets([
    "Level returns to **1** and experience to **0**.",
    "You keep your hit points and the spells you already know.",
    "Your stats drop back to the racial base. No new bonus points are rolled.",
    "The classes offered are judged on your stats *before* they are reset, plus your alignment. If none qualify, the change is refused.",
    "Items the new class cannot use are unequipped.",
    "The character ages by 252 to 356 weeks (roughly five to seven years).",
])

# ------------------------------------------------------------------ 3
h1("3  Creating a character")
para("You choose, in this order: **race, alignment, bonus points, class and name**. While you spend bonus points, the list of classes you qualify for updates live.")
h2("Races and base stats")
tabs = md_tables(MD)
table([[clean(c) for c in row] for row in tabs[0]], widths=[3.4, 2.6, 2.6, 2.6, 2.6, 2.6], align_right_from=1)
h2("Bonus points")
bullets([
    "Most characters get **5 to 9** bonus points. Rarely you get 15 to 19 (about 1 in 21), and very rarely 25 to 29 (about 1 in 400).",
    "No stat can go above **18**, and none can go below the racial base.",
    "All points must be spent before you can finish, unless every stat is already at 18.",
    "Use **Enter** to move the pointer (it wraps from Luck back to Strength), **Up** to add a point, **Down** to remove one and **Esc** to finish.",
])
h2("Class requirements")
para("A dash means no minimum. **Lord and Ninja cannot be chosen at creation.** You reach them through the Training Grounds option Change class.")
table([[clean(c) for c in row] for row in tabs[1]], widths=[2.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 4.6], align_right_from=None)
h2("Where you start")
bullets([
    "**8 hit points**, whatever the class. Your class hit die starts to matter from level 2.",
    "**Gold:** 90 to 189 pieces.",
    "**Age:** 14 to 17 years.",
    "**Armor Class 10.** Damage is 2d2 (Ninja 2d4).",
])
h2("What the six stats do")
table([
    ["Stat", "Why it matters"],
    ["Strength", "Fighting ability. Required by Fighter, Lord, Ninja and Samurai."],
    ["I.Q.", "Mage spells. The chance to learn new mage spells is I.Q. out of 30 per level."],
    ["Piety", "Priest spells. The chance to learn new priest spells is Piety out of 30 per level."],
    ["Vitality", "Hit points. Each hit die is adjusted by Vitality (see chapter 4). Vitality below 3 kills."],
    ["Agility", "Initiative. High Agility acts earlier in combat. It does not change Armor Class."],
    ["Luck", "Saving throws, and the chance your items survive a party wipe."],
], widths=[3.0, 13.4])

# ------------------------------------------------------------------ 4
h1("4  Experience and levels")
h2("How leveling works")
para("Killing monsters only adds experience. You **gain the new level only when you rest at the Adventures Inn**. If you have enough experience for several levels, the inn gives you one at a time. "
     "Press **Enter** to gain another level, or **L** to leave the inn. Leaving keeps the rest of your experience for the next visit. The lines can also be clicked.")
para("There are no racial level limits in Wizardry, so a Fighter keeps advancing past level 7 up to level 13 and beyond.")
h2("Experience needed per level")
para("The table shows the experience needed to go from one level to the next. From level 13 every level needs the same amount.")
table([[clean(c) for c in row] for row in tabs[2]], widths=[2.4] + [2.0] * 7, align_right_from=1, size=9)
table([[clean(c) for c in row] for row in tabs[3]], widths=[2.2, 2.0, 2.0, 2.0, 2.0, 2.0, 4.2], align_right_from=1, size=9)
h2("Hit points")
para("Each time you gain a level, your **maximum hit points are rolled again** from scratch for the new level. If the new total is higher, it becomes your maximum. If not, you gain just **1 hit point**.")
table([
    ["Class", "Hit die"],
    ["Fighter, Lord", "d10"],
    ["Priest, Samurai", "d8"],
    ["Thief, Bishop, Ninja", "d6"],
    ["Mage", "d4"],
], widths=[6, 4])
bullets([
    "You roll **one die per level**. A Samurai rolls one extra.",
    "Vitality adjusts every die: 3 gives -2, 4-5 gives -1, 6-15 gives 0, 16 gives +1, 17 gives +2 and 18 gives +3.",
])
h2("Stats can change when you level")
para("For each level you gain, each of your six stats has a 75% chance to change. Young characters tend to gain and old characters tend to lose. "
     "A stat at 18 only has a 1 in 6 chance of dropping. The inn shows a message for every change, such as \"YOU GAINED STRENGTH\". If your **Vitality falls below 3, the character dies**.")
h2("New spells when you level")
para("For each level gained, every spell you do not know in a circle you can cast has a chance of **I.Q. out of 30** to be learned (Piety out of 30 for priest spells). The first spell of each circle is always learned.")
h2("The Adventures Inn")
table([
    ["Room", "Healing per week", "Cost per week"],
    ["Stables", "0 HP", "Free"],
    ["Barracks", "1 HP", "10 gp"],
    ["Double Occupancy", "3 HP", "50 gp"],
    ["Private Room", "7 HP", "200 gp"],
    ["Royal Suite", "10 HP", "500 gp"],
], widths=[6, 5, 5], align_right_from=1)
para("The Stables are free but heal nothing. Resting is also the only way to get your hit points back, because the Temple does not heal.")
callout("Remember", "Your age is shown in years and weeks, for example 18y 2w. Every rest, and every class change, makes your character older.", "tip")

# ------------------------------------------------------------------ 5
h1("5  Classes at a glance")
table([
    ["Class", "Hit die", "Spells", "Notes"],
    ["Fighter", "d10", "None", "Best attacker. Gains an extra attack every 4 levels."],
    ["Lord", "d10", "Priest, from level 4", "Good only. A fighter with priest magic and Dispell from level 9."],
    ["Samurai", "d8", "Mage, from level 4", "Good or Neutral. Fighter with mage magic. Rolls an extra hit die."],
    ["Priest", "d8", "Priest", "Healer. Can Dispell undead."],
    ["Thief", "d6", "None", "Neutral or Evil. Opens chests and finds traps."],
    ["Bishop", "d6", "Mage and Priest", "Casts both kinds, slowly. Identifies items."],
    ["Ninja", "d6", "None", "Evil only. Chance of an instant kill on every hit."],
    ["Mage", "d4", "Mage", "Fragile but powerful. Needs protection."],
], widths=[2.4, 1.8, 4.0, 8.2])
h2("Attacks per round")
bullets([
    "**Fighter:** one attack, plus one more every four levels. Level 1-3: 1, level 4-7: 2, level 8-11: 3, and so on up to 8 at level 28.",
    "**Samurai, Lord and Ninja:** one attack until level 7, then level divided by four (level 8-11: 2, level 12-15: 3, and so on).",
    "**Priest, Bishop, Mage and Thief:** always one attack.",
    "Many weapons swing several times (Sword +1 swings twice, Sword +2 three times, Blade Cusinart four times, Dagger of Speed seven times). The weapon's swings and your class attacks are **not added**: you get whichever is higher.",
])
h2("Ninja: instant kills")
para("After every successful melee hit, a Ninja has a chance of **2% per level (at most 50%)** to land a critical hit. A critical is an instant kill, not extra damage. "
     "Very high-level monsters (above roughly level 24) can never be critically hit. An **unarmed Ninja** also acts earlier in combat: subtract level divided by three from the initiative roll.")

# ------------------------------------------------------------------ 6
h1("6  Spells")
para("Wizardry has its own spell lists, separate from AD&D. There are **22 mage spells and 29 priest spells** in seven circles each. Appendix A lists every spell and what it does.")
h2("Who casts what")
bullets([
    "**Mage:** casts mage spells.",
    "**Priest:** casts priest spells.",
    "**Bishop:** casts as a Mage of **half** his level (at least 1) and as a Priest of **a third** of his level (no priest spells below level 3). A level 6 Bishop is a level 3 Mage and a level 2 Priest.",
    "**Samurai:** mage spells only, starting at level 4. The highest circle is level divided by four.",
    "**Lord:** priest spells only, on the same schedule as the Samurai.",
])
h2("Starting spells")
para("Mages and Bishops start knowing **Halito** and **Katino**. Priests start knowing **Dios** and **Badios**.")
h2("Spell rules you should know")
bullets([
    "**Saves:** a damage spell on a monster allows a save. A successful save halves the damage.",
    "**Sleeping and paralyzed monsters** take double damage from your spells.",
    "**Armor Class spells:** Matu lowers the whole party's AC by 2, Bamatu by 4 and Kalki by 1, for the rest of the battle. Repeated casts add up. Mogref and Sopic improve only the caster. Maporfic lasts until you leave the dungeon, and a PROTECT sign shows while it is active.",
    "**Montino (priest):** each target must save or be silenced for 2 to 5 rounds and cannot cast.",
    "**Latumofis** cures poison on one party member, in combat or in camp.",
    "**Badi** kills a monster unless it resists. Undead are unaffected, and a monster resists with a chance of 10% per level (Lakanito: 6% per level). The same kind of resist check applies to sleep, hold and silence, for the party as well as for monsters; higher-level targets resist more often.",
    "**Malor in battle:** casting Malor in combat ends the fight at once. The party lands at random coordinates on the floor, and it may even rise one or more floors (30% chance, then 10%, each repeating). Above floor 1 you end up back in town.",
    "**Fire and cold:** monsters with Fire Resistance take half damage from Halito, Mahalito, Lahalito and Litokan. Monsters with Cold Resistance take half from Dalto and Madalto.",
    "**Surprise:** in the first round of a surprise encounter, whoever is surprised cannot cast spells. This is true for monsters too.",
])
callout("Note", "Some spells (certain armor class buffs, light, detection, resurrection, teleport, divine intervention and some cures) can be learned but report \"not implemented\" when cast. Appendix A marks which spells work.", "tip")
h2("Dispelling undead")
para("A **Priest** dispells undead at his own level. A **Lord** can dispell only from level 9, and a **Bishop** from level 4, both as a Priest three levels lower. "
     "A successful dispell makes the undead vanish. A failure leaves it completely unaffected. Dispelled monsters give **no experience**.")

# ------------------------------------------------------------------ 7
h1("7  Items")
h2("Unidentified items")
bullets([
    "Items found in the Proving Grounds are **unidentified** and show a generic name (Sword, Staff, Armour, Shield, Helm, Potion) marked with a question mark. Their swings and other stats still apply.",
    "A **Bishop** can identify an item. The chance is the Bishop's level x 5% + 10%, up to 100%. A failure leaves the item unidentified and the Bishop may try again.",
    "**Danger:** each attempt first risks a cursed item being equipped by accident (35% minus 3% per level, and 0% from level 12). This only matters if the item is cursed, and the Bishop then wears it.",
    "The **shop** identifies any item for half its value (Appraise Items).",
])
h2("Curses")
bullets([
    "A cursed item cannot be taken off, or sold while worn, until the curse is lifted.",
    "The shop lifts the curse on an equipped item for **half the item's value** (Remove curse). The Remove Curse spell also works.",
    "Evil Sword +3, Evil S-Sword +3, Evil Chain +2, Evil Shield +3, Helm +2 (E), Evil Plate +3 and Neutral Plate +2 can be used by anyone, **but equipping one with the wrong alignment makes it cursed.**",
])
h2("Who can use what")
para("Every item lists the classes that may use it, for example Long Sword is for Fighter, Samurai, Lord and Ninja but not Thief. The letters are **f**ighter, **m**age, **p**riest, **t**hief, **b**ishop, **s**amurai, **l**ord and **n**inja.")
h2("Carrying and wielding")
bullets([
    "You can carry at most **8 items** per character. Weight does not matter.",
    "There are no two-handed weapons: every weapon, staves included, is held in the main hand and every shield is carried in the off hand, so you can always use both.",
    "There are no weapon proficiencies and no to-hit penalty for an unfamiliar weapon.",
])
h2("Items that can break")
para("After a successful use, these items may break and be lost: **Ring of Shielding** (Porfic) 5%, **Ring of Rigidity** (Manifo) 10%, **Rod of Flame** (Mahalito) 10% and **Ring of Suffocation** (Makanito) 5%.")
h2("Special items worth knowing")
table([
    ["Item", "What it does"],
    ["Dragon Slayer", "Strong against dragons. Dragons hesitate to attack its owner (see chapter 8)."],
    ["Were Slayer", "Strong against were-creatures."],
    ["Mage Masher", "Strong against mages."],
    ["Mace of Poison", "Strong against insects."],
    ["Garb of Lords", "Strong against were-creatures, undead and demons. Its wearer is also protected against enemy spells, breath and calls for help. Lords only."],
], widths=[4, 12.4])

# ------------------------------------------------------------------ 8
h1("8  Combat")
h2("A round of combat")
para("At the start of every round you give orders. Then everyone acts in order of **initiative**, the lowest number first. When the round ends, every conscious character gets a chance to identify an enemy group.")
h2("Surprise")
para("Before round 1 both sides roll for surprise. If only one side is surprised, it **cannot act in round 1**. The surprised side's spellcasters cannot cast either. The encounter window and the rule log show who was surprised.")
h2("Initiative: low is good")
bullets([
    "Each character rolls 0 to 9 and adds an Agility modifier, kept between 1 and 10.",
    "Agility 3: +3, 4-5: +2, 6-7: +1, 8-14: 0, 15: -1, 16: -2, 17: -3 and 18: -4. **A high Agility makes the number lower, so you act sooner.**",
    "Each monster group rolls 2 to 9.",
    "A character who is **parrying** does not act.",
    "Everyone acts **one at a time** in that order, party members and monster groups mixed together. A fast monster group can act between two slow characters. On a tie, the party goes first.",
    "Whoever is asleep, held or dead when their turn comes does not act, even if they were fine at the start of the round.",
])
h2("Parry")
para("Parrying lowers your Armor Class by 2 for that round. A monster's chance to hit is (monster level + your AC) x 5%, so parrying cuts the chance by 10 percentage points.")
h2("Running away")
para("Running is decided when orders are given. On success the whole party escapes. On failure **every character loses the round** and the monsters still act. The chance, out of 100, is:")
bullets([
    "**38 minus 3 for every dungeon level.**",
    "**Plus 20 minus 5 per member** if you have fewer than 4 members.",
    "**Plus 20** if your party is stronger than the enemy (compare total levels).",
    "**Always fails on dungeon level 10.**",
])
para("You are not told the chance in a message. It is only written in the rule log.")
callout("Warning", "Deep levels make escape nearly impossible. Do not rely on running when you go below the early floors.", "warn")
h2("Friendly groups")
para("If your party has at least one Good member, some encounters are **friendly**. You are told so and can **F)ight** or **L)eave** in peace. There is no surprise round. "
     "How often it happens depends on the monster: fighters 11%, mages 6%, priests 16%, thieves 4%, small folk 31%, dragons 26% and everything else 1%. "
     "If you fight a friendly group, each Good member has a 1 in 2000 chance to turn Evil.")
h2("How many monsters appear")
para("A single enemy group never has more than **4 plus the dungeon level** monsters, never more than **9**, and never fewer than 1.")
h2("Identifying monsters")
para("Monsters show an unidentified name (for example \"Man in Robes\") until you identify them. At the end of every round, each conscious character has a **(I.Q. + Piety + level) percent** chance to identify one hidden group. "
     "The priest spell **Latumapic** reveals every hidden group at once.")
h2("How monsters fight")
bullets([
    "**Who they hit:** a monster picks a random living party member, but melee only reaches the **front three**.",
    "**Who gets to attack:** monsters are in numbered groups from 1 (nearest) to 4. In each group only the first (5 minus the group number) monsters attack freely. The others have to roll to join the attack, and a monster that fails does nothing. Rear groups therefore attack less often.",
    "**Strong weapons:** if a monster picks a character carrying an item that is strong against it, such as a Dragon Slayer against a dragon, it acts only **half of the time**. The rule log shows the roll.",
    "**Spells:** a group with mage spells has a 75% chance each turn to cast one. If it does not cast a mage spell, a group with priest spells has a 75% chance to cast a priest spell. Casters sometimes run low and lose a spell level for the rest of the fight.",
    "**Breath:** a monster with a breath attack breathes **60%** of its turns. The breath deals half the monster's current hit points to the whole party, and a save halves it.",
    "**Recovering:** each round a sleeping, paralyzed or frightened monster may recover on its own: 20% (asleep), 7% (paralyzed) or 10% (afraid) per monster level, at most 50%. A sleeping character wakes with 10% per level, at most 50%.",
    "**Regeneration:** a few monsters (Troll, Vampire, Vampire Lord, Ogre Lord and others) heal a fixed number of hit points every round. See the Monster Manual.",
    "**Calling for help:** a group with the Help ability and fewer than 5 monsters left has a 75% chance each round to call 1 to 4 more of its own kind.",
    "**Running:** only monsters with the Run ability ever flee, and only once your party is much stronger than they are. Fled monsters give no experience.",
])
h2("Monster abilities")
table([
    ["Ability", "What it does"],
    ["Run", "May flee once the monsters are demoralized (65% per turn)."],
    ["Help", "Calls 1 to 4 more monsters of its own kind."],
    ["LvlDrain", "Each hit drains experience levels."],
    ["Decapitate", "5% chance per hit to kill. Save vs Death to survive."],
    ["Stoning", "Turns a hit character to stone. Save vs Petrification."],
    ["Breath Attack (X)", "Fire, cold, poison or stone breath on the whole party."],
    ["Fire / Cold Resistance", "Takes half damage from spells of that element."],
    ["Death Resistance (N%)", "N% chance to survive Makanito."],
    ["Paralyze", "Only hits that land can paralyze, and it lasts until cured by Dialko, Madi or the Temple."],
    ["Poison", "Never kills outright: a failed save only poisons the target, who then slowly loses HP."],
], widths=[5, 11.4])
h2("Saving throws and Luck")
para("**Luck modifies every saving throw** you make, and the d20 must reach a target number. Luck 3-4 makes the target 1 higher (worse), Luck 5-14 changes nothing, "
     "Luck 15-16 lowers it by 1, Luck 17 by 2 and Luck 18 by 3. The log shows each adjustment, for example \"Luck 17 gives +2 to the save, so the target changes from 12 to 10\".")
h2("Experience and loot")
bullets([
    "Every Wizardry monster is worth a fixed amount of experience that never changes with its hit points.",
    "A monster that runs away, panics or is dispelled gives **no experience**.",
    "Monsters put to sleep stay asleep until the sleep runs out, even when hit. The same is true for sleeping party members.",
    "Turn Undead never destroys an undead in Wizardry. It turns it instead.",
])

# ------------------------------------------------------------------ 9
h1("9  Town and temple")
h2("The Temple")
table([
    ["Service", "Cost"],
    ["Cure paralysis", "100 gp x level"],
    ["Cure stoned", "200 gp x level"],
    ["Raise dead", "250 gp x level"],
    ["Raise from ashes", "500 gp x level"],
], widths=[8, 8], align_right_from=None)
bullets([
    "The Temple **never heals hit points**. Rest at the Inn to get them back.",
    "Its list only shows members who need a cure or a raise. If nobody does, it says \"Nobody needs healing.\"",
    "There is **no Restoration** at the Wizardry Temple.",
    "**Poison** needs no visit: it is cured automatically when the party is back in town.",
])
h2("The shop")
bullets([
    "Appraise unknown items for half their value.",
    "Have curses removed from equipped items for half their value.",
    "Buy and sell normally.",
])
h2("Names and money")
bullets([
    "Names are typed in **capitals**, using letters, digits and punctuation from space to Z. Names are at most 15 characters. Other typed text is limited to 23.",
    "A character can carry at most **999,999,999,999 gold**.",
])

# ------------------------------------------------------------------ 10
h1("10  When things go wrong")
h2("A character dies")
para("A **Dead** character can be raised by the Temple, or by the spell Di. **Ashes** need Kadorto or the Temple. A character that is **Lost** is gone for good. "
     "Dead, Ashes and Lost characters can have no other status.")
h2("The party is wiped out")
para("If everyone dies, your bodies are left in the dungeon, and the penalty is heavy:")
bullets([
    "Every character's **gold is halved**.",
    "Each item that is not cursed has a chance to **break**: it breaks when a d21 roll minus 1 is higher than your Luck.",
    "Each body is **lost forever** when a d50 roll minus 1 is lower than the dungeon level. Otherwise the character is left OUT at the spot, where another party can rescue it.",
])
callout("Remember", "High Luck protects your items, and a shallow floor protects your bodies. Dying deep in the dungeon is the most dangerous place to die.", "warn")
h2("Paralysis and poison")
bullets([
    "**Paralysis** does not wear off, not even in town. It lasts until you cure it with Dialko or Madi, or at the Temple.",
    "**Poison** drains hit points over time. It is cured when you return to town, or with Latumofis.",
])
h2("The Amulet of Werdna")
para("If you carry the Amulet of Werdna back to town, **each character earns 50,000 experience and 50,000 gold**, and the whole party is inducted into the **Overlord's honor guard**. A chevron (>) is shown in front of each name. "
     "The amulet is handed over every time, so you can repeat this.")
h2("Murphy's Ghost")
para("Murphy's Ghost is very rare on dungeon level 1: a 1 in 1000 chance per random encounter. His fixed encounter at Murphy's shrine is unchanged.")

# ------------------------------------------------------------------ 11
h1("11  Quick reference")
h2("Combat numbers")
table([
    ["Topic", "Rule"],
    ["Initiative", "Lowest number acts first. 0-9 + Agility modifier, kept in 1-10."],
    ["Parry", "AC -2 for the round."],
    ["Run chance", "38 - 3 x level, +20 - 5 x size if under 4 members, +20 if stronger. Never on level 10."],
    ["Melee reach", "Front three only."],
    ["Monster breath", "60% per turn."],
    ["Monster help", "75% per round, fewer than 5 left."],
    ["Monster spells", "75% mage, then 75% priest."],
    ["Strong item", "Monster acts only 50% of the time."],
    ["Ninja critical", "2% per level, at most 50%."],
    ["Group size", "At most 4 + level, never above 9."],
], widths=[4, 12.4])
h2("Level-up numbers")
table([
    ["Topic", "Rule"],
    ["Hit points", "Roll again each level. Keep the higher total or gain 1."],
    ["Stats", "75% chance each to change per level gained."],
    ["New spells", "I.Q. (or Piety) out of 30 per level."],
    ["Identify chance (Bishop)", "Level x 5% + 10%."],
    ["Monster identification", "(I.Q. + Piety + level)% per round."],
], widths=[5, 11.4])
h2("Spell keys")
para("**Where:** C = combat only, E = outside combat only, B = both.  **Status:** ✔ works, ✘ listed but has no effect yet.", size=10.5)

# ------------------------------------------------------------------ appendix: spells
h1("Appendix A  Spell lists")
para("The spells below are the ones used when **Rules = Wizardry**.", after=4)
lines = SPELLS.splitlines()
i = 0
started = False
buf = []
while i < len(lines):
    ln = lines[i]
    if ln.startswith("## General rules"):
        started = True
    if not started:
        i += 1
        continue
    if ln.startswith("## "):
        h2(ln[3:].strip())
    elif ln.startswith("### "):
        h3(ln[4:].strip())
    elif ln.strip().startswith("|"):
        block = []
        while i < len(lines) and lines[i].strip().startswith("|"):
            block.append(lines[i]); i += 1
        rows = md_tables("\n".join(block))[0]
        rows = [[clean(c) for c in r] for r in rows]
        ncols = len(rows[0])
        if ncols == 4:
            w = [2.8, 1.4, 10.2, 2.0]
        elif ncols == 3:
            w = [3.2, 1.4, 11.8]
        else:
            w = [16.4 / ncols] * ncols
        table(rows, widths=w, size=9.5)
        continue
    elif ln.startswith("- "):
        items = []
        while i < len(lines) and lines[i].startswith("- "):
            items.append(clean(lines[i][2:])); i += 1
        bullets(items)
        continue
    elif ln.strip() == "---" or not ln.strip():
        pass
    else:
        para(clean(ln))
    i += 1

# ------------------------------------------------------------------ header/footer
for s in doc.sections:
    s.different_first_page_header_footer = True
    hp = s.header.paragraphs[0]
    hp.text = "RetroDungeon  |  Wizardry Player's Handbook"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for r in hp.runs:
        r.font.size = Pt(9); r.font.color.rgb = GREY
    fp = s.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run()
    for kind, txt in (("begin", None), (None, "PAGE"), ("end", None)):
        if kind:
            el = OxmlElement("w:fldChar"); el.set(qn("w:fldCharType"), kind); r._r.append(el)
        else:
            el = OxmlElement("w:instrText"); el.set(qn("xml:space"), "preserve"); el.text = txt; r._r.append(el)
    r.font.size = Pt(9); r.font.color.rgb = GREY

# update fields (TOC) when opened
settings = doc.settings.element
uf = OxmlElement("w:updateFields"); uf.set(qn("w:val"), "true"); settings.append(uf)

doc.core_properties.title = "Wizardry Player's Handbook"
doc.core_properties.author = "RetroDungeon"
doc.save(OUT)
print("saved", OUT)
