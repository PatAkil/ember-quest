import type { ControlName, Input } from './input';

const CONTROLS: readonly ControlName[] = ['A', 'B', 'PAUSE', 'UP', 'DOWN', 'LEFT', 'RIGHT'];

function controlOf(el: Element): ControlName | undefined {
  const name = el.getAttribute('data-control');
  return CONTROLS.find((control) => control === name);
}

function wire(el: HTMLElement, control: ControlName, input: Input): () => void {
  const set = (isDown: boolean): void => {
    el.classList.toggle('down', isDown);
    input.setControl(control, isDown);
  };
  const onDown = (e: PointerEvent): void => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    set(true);
  };
  const onUp = (e: Event): void => {
    e.preventDefault();
    set(false);
  };
  const onMenu = (e: Event): void => { e.preventDefault(); };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('contextmenu', onMenu);
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('contextmenu', onMenu);
  };
}

export function bindTouchPad(input: Input, root: ParentNode = document): () => void {
  const unwire: (() => void)[] = [];
  root.querySelectorAll<HTMLElement>('[data-control]').forEach((el) => {
    const control = controlOf(el);
    if (control) {unwire.push(wire(el, control, input));}
  });
  return () => { unwire.forEach((off) => { off(); }); };
}
