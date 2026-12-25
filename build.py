#!/usr/bin/env python3
# Builds index.html (folder version, loads fonts/ and poems-data.js) and
# ../sthirchitro_preview.html (single standalone file) from src/template.html.
import base64, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
subprocess.check_call([sys.executable, os.path.join(HERE, "rebuild.py")])
tpl = open(os.path.join(HERE, "src", "template.html"), encoding="utf-8").read()
data = open(os.path.join(HERE, "poems-data.js"), encoding="utf-8").read()

FMT = {"woff": ("woff", "font/woff"), "ttf": ("truetype", "font/ttf"), "woff2": ("woff2", "font/woff2")}

def face(family, weight, style, src, ext):
    return "@font-face{font-family:'%s';font-style:%s;font-weight:%d;font-display:swap;src:url(%s) format('%s')}" % (family, style, weight, src, FMT[ext][0])

# (family, weight, style, file)
fonts = [
    ("Tiro Bangla", 400, "normal", "TiroBangla-Regular.ttf"),
    ("Tiro Bangla", 400, "italic", "TiroBangla-Italic.ttf"),
    ("Galada", 400, "normal", "Galada-Regular.ttf"),
    ("Noto Serif Bengali", 400, "normal", "serif.woff"),
    ("Noto Serif Bengali", 600, "normal", "serif-semibold.woff"),
    ("Noto Sans Bengali", 400, "normal", "sans.woff"),
]
folder_fonts = "\n".join(face(f, w, st, "'fonts/%s'" % fn, fn.rsplit(".", 1)[1]) for f, w, st, fn in fonts)
inl = []
for f, w, st, fn in fonts:
    ext = fn.rsplit(".", 1)[1]
    b = base64.b64encode(open(os.path.join(HERE, "fonts", fn), "rb").read()).decode()
    inl.append(face(f, w, st, "url(data:%s;base64,%s)" % (FMT[ext][1], b), ext))
folder = tpl.replace("/*FONTS*/", folder_fonts).replace("<!--DATA-->", '<script src="poems-data.js"></script>')
single = tpl.replace("/*FONTS*/", "\n".join(inl)).replace("<!--DATA-->", "<script>\n" + data + "</script>")
open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(folder)
open(os.path.join(os.path.dirname(HERE), "sthirchitro_preview.html"), "w", encoding="utf-8").write(single)
print("built index.html and sthirchitro_preview.html")
