import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, rnd, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level41',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true">
      <div class="badge cyan">PHASE {{ phase }}/4</div>
    </app-device-frame>

    <div class="module-card" [style.opacity]="phase === 1 ? 1 : 0.4">
      <h4>PHASE 1 — WIRE</h4>
      <div class="wires">
        <div *ngFor="let c of colors; let i = index"
             class="wire"
             [class.cut]="p1Done && p1Pick === i"
             [style.--c]="cssColor(c)"
             (click)="cutWire(i)">
          <div class="index">{{ i + 1 }}</div>
          <div class="strand"></div>
          <div class="tag">{{ c.toUpperCase() }}</div>
        </div>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 2 ? 1 : phase > 2 ? 0.6 : 0.4" style="margin-top:10px">
      <h4>PHASE 2 — BINARY SUM</h4>
      <p style="color:var(--dim);font-size:11px;text-align:center;margin:4px 0">
        Sum of vowel count + last digit = <b style="color:var(--cyan)">{{ p2Target }}</b>. Toggle bits to match.
      </p>
      <div class="bits-row">
        <div *ngFor="let b of p2Bits; let i = index" class="bit-col">
          <div class="bit-weight">{{ p2Weights[i] }}</div>
          <div class="bit-cell" [class.on]="b" (click)="toggleBit(i)">{{ b ? 1 : 0 }}</div>
        </div>
      </div>
      <div style="text-align:center;margin-top:4px" class="badge dim">CURRENT: {{ p2Current }}</div>
      <button class="btn" style="display:block;margin:8px auto" (click)="lockBinary()" [disabled]="phase !== 2">LOCK</button>
    </div>

    <div class="module-card" [style.opacity]="phase === 3 ? 1 : phase > 3 ? 0.6 : 0.4" style="margin-top:10px">
      <h4>PHASE 3 — BUTTON ORDER</h4>
      <p style="color:var(--dim);font-size:11px;text-align:center;margin:4px 0">
        Press the buttons in ascending numeric order.
      </p>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of p3Numbers; let i = index"
                class="pbtn"
                style="color:var(--magenta);border-color:var(--magenta)"
                [disabled]="phase !== 3 || p3Pressed.includes(i)"
                [class.lit]="p3Pressed.includes(i)"
                (click)="pressP3(i)">{{ n }}</button>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 4 ? 1 : 0.4" style="margin-top:10px">
      <h4>PHASE 4 — KEY DIGIT</h4>
      <p style="color:var(--dim);font-size:11px;text-align:center;margin:4px 0">
        Pick the digit equal to (largest of P3) mod 10.
      </p>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of [0,1,2,3,4,5,6,7,8,9]"
                class="pbtn"
                style="color:var(--green);border-color:var(--green)"
                [disabled]="phase !== 4 || p4Picked != null"
                [class.lit]="p4Picked === n"
                (click)="pickP4(n)">{{ n }}</button>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level41Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  phase = 1;
  cssColor = cssColor;

  colors: string[] = [];
  p1Solution = 0;
  p1Pick = -1;
  p1Done = false;

  p2Target = 0;
  p2Bits = [false, false, false, false, false];
  p2Weights = [16, 8, 4, 2, 1];
  p2Done = false;

  p3Numbers: number[] = [];
  p3Pressed: number[] = [];
  p3Done = false;

  p4Picked: number | null = null;
  p4Done = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red','blue','yellow','green']);
    this.p1Solution = this.colors.indexOf(isOdd(lastDigit(this.serial)) ? 'blue' : 'red');
    this.p2Target = vowelsIn(this.serial) + lastDigit(this.serial);
    this.p3Numbers = shuffle([3 + rnd(5), 8 + rnd(5), 14 + rnd(5), 22 + rnd(5)]);
    this.game.startTimer(240);
    this.game.setInstructions(`
      <p><b>Device 41 — Quad Composite</b></p>
      <p>Four phases. Complete in order.</p>
      <div class="rule">P1 — last digit ODD → cut BLUE; EVEN → cut RED.</div>
      <div class="rule">P2 — set bits so binary value = (vowels + last digit).</div>
      <div class="rule">P3 — press the 4 buttons in ascending order.</div>
      <div class="rule">P4 — pick the digit equal to (max of P3 buttons) mod 10.</div>
      <div class="rule warn">⏱ 240s.</div>
    `);
  }

  cutWire(i: number) {
    if (this.phase !== 1) return;
    this.audio.click();
    if (i === this.p1Solution) { this.p1Done = true; this.p1Pick = i; this.phase = 2; this.game.pushLog({ text: 'Phase 1 OK', kind: 'ok' }); }
    else this.game.mistake(`P1 wrong wire (${this.colors[i]})`);
  }

  toggleBit(i: number) {
    if (this.phase !== 2) return;
    this.audio.click();
    this.p2Bits = this.p2Bits.map((b, j) => j === i ? !b : b);
  }
  get p2Current() { return this.p2Bits.reduce((s, b, i) => s + (b ? this.p2Weights[i] : 0), 0); }
  lockBinary() {
    if (this.phase !== 2) return;
    if (this.p2Current !== this.p2Target) return this.game.mistake(`P2: ${this.p2Current} ≠ ${this.p2Target}`);
    this.p2Done = true; this.phase = 3; this.game.pushLog({ text: 'Phase 2 OK', kind: 'ok' });
  }

  pressP3(i: number) {
    if (this.phase !== 3 || this.p3Pressed.includes(i)) return;
    this.audio.click();
    const sortedIndices = this.p3Numbers
      .map((n, idx) => ({ n, idx }))
      .sort((a, b) => a.n - b.n)
      .map(x => x.idx);
    const expected = sortedIndices[this.p3Pressed.length];
    if (i !== expected) return this.game.mistake(`P3: out of order`);
    this.p3Pressed = [...this.p3Pressed, i];
    if (this.p3Pressed.length === 4) { this.p3Done = true; this.phase = 4; this.game.pushLog({ text: 'Phase 3 OK', kind: 'ok' }); }
  }

  pickP4(n: number) {
    if (this.phase !== 4) return;
    this.audio.click();
    const want = Math.max(...this.p3Numbers) % 10;
    if (n !== want) return this.game.mistake(`P4: ${n} ≠ ${want}`);
    this.p4Picked = n; this.p4Done = true; this.phase = 5; this.game.pushLog({ text: 'Phase 4 OK', kind: 'ok' });
  }

  onDetonate() {
    if (!(this.p1Done && this.p2Done && this.p3Done && this.p4Done)) return this.game.mistake('Phases incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial), v = vowelsIn(this.serial);
    return [
      { tier: 1, html: `Each phase only opens when the previous is complete. Solve P1 to begin.` },
      { tier: 2, html: `P1: cut ${isOdd(d) ? 'BLUE' : 'RED'}. P2: target = ${v}+${d} = ${this.p2Target}. P4 answer = ${Math.max(...this.p3Numbers) % 10}.` },
      { tier: 3, html: `Order P3 ascending: ${[...this.p3Numbers].sort((a, b) => a - b).join(' → ')}. P4 pick: <b>${Math.max(...this.p3Numbers) % 10}</b>.` },
    ];
  }
}
