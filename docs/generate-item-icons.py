"""Draws simple flat icons for every non-Wizardry item (AD&D and EQ) that has no picture yet.

Icons are written to Adnd.Game\\Assets\\Items\\Generated\\<NameWithoutNonWordChars>.png (128x128, transparent).
Items that already resolve to a picture (exact name, or the base-name fallback used by the inspect dialog) are skipped,
so real artwork always wins. Re-run after adding items: python docs\\generate-item-icons.py
"""
import colorsys, glob, hashlib, json, math, os, re
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ITEMS = os.path.join(ROOT, "Adnd.Data", "Items")
ASSETS = os.path.join(ROOT, "Adnd.Game", "Assets", "Items")
OUT = os.path.join(ASSETS, "Generated")
S = 512                      # drawing size, scaled down to 128
OL = (35, 32, 40)            # outline
STEEL, DARK_STEEL = (205, 210, 222), (150, 158, 175)
WOOD, LEATHER, GOLD = (142, 96, 56), (152, 101, 58), (232, 184, 62)
PARCH = (238, 222, 178)

def key(s): return re.sub(r"\W", "", s)
def base_name(name):
    b = name.split(",")[0]
    b = re.sub(r"\s*\(.*?\)", "", b)
    b = re.sub(r"\s+of\s+.*$", "", b, flags=re.I)
    b = re.sub(r"\s*[+-]\d+\b.*$", "", b)
    return re.sub(r"^(Cold Iron|Silver)\s+", "", b, flags=re.I).strip()
def hue_color(name, s=0.7, v=0.85):
    h = int(hashlib.md5(name.encode()).hexdigest()[:6], 16) % 360
    r, g, b = colorsys.hsv_to_rgb(h / 360, s, v)
    return (int(r * 255), int(g * 255), int(b * 255))
def shade(c, f): return tuple(max(0, min(255, int(x * f))) for x in c)

WORD_COLORS = {"red": (200, 40, 40), "blue": (50, 90, 220), "green": (50, 170, 70), "purple": (140, 60, 190), "pink": (240, 130, 180),
               "rose": (225, 130, 150), "clear": (225, 240, 250), "scarlet": (220, 50, 40), "incandescent": (90, 140, 255),
               "pale": (170, 200, 240), "vibrant": (160, 60, 230), "dusty": (210, 140, 150), "deep": (160, 20, 40)}

class Canvas:
    def __init__(self):
        self.im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
    def poly(self, pts, fill, w=9): self.d.polygon(pts, fill=fill, outline=OL, width=w)
    def rect(self, x0, y0, x1, y1, fill, r=0, w=9):
        if r: self.d.rounded_rectangle((x0, y0, x1, y1), r, fill=fill, outline=OL, width=w)
        else: self.d.rectangle((x0, y0, x1, y1), fill=fill, outline=OL, width=w)
    def ell(self, x0, y0, x1, y1, fill, w=9): self.d.ellipse((x0, y0, x1, y1), fill=fill, outline=OL, width=w)
    def line(self, pts, fill, w): self.d.line(pts, fill=fill, width=w, joint="curve")
    def rotated(self, deg):
        self.im = self.im.rotate(deg, resample=Image.BICUBIC, center=(S // 2, S // 2)); self.d = ImageDraw.Draw(self.im)
    def save(self, path):
        self.im.resize((128, 128), Image.LANCZOS).save(path)

# ---- weapons, drawn upright (tip at top) and then turned 45 degrees ----
def shaft(c, y0, y1, w=18, col=WOOD): c.rect(256 - w // 2, y0, 256 + w // 2, y1, col)

def sword(c, n, steel=STEEL):
    blade = 62 if re.search(r"broad|bastard|two|great", n) else 40 if re.search(r"short|rapier|dagger|knife", n) else 50
    tip = 40 if "short" in n else 20
    c.poly([(256 - blade // 2, 330), (256 - blade // 2, 90), (256, tip + 10), (256 + blade // 2, 90), (256 + blade // 2, 330)], steel)
    c.line([(256, 90), (256, 320)], DARK_STEEL, 8)
    c.rect(180, 330, 332, 362, GOLD, 8); c.rect(238, 362, 274, 452, LEATHER); c.ell(228, 452, 284, 500, GOLD)
def scimitar(c):
    c.poly([(230, 340), (200, 230), (215, 110), (300, 30), (290, 120), (275, 230), (282, 340)], STEEL)
    c.rect(190, 340, 322, 368, GOLD, 8); c.rect(240, 368, 272, 450, LEATHER); c.ell(230, 450, 282, 495, GOLD)
def dagger(c):
    c.poly([(232, 330), (232, 170), (256, 100), (280, 170), (280, 330)], STEEL)
    c.rect(200, 330, 312, 356, GOLD, 8); c.rect(240, 356, 272, 430, LEATHER); c.ell(232, 430, 280, 470, GOLD)
def axe(c, n):
    big = "battle" in n or "great" in n
    shaft(c, 80, 490, 20)
    h = 120 if not big else 150
    c.poly([(266, 90), (266 + h, 70), (266 + h + 15, 150), (266 + h, 240), (266, 220)], STEEL)
    if big: c.poly([(246, 90), (246 - h, 70), (246 - h - 15, 150), (246 - h, 240), (246, 220)], STEEL)
    c.rect(236, 80, 276, 230, DARK_STEEL, 0, 8)
def mace(c, n):
    shaft(c, 150, 490, 20)
    if "morning" in n:
        c.ell(190, 40, 322, 172, DARK_STEEL)
        for a in range(0, 360, 45):
            x, y = 256 + 90 * math.cos(math.radians(a)), 106 + 90 * math.sin(math.radians(a))
            c.poly([(x - 12, y - 12), (256 + 120 * math.cos(math.radians(a)), 106 + 120 * math.sin(math.radians(a))), (x + 12, y + 12)], STEEL, 6)
    else:
        c.ell(196, 40, 316, 170, DARK_STEEL)
        for dx in (-70, 0, 70): c.poly([(256 + dx - 22, 105), (256 + dx, 20), (256 + dx + 22, 105)], STEEL, 7) if dx == 0 else c.rect(256 + dx - 12, 60, 256 + dx + 12, 150, STEEL, 0, 7)
def flail(c):
    shaft(c, 250, 490, 22)
    c.line([(256, 250), (230, 190), (285, 140), (250, 90)], (90, 90, 100), 14)
    c.ell(190, 20, 310, 130, DARK_STEEL)
    for a in range(0, 360, 60): c.poly([(250, 70), (250 + 75 * math.cos(math.radians(a)), 75 + 75 * math.sin(math.radians(a))), (262, 80)], STEEL, 6)
def hammer(c, n):
    shaft(c, 120, 490, 22)
    c.rect(160, 50, 352, 150, DARK_STEEL, 10)
    if "lucern" in n: c.poly([(256, 50), (256, 4), (230, 50)], STEEL, 7)
def spear(c, n):
    shaft(c, 130, 490, 16)
    if "lance" in n:
        c.poly([(236, 400), (256, 30), (276, 400)], (200, 60, 60)); shaft(c, 360, 495, 18)
    elif "dart" in n or "javelin" in n:
        c.poly([(256, 40), (278, 120), (256, 150), (234, 120)], STEEL)
    else:
        c.poly([(256, 20), (292, 140), (256, 170), (220, 140)], STEEL)
def polearm(c, n):
    shaft(c, 110, 490, 16)
    if "fork" in n or "trident" in n or "spetum" in n or "ranseur" in n:
        for x in (200, 256, 312): c.poly([(x - 14, 160), (x, 40), (x + 14, 160)], STEEL, 7)
        c.rect(196, 150, 316, 185, DARK_STEEL, 0, 8)
    elif "pick" in n or "corbin" in n:
        c.poly([(264, 70), (380, 120), (264, 130)], STEEL); c.poly([(256, 20), (270, 80), (242, 80)], STEEL)
    elif "glaive" in n or "voulge" in n or "guisarme" in n or "fauchard" in n or "bill" in n or "partisan" in n:
        c.poly([(244, 190), (244, 30), (330, 60), (350, 190), (300, 120)], STEEL)
    else:
        c.poly([(266, 90), (390, 70), (400, 150), (390, 230), (266, 210)], STEEL); c.poly([(256, 10), (276, 100), (236, 100)], STEEL)
def club(c, n):
    c.poly([(240, 480), (230, 120), (256, 40), (300, 40), (330, 120), (276, 480)], WOOD)
def staff(c):
    shaft(c, 60, 490, 24); c.ell(222, 20, 290, 88, (200, 160, 255))

def draw_weapon(n, t):
    c = Canvas()
    if re.search(r"crossbow", n):
        c.rect(236, 160, 276, 480, WOOD, 8)
        c.line([(70, 190), (256, 130), (442, 190)], (90, 60, 35), 26); c.line([(70, 190), (256, 250), (442, 190)], (200, 190, 160), 6)
        c.line([(256, 140), (256, 330)], (90, 90, 100), 8); return c
    if re.search(r"\bbow\b", n):
        c.line([(150, 40), (60, 256), (150, 472)], WOOD, 26); c.line([(150, 40), (150, 472)], (225, 215, 190), 6)
        c.poly([(160, 256), (440, 250), (440, 262)], DARK_STEEL, 5); return c
    if re.search(r"sling", n):
        c.line([(180, 60), (256, 250), (332, 60)], LEATHER, 16); c.line([(256, 250), (256, 440)], LEATHER, 16); c.ell(220, 420, 292, 480, (130, 130, 135)); return c
    if re.search(r"arrow|bolt", n):
        for i, dx in enumerate((-60, 0, 60)):
            x = 256 + dx
            c.line([(x, 100), (x, 440)], WOOD, 12); c.poly([(x - 22, 120), (x, 20), (x + 22, 120)], STEEL, 6)
            c.poly([(x - 20, 470), (x, 400), (x + 20, 470)], (200, 70, 70), 5)
        c.rotated(-30); return c
    if re.search(r"bullet|stone", n):
        for x, y in ((190, 300), (310, 290), (250, 200), (250, 390)): c.ell(x - 50, y - 50, x + 50, y + 50, (140, 140, 148))
        return c
    if "scimitar" in n: scimitar(c)
    elif re.search(r"dagger|knife|dart", n) and "dart" not in n: dagger(c)
    elif re.search(r"sword|rapier", n): sword(c, n)
    elif re.search(r"hammer", n): hammer(c, n)
    elif re.search(r"flail", n) and "morning" not in n: flail(c)
    elif re.search(r"mace|morning|star", n): mace(c, n)
    elif re.search(r"axe", n): axe(c, n)
    elif re.search(r"lance|javelin|spear|dart", n): spear(c, n)
    elif re.search(r"bardiche|bec|bill|fauchard|fork|glaive|guisarme|halberd|partisan|pick|pike|ranseur|spetum|voulge|trident", n): polearm(c, n)
    elif re.search(r"staff|stick|pole", n): staff(c) if "staff" in n else shaft(c, 40, 490, 20)
    elif "club" in n: club(c, n)
    else: sword(c, n)
    c.rotated(-45)
    return c

# ---- other objects ----
def potion(n):
    c = Canvas(); col = next((v for k, v in WORD_COLORS.items() if k in n), hue_color(n))
    if re.search(r"oil|ointment", n): col = (225, 190, 70) if "oil" in n else (150, 200, 120)
    if "poison" in n: col = (110, 200, 60)
    if re.search(r"heal", n): col = (225, 60, 90)
    c.poly([(210, 40), (302, 40), (302, 130), (360, 260), (360, 430), (330, 480), (182, 480), (152, 430), (152, 260), (210, 130)], (225, 238, 245, 255))
    c.poly([(158, 290), (354, 290), (354, 430), (326, 472), (186, 472), (158, 430)], col)
    c.rect(212, 10, 300, 64, WOOD, 6); return c
def flask(n, col=(180, 180, 195)):
    c = Canvas(); c.poly([(220, 50), (292, 50), (292, 150), (370, 300), (350, 450), (162, 450), (142, 300), (220, 150)], col)
    c.rect(214, 20, 298, 66, WOOD, 6); return c
def scroll(n):
    c = Canvas(); c.rect(110, 90, 402, 420, PARCH, 14)
    for y in (150, 205, 260, 315, 370): c.line([(160, y), (352, y)], (90, 70, 50), 10)
    c.rect(90, 60, 422, 110, (200, 160, 100), 20); c.rect(90, 400, 422, 450, (200, 160, 100), 20)
    c.ell(300, 300, 400, 400, hue_color(n, 0.8, 0.75), 8)
    return c
def book(n):
    col = hue_color(n, 0.6, 0.55); c = Canvas()
    c.rect(120, 50, 400, 460, col, 20); c.rect(120, 50, 170, 460, shade(col, 0.7), 14)
    c.ell(230, 190, 350, 310, GOLD, 8); c.line([(290, 205), (290, 295)], col, 10); c.line([(245, 250), (335, 250)], col, 10); return c
def ring(n):
    c = Canvas(); gem = next((v for k, v in WORD_COLORS.items() if k in n), hue_color(n))
    c.ell(110, 150, 402, 442, GOLD, 12); c.ell(170, 210, 342, 382, (0, 0, 0, 0), 12)
    c.poly([(256, 40), (330, 110), (256, 180), (182, 110)], gem); return c
def wand(n):
    c = Canvas(); c.rect(236, 100, 276, 490, (80, 55, 40), 6); c.rect(230, 380, 282, 430, GOLD, 4)
    c.poly([(256, 10), (290, 70), (256, 110), (222, 70)], hue_color(n, 0.8, 0.95)); c.rotated(-45); return c
def rod(n):
    c = Canvas(); c.rect(228, 70, 284, 490, DARK_STEEL, 8)
    for y in (130, 260, 390): c.rect(212, y, 300, y + 30, GOLD, 4)
    c.ell(212, 10, 300, 90, hue_color(n, 0.8, 0.9)); c.rotated(-45); return c
def amulet(n):
    c = Canvas(); c.line([(110, 40), (256, 250), (402, 40)], GOLD, 14)
    c.ell(176, 230, 336, 390, GOLD); c.ell(206, 260, 306, 360, hue_color(n, 0.8, 0.9), 8); return c
def gem(n):
    col = next((v for k, v in WORD_COLORS.items() if k in n), hue_color(n))
    c = Canvas()
    if "spindle" in n or "rhomb" in n: c.poly([(256, 40), (360, 256), (256, 472), (152, 256)], col)
    elif "prism" in n: c.poly([(180, 80), (332, 80), (400, 300), (112, 300)], col)
    elif "sphere" in n or "ioun" in n: c.ell(100, 100, 412, 412, col); c.ell(170, 150, 230, 210, (255, 255, 255, 200), 1)
    else: c.poly([(190, 90), (322, 90), (410, 220), (256, 440), (102, 220)], col)
    return c
def helm(n):
    c = Canvas(); c.poly([(110, 440), (110, 230), (170, 100), (256, 60), (342, 100), (402, 230), (402, 440), (330, 440), (330, 300), (182, 300), (182, 440)], STEEL)
    c.rect(180, 260, 332, 300, DARK_STEEL, 0, 8); return c
def mask(n):
    c = Canvas(); c.poly([(110, 120), (402, 120), (380, 340), (256, 460), (132, 340)], hue_color(n, 0.3, 0.8))
    c.ell(160, 200, 230, 250, OL); c.ell(282, 200, 352, 250, OL); return c
def boot(n):
    c = Canvas(); c.poly([(170, 50), (320, 50), (320, 300), (440, 360), (440, 450), (170, 450)], LEATHER)
    c.rect(160, 50, 330, 100, shade(LEATHER, 0.7), 0, 8)
    return c
def horseshoe(n):
    c = Canvas(); c.d.arc((100, 80, 412, 440), 150, 390, fill=OL, width=84); c.d.arc((100, 80, 412, 440), 150, 390, fill=STEEL, width=62); return c
def glove(n):
    c = Canvas(); c.rect(150, 280, 360, 470, LEATHER, 16)
    for i, x in enumerate((150, 205, 260, 315)): c.rect(x, 80 + (i % 2 == 1) * -20, x + 48, 290, shade(STEEL, 0.95), 14)
    c.poly([(330, 300), (440, 220), (460, 270), (360, 360)], STEEL); return c
def bracer(n):
    c = Canvas(); c.poly([(120, 150), (392, 150), (360, 400), (152, 400)], LEATHER); c.rect(120, 150, 392, 210, STEEL, 10); c.rect(152, 340, 360, 400, STEEL, 10); return c
def belt(n):
    c = Canvas(); c.rect(40, 210, 472, 310, LEATHER, 10); c.rect(200, 190, 312, 330, GOLD, 10); return c
def cloak(n):
    col = hue_color(n, 0.5, 0.6); c = Canvas()
    c.poly([(170, 60), (342, 60), (440, 450), (256, 400), (72, 450)], col); c.ell(226, 50, 286, 110, GOLD, 8); return c
def armor(n):
    c = Canvas()
    if "leather" in n or "padded" in n or "hide" in n or "studded" in n:
        col = LEATHER if "padded" not in n else (205, 190, 140)
        stud = "studded" in n
    else:
        col = STEEL; stud = False
    c.poly([(60, 110), (160, 60), (210, 90), (302, 90), (352, 60), (452, 110), (400, 200), (380, 200), (400, 460), (112, 460), (132, 200), (112, 200)], col)
    if re.search(r"chain|ring|scale|banded|splint", n):
        for y in range(150, 440, 36):
            for x in range(150, 380, 36): c.d.arc((x, y, x + 34, y + 34), 0, 180, fill=shade(col, 0.55), width=5)
    elif re.search(r"plate", n):
        c.line([(256, 100), (256, 450)], shade(col, 0.6), 8); c.line([(140, 250), (372, 250)], shade(col, 0.6), 8)
    if stud:
        for y in range(160, 440, 60):
            for x in range(160, 360, 60): c.ell(x, y, x + 20, y + 20, GOLD, 3)
    return c
def shield(n):
    c = Canvas(); small = "small" in n
    col = WOOD if "wooden" in n or small else STEEL
    pts = [(100, 60), (412, 60), (412, 260), (256, 480), (100, 260)] if not small else [(130, 90), (382, 90), (382, 250), (256, 440), (130, 250)]
    c.poly(pts, col); c.ell(206, 150, 306, 250, GOLD, 8); c.line([(256, 70), (256, 470)], shade(col, 0.6), 8); return c
def bag(n):
    col = hue_color(n, 0.3, 0.6) if "of" in n and "sack" not in n else (170, 125, 80); c = Canvas()
    c.poly([(190, 90), (322, 90), (400, 250), (420, 440), (92, 440), (112, 250)], col)
    c.rect(180, 70, 332, 120, shade(col, 0.7), 10); c.ell(236, 130, 276, 170, GOLD, 5); return c
def pouch(n):
    c = bag(n); return c
def backpack(n):
    c = Canvas(); c.rect(110, 90, 402, 460, LEATHER, 60); c.rect(150, 290, 362, 420, shade(LEATHER, 0.75), 20)
    c.rect(210, 60, 302, 110, shade(LEATHER, 0.6), 14); return c
def chest(n):
    c = Canvas(); iron = "iron" in n; col = DARK_STEEL if iron else WOOD
    c.rect(70, 200, 442, 450, col, 12); c.poly([(70, 200), (110, 100), (402, 100), (442, 200)], shade(col, 1.1))
    c.rect(226, 190, 286, 270, GOLD, 6)
    if "case" in n: c = Canvas(); c.rect(220, 40, 292, 480, LEATHER, 20); c.rect(205, 40, 307, 90, GOLD, 8)
    return c
def candle(n):
    c = Canvas(); c.rect(210, 200, 302, 450, (240, 230, 190), 10); c.line([(256, 200), (256, 170)], OL, 8)
    c.poly([(256, 70), (300, 150), (256, 190), (212, 150)], (255, 170, 50)); return c
def torch(n):
    c = Canvas(); c.poly([(226, 480), (200, 200), (312, 200), (286, 480)], WOOD)
    c.poly([(256, 20), (360, 150), (330, 220), (180, 220), (150, 150)], (255, 140, 30)); c.poly([(256, 90), (310, 160), (256, 215), (206, 160)], (255, 220, 80), 4); return c
def lantern(n):
    c = Canvas(); c.d.arc((160, 10, 352, 130), 180, 360, fill=OL, width=14)
    c.rect(150, 120, 362, 440, DARK_STEEL, 16); c.rect(185, 160, 327, 400, (255, 210, 90), 8); return c
def horn(n):
    c = Canvas(); c.poly([(80, 380), (140, 440), (400, 240), (440, 60), (330, 120)], (235, 225, 190)); c.ell(380, 30, 450, 100, OL, 4); return c
def pipes(n):
    c = Canvas()
    for i, x in enumerate(range(130, 400, 52)): c.rect(x, 80 + i * 25, x + 40, 440, WOOD, 8)
    return c
def rope(n):
    c = Canvas()
    for r in (190, 140, 90): c.d.ellipse((256 - r, 256 - r, 256 + r, 256 + r), outline=(190, 160, 100), width=34)
    c.d.ellipse((220, 220, 292, 292), outline=OL, width=6); return c
def net(n):
    c = Canvas()
    for i in range(60, 460, 70): c.line([(i, 60), (i, 450)], (190, 160, 100), 10); c.line([(60, i), (450, i)], (190, 160, 100), 10)
    return c
def orb(n):
    c = Canvas(); col = hue_color(n, 0.5, 0.95); c.ell(90, 60, 422, 392, col); c.ell(150, 110, 220, 170, (255, 255, 255, 190), 1)
    c.poly([(150, 480), (180, 380), (332, 380), (362, 480)], DARK_STEEL); return c
def mirror(n):
    c = Canvas(); c.ell(110, 40, 402, 332, GOLD, 14); c.ell(140, 70, 372, 302, (190, 225, 240), 8); c.rect(236, 330, 276, 480, WOOD, 6); return c
def cube(n):
    c = Canvas(); c.poly([(256, 40), (440, 130), (440, 340), (256, 430), (72, 340), (72, 130)], hue_color(n, 0.4, 0.85))
    c.line([(256, 235), (256, 430)], OL, 8); c.line([(256, 235), (72, 130)], OL, 8); c.line([(256, 235), (440, 130)], OL, 8); return c
def brazier(n):
    c = Canvas(); c.poly([(110, 200), (402, 200), (340, 330), (180, 330)], DARK_STEEL); c.rect(240, 330, 272, 470, DARK_STEEL, 6)
    c.poly([(256, 50), (330, 150), (300, 200), (212, 200), (182, 150)], (255, 140, 30)); return c
def incense(n):
    c = Canvas(); c.rect(236, 220, 276, 470, (150, 110, 80), 6); c.line([(256, 220), (256, 100), (300, 60), (260, 20)], (200, 200, 210), 14); return c
def broom(n):
    c = Canvas(); c.rect(236, 40, 276, 340, WOOD, 6); c.poly([(236, 340), (276, 340), (360, 480), (152, 480)], (205, 170, 90)); c.rotated(-30); return c
def carpet(n):
    c = Canvas(); c.poly([(40, 180), (460, 150), (480, 360), (60, 380)], hue_color(n, 0.7, 0.7))
    for x in range(70, 460, 50): c.line([(x, 380 + (x - 70) // 30), (x, 430)], GOLD, 8)
    return c
def figurine(n):
    c = Canvas(); c.rect(150, 400, 362, 470, shade(WOOD, 0.8), 8); c.ell(170, 120, 342, 400, hue_color(n, 0.4, 0.8)); c.ell(200, 40, 312, 150, hue_color(n, 0.4, 0.8)); return c
def pelt(n):
    c = Canvas(); col = (150, 150, 155) if "badger" in n else (180, 120, 80)
    c.poly([(70, 160), (190, 90), (256, 130), (322, 90), (442, 160), (400, 290), (440, 420), (300, 460), (256, 400), (212, 460), (72, 420), (112, 290)], col); return c
def feather(n):
    c = Canvas(); c.poly([(256, 20), (330, 150), (310, 330), (256, 420), (202, 330), (182, 150)], (240, 240, 250)); c.line([(256, 40), (256, 500)], OL, 9); return c
def pigment(n):
    c = Canvas(); c.rect(140, 220, 372, 460, WOOD, 10)
    c.ell(150, 140, 250, 240, (220, 60, 60), 6); c.ell(240, 120, 340, 220, (60, 120, 220), 6); c.ell(300, 170, 400, 270, (240, 200, 60), 6); return c
def crystal(n):
    c = Canvas(); c.poly([(256, 30), (360, 140), (330, 470), (182, 470), (152, 140)], hue_color(n, 0.3, 0.95)); return c
def tool(n):
    c = Canvas()
    if "spike" in n: c.poly([(256, 40), (290, 440), (222, 440)], DARK_STEEL); return c
    if "tinder" in n: c.rect(110, 200, 402, 400, WOOD, 12); c.poly([(256, 100), (300, 190), (212, 190)], (255, 140, 30)); return c
    if "thieves" in n:
        c.line([(120, 420), (330, 70)], DARK_STEEL, 22); c.line([(200, 440), (390, 100)], DARK_STEEL, 22); c.ell(110, 380, 180, 450, OL, 6); return c
    if "skin" in n: c.poly([(190, 60), (322, 60), (420, 280), (360, 450), (152, 450), (92, 280)], LEATHER); c.rect(210, 20, 302, 80, WOOD, 6); return c
    if "quiver" in n:
        c.poly([(190, 140), (322, 140), (350, 480), (162, 480)], LEATHER)
        for x in (210, 256, 302): c.line([(x, 40), (x, 160)], WOOD, 10); c.poly([(x - 12, 60), (x, 20), (x + 12, 60)], (200, 70, 70), 4)
        return c
    return None
def book_or_scroll(n): return scroll(n) if re.search(r"scroll|writ|pg\.", n) else book(n)
def generic(n):
    c = Canvas(); c.ell(100, 100, 412, 412, hue_color(n, 0.5, 0.9)); c.ell(150, 150, 362, 362, (255, 255, 255, 60), 1)
    c.poly([(256, 150), (290, 230), (370, 240), (310, 290), (330, 370), (256, 330), (182, 370), (202, 290), (142, 240), (222, 230)], GOLD, 6); return c

def draw_item(name, typ):
    n = name.lower()
    if typ == "Weapon": return draw_weapon(n, typ)
    if typ == "Shield" or re.search(r"\bshield\b", n): return shield(n)
    if typ == "Potion" or re.search(r"potion|philter|elixir|oil of|^oil", n): return potion(n)
    if typ == "Scroll" or re.search(r"^scroll|writ|pg\.", n): return scroll(n)
    if re.search(r"ring mail", n): return armor(n)
    if re.search(r"^ring |^ring$", n) or " ring" in n and "of" in n and typ == "MagicItem": return ring(n)
    if typ == "Armor" and not re.search(r"boots|belt|gorget", n): return armor(n)
    if re.search(r"boots", n): return boot(n)
    if re.search(r"horseshoe", n): return horseshoe(n)
    if re.search(r"gauntlet", n): return glove(n)
    if re.search(r"bracers", n): return bracer(n)
    if re.search(r"girdle|belt", n): return belt(n)
    if re.search(r"gorget|helm|crown|hat|cap", n) and "scarab" not in n: return helm(n)
    if re.search(r"mask", n): return mask(n)
    if re.search(r"cloak|robe|wings", n): return cloak(n)
    if re.search(r"^wand", n): return wand(n)
    if re.search(r"^rod|iron bands", n): return rod(n)
    if re.search(r"^staff|spade", n): return draw_weapon("staff", "Weapon")
    if re.search(r"ioun|pearl|^gem|scarab|luckstone|stone of", n): return gem(n)
    if re.search(r"amulet|medallion|periapt|talisman|necklace|brooch|phylactery|eyes of", n): return amulet(n)
    if re.search(r"book|tome|manual|grimoire|libram|vacuous", n): return book(n)
    if re.search(r"bag|sack|pouch|purse|beans|bucknard", n): return bag(n)
    if re.search(r"backpack", n): return backpack(n)
    if re.search(r"box|chest|case|hole|well", n): return chest(n)
    if re.search(r"candle", n): return candle(n)
    if re.search(r"torch", n): return torch(n)
    if re.search(r"lantern", n): return lantern(n)
    if re.search(r"horn", n): return horn(n)
    if re.search(r"pipe", n): return pipes(n)
    if re.search(r"rope", n): return rope(n)
    if re.search(r"net\b", n): return net(n)
    if re.search(r"orb|crystal ball|hypnosis", n): return orb(n)
    if re.search(r"mirror|lens", n): return mirror(n)
    if re.search(r"cube", n): return cube(n)
    if re.search(r"brazier|censer|bowl", n): return brazier(n)
    if re.search(r"incense|dust|glue|solvent|ointment|flask|jug|beaker|apparatus", n): return flask(n) if not re.search(r"incense", n) else incense(n)
    if re.search(r"broom", n): return broom(n)
    if re.search(r"carpet|boat", n): return carpet(n)
    if re.search(r"figurine", n): return figurine(n)
    if re.search(r"pelt", n): return pelt(n)
    if re.search(r"feather", n): return feather(n)
    if re.search(r"pigment", n): return pigment(n)
    if re.search(r"chime|crystal", n): return crystal(n)
    if re.search(r"arrow|bolt|javelin|bullet|stone", n): return draw_weapon(n, "Weapon")
    t = tool(n)
    if t: return t
    return generic(n)

def main():
    have = {os.path.splitext(f)[0].lower() for _, _, fs in os.walk(ASSETS) for f in fs if f.endswith(".png")}
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for path in sorted(glob.glob(os.path.join(ITEMS, "*.json"))):
        if os.path.basename(path).lower().startswith("wizardry"): continue
        try: data = json.load(open(path, encoding="utf-8-sig"))
        except Exception: continue
        for it in data.get("Items", []):
            name, typ = it.get("Name") or "", it.get("Type") or ""
            k = key(name).lower()
            if not k or k in have or key(base_name(name)).lower() in have or key(base_name(name)).lower() == "sword": continue
            draw_item(name, typ).save(os.path.join(OUT, key(name) + ".png"))
            have.add(k); made += 1
    print("generated", made)

if __name__ == "__main__":
    main()
