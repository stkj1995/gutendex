const API_BASE = 'https://gutendex.com/books/';
const listEl = document.getElementById('books-list');
const loadMoreBtn = document.getElementById('load-more');
const errorEl = document.getElementById('error');

let nextUrl = API_BASE; // starter ved første side

// Escape for at undgå XSS
function escapeHtml(str){
  return String(str || '')
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}

async function fetchAndRender(url){
  if(!url) return;
  try{
    loadMoreBtn.disabled = true;
    errorEl.hidden = true;

    const res = await fetch(url);
    if(!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const books = data.results || (Array.isArray(data) ? data : []);
    nextUrl = data.next; // Gutendex returnerer next/previous
    renderBooks(books);

    // show/hide load more
    loadMoreBtn.style.display = nextUrl ? 'inline-block' : 'none';
  }catch(err){
    console.error(err);
    errorEl.textContent = 'Der skete en fejl ved hentning: ' + err.message;
    errorEl.hidden = false;
    // tip: hvis fetch fejler pga. CORS, se noterne nedenfor
  }finally{
    loadMoreBtn.disabled = false;
  }
}

function findUrlByMime(formats, prefix){
  // formats er et objekt: mime -> url
  if(!formats) return null;
  for(const [mime, url] of Object.entries(formats)){
    if(mime && mime.startsWith(prefix) && url){
      return url;
    }
  }
  return null;
}

function renderBooks(books){
  for(const book of books){
    const title = book.title || 'Untitled';
    const authors = (Array.isArray(book.authors) && book.authors.length)
      ? book.authors.map(a => a.name).join(', ')
      : 'Ukendt forfatter';

    // Beskrivelse: tjek flere mulige felter — krav: "if more than one use the first, else fall back"
    let description = '';
    if(book.description){
      description = Array.isArray(book.description) ? book.description[0] : book.description;
    } else if(book.excerpt){
      description = Array.isArray(book.excerpt) ? book.excerpt[0] : book.excerpt;
    } else if(book.subjects && book.subjects.length){
      description = book.subjects.join(', ');
    } else {
      description = 'Ingen beskrivelse tilgængelig.';
    }
    // kort tekst
    if(description.length > 500) description = description.slice(0, 500) + '...';

    // cover: find image/* i formats, fallback til placeholder
    const cover = findUrlByMime(book.formats, 'image/') || 'data:image/svg+xml;utf8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect fill="#eee" width="100%" height="100%"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#999">No cover</text></svg>`
    );

    // link til HTML-version: find text/html i formats, ellers fallback til Gutenberg bogside
    const htmlUrl = findUrlByMime(book.formats, 'text/html') || `https://www.gutenberg.org/ebooks/${book.id}`;

    // bygge kortet
    const article = document.createElement('article');
    article.className = 'book-card';
    article.innerHTML = `
      <div class="cover">
        <img loading="lazy" src="${escapeHtml(cover)}" alt="Cover: ${escapeHtml(title)}">
      </div>
      <div class="meta">
        <h2>${escapeHtml(title)}</h2>
        <h3>${escapeHtml(authors)}</h3>
        <p class="desc">${escapeHtml(description)}</p>
        <p><a href="${escapeHtml(htmlUrl)}" target="_blank" rel="noopener">Read online</a></p>
      </div>
    `;
    listEl.appendChild(article);
  }
}

// "Load more" håndtering
loadMoreBtn.addEventListener('click', () => {
  if(nextUrl) fetchAndRender(nextUrl);
});

// start
fetchAndRender(nextUrl);
