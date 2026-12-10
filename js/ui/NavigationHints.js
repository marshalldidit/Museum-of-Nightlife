/**
 * Quiet contextual hints: a caption naming what you're facing / what's
 * nearby, plus a collapsible key legend shown on first entry.
 */
export class NavigationHints {
  caption;
  legend;
  toast;
  toastTimer = 0;
  legendTimer = 0;

  constructor(root) {
    this.caption = document.createElement('div');
    this.caption.className = 'caption';
    this.caption.setAttribute('aria-live', 'polite');
    root.appendChild(this.caption);

    this.legend = document.createElement('aside');
    this.legend.className = 'legend';
    this.legend.setAttribute('aria-label', 'Keyboard controls');
    this.legend.innerHTML = `
      <ul>
        <li><kbd>↑</kbd><kbd>↓</kbd> walk the hallway</li>
        <li><kbd>←</kbd><kbd>→</kbd> turn to face a wall</li>
        <li><kbd>Enter</kbd> inspect the artifact you face</li>
        <li><kbd>Esc</kbd> close · <kbd>M</kbd> mute · <kbd>H</kbd> this help</li>
      </ul>`;
    root.appendChild(this.legend);

    this.toast = document.createElement('div');
    this.toast.className = 'toast';
    this.toast.setAttribute('role', 'status');
    root.appendChild(this.toast);
  }

  showLegend(autoHideMs = 0) {
    this.legend.classList.add('is-visible');
    window.clearTimeout(this.legendTimer);
    if (autoHideMs) this.legendTimer = window.setTimeout(() => this.hideLegend(), autoHideMs);
  }

  hideLegend() {
    this.legend.classList.remove('is-visible');
  }

  toggleLegend() {
    if (this.legend.classList.contains('is-visible')) this.hideLegend();
    else this.showLegend();
  }

  /** Caption under the reticle. Pass null to hide. */
  setCaption(html) {
    if (html === null) {
      this.caption.classList.remove('is-visible');
      return;
    }
    if (this.caption.innerHTML !== html) this.caption.innerHTML = html;
    this.caption.classList.add('is-visible');
  }

  flash(text, ms = 1600) {
    this.toast.textContent = text;
    this.toast.classList.add('is-visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('is-visible'), ms);
  }
}
