/** Mute toggle + master volume (PRD §3.3 Controls). */
export class AudioControls {
  private el: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private slider: HTMLInputElement;

  constructor(
    root: HTMLElement,
    initialVolume: number,
    handlers: { onMute: () => void; onVolume: (v: number) => void; onHelp: () => void },
  ) {
    this.el = document.createElement('div');
    this.el.className = 'controls';
    this.el.innerHTML = `
      <button type="button" class="controls__btn controls__mute" aria-pressed="false" title="Mute (M)">
        <span class="controls__icon" aria-hidden="true"></span><span class="controls__label">Sound on</span>
      </button>
      <label class="controls__volume">
        <span class="visually-hidden">Master volume</span>
        <input type="range" min="0" max="100" step="1" value="${Math.round(initialVolume * 100)}" />
      </label>
      <button type="button" class="controls__btn controls__help" title="Controls (H)" aria-label="Show controls">?</button>`;
    root.appendChild(this.el);

    this.muteBtn = this.el.querySelector('.controls__mute')!;
    this.slider = this.el.querySelector('input')!;
    this.muteBtn.addEventListener('click', () => {
      handlers.onMute();
      this.muteBtn.blur();
    });
    this.el.querySelector('.controls__help')!.addEventListener('click', (e) => {
      handlers.onHelp();
      (e.currentTarget as HTMLElement).blur();
    });
    this.slider.addEventListener('input', () => handlers.onVolume(Number(this.slider.value) / 100));
    // Return arrow keys to navigation after using the slider with a pointer.
    this.slider.addEventListener('pointerup', () => this.slider.blur());
  }

  show(): void {
    this.el.classList.add('is-visible');
  }

  setMuted(muted: boolean): void {
    this.muteBtn.setAttribute('aria-pressed', String(muted));
    this.muteBtn.classList.toggle('is-muted', muted);
    this.muteBtn.querySelector('.controls__label')!.textContent = muted ? 'Muted' : 'Sound on';
  }
}
