import {
  createPixelCanvas, autoFit, bindTouchPad, createInput, createScenes, createParticles, createJuice, createAudio, createCrt, createRuntime,
} from '../engine';
import type { FitArea, PixelCanvas } from '../engine';
import { W, H } from './theme';

const HOLD_SCALE = 3;

function px(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function shellChrome(shell: HTMLElement, canvas: HTMLCanvasElement): FitArea {
  const style = getComputedStyle(shell);
  const kids = Array.from(shell.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
  const stacked = kids.reduce((sum, el) => sum + el.offsetHeight, 0) + px(style.rowGap) * Math.max(0, kids.length - 1);
  const widest = kids.reduce((most, el) => (el.contains(canvas) ? Math.max(most, el.offsetWidth) : most), canvas.offsetWidth);
  return {
    width: widest - canvas.offsetWidth + px(style.paddingLeft) + px(style.paddingRight),
    height: stacked - canvas.offsetHeight + px(style.paddingTop) + px(style.paddingBottom),
  };
}

function viewportArea(pc: PixelCanvas): FitArea {
  const shell = document.getElementById('cabinet');
  const chrome = shell ? shellChrome(shell, pc.canvas) : { width: 0, height: 0 };
  const room = shell ? { width: shell.clientWidth, height: shell.clientHeight } : { width: window.innerWidth, height: window.innerHeight };
  return { width: room.width - chrome.width, height: room.height - chrome.height };
}

const TOUCH_CLASS = 'touch';

function showTouchPad(): void {
  document.documentElement.classList.add(TOUCH_CLASS);
  window.dispatchEvent(new Event('resize'));
}

function touchShell(): boolean {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (coarse) {showTouchPad();} else {window.addEventListener('touchstart', showTouchPad, { once: true, passive: true });}
  return coarse;
}

function displayDensity(): number {
  return document.documentElement.classList.contains(TOUCH_CLASS) ? window.devicePixelRatio : 1;
}

function mountCanvas(fixedScale: boolean): PixelCanvas {
  const pc = createPixelCanvas({ width: W, height: H, scale: HOLD_SCALE, parent: document.getElementById('screen') });
  if (!fixedScale) {autoFit(pc, () => viewportArea(pc), undefined, displayDensity);}
  return pc;
}

export function createApp(fixedScale = false) {
  const touch = !fixedScale && touchShell();
  const pc = mountCanvas(fixedScale);
  const audio = createAudio();
  const input = createInput(
    [{ button: 'A', label: 'select' }, { button: 'B', label: 'back / gear' }, { button: 'PAUSE', label: 'pause' }],
    { onFirstKey: () => { audio.unlock(); }, touch },
  );
  bindTouchPad(input);
  window.addEventListener('pointerup', () => { audio.unlock(); });
  const scenes = createScenes();
  const particles = createParticles({ width: W, height: H, ambient: 'embers' });
  const juice = createJuice();
  const crt = createCrt();
  const runtime = createRuntime();
  return { pc, audio, input, scenes, particles, juice, crt, runtime };
}

export type App = ReturnType<typeof createApp>;
