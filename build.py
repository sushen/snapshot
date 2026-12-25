#!/usr/bin/env python3
# Builds index.html (folder version, loads fonts/ and poems-data.js) and
# ../sthirchitro_preview.html (single standalone file) from src/template.html.
import base64, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
subprocess.check_call([sys.executable, os.path.join(HERE, "rebuild.py")])
tpl = open(os.path.join(HERE, "src", "template.html"), encoding="utf-8").read()
data = open(os.path.join(HERE, "poems-data.js"), encoding="utf-8").read()

def face(family, weight, src):
    return "@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url(%s) format('woff')}" % (family, weight, src)

fonts = [("Noto Serif Bengali", 400, "serif.woff"), ("Noto Serif Bengali", 600, "serif-semibold.woff"), ("Noto Sans Bengali", 400, "sans.woff")]
folder_fonts = "\n".join(face(f, w, "'fonts/%s'" % fn) for f, w, fn in fonts)
inl = []
for f, w, fn in fonts:
    b = base64.b64encode(open(os.path.join(HERE, "fonts", fn), "rb").read()).decode()
    inl.append(face(f, w, "url(data:font/woff;base64,%s)" % b))
folder = tpl.replace("/*FONTS*/", folder_fonts).replace("<!--DATA-->", '<script src="poems-data.js"></script>')
single = tpl.replace("/*FONTS*/", "\n".join(inl)).replace("<!--DATA-->", "<script>\n" + data + "</script>")
open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(folder)
open(os.path.join(os.path.dirname(HERE), "sthirchitro_preview.html"), "w", encoding="utf-8").write(single)
print("built index.html and sthirchitro_preview.html")
