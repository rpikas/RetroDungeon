"""Builds docs\\EQ-Item-Catalog.docx from Adnd.Data\\Items\\EQ-Items-*.json and the drops in Adnd.Data\\Monsters\\EQ*.json.
Item pictures are the icons of the item pages on eqlwiki.com (downloaded once into %TEMP%\\eqitems).
Reuses the layout helpers of build-wizardry-player-handbook.py (everything before the cover page).
The AD&D statistics use the default conversion factors (the same math as Adnd.Core\\Items\\EqItemConversion.cs)."""
import glob, json, math, os, re, tempfile, urllib.request
from PIL import Image

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
src = open(REPO + r"\docs\build-wizardry-player-handbook.py", encoding="utf-8").read()
src = src.split("# ------------------------------------------------------------------ cover")[0]
exec(compile(src, "player-helpers", "exec"))
OUT = REPO + r"\docs\EQ-Item-Catalog.docx"

DMG_F, WT_F, AC_F = 7.0, 8.0, 6.0
CACHE = os.path.join(tempfile.gettempdir(), "eqitems")
os.makedirs(CACHE, exist_ok=True)
TMP = tempfile.mkdtemp()
CLASS_NAMES = {"WAR": "Warrior", "PAL": "Paladin", "RNG": "Ranger", "CLR": "Cleric", "DRU": "Druid", "MNK": "Monk", "BRD": "Bard", "ROG": "Rogue",
               "SHM": "Shaman", "BST": "Beastlord", "NEC": "Necromancer", "WIZ": "Wizard", "MAG": "Magician", "ENC": "Enchanter", "SHD": "Shadow Knight", "BER": "Berserker"}
SLOT_NAMES = {"PRIMARY": "main hand", "SECONDARY": "off hand", "RANGE": "ranged", "HEAD": "head", "FACE": "face", "CHEST": "body", "HANDS": "hands",
              "LEGS": "legs", "ARMS": "arms", "WAIST": "belt", "NECK": "neck", "SHOULDERS": "shoulders", "WRIST": "wrist", "FEET": "feet", "BACK": "back"}


def rnd(x):
    return int(math.floor(x + 0.5))


def icon(item):
    """Wiki icon of the item, or the generated placeholder icon when the wiki has none."""
    p = wiki_icon(item)
    if p:
        return p
    gen = os.path.join(REPO, "Adnd.Game", "Assets", "Items", "Generated", re.sub(r"\W", "", item["Name"]) + ".png")
    if not os.path.exists(gen):
        return None
    out = os.path.join(TMP, "gen_" + os.path.basename(gen))
    Image.open(gen).convert("RGBA").resize((120, 120), Image.LANCZOS).save(out)
    return out


def wiki_icon(item):
    """Path of the item's wiki icon, or None."""
    key = re.sub(r"\W", "", item["Name"])
    path = os.path.join(CACHE, key + ".png")
    if not os.path.exists(path):
        try:
            req = lambda u: urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            html = urllib.request.urlopen(req(item["Url"]), timeout=30).read().decode("utf-8", "ignore")
            m = re.search(r'/images/[0-9a-f]/[0-9a-f]{2}/Item_\d+\.png', html)
            if not m:
                return None
            data = urllib.request.urlopen(req("https://eqlwiki.com" + m.group(0)), timeout=30).read()
            open(path, "wb").write(data)
        except Exception as ex:
            print("no icon for", item["Name"], ex)
            return None
    out = os.path.join(TMP, key + ".png")
    im = Image.open(path).convert("RGBA")
    im = im.resize((im.width * 3, im.height * 3), Image.NEAREST)
    im.save(out)
    return out


ITEMS = []
for f in sorted(glob.glob(REPO + r"\Adnd.Data\Items\EQ-Items-*.json")):
    ITEMS += json.load(open(f, encoding="utf-8-sig"))["Items"]
ITEMS.sort(key=lambda i: i["Name"].lower())
MONSTERS = []
for f in sorted(glob.glob(REPO + r"\Adnd.Data\Monsters\EQ*.json")):
    MONSTERS += json.load(open(f, encoding="utf-8-sig"))["Monsters"]


def kind(i):
    if i.get("Dmg", 0) > 0 and i.get("Delay", 0) > 0 and i.get("Skill"):
        return "Weapons"
    if i.get("AC", 0) > 0 or i.get("Slot"):
        return "Armor"
    return "Trophies and trade goods"


def drops(name):
    """(monster, text) for every monster that can drop the item."""
    found = []
    for m in MONSTERS:
        parts = []
        for d in m.get("Drops", []):
            if d["Item"] == name:
                parts.append(f"{d['Chance']:g}% per kill")
        for t in m.get("DropTables", []):
            for d in t["Items"]:
                if d["Item"] == name:
                    p = t["Chance"] * d["Chance"] / 10000.0
                    per_kill = 1 - (1 - p) ** max(1, t.get("Rolls", 1))
                    parts.append(f"{per_kill * 100:.1f}% per kill (loot table {t['Name']})")
        if parts:
            found.append((m["Name"], "; ".join(parts), m.get("Zones", [])))
    return found


def classes(i):
    c = i.get("Classes", ["ALL"])
    return "All classes" if "ALL" in c else ", ".join(CLASS_NAMES.get(x, x) for x in c)


def add_item(i):
    h3(i["Name"])
    pic = icon(i)
    t = doc.add_table(rows=1, cols=2)
    t.autofit = False
    left, right = t.cell(0, 0), t.cell(0, 1)
    left.width, right.width = Cm(3.2), Cm(13.2)
    shade(left, "F3EEF8")
    lp = left.paragraphs[0]
    lp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if pic:
        lp.add_run().add_picture(pic, width=Cm(2.0))
    else:
        r = lp.add_run("(no picture)"); r.italic = True; r.font.color.rgb = GREY
    k = kind(i)
    slots = " / ".join(SLOT_NAMES.get(s, s.lower()) for s in i.get("Slot", "").split())
    rows = [("Kind", {"Weapons": "Weapon", "Armor": "Armor"}.get(k, "Trophy / trade good"))]
    if slots:
        rows.append(("Worn / held", slots))
    if k == "Weapons":
        dice = max(1, rnd(i["Dmg"] / i["Delay"] * DMG_F))
        rows.append(("AD&D damage", f"{dice}d8 (large {dice}d12), speed factor {max(1, rnd(i['Delay'] / DMG_F))}, {i['Skill']}"))
    elif i.get("AC", 0) > 0:
        rows.append(("AD&D armor bonus", f"+{rnd(i['AC'] / AC_F)} AC" if rnd(i["AC"] / AC_F) else "no bonus (too small)"))
    rows.append(("AD&D weight", f"{max(1, rnd(i['Wt'] * WT_F)) if i.get('Wt') else 0} (tenths of a pound)"))
    rows.append(("Value", f"{i['ValueCopper'] / 100:g} gp ({i['ValueCopper']} cp)" if i.get("ValueCopper") else "no known value"))
    rows.append(("Classes", classes(i)))
    orig = [f"WT {i.get('Wt', 0):g}", f"size {i.get('Size', 'MEDIUM').lower()}"]
    if k == "Weapons":
        orig = [f"DMG {i['Dmg']}", f"delay {i['Delay']}"] + orig
    if i.get("AC"):
        orig = [f"AC {i['AC']}"] + orig
    rows.append(("Original EQ stats", ", ".join(orig)))
    d = drops(i["Name"])
    rows.append(("Dropped by", "; ".join(f"{n} ({txt})" for n, txt, _ in d) if d else "no known drop yet"))
    first = True
    for kk, v in rows:
        p = right.paragraphs[0] if first else right.add_paragraph()
        first = False
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(kk + ": "); r.bold = True; r.font.size = Pt(10); r.font.color.rgb = DARK
        r = p.add_run(v); r.font.size = Pt(10)
    tr = t.rows[0]._tr.get_or_add_trPr()
    cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true"); tr.append(cs)
    if i.get("Description"):
        para(i["Description"], size=10, color=GREY)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


# ------------------------------------------------------------------ cover
banner = doc.add_table(rows=1, cols=1)
bc = banner.cell(0, 0)
shade(bc, HEAD_FILL)
bc.width = Cm(16.6)
for _ in range(5):
    bc.add_paragraph()
for text, size, color, name, italic in (
    ("RETRODUNGEON ELDORIA", 14, RGBColor(0xE6, 0xC2, 0x5C), None, False),
    ("EverQuest", 44, RGBColor(255, 255, 255), "Georgia", False),
    ("Item Catalog", 26, RGBColor(0xE6, 0xC2, 0x5C), "Georgia", False),
    ("Weapons, armor and trophies of Blackburrow and beyond, converted to AD&D", 12, RGBColor(0xDD, 0xD0, 0xEE), None, True),
):
    p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text); r.font.size = Pt(size); r.font.color.rgb = color; r.bold = not italic; r.italic = italic
    if name: r.font.name = name
for _ in range(6):
    bc.add_paragraph()
doc.add_paragraph()
para("EQ items only exist in AD&D Eldoria. This catalog lists all %d items, what they do in AD&D and which monsters drop them." % len(ITEMS),
     size=11, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER)

doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
p = doc.add_paragraph()
r = p.add_run("Contents"); r.bold = True; r.font.size = Pt(24); r.font.name = "Georgia"; r.font.color.rgb = DARK
p = doc.add_paragraph()
field(p, 'TOC \\o "1-2" \\h \\z \\u')

# ------------------------------------------------------------------ 1
h1("1  How EQ items work")
bullets([
    "EQ items live in separate files (Adnd.Data\\Items\\EQ-Items-*.json) with the original EverQuest numbers, taken from eqlwiki.com. These files are never changed by the conversion.",
    "They exist only in **Eldoria** and can be switched off with the *EqItemsEnabled* setting (EQ monsters have their own setting). They never appear in Wizardry.",
    "EQ items are found only in EQ zones: they drop from EQ monsters or, later, are sold by EQ vendors (not defined yet).",
    "After a kill every loot table is rolled at random: each roll hits with the table's chance and then picks one item by its weight. Coins drop separately.",
])
h2("Converting EQ to AD&D")
table([
    ["Statistic", "Formula", "Default"],
    ["Weapon damage", "DMG / delay x Damage factor = number of d8 (d12 against large)", "7"],
    ["Speed factor", "Delay / Damage factor", "7"],
    ["Weight", "EQ WT x Weight factor, in tenths of a pound", "8"],
    ["Armor bonus", "EQ AC / AC factor", "6"],
    ["Value", "100 EQ copper = 1 gp", "-"],
], widths=[3.2, 10.2, 3])
para("Change the factors in Settings (EQ conversion). The statistics below use the default factors.", size=10)

h1("2  Overview")
for cat in ("Weapons", "Armor", "Trophies and trade goods"):
    h2(cat)
    rows = [["Item", "Slot", "AD&D", "Dropped by"]]
    for i in (x for x in ITEMS if kind(x) == cat):
        if cat == "Weapons":
            stat = f"{max(1, rnd(i['Dmg'] / i['Delay'] * DMG_F))}d8"
        elif i.get("AC"):
            stat = f"+{rnd(i['AC'] / AC_F)} AC"
        else:
            stat = "-"
        d = drops(i["Name"])
        rows.append([i["Name"], " / ".join(SLOT_NAMES.get(s, s.lower()) for s in i.get("Slot", "").split()) or "-", stat,
                     ", ".join(sorted({n for n, _, _ in d})) or "-"])
    table(rows, widths=[5.0, 3.2, 2.2, 6.0], size=9)

h1("3  The items, A to Z")
for i in ITEMS:
    add_item(i)

doc.save(OUT)
print("saved", OUT, "items:", len(ITEMS), "pictures missing:", [i["Name"] for i in ITEMS if not icon(i)])
