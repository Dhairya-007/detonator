import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, HostListener, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, rnd, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const SYM_POOL = ['Ϟ', 'Ψ', 'Ѫ', 'Ҋ', 'Ҧ', 'Ҏ', 'Җ', 'Ҩ'];

@Component({
  selector: 'app-level10',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true">
      <div class="badge cyan">PHASE {{ phase }}/3</div>
    </app-device-frame>

    <div class="module-card">
      <h4>PHASE 1 — WIRE {{ p1Done ? '✓' : '' }}</h4>
      <div class="wires">
        <div *ngFor="let c of p1Colors; let i = index"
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

    <div class="module-card" [style.opacity]="phase >= 2 ? 1 : 0.4" style="margin-top:12px">
      <h4>PHASE 2 — FREQUENCY {{ p2Done ? '✓' : '' }}</h4>
      <div class="dial-wrap">
        <div #dial class="dial" (mousedown)="onDown($event)">
          <div class="needle" [style.transform]="'rotate(' + ((current/100)*360) + 'deg)'"></div>
          <div class="ctr"></div>
        </div>
        <div>
          <div class="freq-display">{{ pad(current) }} Hz</div>
          <div class="signal-bar"><div class="signal-fill" [style.width.%]="signalPct"></div></div>
          <button class="btn" style="margin-top:10px" (click)="lockFreq()" [disabled]="phase !== 2">LOCK FREQUENCY</button>
        </div>
      </div>
    </div>

    <div class="module-card" [style.opacity]="phase >= 3 ? 1 : 0.4" style="margin-top:12px">
      <h4>PHASE 3 — SYMBOL {{ p3Done ? '✓' : '' }}</h4>
      <div class="symbol-grid">
        <div *ngFor="let s of p3Choices; let i = index"
             class="sym"
             [class.picked]="p3Done && i === p3Solution"
             (click)="pickSym(i)">
          {{ s }}
        </div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level10Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);
  @ViewChild('dial', { static: true }) dial!: ElementRef<HTMLElement>;

  serial = '';
  phase = 1;
  cssColor = cssColor;

  p1Colors: string[] = [];
  p1Solution = 0;
  p1Cuts: number[] = [];
  p1Done = false;

  current = 0;
  target = 0;
  p2Done = false;
  dragging = false;
  lastAngle = 0;

  p3Choices: string[] = [];
  p3Solution = 0;
  p3Done = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.p1Colors = shuffle(['red', 'blue', 'yellow', 'green']);
    const wantColor = isOdd(lastDigit(this.serial)) ? 'blue' : 'red';
    this.p1Solution = this.p1Colors.indexOf(wantColor);

    this.target = 25 + rnd(50);
    this.current = rnd(100);

    this.p3Choices = shuffle(SYM_POOL).slice(0, 4);
    this.p3Solution = vowelsIn(this.serial) % 4;

    this.game.startTimer(180);
    this.game.setInstructions(`
      <p><b>Device 10 — Master Device</b></p>
      <p>Three sequential phases. Each must clear before the next opens.</p>
      <div class="rule"><b>PHASE 1 — Wire</b>: last digit ODD → cut <b style="color:var(--cyan)">BLUE</b>. EVEN → cut <b style="color:var(--red)">RED</b>.</div>
      <div class="rule"><b>PHASE 2 — Frequency</b>: tune within ±1 of the hidden target. Drag dial / arrow keys.</div>
      <div class="rule"><b>PHASE 3 — Symbol</b>: pick the symbol at index <b>(vowels in serial) mod 4</b>. Index 0..3 left→right.</div>
      <div class="rule warn">⏱ 180s total. The badges above show parity and vowel count.</div>
    `);
  }

  ngOnDestroy() {
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
  }

  pad(n: number) { return n.toString().padStart(3, '0'); }
  get signalPct() { return Math.max(0, 100 - Math.abs(this.current - this.target) * 3); }

  cutWire(i: number) {
    if (this.phase !== 1 || this.p1Cuts.includes(i)) return;
    this.audio.click();
    this.p1Cuts = [...this.p1Cuts, i];
    if (i === this.p1Solution) {
      this.p1Done = true;
      this.phase = 2;
      this.game.pushLog({ text: 'Phase 1 complete', kind: 'ok' });
    } else {
      this.game.mistake(`Phase 1: cut #${i + 1} ${this.p1Colors[i]} wrong`);
    }
  }

  onDown(e: MouseEvent) {
    if (this.phase !== 2) return;
    this.dragging = true;
    this.lastAngle = this.pointerAngle(e);
    window.addEventListener('mousemove', this.onMove);
    window.addEventListener('mouseup', this.onUp);
  }
  onMove = (e: MouseEvent) => {
    if (!this.dragging) return;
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
    if (Math.abs(this.current - this.target) > 1) return this.game.mistake('Phase 2: off-frequency');
    this.p2Done = true;
    this.phase = 3;
    this.game.pushLog({ text: 'Phase 2 locked', kind: 'ok' });
  }

  pickSym(i: number) {
    if (this.phase !== 3) return;
    this.audio.click();
    if (i === this.p3Solution) {
      this.p3Done = true;
      this.phase = 4;
      this.game.pushLog({ text: 'Phase 3 complete', kind: 'ok' });
    } else {
      this.game.mistake(`Phase 3: index ${i} wrong (expected ${this.p3Solution})`);
    }
  }

  onDetonate() {
    if (!(this.p1Done && this.p2Done && this.p3Done)) return this.game.mistake('Phases incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const wireColor = isOdd(d) ? 'BLUE' : 'RED';
    const vc = vowelsIn(this.serial);
    return [
      { tier: 1, html: `Each phase is its own mini-puzzle from earlier levels. Solve in order. The badges next to the serial give you all the inputs.` },
      { tier: 2, html: `P1: last digit <b>${d}</b> (${isOdd(d) ? 'odd' : 'even'}) → cut <b>${wireColor}</b>. P3: vowels <b>${vc}</b>, so pick index <b>${vc % 4}</b>. P2 target is between ${Math.max(0, this.target - 8)}–${Math.min(99, this.target + 8)}.` },
      { tier: 3, html: `Cut wire <b>#${this.p1Solution + 1}</b> (${this.p1Colors[this.p1Solution]}). Tune to <b>${this.target}</b> Hz. Pick symbol <b>${this.p3Solution + 1}</b> (${this.p3Choices[this.p3Solution]}). Then DETONATE.` },
    ];
  }
}
