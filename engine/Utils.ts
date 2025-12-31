
import { Point } from '../types';

export function getDistance(p1: Point, p2: Point) {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

export function checkCircleRectCollision(cx: number, cy: number, radius: number, rx: number, ry: number, rw: number, rh: number) {
  let testX = cx;
  let testY = cy;
  if (cx < rx) testX = rx;
  else if (cx > rx + rw) testX = rx + rw;
  if (cy < ry) testY = ry;
  else if (cy > ry + rh) testY = ry + rh;
  const distX = cx - testX;
  const distY = cy - testY;
  return Math.sqrt((distX * distX) + (distY * distY)) <= radius;
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isMusicPlaying = false;

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.ctx.destination);
  }

  playShot() {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playHit() {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playText() {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  startMusic() {
    if (this.isMusicPlaying || !this.ctx || !this.masterGain) return;
    this.isMusicPlaying = true;
    const playBeat = () => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime;
      // Procedural Bass Synthwave Loop
      for (let i = 0; i < 8; i++) {
        const bt = t + i * 0.25;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i % 4 === 0 ? 55 : 41, bt);
        g.gain.setValueAtTime(0.1, bt);
        g.gain.exponentialRampToValueAtTime(0.001, bt + 0.2);
        osc.connect(g); g.connect(this.masterGain);
        osc.start(bt); osc.stop(bt + 0.2);
      }
      setTimeout(playBeat, 2000);
    };
    playBeat();
  }
}

export const audio = new AudioManager();
export function playSound(name: string) {
  if (name === 'shot') audio.playShot();
  if (name === 'hit') audio.playHit();
  if (name === 'text') audio.playText();
}
export function playMusic() { audio.init(); audio.startMusic(); }
