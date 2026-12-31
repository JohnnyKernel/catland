// The reading room: free set readings, a screenful at a time, with the place remembered.
const PAGE = 1800;

export function createLibrary({ root, list, reader, title, text, info, prev, next, back, onOpen }) {
  let books = null, book = null, pages = [], at = 0;
  const KEY = 'catland-read';
  const places = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
  const remember = () => localStorage.setItem(KEY, JSON.stringify({ ...places(), [book.slug]: at }));

  // whole lines go on a page, so verse keeps its shape
  function paginate(body) {
    const out = [];
    let page = '';
    for (const line of body.split('\n')) {
      if (page.length > PAGE && (line.trim() === '' || page.length > PAGE * 1.6)) { out.push(page.trim()); page = ''; }
      page += line + '\n';
    }
    if (page.trim()) out.push(page.trim());
    return out;
  }

  function show() {
    text.textContent = pages[at];
    info.textContent = `Strona ${at + 1} z ${pages.length}`;
    prev.disabled = at === 0; next.disabled = at === pages.length - 1;
    root.scrollTop = 0;
  }

  async function read(b) {
    const res = await fetch(`books/${b.slug}.txt`);
    if (!res.ok) return;
    const raw = await res.text(), cut = raw.lastIndexOf('\n-----\n');
    book = b;
    pages = paginate(cut > 0 ? raw.slice(0, cut) : raw);
    if (cut > 0) pages.push(raw.slice(cut + 7).trim());   // the library's licence note
    at = Math.min(places()[b.slug] ?? 0, pages.length - 1);
    title.textContent = `${b.author}, ${b.title}`;
    list.hidden = true; reader.hidden = false;
    show();
  }

  function shelf() {
    list.hidden = false; reader.hidden = true;
    const saved = places();
    list.replaceChildren(...books.map(b => {
      const button = document.createElement('button');
      button.className = 'opt';
      button.textContent = `${b.author}: ${b.title}${saved[b.slug] ? `  (strona ${saved[b.slug] + 1})` : ''}`;
      button.onclick = () => read(b);
      return button;
    }));
  }

  prev.onclick = () => { at--; remember(); show(); };
  next.onclick = () => { at++; remember(); show(); };
  back.onclick = () => { if (reader.hidden) root.hidden = true; else shelf(); };

  return {
    async open() {
      books ??= await (await fetch('books/index.json')).json();
      onOpen?.();
      root.hidden = false;
      shelf();
    },
  };
}
