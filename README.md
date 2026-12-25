# স্থিরচিত্র · Snapshot

**স্থিরচিত্র** (*Snapshot*) is a Bengali poetry book by **Sushen Biswas** (সুশেন বিশ্বাস). It contains **173 poems** in **four volumes** (খণ্ড), presented as an interactive flip-through reader with a pure-Bengali, minimalist layout.

Each poem opens as a two-page spread: a facing painting page on the left, and the poem on the right. Poem pages show the full Bengali text at a uniform 20px size, with no book title or large heading; long poems scroll. A compact bottom line (`কবিতা N · date`) sits beside the centred Bengali page number. Painting pages keep the painting name low on the page; when no image exists the page is otherwise empty, and when `paintings/NNN.jpg` is present the painting appears above its name. **17 Facebook paintings** are included. On narrow screens the painting appears above the poem.

The book is grouped into:

- **প্রথম খণ্ড · স্থিরচিত্র** — poems 001–122
- **দ্বিতীয় খণ্ড · কাঠগোলাপ** — poems 123–137
- **তৃতীয় খণ্ড · আফ্রোদিতি** — poems 138–166
- **চতুর্থ খণ্ড · মোসাদ্দেকের রানী** — poems 167–173

Each volume has a title page, and the table of contents is grouped by volume. Poems use BenSen Handwriting at a uniform 20px size; cover, title, and volume pages use Galada. Dates, page numbers, and reader controls are in Bengali.

## Read the book

Open `index.html` in a browser. For a local preview, serve the repository root so the included paintings and fonts load:

**Windows:** double-click `open_book.bat`. It starts a local server and opens [http://localhost:8000](http://localhost:8000).

**Any system with Python:**

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

You can also open `index.html` directly from the file system in Chrome or Edge. Some browsers may not load folder paintings from `file://`; use the local server if images do not appear.

### Controls

- **পরের / আগের**, side arrows, Left/Right arrow keys, PageUp/PageDown, swipe on touch screens
- **Home** for the cover, **End** for the last page
- **কবিতা** box: type a poem number (Bengali or English digits) and press Enter
- **সূচিপত্র**: contents drawer, grouped by volume, with search by title or number
- **অ− / অ+**: text size
- Theme button: cream / sepia / night
- **মুদ্রণ**: print or save as PDF, A5, one book page per sheet

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Interactive flip-through reader |
| `poems-data.js` | Compiled data for all 173 poems, volume labels, and the 17 painting paths |
| `poems/` | Individual Markdown files, `001_….md` … `173_….md` |
| `paintings/` | Facing paintings named by poem number; 17 images are included |
| `fonts/` | Bundled fonts: BenSen Handwriting, Galada, Noto Serif Bengali, Noto Sans Bengali |
| `rebuild.py` | Rebuilds `poems-data.js` from `poems/*.md` and `paintings/` |
| `build.py` | Runs `rebuild.py` and regenerates `index.html` from `src/template.html` |
| `open_book.bat` | Windows double-click local server launcher |
| `src/` | Reader template and build patches |

## Included paintings

These poem numbers currently have images in `paintings/`:

`001`, `012`, `013`, `017`, `085`, `124`, `126`, `127`, `128`, `129`, `131`, `132`, `133`, `134`, `135`, `136`, `137`.

## Adding paintings

Save each painting in `paintings/`, named after the poem number:

```text
001.jpg   → facing poem 001 (জলতীর্থের আগুন চাপা গায়)
002.jpg   → facing poem 002
…
173.jpg   → facing poem 173
```

`.png`, `.webp`, and `.jpeg` also work. Refresh `index.html` after adding files. Run `python rebuild.py` if you want the new paths written into `poems-data.js`; the reader can also find folder images on its own. See `paintings/README.txt` for details.

## Adding or editing poems

1. Put Markdown files in `poems/`, named with a three-digit number, for example `174_শিরোনাম.md`.
2. Use this format:

```markdown
# শিরোনাম

*৩ নভেম্বর*

খণ্ড: প্রথম খণ্ড — স্থিরচিত্র

প্রথম লাইন
দ্বিতীয় লাইন
-- সু
```

English date lines such as `*November 3*` are converted to Bengali when you rebuild. The `খণ্ড:` line assigns the poem to a volume.

3. Rebuild the compiled data:

```bash
python rebuild.py
```

4. Refresh `index.html`.

`python build.py` also rebuilds `poems-data.js` and regenerates `index.html`.

## Hosting

This is a static site. Serve the repository root as-is (for example on Render as a static site) so `index.html` can load `poems-data.js`, `fonts/`, and `paintings/`.
