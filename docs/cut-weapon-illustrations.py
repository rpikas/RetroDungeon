"""Cuts the AD&D weapon illustrations out of the weapon sheet into Adnd.Game\\Assets\\Items\\Weapons\\<ItemName without non-word chars>.png.
Boxes and erase rectangles are in coordinates of the sheet scaled 2x. Long, thin weapons are turned to lie flat (tip to the right)."""
import os, sys
from PIL import Image, ImageDraw, ImageOps

SRC = sys.argv[1]
OUT = r"C:\Users\rober\source\repos\RetroDungeon\Adnd.Game\Assets\Items\Weapons"
os.makedirs(OUT, exist_ok=True)
sheet = Image.open(SRC).convert("L")
sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.LANCZOS)

# name: (box, [rectangles to blank out: labels and neighbouring weapons])
W = {
    "Spear": ((165, 170, 200, 1040), []),
    "Javelin": ((226, 450, 252, 1040), []),
    "Halberd": ((237, 55, 388, 1040), [(330, 340, 390, 1040), (258, 645, 292, 735)]),
    "Staff": ((355, 335, 382, 1040), []),
    "Trident": ((392, 335, 490, 1035), [(395, 655, 425, 740)]),
    "LongBow": ((642, 335, 745, 1040), []),
    "ShortBow": ((764, 530, 825, 1040), []),
    "LightCrossbow": ((770, 265, 1040, 595), [(935, 285, 975, 450), (975, 298, 1030, 490)]),
    "HeavyCrossbow": ((955, 262, 1312, 695), [(955, 262, 1050, 565), (1075, 280, 1116, 385), (1155, 315, 1225, 545)]),
    "ArrowsDozen": ((1082, 700, 1170, 1040), []),
    "LanceLightHorse": ((1438, 448, 1482, 1620), []),
    "LanceMediumHorse": ((1488, 220, 1562, 1620), []),
    "BattleAxe": ((362, 1140, 462, 1425), [(421, 1262, 450, 1385)]),
    "AxeHandorthrowing": ((188, 1270, 255, 1440), []),
    "Flail": ((443, 1068, 720, 1198), [(535, 1100, 585, 1135), (470, 1162, 600, 1200)]),
    "Mace": ((568, 1322, 625, 1620), []),
    "MorningStar": ((638, 1318, 728, 1620), [(638, 1415, 665, 1545)]),
    "FlailFootmans": ((772, 1052, 918, 1620), [(865, 1185, 920, 1215), (800, 1290, 920, 1620)]),
    "Hammer": ((858, 1212, 1000, 1272), []),
    "HammerLucern": ((960, 1045, 1078, 1620), [(975, 1340, 1015, 1515)]),
    "Club": ((1145, 1183, 1425, 1212), []),
    "TwoHandedSword": ((58, 1320, 175, 2090), [(60, 1740, 100, 1965), (150, 1320, 180, 1430)]),
    "LongSword": ((432, 1638, 532, 2092), [(436, 1825, 462, 1935)]),
    "SwordBastard": ((642, 1658, 710, 2092), [(710, 1655, 775, 1760)]),
    "Scimitar": ((755, 1680, 866, 2092), [(780, 1850, 805, 1935)]),
    "SwordBroad": ((948, 1688, 1022, 2092), [(945, 1845, 972, 1955)]),
    "Sword": ((1203, 1718, 1292, 2092), [(1203, 1930, 1232, 1990)]),
    "ShortSword": ((1432, 1782, 1525, 2092), [(1436, 1885, 1462, 1995)]),
    "Dagger": ((1385, 1662, 1598, 1708), []),
}

for name, (box, erase) in W.items():
    im = sheet.copy()
    d = ImageDraw.Draw(im)
    for r in erase:
        d.rectangle(r, fill=255)
    c = im.crop(box)
    ink = ImageOps.invert(c).point(lambda v: 255 if v > 90 else 0).getbbox()
    if ink:
        c = c.crop(ink)
    c = ImageOps.expand(c, border=10, fill=255)
    if c.height > c.width * 1.7:
        c = c.rotate(-90, expand=True, fillcolor=255)   # tip to the right
    c.convert("RGB").save(os.path.join(OUT, name + ".png"))
    print(name, c.size)
