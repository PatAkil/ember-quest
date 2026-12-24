export type ButtonName = 'A' | 'B' | 'PAUSE';

export interface ActionDecl {
  button: ButtonName;
  label: string;
}

export type ControlName = ButtonName | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const PAD_CODE: Readonly<Record<ControlName, string>> = {
  A: 'PadA', B: 'PadB', PAUSE: 'PadPause', UP: 'PadUp', DOWN: 'PadDown', LEFT: 'PadLeft', RIGHT: 'PadRight',
};

let touchHints = false;

function binding(codes: string[], keyHint: string, touchHint: string): { codes: string[]; hint: string } {
  return { codes, get hint() { return touchHints ? touchHint : keyHint; } };
}

export const BUTTON_KEY: Readonly<Record<ButtonName, { codes: string[]; hint: string }>> = {
  A: binding(['Space', 'KeyZ', PAD_CODE.A], 'SPACE', 'A'),
  B: binding(['KeyX', 'KeyC', PAD_CODE.B], 'X', 'B'),
  PAUSE: binding(['KeyP', 'Escape', PAD_CODE.PAUSE], 'P', 'P'),
};
const DIR_KEYS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 }, [PAD_CODE.LEFT]: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 }, [PAD_CODE.RIGHT]: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 }, [PAD_CODE.UP]: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 }, [PAD_CODE.DOWN]: { x: 0, y: 1 },
};
const CODE_TO_BUTTON: Record<string, ButtonName> = {};
for (const name of Object.keys(BUTTON_KEY) as ButtonName[]) {
  for (const code of BUTTON_KEY[name].codes) {CODE_TO_BUTTON[code] = name;}
}

function dirOf(codes: ReadonlySet<string>): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const code of codes) {
    const d = DIR_KEYS[code];
    if (d) {
      x += d.x;
      y += d.y;
    }
  }
  return { x: Math.sign(x), y: Math.sign(y) };
}

const OWNED = new Set<string>([...Object.keys(DIR_KEYS), ...Object.keys(CODE_TO_BUTTON)]);
export interface Input {
  readonly dir: { x: number; y: number };
  pressedDir(): { x: number; y: number };
  pressed(button: ButtonName): boolean;
  held(button: ButtonName): boolean;
  released(button: ButtonName): boolean;
  readonly actions: readonly ActionDecl[];
  setControl(control: ControlName, isDown: boolean): void;
  endFrame(): void;
  dispose(): void;
}
export interface InputOptions {
  onFirstKey?: () => void;
  target?: Window | HTMLElement;
  touch?: boolean;
}
export function createInput(actions: ActionDecl[], opts: InputOptions = {}): Input {
  const target = opts.target ?? window;
  touchHints = opts.touch ?? false;
  const down = new Set<string>();
  const justPressed = new Set<ButtonName>();
  const justReleased = new Set<ButtonName>();
  const justDir = new Set<string>();
  let firstKeySeen = false;
  const buttonDown = (button: ButtonName): boolean =>
    BUTTON_KEY[button].codes.some((code) => down.has(code));
  const press = (code: string, repeat: boolean): void => {
    if (!firstKeySeen) {
      firstKeySeen = true;
      opts.onFirstKey?.();
    }
    const button = CODE_TO_BUTTON[code];
    if (!repeat && button && !buttonDown(button)) {justPressed.add(button);}
    if (!repeat && code in DIR_KEYS && !down.has(code)) {justDir.add(code);}
    down.add(code);
  };
  const lift = (code: string): void => {
    down.delete(code);
    const button = CODE_TO_BUTTON[code];
    if (button && !buttonDown(button)) {justReleased.add(button);}
  };
  const onKeyDown = (e: KeyboardEvent): void => {
    if (OWNED.has(e.code)) {e.preventDefault();}
    touchHints = false;
    press(e.code, e.repeat);
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    if (OWNED.has(e.code)) {e.preventDefault();}
    lift(e.code);
  };
  const onBlur = (): void => {
    down.clear();
  };
  target.addEventListener('keydown', onKeyDown as EventListener);
  target.addEventListener('keyup', onKeyUp as EventListener);
  window.addEventListener('blur', onBlur);
  return {
    get dir() {
      return dirOf(down);
    },
    pressedDir() {
      return dirOf(justDir);
    },
    pressed(button) {
      return justPressed.has(button);
    },
    held(button) {
      return buttonDown(button);
    },
    released(button) {
      return justReleased.has(button);
    },
    actions,
    setControl(control, isDown) {
      touchHints = true;
      if (isDown) {press(PAD_CODE[control], false);} else {lift(PAD_CODE[control]);}
    },
    endFrame() {
      justPressed.clear();
      justReleased.clear();
      justDir.clear();
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown as EventListener);
      target.removeEventListener('keyup', onKeyUp as EventListener);
      window.removeEventListener('blur', onBlur);
    },
  };
}
export function controlHints(input: Input, only?: readonly ButtonName[]): string[] {
  const shown = only ? input.actions.filter((a) => only.includes(a.button)) : input.actions;
  return shown.map((a) => `${BUTTON_KEY[a.button].hint} ${a.label.toUpperCase()}`);
}