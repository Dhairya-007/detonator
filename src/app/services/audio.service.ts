import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AudioService {
  private ac: AudioContext | null = null;

  private ctx(): AudioContext | null {
    if (!this.ac && typeof window !== 'undefined' && 'AudioContext' in window) {
      this.ac = new AudioContext();
    }
    return this.ac;
  }

  private beep(freq = 440, dur = 0.08, type: OscillatorType = 'square', vol = 0.05) {
    const ac = this.ctx(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  }

  click() { this.beep(900, 0.04, 'square', 0.04); }
  ok()    { this.beep(660, 0.08); this.beep(990, 0.12); setTimeout(() => this.beep(1320, 0.16), 80); }
  bad()   { this.beep(180, 0.18, 'sawtooth', 0.08); }
  hint()  { this.beep(520, 0.06, 'sine', 0.04); setTimeout(() => this.beep(720, 0.06, 'sine', 0.04), 70); }

  boom() {
    const ac = this.ctx(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 120;
    o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 1);
    g.gain.value = 0.25; g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.2);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 1.2);
  }
}
