স্থিরচিত্র — Snapshot
কবিতা: সুশেন বিশ্বাস / Sushen Biswas
=====================================

খোলার নিয়ম / How to open
------------------------
Double-click index.html. It opens directly in Chrome or Edge from the file
system (file://). No server and no internet connection are needed.
The single-file copy sthirchitro_preview.html (next to the zip) also opens by
double-click and already contains all poems and fonts.

বইয়ের গঠন / Book layout
-----------------------
প্রচ্ছদ -> শিরোনাম পাতা + সূচিপত্র -> each poem on a two-page spread:
  left page  = চিত্র (painting frame) for that poem
  right page = the poem, with its original line breaks, number and date
-> সমাপ্ত
On narrow screens (phones) the painting appears above the poem.

নিয়ন্ত্রণ / Controls
--------------------
পরের / আগের buttons, side arrows, Left/Right arrow keys, PageUp/PageDown,
Home (cover), End (last page), swipe on touch screens.
"কবিতা" box at the bottom: type a poem number (Bengali or English digits) and press Enter.
সূচিপত্র (T): drawer listing every poem, with search by title, line or number.
অ− / অ+ : text size.   Theme button: cream / sepia / night.
প্রিন্ট: prints or saves as PDF, A5, one book page per sheet
(cover, title page, contents, then painting + poem for each poem, then the end page).

ফোল্ডার / Files
---------------
index.html      the book
poems-data.js   all poems as data (loaded by index.html)
poems/          the individual poem files, 001_....md ... 149_....md
paintings/      put 001.jpg ... 149.jpg here (see paintings/README.txt)
fonts/          embedded Bengali fonts (Noto Serif Bengali, Noto Sans Bengali)
rebuild.py      regenerates poems-data.js from poems/*.md
build.py        runs rebuild.py and regenerates index.html

নতুন কবিতা যোগ করা / Adding poems
---------------------------------
1. Put new files in poems/ named with the next number, e.g. 150_শিরোনাম.md
   Format:
       # শিরোনাম

       *November 3*

       প্রথম লাইন
       দ্বিতীয় লাইন
       -- সু
2. Run:  python rebuild.py     (or: python build.py)
3. Refresh index.html.
