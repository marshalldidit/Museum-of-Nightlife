import { PLACEHOLDER_AUDIO_NOTE } from '../data/exhibits.js';
import { COMMENTS_ENABLED, fetchComments, postComment } from '../services/comments.js';;

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'guests', label: 'Guest list' },
  { id: 'photos', label: 'Photos' },
  { id: 'comments', label: 'Comments' },
];

/** Escape text before putting it into innerHTML. */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * The exhibit detail view: enlarged poster on the left, tabs on the right.
 * Opened with Enter while facing an exhibit; Escape closes it.
 */
export class ExhibitDetail {
  constructor(root, onRequestClose) {
    this.onRequestClose = onRequestClose;
    this.exhibit = null;
    this.returnFocus = null;

    this.el = document.createElement('div');
    this.el.className = 'detail';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'detail-title');
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="detail__backdrop" data-close></div>
      <div class="detail__panel">
        <figure class="detail__figure">
          <img class="detail__img" alt="" />
          <div class="detail__fallback" hidden>Poster unavailable</div>
        </figure>
        <div class="detail__text">
          <p class="detail__tag"></p>
          <h2 id="detail-title" class="detail__title"></h2>
          <p class="detail__meta"></p>
          <div class="detail__tabs" role="tablist" aria-label="Exhibit sections">
            ${TABS.map(
              (t) =>
                `<button type="button" role="tab" class="detail__tab" id="tab-${t.id}" data-tab="${t.id}" aria-controls="tabpanel-${t.id}">${t.label}</button>`,
            ).join('')}
          </div>
          ${TABS.map(
            (t) =>
              `<section class="detail__tabpanel" role="tabpanel" id="tabpanel-${t.id}" aria-labelledby="tab-${t.id}" tabindex="0" hidden></section>`,
          ).join('')}
          <button type="button" class="detail__close" data-close>Close <kbd>Esc</kbd></button>
        </div>
      </div>
      <div class="lightbox" hidden>
        <figure class="lightbox__figure">
          <img class="lightbox__img" alt="" />
          <figcaption class="lightbox__caption"></figcaption>
        </figure>
        <button type="button" class="detail__close lightbox__close">Back <kbd>Esc</kbd></button>
      </div>`;
    root.appendChild(this.el);

    this.img = this.el.querySelector('.detail__img');
    this.fallback = this.el.querySelector('.detail__fallback');
    this.lightbox = this.el.querySelector('.lightbox');

    this.img.addEventListener('error', () => {
      this.img.hidden = true;
      this.fallback.hidden = false;
    });
    this.el.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', () => this.onRequestClose()));
    this.el.querySelectorAll('.detail__tab').forEach((btn) => btn.addEventListener('click', () => this.showTab(btn.dataset.tab)));
    this.el.querySelector('.detail__tabs').addEventListener('keydown', (e) => this.onTabKey(e));
    this.lightbox.querySelector('.lightbox__close').addEventListener('click', () => this.closeLightbox());
    this.el.querySelector('#tabpanel-photos').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-photo]');
      if (btn) this.openLightbox(Number(btn.dataset.photo));
    });
  }

  get isOpen() {
    return this.exhibit !== null;
  }

  open(ex) {
    this.exhibit = ex;
    this.returnFocus = document.activeElement;
    const q = (s) => this.el.querySelector(s);

    this.img.hidden = false;
    this.fallback.hidden = true;
    this.img.src = ex.artifact.imageUrl;
    this.img.alt = ex.artifact.altText;
    q('.detail__tag').textContent = `${ex.label} · ${ex.decade}`;
    q('.detail__title').textContent = ex.venueName;
    q('.detail__meta').textContent = `${ex.years} · ${ex.genre}`;

    q('#tabpanel-overview').innerHTML = this.renderOverview(ex);
    q('#tabpanel-guests').innerHTML = this.renderGuests(ex);
    q('#tabpanel-photos').innerHTML = this.renderPhotos(ex);
    this.renderComments(ex);

    this.el.hidden = false;
    this.el.dataset.exhibit = ex.id;
    this.el.style.setProperty('--accent', ex.look.washColor);
    this.el.style.setProperty('--frame', ex.look.frame.color);
    this.showTab('overview', false);
    requestAnimationFrame(() => this.el.classList.add('is-open'));
    q('.detail__tab[data-tab="overview"]').focus({ preventScroll: true });
  }

  close() {
    if (!this.exhibit) return;
    this.exhibit = null;
    this.closeLightbox();
    this.el.classList.remove('is-open');
    window.setTimeout(() => {
      if (!this.exhibit) this.el.hidden = true;
    }, 300);
    if (this.returnFocus instanceof HTMLElement) this.returnFocus.focus({ preventScroll: true });
    else document.activeElement?.blur?.();
  }

  /** Escape closes the photo viewer first, then the detail view. Returns true if it handled the key. */
  handleEscape() {
    if (!this.lightbox.hidden) {
      this.closeLightbox();
      return true;
    }
    return false;
  }

  showTab(id, focus = true) {
    this.el.querySelectorAll('.detail__tab').forEach((btn) => {
      const on = btn.dataset.tab === id;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus({ preventScroll: true });
    });
    this.el.querySelectorAll('.detail__tabpanel').forEach((p) => (p.hidden = p.id !== `tabpanel-${id}`));
  }

  /** Left/Right arrows move between tabs (standard tab keyboard pattern). */
  onTabKey(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const ids = TABS.map((t) => t.id);
    const current = ids.indexOf(e.target.dataset.tab);
    if (current < 0) return;
    const next = (current + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
    this.showTab(ids[next]);
    e.stopPropagation();
  }

  renderOverview(ex) {
    const facts = [
      ['Years of operation', ex.years],
      ['Location', `${ex.address}`],
      ['Neighborhood', `${ex.neighborhood}, ${ex.borough}`],
      ['Genre', ex.genre],
    ];
    const a = ex.audio;
    return `
      ${ex.description ? `<p class="detail__desc">${esc(ex.description)}</p>` : ''}
      <dl class="facts">
        ${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
      </dl>
      <div class="song">
        <p class="song__label">Song</p>
        <p class="song__title">${esc(a.title)}</p>
        <p class="song__artist">${esc(a.artist)}</p>
        ${a.isPlaceholder ? `<p class="song__note">${esc(PLACEHOLDER_AUDIO_NOTE)}</p>` : ''}
      </div>
      ${ex.artifact.isPlaceholder ? '<p class="badge">Placeholder poster — final artwork coming soon</p>' : ''}
      <dl class="credits">
        <dt>Poster</dt><dd>${esc(ex.artifact.credit)}</dd>
        ${
          ex.sources.length
            ? `<dt>Sources</dt><dd><ul>${ex.sources
                .map((s) => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}</li>`)
                .join('')}</ul></dd>`
            : ''
        }
      </dl>`;
  }

  renderGuests(ex) {
    if (!ex.guestList.length) {
      return '<p class="empty">The guest list for this club is still being compiled.</p>';
    }
    return ex.guestList
      .map(
        (group) => `
        <div class="guests">
          ${group.category ? `<h3 class="guests__heading">${esc(group.category)}</h3>` : ''}
          <ul class="guests__list">${group.names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        </div>`,
      )
      .join('');
  }

  renderPhotos(ex) {
    if (!ex.photographs.length) {
      return '<p class="empty">Photographs of the club — inside and out — will appear here.</p>';
    }
    return `<ul class="photos">${ex.photographs
      .map(
        (p, i) => `
        <li>
          <button type="button" class="photos__item" data-photo="${i}" aria-label="Enlarge photo: ${esc(p.caption || ex.venueName)}">
            <img src="${esc(p.url)}" alt="${esc(p.caption || '')}" loading="lazy" />
          </button>
          ${p.caption || p.year ? `<p class="photos__caption">${esc(p.caption)}${p.year ? ` <span>${esc(p.year)}</span>` : ''}</p>` : ''}
        </li>`,
      )
      .join('')}</ul>`;
  }

  async renderComments(ex) {
    const panel = this.el.querySelector('#tabpanel-comments');
    if (!COMMENTS_ENABLED) {
      panel.innerHTML = `
        <p class="empty">Visitor comments are coming soon. You'll be able to share memories of ${esc(ex.venueName)} here.</p>`;
      return;
    }

    panel.innerHTML = `
      <form class="comment-form">
        <label class="comment-form__field">
          <span>Your memory of ${esc(ex.venueName)}</span>
          <textarea name="text" rows="4" maxlength="1000" required></textarea>
        </label>
        <label class="comment-form__field">
          <span>Name <em>(optional)</em></span>
          <input name="name" type="text" maxlength="40" autocomplete="nickname" />
        </label>
        <div class="comment-form__row">
          <button type="submit" class="comment-form__submit">Post comment</button>
          <p class="comment-form__status" role="status"></p>
        </div>
      </form>
      <div class="comments-list"><p class="empty">Loading comments…</p></div>`;

    const form = panel.querySelector('.comment-form');
    const list = panel.querySelector('.comments-list');
    const status = panel.querySelector('.comment-form__status');
    const button = panel.querySelector('.comment-form__submit');
    let shown = [];

    const draw = () => {
      list.innerHTML = shown.length
        ? `<ul class="comments">${shown.map(commentHtml).join('')}</ul>`
        : '<p class="empty">No comments yet. Be the first to share a memory.</p>';
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = form.elements.text.value.trim();
      if (!text) return;
      button.disabled = true;
      status.textContent = 'Posting…';
      try {
        const saved = await postComment(ex.id, { name: form.elements.name.value.trim(), text });
        shown = [saved, ...shown];
        draw();
        form.elements.text.value = '';
        status.textContent = 'Thanks! Your comment is posted.';
      } catch (err) {
        status.textContent = err.message;
      } finally {
        button.disabled = false;
      }
    });

    try {
      shown = await fetchComments(ex.id);
      if (this.exhibit !== ex) return; // closed or switched while loading
      draw();
    } catch (err) {
      console.warn('[comments]', err);
      list.innerHTML =
        '<p class="empty">Comments could not be loaded. They only work when the site runs through the Node server (npm start).</p>';
      form.hidden = true;
    }
  }

  openLightbox(index) {
    const p = this.exhibit?.photographs[index];
    if (!p) return;
    const img = this.lightbox.querySelector('.lightbox__img');
    img.src = p.url;
    img.alt = p.caption || '';
    this.lightbox.querySelector('.lightbox__caption').textContent = [p.caption, p.year, p.credit && `Photo: ${p.credit}`]
      .filter(Boolean)
      .join(' · ');
    this.lightbox.hidden = false;
    this.lightbox.querySelector('.lightbox__close').focus({ preventScroll: true });
  }

  closeLightbox() {
    if (this.lightbox.hidden) return;
    this.lightbox.hidden = true;
    this.el.querySelector('.detail__tab[aria-selected="true"]')?.focus({ preventScroll: true });
  }
}

/** One comment as HTML. Everything visitors typed goes through esc(). */
function commentHtml(c) {
  const date = new Date(c.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  return `<li>
    <p>${esc(c.text)}</p>
    <p class="comments__by">— ${esc(c.displayName || 'Anonymous')} · ${esc(date)}</p>
  </li>`;
}
