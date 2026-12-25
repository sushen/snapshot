#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
rebuild.py — স্থিরচিত্র

poems/ ফোল্ডারের প্রতিটি কবিতার ফাইল (001_....md, 002_....md, ...) পড়ে
poems-data.js লেখে, যা index.html <script src="poems-data.js"> দিয়ে লোড করে।
paintings/ ফোল্ডারে কবিতার নম্বর অনুযায়ী ছবি থাকলে (001.jpg / 001.jpeg /
001.png / 001.webp) সেটিও poems-data.js-এ যুক্ত হয়।

    python rebuild.py          (Windows)
    python3 rebuild.py         (Linux / macOS)

কবিতার ফাইলের গঠন:

    # শিরোনাম

    *৮ জুন ২০২৬*

    প্রথম লাইন
    দ্বিতীয় লাইন
    ...
    -- সু

তারিখ ইংরেজিতে লেখা থাকলেও (যেমন "Monday, June 8, 2026 at 8:56 PM") সেটি
বাংলায় রূপান্তরিত হয়: "৮ জুন ২০২৬"।
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
POEMS_DIR = os.path.join(HERE, "poems")
PAINT_DIR = os.path.join(HERE, "paintings")
OUT = os.path.join(HERE, "poems-data.js")

BN_DIGITS = "০১২৩৪৫৬৭৮৯"
MONTHS_BN = {
    "january": "জানুয়ারি", "february": "ফেব্রুয়ারি", "march": "মার্চ",
    "april": "এপ্রিল", "may": "মে", "june": "জুন", "july": "জুলাই",
    "august": "আগস্ট", "september": "সেপ্টেম্বর", "october": "অক্টোবর",
    "november": "নভেম্বর", "december": "ডিসেম্বর",
}
MON_RE = "(" + "|".join(MONTHS_BN) + ")"
WEEKDAYS = r"(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s*"
NOTE_START = re.compile(r"^(SKIPPED|ADDENDUM|DATE FIXES)\b")
IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"]

# যেসব কবিতার নিজের তারিখের লাইনে তারিখ ছিল না, সংগ্রাহকের নোট থেকে পাওয়া তারিখ।
DATE_FIXES = {
    "017": "September 8",  # আগে ০৪৮ ছিল (খণ্ড অনুযায়ী নতুন নম্বর)
}


def bn(text):
    return "".join(BN_DIGITS[int(c)] if c.isdigit() else c for c in str(text))


def clean_date(raw):
    """তারিখের লেখা -> বাংলা তারিখ, যেমন '৮ জুন ২০২৬' (না পেলে '')।"""
    s = (raw or "").strip()
    if not re.search(MON_RE, s, re.I):
        # already Bengali (or no date)
        if "not captured" in s.lower():
            return ""
        return s if re.search("[\u0980-\u09FF]", s) else ""
    s = s.split("(")[0]
    s = re.split(r"\s+—\s+|https?://|\|", s)[0]
    s = re.sub(WEEKDAYS, "", s)
    s = re.sub(r"\s+at\s+\d{1,2}:\d{2}\s*[AP]M", "", s)
    s = s.strip(" .,*~")
    if not s or "not captured" in s.lower():
        return ""
    m = re.match(MON_RE + r"\s*(\d{1,2})?(?!\d)(?:\s*[-–]\s*(?:" + MON_RE + r"\s*)?(\d{1,2})(?!\d))?(?:,?\s*(\d{4}))?", s, re.I)
    if not m:
        return ""
    mon, d1, _mon2, d2, yr = m.groups()
    out = ""
    if d1:
        out += bn(d1)
        if d2:
            out += "–" + bn(d2)
        out += " "
    out += MONTHS_BN[mon.lower()]
    if yr:
        out += " " + bn(yr)
    return out


def find_painting(pid):
    """paintings/NNN.<ext> থাকলে তার আপেক্ষিক পথ, নইলে None।"""
    if not os.path.isdir(PAINT_DIR):
        return None
    names = os.listdir(PAINT_DIR)
    lower = {n.lower(): n for n in names}
    for ext in IMAGE_EXTS:
        real = lower.get((pid + "." + ext).lower())
        if real and os.path.isfile(os.path.join(PAINT_DIR, real)):
            return "paintings/" + real
    return None


def parse(path):
    text = open(path, encoding="utf-8-sig").read().replace("\r\n", "\n")
    lines = text.split("\n")
    title = ""
    meta = ""
    i = 0
    while i < len(lines) and not lines[i].strip():
        i += 1
    if i < len(lines) and lines[i].startswith("#"):
        title = lines[i].lstrip("#").strip()
        i += 1
    while i < len(lines) and not lines[i].strip():
        i += 1
    if i < len(lines) and lines[i].strip().startswith("*") and lines[i].strip().endswith("*") and len(lines[i].strip()) > 1:
        meta = lines[i].strip()[1:-1]
        i += 1
    body = lines[i:]
    volume = ""
    kept = []
    for l in body:
        if l.strip().startswith("খণ্ড:") and not volume:
            volume = l.strip()[len("খণ্ড:"):].strip()
            continue
        kept.append(l)
    body = kept
    for k, l in enumerate(body):
        if NOTE_START.match(l.strip()):
            body = body[:k]
            break
    while body and not body[0].strip():
        body.pop(0)
    while body and not body[-1].strip():
        body.pop()
    body = [l.rstrip() for l in body]
    return title, meta, body, volume


VOLUMES = [
    (1, "প্রথম খণ্ড", "স্থিরচিত্র"),
    (2, "দ্বিতীয় খণ্ড", "কাঠগোলাপ"),
    (3, "তৃতীয় খণ্ড", "আফ্রোদিতি"),
    (4, "চতুর্থ খণ্ড", "মোসাদ্দেকের রানী"),
]


def volume_number(name):
    """'খণ্ড:' লাইনের লেখা থেকে খণ্ডের নম্বর (১–৪); না পেলে ১।"""
    for num, label, vname in VOLUMES:
        if label in (name or ""):
            return num
    return 1


def main():
    files = sorted(glob.glob(os.path.join(POEMS_DIR, "*.md")))
    poems = []
    for path in files:
        name = os.path.basename(path)
        m = re.match(r"(\d+)", name)
        if not m:
            print("skipping (no number):", name)
            continue
        num = int(m.group(1))
        pid = "%03d" % num
        title, meta, body, volume = parse(path)
        date_bn = clean_date(meta)
        if not date_bn and pid in DATE_FIXES:
            date_bn = clean_date(DATE_FIXES[pid])
        if not title:
            title = os.path.splitext(name)[0].split("_", 1)[-1].replace("_", " ")
        poems.append({
            "n": num,
            "id": pid,
            "title": title,
            "dateBn": date_bn,
            "lines": body,
            "file": name,
            "painting": find_painting(pid),
            "volume": volume_number(volume),
            "volumeName": volume,
        })
    poems.sort(key=lambda p: p["n"])
    if not poems:
        sys.exit("No poem files found in " + POEMS_DIR)
    ids = [p["n"] for p in poems]
    missing = [n for n in range(1, max(ids) + 1) if n not in ids]
    if missing:
        print("warning: missing poem numbers:", missing)
    data = json.dumps(poems, ensure_ascii=False, indent=1)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("// poems-data.js — rebuild.py দিয়ে poems/*.md থেকে তৈরি; হাতে বদলাবেন না।\n")
        f.write("window.STHIRCHITRO_POEMS = " + data + ";\n")
    painted = sum(1 for p in poems if p["painting"])
    print("Wrote %s with %d poems (first: %s — %s), %d painting image(s) found" % (OUT, len(poems), poems[0]["id"], poems[0]["title"], painted))


if __name__ == "__main__":
    main()
