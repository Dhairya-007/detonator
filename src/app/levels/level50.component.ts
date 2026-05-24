import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, HostListener, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, pick, rnd, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level50',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true" [showLetters]="true">
      <div class="badge cyan">PHASE {{ phase }}/6 — FINAL</div>
    </app-device-frame>

    <div class="module-card" [style.opacity]="phase === 1 ? 1 : phase > 1 ? 0.5 : 0.3">
      <h4>P1 — WIRE (parity rule)</h4>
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

    <div class="module-card" [style.opacity]="phase === 2 ? 1 : phase > 2 ? 0.5 : 0.3" style="margin-top:8px">
      <h4>P2 — FREQUENCY ({{ target }} Hz hidden)</h4>
      <div class="dial-wrap">
        <div #dial class="dial" (mousedown)="onDown($event)">
          <div class="needle" [style.transform]="'rotate(' + ((current/100)*360) + 'deg)'"></div>
          <div class="ctr"></div>
        </div>
        <div>
          <div class="freq-display">{{ pad(current) }} Hz</div>
          <div class="signal-bar"><div class="signal-fill" [style.width.%]="signalPct"></div></div>
          <button class="btn" style="margin-top:8px" (click)="lockFreq()" [disabled]="phase !== 2">LOCK</button>
        </div>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 3 ? 1 : phase > 3 ? 0.5 : 0.3" style="margin-top:8px">
      <h4>P3 — HEX ({{ p3Target }} dec)</h4>
      <div class="device-row center-row" style="gap:10px">
        <div class="hex-display">{{ p3Entry || '──' }}</div>
        <button class="btn" (click)="p3Back()" [disabled]="phase !== 3 || !p3Entry">←</button>
      </div>
      <div class="btn-panel cols-4">
        <button *ngFor="let h of hex"
                class="pbtn"
                style="color:var(--magenta);border-color:var(--magenta)"
                [disabled]="phase !== 3"
                (click)="p3Press(h)">{{ h }}</button>
      </div>
      <button class="btn" style="display:block;margin:8px auto" (click)="p3Lock()" [disabled]="phase !== 3">LOCK</button>
    </div>

    <div class="module-card" [style.opacity]="phase === 4 ? 1 : phase > 4 ? 0.5 : 0.3" style="margin-top:8px">
      <h4>P4 — LOGIC GATE</h4>
      <div style="display:flex;gap:12px;justify-content:center;margin:8px 0">
        <div *ngFor="let v of inputs; let i = index" style="text-align:center">
          <div class="input-bit" [class.on]="v" (click)="toggleInput(i)">{{ v ? '1' : '0' }}</div>
          <div style="color:var(--dim);font-size:11px">IN{{ i + 1 }}</div>
        </div>
      </div>
      <p style="color:var(--dim);font-size:11px;text-align:center">GATE: <b>{{ gate }}</b> → TARGET <b>{{ gateTarget ? 1 : 0 }}</b></p>
      <button class="btn" style="display:block;margin:8px auto" (click)="lockGate()" [disabled]="phase !== 4">LOCK</button>
    </div>

    <div class="module-card" [style.opacity]="phase === 5 ? 1 : phase > 5 ? 0.5 : 0.3" style="margin-top:8px">
      <h4>P5 — KEY DIGIT ((vowels × 7) mod 10)</h4>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of [0,1,2,3,4,5,6,7,8,9]"
                class="pbtn"
                style="color:var(--cyan);border-color:var(--cyan)"
                [disabled]="phase !== 5 || p5Picked != null"
                [class.lit]="p5Picked === n"
                (click)="pickP5(n)">{{ n }}</button>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase === 6 ? 1 : 0.3" style="margin-top:8px">
      <h4>P6 — HOLD ({{ p6Min }}–{{ p6Max }}s, then release)</h4>
      <div class="device-row center-row"><div class="hold-display" [class.lit]="holding">{{ elapsed.toFixed(2) }} s</div></div>
      <div class="device-row center-row">
        <button class="btn" (mousedown)="holdPress()" (mouseup)="holdRelease()" [disabled]="phase !== 6 || p6Done">{{ holding ? 'RELEASE' : 'HOLD' }}</button>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level50Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);
  @ViewChild('dial', { static: false }) dial?: ElementRef<HTMLElement>;

  serial = '';
  phase = 1;
  cssColor = cssColor;
  hex = '0123456789ABCDEF'.split('');

  colors: string[] = [];
  p1Solution = 0;
  p1Pick = -1;
  p1Done = false;

  current = 0;
  target = 0;
  p2Done = false;
  dragging = false;
  lastAngle = 0;

  p3Target = 0;
  p3Entry = '';
  p3Done = false;

  gate: 'AND' | 'OR' | 'XOR' = 'AND';
  gateTarget = true;
  inputs = [false, false, false];
  p4Done = false;

  p5Picked: number | null = null;
  p5Done = false;

  p6Min = 0; p6Max = 0;
  holding = false; startedAt = 0; elapsed = 0; holdInterval: any = null;
  p6Done = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red','blue','yellow','green','white','purple']);
    const want = isOdd(lastDigit(this.serial)) ? 'blue' : 'red';
    this.p1Solution = this.colors.indexOf(want);
    this.target = 25 + rnd(50);
    this.current = rnd(100);
    this.p3Target = 32 + rnd(200);
    this.gate = pick(['AND','OR','XOR'] as const);
    this.gateTarget = Math.random() < 0.5;
    this.p6Min = 3 + rnd(3);
    this.p6Max = this.p6Min + 1;
    this.game.startTimer(420);
    this.game.setInstructions(`
      <p><b>Device 50 — FINAL BOSS</b></p>
      <p>Six phases. ${this.game.TOTAL_LEVELS}/${this.game.TOTAL_LEVELS}. ⏱ 420s. No mercy.</p>
      <div class="rule">P1 — last digit ODD → BLUE; EVEN → RED.</div>
      <div class="rule">P2 — tune within ±1 of hidden target.</div>
      <div class="rule">P3 — type 2-digit HEX equal to the decimal target.</div>
      <div class="rule">P4 — set inputs so GATE produces TARGET output.</div>
      <div class="rule">P5 — pick (vowels × 7) mod 10.</div>
      <div class="rule">P6 — hold within the listed window, then DETONATE.</div>
      <div class="rule warn">ALL phases must complete in order.</div>
    `);
  }

  ngOnDestroy() {
    if (this.holdInterval) clearInterval(this.holdInterval);
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
  }

  cutWire(i: number) {
    if (this.phase !== 1) return;
    this.audio.click();
    if (i !== this.p1Solution) return this.game.mistake(`P1: wrong wire`);
    this.p1Done = true; this.p1Pick = i; this.phase = 2;
    this.game.pushLog({ text: 'P1 OK', kind: 'ok' });
  }

  pad(n: number) { return n.toString().padStart(3, '0'); }
  get signalPct() { return Math.max(0, 100 - Math.abs(this.current - this.target) * 3); }

  onDown(e: MouseEvent) {
    if (this.phase !== 2) return;
    this.dragging = true; this.lastAngle = this.pointerAngle(e);
    window.addEventListener('mousemove', this.onMove);
    window.addEventListener('mouseup', this.onUp);
  }
  onMove = (e: MouseEvent) => {
    if (!this.dragging || !this.dial) return;
    const a = this.pointerAngle(e);
    let d = a - this.lastAngle;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    this.lastAngle = a;
    this.current = (this.current + Math.round(d / 3.6) + 100) % 100;
    this.cd.markForCheck();
  };
  onUp = () => {
    this.dragging = false;
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
  };
  private pointerAngle(e: MouseEvent) {
    if (!this.dial) return 0;
    const r = this.dial.nativeElement.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  }
  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (this.phase !== 2) return;
    if (e.key === 'ArrowLeft') { this.current = (this.current + 99) % 100; this.cd.markForCheck(); }
    else if (e.key === 'ArrowRight') { this.current = (this.current + 1) % 100; this.cd.markForCheck(); }
  }
  lockFreq() {
    if (this.phase !== 2) return;
    if (Math.abs(this.current - this.target) > 1) return this.game.mistake('P2: off-frequency');
    this.p2Done = true; this.phase = 3; this.game.pushLog({ text: 'P2 OK', kind: 'ok' });
  }

  p3Press(h: string) { if (this.phase === 3 && this.p3Entry.length < 2) this.p3Entry += h; }
  p3Back() { this.p3Entry = this.p3Entry.slice(0, -1); }
  p3Lock() {
    if (this.phase !== 3) return;
    const want = this.p3Target.toString(16).toUpperCase().padStart(2, '0');
    if (this.p3Entry !== want) return this.game.mistake(`P3: ${this.p3Entry} ≠ ${want}`);
    this.p3Done = true; this.phase = 4; this.game.pushLog({ text: 'P3 OK', kind: 'ok' });
  }

  toggleInput(i: number) { if (this.phase === 4) this.inputs = this.inputs.map((v, j) => j === i ? !v : v); }
  private evalGate(): boolean {
    const arr = this.inputs;
    if (this.gate === 'AND') return arr.every(b => b);
    if (this.gate === 'OR') return arr.some(b => b);
    return arr.filter(b => b).length % 2 === 1;
  }
  lockGate() {
    if (this.phase !== 4) return;
    if (this.evalGate() !== this.gateTarget) return this.game.mistake(`P4: gate output ≠ target`);
    this.p4Done = true; this.phase = 5; this.game.pushLog({ text: 'P4 OK', kind: 'ok' });
  }

  pickP5(n: number) {
    if (this.phase !== 5) return;
    const want = (vowelsIn(this.serial) * 7) % 10;
    if (n !== want) return this.game.mistake(`P5: ${n} ≠ ${want}`);
    this.p5Picked = n; this.p5Done = true; this.phase = 6; this.game.pushLog({ text: 'P5 OK', kind: 'ok' });
  }

  holdPress() {
    if (this.phase !== 6 || this.holding || this.p6Done) return;
    this.holding = true; this.startedAt = performance.now(); this.elapsed = 0;
    this.holdInterval = setInterval(() => {
      this.elapsed = (performance.now() - this.startedAt) / 1000;
      this.cd.markForCheck();
    }, 50);
  }
  holdRelease() {
    if (!this.holding) return;
    this.holding = false;
    clearInterval(this.holdInterval);
    this.elapsed = (performance.now() - this.startedAt) / 1000;
    if (this.elapsed < this.p6Min || this.elapsed > this.p6Max) {
      return this.game.mistake(`P6: ${this.elapsed.toFixed(2)}s outside window`);
    }
    this.p6Done = true; this.game.pushLog({ text: 'P6 OK', kind: 'ok' });
  }

  private firstGateSol(): boolean[] {
    for (let m = 0; m < 8; m++) {
      const arr = [(m & 1) > 0, (m & 2) > 0, (m & 4) > 0];
      const out = this.gate === 'AND' ? arr.every(b => b)
                : this.gate === 'OR' ? arr.some(b => b)
                : arr.filter(b => b).length % 2 === 1;
      if (out === this.gateTarget) return arr;
    }
    return [false, false, false];
  }

  onDetonate() {
    if (!(this.p1Done && this.p2Done && this.p3Done && this.p4Done && this.p5Done && this.p6Done)) return this.game.mistake('Phases incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const v = vowelsIn(this.serial);
    const want = this.p3Target.toString(16).toUpperCase().padStart(2, '0');
    const sol = this.firstGateSol();
    return [
      { tier: 1, html: `Each phase mirrors an earlier device. Solve in order. The active phase is fully bright.` },
      { tier: 2, html: `P1: cut ${isOdd(lastDigit(this.serial)) ? 'BLUE' : 'RED'}. P2: ${this.target} Hz. P5: ${(v * 7) % 10}.` },
      { tier: 3, html: `P3: type <b>${want}</b>. P4: inputs <b>${sol.map(b => b ? 1 : 0).join(' ')}</b>. P6: hold ~${((this.p6Min + this.p6Max) / 2).toFixed(1)}s.` },
    ];
  }
}
