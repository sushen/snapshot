# স্থিরচিত্র · Snapshot

**Live on Render:** [https://sthirchitro-reader.onrender.com](https://sthirchitro-reader.onrender.com)

**স্থিরচিত্র** (*Snapshot*) is a Bengali poetry book by **Sushen Biswas** (সুশেন বিশ্বাস (সু)). It contains **173 poems** in **four volumes**, presented as an interactive flip-through reader.

The book opens directly onto a two-page spread: a minimal title page (`স্থিরচিত্র`, one horizontal line, and `সুশেন বিশ্বাস (সু)`) facing the grouped table of contents. Each poem then opens as a two-page spread: a facing painting on the left, and the poem on the right with its original line breaks, number, and date. Poem text uses **BenSen Handwriting** at a uniform 20px size. The title page and volume openers use **Galada**. On narrow screens the painting appears above the poem.

## Read the book

Serve the repository root with the included Node server. Locally, every poem stays open for the author’s preview.

**Windows:** double-click `open_book.bat`. It starts `server.mjs` when Node is available and opens [http://localhost:8000](http://localhost:8000). To test the bKash paywall locally, double-click `open_book_with_payment.bat`, which starts the same server with `PAYWALL=1` on port `8001` and opens [http://localhost:8001](http://localhost:8001).

**Any system with Node 20.12+:**

```bash
node server.mjs
```

Then open [http://localhost:8000](http://localhost:8000).

You can also open `index.html` directly from the file system in Chrome or Edge. Some browsers will not load folder paintings from `file://`; use the local server for the full book.

### Controls

- **পরের / আগের**, side arrows, Left/Right arrow keys, PageUp/PageDown, swipe on touch screens
- **Home** for the title page and contents, **End** for the last page
- **কবিতা** box: type a poem number (Bengali or English digits) and press Enter
- **সূচিপত্র**: contents drawer with search by title, line, or number
- **অ− / অ+**: text size
- Theme button: cream / sepia / night
- **মুদ্রণ**: print or save as PDF, A5, one book page per sheet

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Interactive flip-through reader |
| `poems-data.js` | Compiled data for all 173 poems (loaded by `index.html`) |
| `poems/` | Individual Markdown files, `001_….md` … `173_….md` |
| `paintings/` | Facing paintings, named by poem number (`001.jpg`, `012.jpg`, …) |
| `fonts/` | BenSen Handwriting, Galada, and Noto Bengali fallbacks |
| `server.mjs` | Zero-dependency Node reader and bKash payment server |
| `payment/` | bKash QR image and Google Apps Script verifier (`Preview.gs`) |
| `rebuild.py` | Rebuilds `poems-data.js` from `poems/*.md` and `paintings/` |
| `build.py` | Runs `rebuild.py` and regenerates `index.html` from `src/template.html` |
| `open_book.bat` | Windows double-click local server launcher |
| `render.yaml` | Render web-service Blueprint for the paywalled reader |
| `.env.example` | Payment and server settings |
| `src/` | Reader template and build patches |

## Adding paintings

Save each painting in `paintings/`, named after the poem number:

```text
001.jpg   → facing poem 001 (জলতীর্থের আগুন চাপা গায়)
002.jpg   → facing poem 002
…
173.jpg   → facing poem 173
```

`.png`, `.webp`, and `.jpeg` also work. Refresh `index.html` after adding files. Run `python rebuild.py` if you want the compiled painting list updated. See `paintings/README.txt` for details.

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

3. Rebuild the compiled data:

```bash
python rebuild.py
```

4. Refresh `index.html`.

`python build.py` also rebuilds `poems-data.js` and regenerates `index.html`.

## bKash payment (v5)

The payment flow is ported from [sushen/Ananda-Kanan](https://github.com/sushen/Ananda-Kanan).

- Locally, all 173 poems stay open. To test the paywall: `PAYWALL=1 node server.mjs`, then `/admin` if `ADMIN_SECRET` is set (username `admin`).
- On Render (`RENDER=true`), the first 5 poems are free. Later poems unlock by volume after bKash payment and TrxID review. Each volume is ৳150, sent to bKash `01725588360`.
- Copy `.env.example` to `.env` for local settings. Never commit `.env`, `data/`, or `node_modules/`.
- `PAYMENT_BACKEND=apps-script` uses Google Apps Script (`payment/Preview.gs`). `PAYMENT_BACKEND=local` uses `data/payments.json` and `/admin`.

## Hosting

Deploy as a Node web service (see `render.yaml`) so `server.mjs` can serve the book and enforce the paywall. Bind to `0.0.0.0:$PORT`. Set `READER_PAYMENT_TICKET`, `APPS_SCRIPT_URL`, and `ADMIN_SECRET` in the Render dashboard.
