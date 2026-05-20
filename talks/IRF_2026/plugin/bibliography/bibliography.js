/**
 * Reveal.js Bibliography Plugin
 * Parses a .bib file and resolves <cite key="..."> tags in slides.
 * Populates any element with class="bibliography" with the reference list.
 *
 * Usage:
 *   Reveal.initialize({ plugins: [RevealBibliography], bibliography: { bibtex: 'refs.bib' } });
 *   In slides: <cite key="smith2023"></cite>
 *   References slide: <div class="bibliography"></div>
 */

const RevealBibliography = {
  id: 'bibliography',

  init(deck) {
    const config = deck.getConfig().bibliography || {};
    const bibtexFile = config.bibtex || 'refs.bib';
    const style = config.style || 'apa';

    fetch(bibtexFile)
      .then(r => {
        if (!r.ok) throw new Error(`Could not load ${bibtexFile}: ${r.status}`);
        return r.text();
      })
      .then(text => {
        const entries = parseBibtex(text);
        applyCitations(entries, style);
      })
      .catch(err => {
        console.error('[bibliography]', err);
        document.querySelectorAll('.bibliography').forEach(el => {
          el.innerHTML = `<p style="color:red">⚠ Could not load ${bibtexFile}. Serve via a local HTTP server (e.g. <code>python3 -m http.server</code>).</p>`;
        });
      });
  }
};

/* ── BibTeX parser ────────────────────────────────────────────── */
function parseBibtex(text) {
  const entries = {};
  // Strip comments
  text = text.replace(/%[^\n]*/g, '');

  const entryRe = /@(\w+)\s*\{\s*([^,]+)\s*,([^@]*)\}/gs;
  let m;
  while ((m = entryRe.exec(text)) !== null) {
    const type = m[1].toLowerCase();
    const key  = m[2].trim();
    const body = m[3];
    const fields = {};
    const fieldRe = /(\w+)\s*=\s*(?:\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}|"([^"]*)"|([\w\d]+))/g;
    let fm;
    while ((fm = fieldRe.exec(body)) !== null) {
      fields[fm[1].toLowerCase()] = (fm[2] ?? fm[3] ?? fm[4] ?? '').trim();
    }
    entries[key] = { type, key, ...fields };
  }
  return entries;
}

/* ── Formatters ───────────────────────────────────────────────── */
function formatAuthors(authorStr, short = false) {
  if (!authorStr) return 'Unknown';
  const authors = authorStr.split(/\s+and\s+/i).map(a => a.trim());
  if (short && authors.length > 2) return formatOneAuthor(authors[0]) + ' et al.';
  return authors.map(formatOneAuthor).join(', ');
}

function formatOneAuthor(a) {
  // "Last, First" or "First Last"
  if (a.includes(',')) {
    const [last, first] = a.split(',').map(s => s.trim());
    return `${last}, ${initials(first)}`;
  }
  const parts = a.split(' ');
  const last = parts.pop();
  return `${last}, ${initials(parts.join(' '))}`;
}

function initials(name) {
  return name.split(' ').map(p => p[0] ? p[0] + '.' : '').join(' ');
}

function formatEntry(e, index, style) {
  const num = `[${index}]`;
  const authors = formatAuthors(e.author);
  const year = e.year ? `(${e.year})` : '';
  const title = e.title || 'Untitled';
  const doi = e.doi ? ` <a href="https://doi.org/${e.doi}" target="_blank">doi:${e.doi}</a>` : '';

  if (e.type === 'article') {
    const journal = e.journal ? `<em>${e.journal}</em>` : '';
    const vol = e.volume ? `, ${e.volume}` : '';
    const num2 = e.number ? `(${e.number})` : '';
    const pages = e.pages ? `, ${e.pages}` : '';
    return `<span class="bib-num">${num}</span> ${authors} ${year}. ${title}. ${journal}${vol}${num2}${pages}.${doi}`;
  }
  if (e.type === 'book') {
    const pub = e.publisher ? `${e.publisher}` : '';
    const addr = e.address ? `, ${e.address}` : '';
    return `<span class="bib-num">${num}</span> ${authors} ${year}. <em>${title}</em>. ${pub}${addr}.${doi}`;
  }
  if (e.type === 'inproceedings' || e.type === 'conference') {
    const book = e.booktitle ? `In <em>${e.booktitle}</em>` : '';
    const pages = e.pages ? ` (pp. ${e.pages})` : '';
    const pub = e.publisher ? `. ${e.publisher}` : '';
    return `<span class="bib-num">${num}</span> ${authors} ${year}. ${title}. ${book}${pages}${pub}.${doi}`;
  }
  // Generic fallback
  return `<span class="bib-num">${num}</span> ${authors} ${year}. ${title}.${doi}`;
}

function shortCite(e, index) {
  const authors = (e.author || '').split(/\s+and\s+/i);
  const first = authors[0];
  const last = first.includes(',') ? first.split(',')[0].trim()
             : first.split(' ').pop();
  const year = e.year || '??';
  const etAl = authors.length > 1 ? ' et al.' : '';
  return `(${last}${etAl}, ${year})`;
}

/* ── DOM wiring ───────────────────────────────────────────────── */
function applyCitations(entries, style) {
  // Collect all cited keys in document order to assign numbers
  const citeEls = Array.from(document.querySelectorAll('cite[key]'));
  const ordered = [];   // keys in first-appearance order
  const keyToIndex = {};

  citeEls.forEach(el => {
    const key = el.getAttribute('key');
    if (!keyToIndex.hasOwnProperty(key)) {
      ordered.push(key);
      keyToIndex[key] = ordered.length;
    }
  });

  // Fill inline cite elements
  citeEls.forEach(el => {
    const key = el.getAttribute('key');
    const entry = entries[key];
    const idx = keyToIndex[key];
    if (!entry) {
      el.textContent = `[?${key}]`;
      el.style.color = 'red';
      return;
    }
    el.textContent = shortCite(entry, idx);
    el.title = (entry.author || '') + (entry.year ? ` (${entry.year})` : '');
    el.style.cursor = 'default';
    el.style.fontStyle = 'normal';
  });

  // Populate .bibliography containers
  document.querySelectorAll('.bibliography').forEach(container => {
    if (ordered.length === 0) {
      container.innerHTML = '<p><em>No citations found in slides.</em></p>';
      return;
    }
    const items = ordered.map((key, i) => {
      const e = entries[key];
      if (!e) return `<li><span class="bib-num">[${i+1}]</span> <span style="color:red">Unknown key: ${key}</span></li>`;
      return `<li>${formatEntry(e, i + 1, style)}</li>`;
    });
    container.innerHTML = `<ol class="bib-list">${items.join('')}</ol>`;
  });
}
