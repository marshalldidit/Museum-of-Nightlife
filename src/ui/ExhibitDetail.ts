import type { Exhibit } from '../data/types';

/** Enlarged artifact view (PRD §3.5 steps 10–12). */
export class ExhibitDetail {
  private el: HTMLElement;
  private img: HTMLImageElement;
  private fallback: HTMLElement;
  private returnFocus: Element | null = null;
  private openId: string | null = null;

  constructor(root: HTMLElement, private onRequestClose: () => void) {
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
          <div class="detail__fallback" hidden>Image unavailable</div>
        </figure>
        <div class="detail__text">
          <p class="detail__tag"></p>
          <h2 id="detail-title" class="detail__title"></h2>
          <p class="detail__meta"></p>
          <p class="detail__placeholder" hidden>Placeholder — not an authentic historical artifact</p>
          <p class="detail__desc"></p>
          <dl class="detail__credits"></dl>
          <button type="button" class="detail__close" data-close>Close <kbd>Esc</kbd></button>
        </div>
      </div>`;
    root.appendChild(this.el);

    this.img = this.el.querySelector('.detail__img')!;
    this.fallback = this.el.querySelector('.detail__fallback')!;
    this.img.addEventListener('error', () => {
      this.img.hidden = true;
      this.fallback.hidden = false;
    });
    this.el.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', () => this.onRequestClose()));
  }

  get isOpen(): boolean {
    return this.openId !== null;
  }

  open(ex: Exhibit): void {
    this.openId = ex.id;
    this.returnFocus = document.activeElement;
    const q = <T extends HTMLElement>(s: string) => this.el.querySelector<T>(s)!;

    this.img.hidden = false;
    this.fallback.hidden = true;
    this.img.src = ex.artifact.imageUrl;
    this.img.alt = ex.artifact.altText;
    q('.detail__tag').textContent = `${ex.label} · ${ex.artifact.title}`;
    q('.detail__title').textContent = ex.venueName;
    q('.detail__meta').textContent = `${ex.era} — ${ex.genres.join(', ')}`;
    q('.detail__placeholder').hidden = !ex.artifact.isPlaceholder;
    q('.detail__desc').textContent = ex.description;
    q('.detail__credits').innerHTML = '';
    const credits: [string, string][] = [
      ['Artifact', ex.artifact.credit],
      ['Sound', `${ex.audio.title}. ${ex.audio.credit}`],
    ];
    for (const [k, v] of credits) {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      q('.detail__credits').append(dt, dd);
    }

    this.el.hidden = false;
    this.el.dataset.theme = ex.lightingConfiguration.frameStyle;
    requestAnimationFrame(() => this.el.classList.add('is-open'));
    q<HTMLButtonElement>('.detail__close').focus({ preventScroll: true });
  }

  close(): void {
    if (!this.openId) return;
    this.openId = null;
    this.el.classList.remove('is-open');
    window.setTimeout(() => {
      if (!this.openId) this.el.hidden = true;
    }, 300);
    if (this.returnFocus instanceof HTMLElement) this.returnFocus.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
  }
}
