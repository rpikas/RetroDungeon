"""Builds docs\\EQ-Monster-Manual.docx from Adnd.Data\\Monsters\\EQ*.json.
With --3d it builds docs\\EQ-Monster-Manual-3D.docx instead, showing the Eldoria 3D model of each monster (rendered with render-eldoria-3d.py) in place of the 2D picture.
Reuses the layout helpers of build-wizardry-player-handbook.py (everything before the cover page).
The AD&D statistics use the default conversion factors (the same math as Adnd.Core\\Monsters\\EqConversion.cs)."""
import glob, json, math, os, re, subprocess, sys, tempfile
from PIL import Image

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
src = open(REPO + r"\docs\build-wizardry-player-handbook.py", encoding="utf-8").read()
src = src.split("# ------------------------------------------------------------------ cover")[0]
exec(compile(src, "player-helpers", "exec"))
MODE_3D = "--3d" in sys.argv
OUT = REPO + (r"\docs\EQ-Monster-Manual-3D.docx" if MODE_3D else r"\docs\EQ-Monster-Manual.docx")

LEVEL_F, AC_F, DMG_F = 0.3, 50.0, 0.3
ART = REPO + r"\Adnd.Game\Assets\Monsters"
if MODE_3D:
    ART = os.path.join(tempfile.gettempdir(), "eq3d")
    if not os.path.isdir(ART) or not os.listdir(ART):
        subprocess.run([sys.executable, REPO + r"\docs\render-eldoria-3d.py", ART, "--eq"], check=True)
FILES = {f.lower(): os.path.join(r, f) for r, _, fs in os.walk(ART) for f in fs}
TMP = tempfile.mkdtemp()


def rnd(x):
    return int(math.floor(x + 0.5))


def hit_dice(level):
    dice = max(0.0, level * LEVEL_F)
    whole = int(math.floor(dice))
    extra = rnd((dice - whole) * 4.5)
    return (1, max(0, extra - 4)) if whole == 0 else (whole, extra)


def damage(mn, mx):
    lo = max(1, rnd(mn * DMG_F))
    hi = max(lo, rnd(mx * DMG_F))
    sides, bonus = hi - lo + 1, lo - 1
    if sides == 1:
        return str(lo)
    return f"1d{sides}" if bonus == 0 else f"1d{sides}+{bonus}"


def find_picture(name):
    for x in (name, name.replace(",", "")):
        for c in (x, x.replace(" ", ""), x.lower().replace(" ", "_")):
            if (c + ".png").lower() in FILES:
                return FILES[(c + ".png").lower()]
    return None


def scaled(path, key):
    im = Image.open(path).convert("RGBA")
    if max(im.size) > 600:
        im.thumbnail((600, 600))
    out = os.path.join(TMP, key + ".png")
    im.save(out)
    return out


MONSTERS = []
for f in sorted(glob.glob(REPO + r"\Adnd.Data\Monsters\EQ*.json")):
    MONSTERS += json.load(open(f, encoding="utf-8-sig"))["Monsters"]
MONSTERS.sort(key=lambda m: m["Name"].lower())
ZONES = ["Blackburrow", "Qeynos Hills", "North Qeynos", "Western Karana", "Northern Karana", "Eastern Karana", "Southern Karana", "Highpass Hold Outskirts", "Gorge of King Xorbb", "Everfrost Peaks"]


def conv(m):
    lvl = (m["LevelMin"] + m["LevelMax"]) / 2.0
    hd, extra = hit_dice(lvl)
    ac = rnd(10 - m["ArmorClass"] / AC_F)
    a = m["Attacks"][0] if m.get("Attacks") else None
    return lvl, hd, extra, ac, (a["Name"] + " " + damage(a["DamageMin"], a["DamageMax"])) if a else "None"


def lvl_text(m):
    return str(m["LevelMin"]) if m["LevelMin"] == m["LevelMax"] else f"{m['LevelMin']}-{m['LevelMax']}"


def add_monster(m):
    lvl, hd, extra, ac, atk = conv(m)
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
    hp = f"{m['HitPointsMin']}" if m["HitPointsMin"] == m["HitPointsMax"] else f"{m['HitPointsMin']}-{m['HitPointsMax']}"
    na = (str(m["NumberOfAppearancesMin"]) if m["NumberOfAppearancesMin"] == m["NumberOfAppearancesMax"]
          else f"{m['NumberOfAppearancesMin']} to {m['NumberOfAppearancesMax']}")
    rows = [
        ("Kind", m.get("Type", "") + (f" ({m['Size'].lower()})" if m.get("Size") else "")),
        ("Found in", ", ".join(m.get("Zones", []))),
        ("Appears in groups of", na),
        ("AD&D hit dice", f"{hd}d8" + (f" + {extra}" if extra else "")),
        ("AD&D Armor Class", str(ac)),
        ("AD&D attack", atk),
        ("Experience", f"{20 + 10 * hd} XP + {2 * hd} per hit point"),
        ("Original EQ stats", f"level {lvl_text(m)}, AC {m['ArmorClass']}, {hp} HP, "
         + ", ".join(f"{a['Name']} {a['DamageMin']}-{a['DamageMax']}" for a in m.get("Attacks", []))),
    ]
    first = True
    for k, v in rows:
        p = right.paragraphs[0] if first else right.add_paragraph()
        first = False
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(k + ": "); r.bold = True; r.font.size = Pt(10); r.font.color.rgb = DARK
        r = p.add_run(v); r.font.size = Pt(10)
    tr = t.rows[0]._tr.get_or_add_trPr()
    cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true"); tr.append(cs)
    if m.get("Special"):
        p = doc.add_paragraph(style="List Bullet")
        runs(p, "**Special.** " + m["Special"], size=10)
    loot = loot_text(m)
    if loot:
        p = doc.add_paragraph(style="List Bullet")
        runs(p, "**Loot.** " + loot, size=10)
    if m.get("WikiUrl"):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run("Source: "); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = DARK
        hyperlink(p, m["WikiUrl"], m["WikiUrl"].replace("https://", ""))
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def hyperlink(p, url, label):
    rid = doc.part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
    h = OxmlElement("w:hyperlink"); h.set(qn("r:id"), rid)
    r = OxmlElement("w:r"); pr = OxmlElement("w:rPr")
    st = OxmlElement("w:rStyle"); st.set(qn("w:val"), "Hyperlink"); pr.append(st)
    col = OxmlElement("w:color"); col.set(qn("w:val"), "0563C1"); pr.append(col)
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); pr.append(u)
    sz = OxmlElement("w:sz"); sz.set(qn("w:val"), "18"); pr.append(sz)
    r.append(pr)
    t = OxmlElement("w:t"); t.text = label; r.append(t)
    h.append(r); p._p.append(h)


def loot_text(m):
    parts = []
    c = m.get("Coins")
    if c:
        cs = [f"{c[k]['Min']}-{c[k]['Max']} {k[:2].lower() if k != 'Platinum' else 'pp'}" for k in ("Platinum", "Gold", "Silver", "Copper") if c[k]["Max"]]
        short = {"Gold": "gp", "Silver": "sp", "Copper": "cp"}
        cs = [f"{c[k]['Min']}-{c[k]['Max']} {short.get(k, 'pp')}" for k in ("Platinum", "Gold", "Silver", "Copper") if c[k]["Max"]]
        if cs:
            parts.append("coins " + ", ".join(cs))
    items = [(d["Item"], d["Chance"]) for d in m.get("Drops", [])]
    for t in m.get("DropTables", []):
        items += [(i["Item"], t["Chance"] * i["Chance"] / 100 * t["Rolls"]) for i in t["Items"]]
    items.sort(key=lambda x: -x[1])
    if items:
        parts.append("may drop " + ", ".join(f"{n} (~{min(ch, 100):.0f}%)" for n, ch in items[:6]) + (f" and {len(items) - 6} more" if len(items) > 6 else ""))
        if m.get("LootEstimated"):
            parts.append("(chances estimated from the wiki's rarity words)")
    return "; ".join(parts)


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
    ("Monster Manual" + (" - 3D Edition" if MODE_3D else ""), 26, RGBColor(0xE6, 0xC2, 0x5C), "Georgia", False),
    ("The creatures of Blackburrow, Qeynos Hills and Everfrost Peaks, converted to AD&D", 12, RGBColor(0xDD, 0xD0, 0xEE), None, True),
):
    p = bc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text); r.font.size = Pt(size); r.font.color.rgb = color; r.bold = not italic; r.italic = italic
    if name: r.font.name = name
for _ in range(6):
    bc.add_paragraph()
doc.add_paragraph()
para("EQ monsters only exist in AD&D Eldoria. This manual lists all %d kinds, where they live and how their EverQuest "
     "statistics are converted." % len(MONSTERS) + (" Each monster is shown as its Eldoria 3D model." if MODE_3D else ""), size=11, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER)

doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
p = doc.add_paragraph()
r = p.add_run("Contents"); r.bold = True; r.font.size = Pt(24); r.font.name = "Georgia"; r.font.color.rgb = DARK
p = doc.add_paragraph()
field(p, 'TOC \\o "1-2" \\h \\z \\u')

# ------------------------------------------------------------------ 1
h1("1  How EQ monsters work")
bullets([
    "EQ monsters live in separate files (Adnd.Data\\Monsters\\EQ-*.json) with the original EverQuest numbers, taken from eqlwiki.com. These files are never changed by the conversion.",
    "They are converted to AD&D when the game loads and only while you play **Eldoria**.",
    "**Blackburrow** holds only EQ monsters. In **Qeynos Hills** and **Everfrost Peaks** most encounters (80%) are EQ monsters and the encounter check chance is at least 60%, unless you set a fixed chance in Settings.",
    "Deeper Blackburrow levels favor higher-level monsters (target EQ level = 2 + 4 x dungeon level, within 5 levels).",
])
h2("Converting EQ to AD&D")
table([
    ["Statistic", "Formula", "Default"],
    ["Hit dice", "EQ level x Level factor. The fraction becomes extra hit points (4.5 per die). Dice are d8.", "0.3"],
    ["Armor Class", "10 - EQ armor / AC factor", "50"],
    ["Damage", "EQ minimum and maximum x Damage factor, written as dice", "0.3"],
    ["Experience", "20 + 10 per hit die, plus 2 x hit dice per hit point", "-"],
], widths=[3.2, 10.2, 3])
para("Change the three factors in Settings (EQ conversion). The statistics below use the default factors. Only the first attack of a stat block is used.", size=10)

h1("2  Monsters by zone")
for z in ZONES:
    h2(z)
    here = [m for m in MONSTERS if z in m.get("Zones", [])]
    rows = [["Monster", "EQ level", "HD", "AC", "Attack"]]
    for m in sorted(here, key=lambda x: (x["LevelMin"] + x["LevelMax"], x["Name"])):
        _, hd, extra, ac, atk = conv(m)
        rows.append([m["Name"], lvl_text(m), f"{hd}d8" + (f"+{extra}" if extra else ""), str(ac), atk])
    table(rows, widths=[5.4, 2.2, 2.6, 1.6, 4.6], size=9.5)

h1("3  The monsters, A to Z")
for m in MONSTERS:
    add_monster(m)

doc.save(OUT)
print("saved", OUT, "monsters:", len(MONSTERS), "pictures missing:", [m["Name"] for m in MONSTERS if not find_picture(m["Name"])])
