/**
 * Minimal entrance (PRD §3.5 / §4.1). The Enter click is the user gesture
 * that unlocks browser audio.
 */
export class EntranceScreen {
  readonly el: HTMLElement;
  private button: HTMLButtonElement;
  private status: HTMLElement;

  constructor(root: HTMLElement, onEnter: () => void) {
    this.el = document.createElement('section');
    this.el.className = 'entrance';
    this.el.setAttribute('aria-labelledby', 'entrance-title');
    this.el.innerHTML = `
      <div class="entrance__inner">
        <p class="entrance__kicker">Phase 0 · Technical proof of concept</p>
        <h1 id="entrance-title" class="entrance__title">New York City.<br/>After dark.</h1>
        <p class="entrance__lede">A museum of the places, people and sounds that defined the night.</p>
        <button class="entrance__enter" type="button" disabled>Enter Museum</button>
        <p class="entrance__status" role="status" aria-live="polite">Preparing sound…</p>
        <dl class="entrance__keys" aria-label="Controls">
          <div><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>Walk</dd></div>
          <div><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Turn</dd></div>
          <div><dt><kbd>Enter</kbd></dt><dd>Inspect</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Back</dd></div>
          <div><dt><kbd>M</kbd></dt><dd>Mute</dd></div>
        </dl>
        <p class="entrance__note">Headphones recommended. All artifacts and music are placeholders made for this prototype.</p>
      </div>`;
    root.appendChild(this.el);

    this.button = this.el.querySelector('.entrance__enter')!;
    this.status = this.el.querySelector('.entrance__status')!;
    this.button.addEventListener('click', () => {
      this.button.disabled = true;
      this.status.textContent = 'Opening the doors…';
      onEnter();
    });
  }

  setReady(): void {
    this.button.disabled = false;
    this.status.textContent = '';
    this.button.focus();
  }

  setError(msg: string): void {
    this.status.textContent = msg;
    this.button.disabled = false;
  }

  hide(): void {
    this.el.classList.add('is-leaving');
    window.setTimeout(() => this.el.remove(), 1200);
  }
}
