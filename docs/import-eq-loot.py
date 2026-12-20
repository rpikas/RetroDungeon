"""Imports the loot of every EQ monster (Adnd.Data\\Monsters\\EQ-*.json) from the EverQuest Legends wiki data.
The loot comes from the monster's "Url" (an eqlwiki.com page, or a norrath-atlas.com page that republishes the same wiki data), because
wiki.project1999.com blocks scripted access. Per monster it writes into the JSON file:
  "DropTables" + "Coins"  when the page has Known Loot tables ([n] Kx P% (Q%): table n is rolled K times, each roll hits with P percent and picks an item with weight Q)
  "Drops"                 when the page lists the observed per-kill chance of every item (coins are not listed on those pages)
  "LootEstimated": true   when the page only names a rarity (Common, Uncommon, Rare, Ultra Rare); the chance is then an estimate (RARITY below)
  "WikiUrl"               the wiki.project1999.com page of the monster
Items that no hand-written EQ-Items-*.json file defines are written to Adnd.Data\\Items\\EQ-Items-Loot.json, with their stats and merchant value read
from the eqlwiki.com item page. Run: python docs\\import-eq-loot.py
"""
import glob, html, json, os, re, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
SMALL = {"of", "the", "and", "in", "to", "for", "a", "an"}
RARITY = {"common": 30.0, "uncommon": 15.0, "rare": 8.0, "ultra rare": 3.0}  # estimates, used only when the page gives no number


def title_case(slug_words):
    return "_".join(w if (i > 0 and w.lower() in SMALL) else w[:1].upper() + w[1:] for i, w in enumerate(slug_words))


def p99_url(url):
    path = urllib.parse.unquote(url.rstrip("/").rsplit("/", 1)[-1])
    words = path.replace("-", "_").split("_") if "norrath-atlas" in url else path.split("_")
    return "https://wiki.project1999.com/" + urllib.parse.quote(title_case(words), safe="_',()")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    err = None
    for _ in range(3):
        try:
            return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "ignore")
        except Exception as ex:
            err = ex
    print("FAILED", url, err)
    return None


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", " ", s.replace("<br />", "\n"))).strip()


def item_url(name):
    return "https://eqlwiki.com/" + urllib.parse.quote(name.replace(" ", "_"), safe="_',()")


def parse_item(block, name=None):
    """block: HTML holding one item tooltip (itemtitle ... itembotbg)."""
    name = name or html.unescape(re.search(r'<div class="itemtitle">(.*?)</div>', block, re.S).group(1)).strip()
    body = re.search(r'<div class="itemdata"[^>]*>(.*?)</div></div><div class="itembotbg">', block, re.S)
    flat = " ".join(text(re.sub(r'<div class="itemicon">.*?</div>', "", body.group(1), flags=re.S)).split()) if body else ""

    def grab(pat, cast=str, default=None):
        m = re.search(pat, flat)
        return cast(m.group(1)) if m else default

    item = {"Name": name}
    slot = grab(r"Slot: ([A-Z ]+?)(?= Skill:| AC:| DMG:| WT:| Size:| Class:|$)")
    if slot:
        item["Slot"] = slot.strip()
    skill = grab(r"Skill: (.+?) Atk Delay")
    if skill:
        item["Skill"] = skill
    item["Delay"] = grab(r"Atk Delay: (\d+)", int, 0)
    item["Dmg"] = grab(r"DMG: (\d+)", int, 0)
    item["AC"] = grab(r"AC: (\d+)", int, 0)
    item["Wt"] = grab(r"WT: ([\d.]+)", float, 0.0)
    item["Size"] = grab(r"Size: ([A-Z]+)", str, "MEDIUM")
    cls = grab(r"Class: ([A-Z ]+?) Race:")
    item["Classes"] = cls.split() if cls else ["ALL"]
    rng = grab(r"Range: (\d+)", int, 0)
    if rng:
        item["Range"] = rng
    item["ValueCopper"] = 0
    flags = flat.split(" Slot:")[0].split(" WT:")[0].split(" Size:")[0].split(" Class:")[0]
    item["Description"] = flags.strip() if len(flags) < 60 and ":" not in flags else ""
    item["Url"] = item_url(name)
    return item


def fetch_item(name):
    h = get(item_url(name))
    if not h or 'class="itemtitle"' not in h:
        return {"Name": name, "Delay": 0, "Dmg": 0, "AC": 0, "Wt": 0.1, "Size": "SMALL", "Classes": ["ALL"], "ValueCopper": 0,
                "Description": "", "Url": item_url(name)}
    item = parse_item(h[h.index('<div class="itemtopbg">'):], name)
    v = re.search(r"Merchant resale value: <b>(.*?)</b>", h)
    if v:
        c = {u: int(n) for n, u in re.findall(r"(\d+)([pgsc])", v.group(1))}
        item["ValueCopper"] = c.get("p", 0) * 1000 + c.get("g", 0) * 100 + c.get("s", 0) * 10 + c.get("c", 0)
    return item


def parse_eqlwiki(h):
    """-> tables, drops, coins, estimated"""
    tables, drops, estimated = {}, [], False
    loot = re.search(r"Known Loot</h2>\s*<ul>(.*?)</ul>\s*(?:<p><b>MONEY|</div>)", h, re.S)
    if loot:
        for li in loot.group(1).split("<li>")[1:]:
            name = re.search(r'<div class="itemtitle">(.*?)</div>', li)
            if not name:
                continue
            name = html.unescape(name.group(1)).strip()
            ddb = re.search(r'<span class="ddb">\[(\d+)\] (\d+)x (\d+(?:\.\d+)?)% \((\d+(?:\.\d+)?)%\)</span>', li)
            if ddb:
                n, rolls, chance, weight = ddb.groups()
                t = tables.setdefault(n, {"Name": n, "Chance": float(chance), "Rolls": int(rolls), "Items": []})
                t["Items"].append({"Item": name, "Chance": float(weight)})
                continue
            word = re.search(r'<span class="drare">\(([A-Za-z ]+)\)</span>', li)
            if word and word.group(1).strip().lower() in RARITY:
                drops.append({"Item": name, "Chance": RARITY[word.group(1).strip().lower()]})
                estimated = True
    else:
        for li in h.split("<li>")[1:]:
            pct = re.search(r'<span class="drare">\((\d+(?:\.\d+)?)%\)</span>', li)
            name = re.search(r'<div class="itemtitle">(.*?)</div>', li)
            if pct and name:
                drops.append({"Item": html.unescape(name.group(1)).strip(), "Chance": float(pct.group(1))})
    coins = None
    money = re.search(r"MONEY DROPS</b></p>\s*<ul>(.*?)</ul>", h, re.S)
    if money:
        found = {kind.rstrip("s"): {"Min": int(lo), "Max": int(hi)} for lo, hi, kind in re.findall(r"(\d+) - (\d+) <span[^>]*><b>(\w+)</b>", money.group(1))}
        coins = {k: found.get(k, {"Min": 0, "Max": 0}) for k in ("Platinum", "Gold", "Silver", "Copper")}
    return [tables[k] for k in sorted(tables, key=int)], drops, coins, estimated


def parse_atlas(h):
    drops, estimated = [], False
    for n, c in re.findall(r'<tr><td><a href="/items/[^"]+">([^<]*)</a></td><td>([^<]*)</td>', h):
        c = c.strip()
        if re.fullmatch(r"\d+(?:\.\d+)?%", c):
            chance = float(c[:-1])
        else:
            chance = RARITY.get(c.lower(), 10.0)  # "Chance not stated" / "Rarity?": estimate
            estimated = True
        drops.append({"Item": html.unescape(n).strip(), "Chance": chance})
    return [], drops, None, estimated


def fmt_tables(tables):
    lines = []
    for t in tables:
        its = ", ".join('{ "Item": %s, "Chance": %s }' % (json.dumps(i["Item"]), f"{i['Chance']:g}") for i in t["Items"])
        lines.append('        { "Name": %s, "Chance": %s, "Rolls": %d, "Items": [ %s ] }' % (json.dumps(t["Name"]), f"{t['Chance']:g}", t["Rolls"], its))
    return "[\n" + ",\n".join(lines) + "\n      ]"


def fmt_drops(drops):
    return "[ " + ", ".join('{ "Item": %s, "Chance": %s }' % (json.dumps(d["Item"]), f"{d['Chance']:g}") for d in drops) + " ]"


def fmt_coins(c):
    part = lambda k: '"%s": { "Min": %d, "Max": %d }' % (k, c[k]["Min"], c[k]["Max"])
    return "{ " + ", ".join(part(k) for k in ("Platinum", "Gold", "Silver", "Copper")) + " }"


def main():
    files = sorted(glob.glob(REPO + r"\Adnd.Data\Monsters\EQ-*.json"))
    monsters = [(f, m) for f in files for m in json.load(open(f, encoding="utf-8-sig"))["Monsters"]]
    with ThreadPoolExecutor(4) as ex:
        pages = list(ex.map(lambda fm: get(fm[1]["Url"]), monsters))

    known = set()
    for f in glob.glob(REPO + r"\Adnd.Data\Items\EQ-Items-*.json"):
        if not f.endswith("EQ-Items-Loot.json"):
            known |= {i["Name"] for i in json.load(open(f, encoding="utf-8-sig"))["Items"]}

    results, needed = {}, set()
    for (f, m), h in zip(monsters, pages):
        if not h:
            continue
        tables, drops, coins, est = (parse_atlas if "norrath-atlas" in m["Url"] else parse_eqlwiki)(h)
        results[(f, m["Name"])] = (tables, drops, coins, est, m["Url"])
        needed |= {i["Item"] for t in tables for i in t["Items"]} | {d["Item"] for d in drops}
    missing = sorted(needed - known)
    with ThreadPoolExecutor(4) as ex:
        new_items = list(ex.map(fetch_item, missing))

    for f in files:
        t = open(f, encoding="utf-8-sig").read()
        for (ff, name), (tables, drops, coins, est, url) in results.items():
            if ff != f:
                continue
            start = t.index('"Name": "%s"' % name)
            url_pos = t.index('"Url":', start)
            seg = t[start:url_pos]
            # the generated fields always sit last, just before Url: cut the old ones and write them again
            cuts = [seg.index(k) for k in ('"Drops":', '"Coins":', '"DropTables":', '"LootEstimated":', '"WikiUrl":') if k in seg]
            if cuts:
                seg = seg[:min(cuts)]
            seg = seg.rstrip()
            extra = ""
            if drops:
                extra += '\n      "Drops": %s,' % fmt_drops(drops)
            if coins:
                extra += '\n      "Coins": %s,' % fmt_coins(coins)
            if tables:
                extra += '\n      "DropTables": %s,' % fmt_tables(tables)
            if est:
                extra += '\n      "LootEstimated": true,'
            if not seg.endswith(","):
                seg += ","
            t = t[:start] + seg + extra + '\n      "WikiUrl": "%s", ' % p99_url(url) + t[url_pos:]
        json.loads(t)
        open(f, "w", encoding="utf-8").write(t)

    path = REPO + r"\Adnd.Data\Items\EQ-Items-Loot.json"
    out = '{\n  "Source": "EQ",\n  "Items": [\n' + ",\n".join("    " + json.dumps(i, ensure_ascii=False) for i in new_items) + "\n  ]\n}\n"
    open(path, "w", encoding="utf-8").write(out)
    nothing = [n for (f, n), v in results.items() if not (v[0] or v[1] or v[2])]
    print("monsters:", len(results), "of", len(monsters), "| new items:", len(new_items), "| monsters without loot:", len(nothing), nothing)


if __name__ == "__main__":
    main()
