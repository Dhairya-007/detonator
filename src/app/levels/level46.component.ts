import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, pick, rnd, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level46',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true">
      <div class="badge cyan">PHASE {{ phase }}/5</div>
    </app-device-frame>

    <div class="module-card" [style.opacity]="phase === 1 ? 1 : 0.5">
      <h4>P1 — WIRES (cut all in ODD/EVEN order)</h4>
      <div class="wires">
        <div *ngFor="let c of colors; let i = index"
             class="wire"
             [class.cut]="p1Cuts.includes(i)"
             [style.--c]="cssColor(c)"
             (click)="cutWire(i)">
          <div class="index">{{ i + 1 }}</div>
          <div class="strand"></div>
          <div class="tag">{{ c.toUpperCase() }}</div>
        </div>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 2 ? 1 : phase > 2 ? 0.6 : 0.3" style="margin-top:10px">
      <h4>P2 — MATH: {{ a }} + {{ b }} = ?</h4>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of p2Choices"
                class="pbtn"
                style="color:var(--cyan);border-color:var(--cyan)"
                [disabled]="phase !== 2"
                [class.lit]="p2Pick === n"
                (click)="pickP2(n)">{{ n }}</button>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 3 ? 1 : phase > 3 ? 0.6 : 0.3" style="margin-top:10px">
      <h4>P3 — XOR: target = 0x{{ pad(p3Target) }}</h4>
      <div class="byte-grid" style="grid-template-columns:repeat(4,1fr)">
        <div *ngFor="let b of p3Bytes; let i = index"
             class="byte-cell"
             [class.on]="p3Enabled[i]"
             (click)="toggleP3(i)">
          <div class="byte-hex">0x{{ pad(b) }}</div>
        </div>
      </div>
      <button class="btn" style="display:block;margin:8px auto" (click)="lockP3()" [disabled]="phase !== 3">LOCK</button>
    </div>

    <div class="module-card" [style.opacity]="phase === 4 ? 1 : phase > 4 ? 0.6 : 0.3" style="margin-top:10px">
      <h4>P4 — MEMORY (repeat)</h4>
      <div style="display:flex;gap:8px;justify-content:center">
        <button *ngFor="let s of [0,1,2,3]"
                class="simon-btn"
                [class.flash]="flashing === s"
                [style.background]="bg(s)"
                [style.borderColor]="bg(s)"
                [disabled]="phase !== 4"
                (click)="pressP4(s)">{{ s + 1 }}</button>
      </div>
      <button class="btn" style="display:block;margin:8px auto" (click)="replayP4()" [disabled]="phase !== 4">▶ REPLAY</button>
    </div>

    <div class="module-card" [style.opacity]="phase === 5 ? 1 : 0.3" style="margin-top:10px">
      <h4>P5 — KEY (vowels mod 4)</h4>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of [0,1,2,3]"
                class="pbtn"
                style="color:var(--magenta);border-color:var(--magenta)"
                [disabled]="phase !== 5 || p5Picked != null"
                [class.lit]="p5Picked === n"
                (click)="pickP5(n)">{{ n }}</button>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level46Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  phase = 1;
  cssColor = cssColor;

  colors: string[] = [];
  p1Cuts: number[] = [];
  p1Done = false;

  a = 0; b = 0;
  p2Choices: number[] = [];
  p2Pick: number | null = null;
  p2Done = false;

  p3Bytes: number[] = [];
  p3Enabled: boolean[] = [];
  p3Target = 0;
  p3Done = false;

  p4Seq: number[] = [];
  p4Matched = 0;
  p4Done = false;
  flashing: number | null = null;

  p5Picked: number | null = null;
  p5Done = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red','blue','yellow','green','white']);
    this.a = 10 + rnd(40); this.b = 5 + rnd(30);
    const ans = this.a + this.b;
    this.p2Choices = shuffle([ans, ans + 5, ans - 3, ans + rnd(7) - 3].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 4));
    if (!this.p2Choices.includes(ans)) this.p2Choices = shuffle([ans, ans + 5, ans - 3, ans + 12]);
    this.p3Bytes = Array.from({ length: 4 }, () => rnd(256));
    this.p3Enabled = [false, false, false, false];
    const seed = Array.from({ length: 4 }, () => Math.random() < 0.5);
    this.p3Target = this.p3Bytes.reduce((x, b, i) => seed[i] ? x ^ b : x, 0);
    this.p4Seq = Array.from({ length: 5 }, () => rnd(4));
    this.game.startTimer(360);
    this.game.setInstructions(`
      <p><b>Device 46 — Penta Composite</b></p>
      <p>Five phases — solve in order.</p>
      <div class="rule">P1 — cut wires in order based on parity (ODD → reverse, EVEN → forward), all 5.</div>
      <div class="rule">P2 — pick the digit equal to ${"a + b"}.</div>
      <div class="rule">P3 — XOR enabled bytes equals target.</div>
      <div class="rule">P4 — memorize then repeat the 5-flash sequence.</div>
      <div class="rule">P5 — pick (vowels in serial) mod 4.</div>
      <div class="rule warn">⏱ 360s.</div>
    `);
    setTimeout(() => this.playP4Once(), 600);
  }

  pad(n: number) { return n.toString(16).toUpperCase().padStart(2, '0'); }
  bg(i: number) { return ['#ff3344','#3a8dff','#ffd400','#00ff88'][i]; }

  cutWire(i: number) {
    if (this.phase !== 1 || this.p1Cuts.includes(i)) return;
    this.audio.click();
    const reversed = isOdd(lastDigit(this.serial));
    const expected = reversed ? (this.colors.length - 1 - this.p1Cuts.length) : this.p1Cuts.length;
    if (i !== expected) return this.game.mistake(`P1: wrong order (expected #${expected + 1})`);
    this.p1Cuts = [...this.p1Cuts, i];
    if (this.p1Cuts.length === this.colors.length) { this.p1Done = true; this.phase = 2; this.game.pushLog({ text: 'P1 OK', kind: 'ok' }); }
  }

  pickP2(n: number) {
    if (this.phase !== 2) return;
    this.audio.click();
    if (n !== this.a + this.b) return this.game.mistake(`P2: ${n} ≠ ${this.a + this.b}`);
    this.p2Pick = n; this.p2Done = true; this.phase = 3; this.game.pushLog({ text: 'P2 OK', kind: 'ok' });
  }

  toggleP3(i: number) { if (this.phase !== 3) return; this.audio.click(); this.p3Enabled = this.p3Enabled.map((e, j) => j === i ? !e : e); }
  get p3Xor() { return this.p3Bytes.reduce((x, b, i) => this.p3Enabled[i] ? x ^ b : x, 0); }
  lockP3() {
    if (this.phase !== 3) return;
    if (this.p3Xor !== this.p3Target) return this.game.mistake(`P3: 0x${this.pad(this.p3Xor)} ≠ 0x${this.pad(this.p3Target)}`);
    this.p3Done = true; this.phase = 4; this.game.pushLog({ text: 'P3 OK', kind: 'ok' });
  }

  private playP4Once() {
    this.p4Seq.forEach((s, k) => {
      setTimeout(() => { this.flashing = s; }, k * 700);
      setTimeout(() => { this.flashing = null; }, k * 700 + 400);
    });
  }
  replayP4() { if (this.phase === 4) { this.p4Matched = 0; this.playP4Once(); } }
  pressP4(s: number) {
    if (this.phase !== 4) return;
    this.audio.click();
    if (s !== this.p4Seq[this.p4Matched]) { this.p4Matched = 0; return this.game.mistake(`P4: wrong pad`); }
    this.p4Matched++;
    if (this.p4Matched === this.p4Seq.length) { this.p4Done = true; this.phase = 5; this.game.pushLog({ text: 'P4 OK', kind: 'ok' }); }
  }

  pickP5(n: number) {
    if (this.phase !== 5) return;
    this.audio.click();
    const want = vowelsIn(this.serial) % 4;
    if (n !== want) return this.game.mistake(`P5: ${n} ≠ ${want}`);
    this.p5Picked = n; this.p5Done = true; this.phase = 6; this.game.pushLog({ text: 'P5 OK', kind: 'ok' });
  }

  onDetonate() {
    if (!(this.p1Done && this.p2Done && this.p3Done && this.p4Done && this.p5Done)) return this.game.mistake('Phases incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const reversed = isOdd(lastDigit(this.serial));
    return [
      { tier: 1, html: `Solve top to bottom. The active phase has full opacity.` },
      { tier: 2, html: `P1: ${reversed ? 'REVERSE' : 'FORWARD'} order. P2: ${this.a}+${this.b}=${this.a + this.b}. P5: ${vowelsIn(this.serial) % 4}.` },
      { tier: 3, html: `P3 XOR target = 0x${this.pad(this.p3Target)}. P4 sequence = ${this.p4Seq.map(n => n + 1).join(' ')}.` },
    ];
  }
}
