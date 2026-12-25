# স্থিরচিত্র · Snapshot

**স্থিরচিত্র** (*Snapshot*) is a Bengali poetry book by **Sushen Biswas** (সুশেন বিশ্বাস). It contains **173 poems**, presented as an interactive flip-through reader.

Each poem opens as a two-page spread: a facing painting on the left, and the poem on the right with its original line breaks, number, and date. On narrow screens the painting appears above the poem.

## Read the book

Open `index.html` in a browser. For a local preview, serve the repository root:

**Windows:** double-click `open_book.bat`. It starts a local server and opens [http://localhost:8000](http://localhost:8000).

**Any system with Python:**

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

You can also open `index.html` directly from the file system in Chrome or Edge.

### Controls

- **পরের / আগের**, side arrows, Left/Right arrow keys, PageUp/PageDown, swipe on touch screens
- **Home** for the cover, **End** for the last page
- **কবিতা** box: type a poem number (Bengali or English digits) and press Enter
- **সূচিপত্র** (`T`): contents drawer with search by title, line, or number
- **অ− / অ+**: text size
- Theme button: cream / sepia / night
- **প্রিন্ট**: print or save as PDF, A5, one book page per sheet

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Interactive flip-through reader |
| `poems-data.js` | Compiled data for all 173 poems (loaded by `index.html`) |
| `poems/` | Individual Markdown files, `001_….md` … `173_….md` |
| `paintings/` | Facing paintings, named by poem number (`001.jpg`, `002.png`, …) |
| `fonts/` | Bundled Bengali webfonts (Noto Serif Bengali, Noto Sans Bengali) |
| `rebuild.py` | Rebuilds `poems-data.js` from `poems/*.md` |
| `build.py` | Runs `rebuild.py` and regenerates `index.html` from `src/template.html` |
| `open_book.bat` | Windows double-click local server launcher |
| `src/` | Reader template and build patches |

## Adding paintings

Save each painting in `paintings/`, named after the poem number:

```text
001.jpg   → facing poem 001 (জলতীর্থের আগুন চাপা গায়)
002.jpg   → facing poem 002
…
173.jpg   → facing poem 173
```

`.png`, `.webp`, and `.jpeg` also work. Refresh `index.html` after adding files. Paintings do not require a rebuild. See `paintings/README.txt` for details.

## Adding or editing poems

1. Put Markdown files in `poems/`, named with a three-digit number, for example `174_শিরোনাম.md`.
2. Use this format:

```markdown
# শিরোনাম

*November 3*

প্রথম লাইন
দ্বিতীয় লাইন
-- সু
```

3. Rebuild the compiled data:

```bash
python rebuild.py
```

4. Refresh `index.html`.

`python build.py` also rebuilds `poems-data.js` and regenerates `index.html`.

## Hosting

This is a static site. Serve the repository root as-is (for example on Render as a static site) so `index.html` can load `poems-data.js`, `fonts/`, and `paintings/`.
