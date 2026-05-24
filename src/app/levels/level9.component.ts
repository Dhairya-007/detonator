import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { COLOR_SCORE, cssColor, pick, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const LABELS = ['★', '◇', '○'];

@Component({
  selector: 'app-level9',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan" style="font-size:18px; padding: 4px 14px">{{ realLabel }}</div>
      <div style="display:flex; gap:4px">
        <div *ngFor="let d of decoys" class="badge dim">{{ d }}</div>
      </div>
    </app-device-frame>

    <div class="wires">
      <div *ngFor="let c of wires; let i = index"
           class="wire"
           [class.cut]="cuts.includes(i)"
           [style.--c]="cssColor(c)"
           [attr.data-idx]="i"
           (click)="cutWire(i)">
        <div class="index">{{ i }}</div>
        <div class="strand"></div>
        <div class="tag">{{ c.toUpperCase() }} ({{ scoreOf(c) }})</div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level9Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  wires: string[] = [];
  realLabel = '';
  decoys: string[] = [];
  solution: number[] = [];
  cuts: number[] = [];
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.wires = shuffle(['red', 'blue', 'yellow', 'green', 'white', 'black']).slice(0, 5);
    this.realLabel = pick(LABELS);
    this.decoys = [pick(LABELS), pick(LABELS), pick(LABELS)];
    this.solution = this.computeSolution();
    this.game.setInstructions(`
      <p><b>Device 09 — Hidden Conditions</b></p>
      <p>The decoy badges lie. The <b>real</b> symbol is the cyan one next to the serial.</p>
      <div class="rule"><b>★</b> → cut only the <b>LAST</b> wire (highest index).</div>
      <div class="rule"><b>◇</b> → cut every wire where <b>(index + color-score) is EVEN</b>. Indices start at 0.</div>
      <div class="rule"><b>○</b> → cut <b>NOTHING</b>. Just detonate.</div>
      <div class="rule">Color scores: red=1, blue=2, yellow=3, green=4, white=5, black=6.</div>
      <div class="rule">Cuts must be in ascending index order.</div>
      <div class="rule note">CLUE — every wire's color score is shown next to its color.</div>
    `);
  }

  scoreOf(c: string) { return COLOR_SCORE[c] ?? 0; }

  private computeSolution(): number[] {
    if (this.realLabel === '★') return [this.wires.length - 1];
    if (this.realLabel === '◇') {
      const r: number[] = [];
      this.wires.forEach((c, i) => { if (((i + this.scoreOf(c)) % 2) === 0) r.push(i); });
      return r;
    }
    return [];
  }

  cutWire(i: number) {
    if (this.cuts.includes(i)) return;
    this.audio.click();
    this.cuts = [...this.cuts, i];
    const expected = this.solution[this.cuts.length - 1];
    if (expected === undefined || expected !== i) {
      this.game.mistake(`Wire ${i} not in plan at step ${this.cuts.length}`);
    } else {
      this.game.pushLog({ text: `Cut wire ${i} (correct)`, kind: 'ok' });
    }
  }

  onDetonate() {
    if (this.cuts.length !== this.solution.length ||
        this.cuts.some((c, i) => c !== this.solution[i])) {
      return this.game.mistake('Cut plan incomplete or incorrect');
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const explained = this.realLabel === '★'
      ? `★ → cut the LAST wire only (index ${this.wires.length - 1}).`
      : this.realLabel === '◇'
        ? `◇ → for each wire check (index + score) parity:<br>` +
          this.wires.map((c, i) => `&nbsp;&nbsp;${i}+${this.scoreOf(c)} = ${i + this.scoreOf(c)} → ${(i + this.scoreOf(c)) % 2 === 0 ? '<b style="color:var(--green)">CUT</b>' : 'skip'}`).join('<br>')
        : `○ → cut nothing.`;
    return [
      {
        tier: 1,
        html: `The badges on the side are decoys. Only the <b>cyan badge next to the serial</b> tells the truth.`,
        highlight: '.badge.cyan',
      },
      { tier: 2, html: `Real symbol is <b>${this.realLabel}</b>. ${explained}` },
      {
        tier: 3,
        html: this.solution.length
          ? `Cut wires in this order: <b>${this.solution.join(', ')}</b>, then DETONATE.`
          : `Cut NONE. Just DETONATE.`,
        highlight: this.solution.length ? `.wire[data-idx="${this.solution[0]}"]` : undefined,
      },
    ];
  }
}
