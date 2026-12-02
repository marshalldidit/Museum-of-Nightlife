export type InputAction =
  | 'forward'
  | 'back'
  | 'turnLeft'
  | 'turnRight'
  | 'inspect'
  | 'close'
  | 'toggleMute'
  | 'toggleDebug'
  | 'toggleHelp';

const KEYMAP: Record<string, InputAction> = {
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
  private enabled = false;

  constructor(private onAction: (action: InputAction, e: KeyboardEvent) => void) {
    window.addEventListener('keydown', this.onKeyDown);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return;
    const action = KEYMAP[e.key];
    if (!action) return;

    // Let focused form controls keep their own keys (e.g. the volume slider).
    const t = e.target as HTMLElement | null;
    const inControl = t && (t.tagName === 'INPUT' || t.tagName === 'BUTTON' || t.tagName === 'SELECT');
    if (inControl && action !== 'close' && action !== 'toggleMute') {
      if (t.tagName === 'INPUT' && (action === 'turnLeft' || action === 'turnRight' || action === 'forward' || action === 'back')) return;
      if (t.tagName === 'BUTTON' && action === 'inspect') return;
    }

    e.preventDefault();
    this.onAction(action, e);
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
