const KEYMAP = {
  ArrowUp: 'forward',
  ArrowDown: 'back',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  Enter: 'inspect',
  Escape: 'close',
  m: 'toggleMute',
  M: 'toggleMute',
  '`': 'toggleDebug',
  '?': 'toggleHelp',
  h: 'toggleHelp',
  H: 'toggleHelp',
};

/** Translates keyboard events into semantic actions. */
export class InputController {
  enabled = false;

  onAction;

  constructor(onAction) {
    this.onAction = onAction;
    window.addEventListener('keydown', this.onKeyDown);
  }

  setEnabled(on) {
    this.enabled = on;
  }

  onKeyDown = (e) => {
    if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return;
    const action = KEYMAP[e.key];
    if (!action) return;

    const t = e.target;

    // While typing in a text box (e.g. a comment), letters and arrows belong to the
    // text box. Only Escape still works, to close the panel.
    const typing =
      t &&
      (t.tagName === 'TEXTAREA' ||
        t.isContentEditable ||
        (t.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit'].includes(t.type)));
    if (typing && action !== 'close') return;

    // Let focused form controls keep their own keys (e.g. the volume slider).

    const inControl = t && (t.tagName === 'INPUT' || t.tagName === 'BUTTON' || t.tagName === 'SELECT');
    if (inControl && action !== 'close' && action !== 'toggleMute') {
      if (
        t.tagName === 'INPUT' &&
        (action === 'turnLeft' || action === 'turnRight' || action === 'forward' || action === 'back')
      )
        return;
      if (t.tagName === 'BUTTON' && action === 'inspect') return;
    }

    e.preventDefault();
    this.onAction(action, e);
  };

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
