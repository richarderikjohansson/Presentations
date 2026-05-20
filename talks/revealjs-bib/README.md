# Reveal.js + BibTeX Bibliography

Automatic citations in your HTML-based Reveal.js presentation.

## Project structure

```
revealjs-bib/
├── index.html                    ← your presentation
├── refs.bib                      ← your BibTeX references
└── plugin/
    └── bibliography/
        └── bibliography.js       ← the citation plugin
```

## How to run

Because the plugin fetches `refs.bib` via HTTP, you **must** serve the
folder with a local web server — opening `index.html` directly as a
`file://` URL will fail (CORS restriction).

```bash
# Python 3 (simplest)
python3 -m http.server 8000

# Node.js
npx serve .

# PHP
php -S localhost:8000
```

Then open: http://localhost:8000

## How to add citations

1. **Add an entry to `refs.bib`** using standard BibTeX format.

2. **Cite it in a slide** using the `<cite>` tag:
   ```html
   <p>This was shown by recent work <cite key="smith2023"></cite>.</p>
   ```
   The plugin replaces the tag with `[1]`, `[2]`, etc. in order of first
   appearance.

3. **Add a References slide** with an empty `.bibliography` div:
   ```html
   <section>
     <h2>References</h2>
     <div class="bibliography"></div>
   </section>
   ```
   The plugin fills this automatically with all cited entries.

## Supported BibTeX entry types

| Type             | Example fields                                         |
|------------------|--------------------------------------------------------|
| `@article`       | author, title, journal, year, volume, number, pages   |
| `@book`          | author, title, publisher, address, year               |
| `@inproceedings` | author, title, booktitle, year, pages, publisher      |
| others           | rendered with a generic fallback format               |

DOI fields are automatically linked.

## Styling citations

Edit the `<style>` block in `index.html`:

- `cite[key]` — inline citation markers (the `[1]` superscripts)
- `.bibliography` — the reference list container
- `.bib-num` — the `[1]`, `[2]` labels in the reference list
