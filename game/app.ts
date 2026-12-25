import {
  createPixelCanvas, autoFit, fitDisplay, fillDisplay, bindTouchPad, createInput, createScenes, createParticles, createJuice, createAudio, createCrt, createRuntime,
} from '../engine';
import type { DisplayFit, FitArea, PixelCanvas } from '../engine';
import { W, H } from './theme';
import { noop } from './lookup';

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

function shellFit(logical: FitArea, area: FitArea): DisplayFit {
  const touch = document.documentElement.classList.contains(TOUCH_CLASS);
  return touch ? fillDisplay(logical, area, window.devicePixelRatio) : fitDisplay(logical, area);
}

interface OrientationLock { lock(orientation: 'landscape'): Promise<void> }

function canLock(orientation: object): orientation is OrientationLock {
  return 'lock' in orientation && typeof orientation.lock === 'function';
}

function goFullscreen(): void {
  const root = document.documentElement;
  if (!document.fullscreenEnabled || document.fullscreenElement) {return;}
  root.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (canLock(screen.orientation) ? screen.orientation.lock('landscape') : undefined))
    .catch(noop);
}

function offerFullscreen(touch: boolean): void {
  if (!document.fullscreenEnabled) {return;}
  document.documentElement.classList.add('can-fullscreen');
  document.getElementById('fullscreen')?.addEventListener('click', goFullscreen);
  if (touch) {window.addEventListener('pointerup', goFullscreen, { once: true });}
}

function mountCanvas(fixedScale: boolean): PixelCanvas {
  const pc = createPixelCanvas({ width: W, height: H, scale: HOLD_SCALE, parent: document.getElementById('screen') });
  if (!fixedScale) {autoFit(pc, () => viewportArea(pc), shellFit);}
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
  if (!fixedScale) {offerFullscreen(touch);}
  const scenes = createScenes();
  const particles = createParticles({ width: W, height: H, ambient: 'embers' });
  const juice = createJuice();
  const crt = createCrt();
  const runtime = createRuntime();
  return { pc, audio, input, scenes, particles, juice, crt, runtime };
}

export type App = ReturnType<typeof createApp>;
