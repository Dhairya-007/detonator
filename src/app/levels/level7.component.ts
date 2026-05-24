import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lettersIn, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const SYMBOLS = ['Ϟ','Ψ','Ѫ','Ѭ','Ѯ','Җ','Ҩ','Ѳ','Ѱ','Ҋ','Ҧ','Ҏ'];
const LETTER_POOL = ['A','C','E','F','H','K','L','N','P','R','T','X'];

interface ChartEntry { sym: string; letter: string; }

@Component({
  selector: 'app-level7',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showLetters]="true">
      <div class="badge cyan">CODE: {{ code }}</div>
    </app-device-frame>

    <div class="badge dim" style="margin: 6px 0">TRANSLATION CHART</div>
    <div class="chart">
      <div *ngFor="let c of chart" class="cell">
        <div class="ch-sym">{{ c.sym }}</div>
        <div>{{ c.letter }}</div>
      </div>
    </div>

    <div class="badge dim" style="margin: 6px 0">PICK SYMBOLS IN ORDER</div>
    <div class="symbol-grid">
      <div *ngFor="let c of chart; let i = index"
           class="sym"
           [class.picked]="picks.includes(i)"
           (click)="pick(i)">
        {{ c.sym }}
      </div>
    </div>

    <div class="picked-row">{{ pickedSyms() }}</div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level7Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  chart: ChartEntry[] = [];
  code = '';
  solution: string[] = [];
  picks: number[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const letters = lettersIn(this.serial);
    this.code = (letters.join('') + 'XKLM').slice(0, 4);

    const chartSyms = shuffle(SYMBOLS).slice(0, 8);
    const baseLetters = shuffle(LETTER_POOL).slice(0, 8);
    this.chart = chartSyms.map((sym, i) => ({ sym, letter: baseLetters[i] }));
    // Make sure every code letter exists in chart — replace if missing.
    for (const cl of this.code.split('')) {
      if (!this.chart.find(x => x.letter === cl)) {
        const idx = this.chart.findIndex(x => !this.code.includes(x.letter));
        if (idx >= 0) this.chart[idx] = { ...this.chart[idx], letter: cl };
      }
    }
    this.solution = this.code.split('').map(L => this.chart.find(x => x.letter === L)!.sym);
    this.game.startTimer(120);
    this.game.setInstructions(`
      <p><b>Device 07 — Symbol Decoder</b></p>
      <p>Spell the 4-letter code in symbols.</p>
      <div class="rule">CODE = first 4 letters of the serial (digits skipped). Pad with <b>XKLM</b> if needed.</div>
      <div class="rule">Use the chart to find the symbol for each letter.</div>
      <div class="rule">Click symbols in order. Click the last picked symbol again to un-pick.</div>
      <div class="rule note">CLUE — your current code is shown in the cyan "CODE" badge.</div>
    `);
  }

  pick(i: number) {
    this.audio.click();
    if (this.picks[this.picks.length - 1] === i) {
      this.picks = this.picks.slice(0, -1);
      return;
    }
    if (this.picks.length >= 4) return;
    this.picks = [...this.picks, i];
  }

  pickedSyms(): string {
    return this.picks.map(i => this.chart[i].sym).join(' ');
  }

  onDetonate() {
    const got = this.picks.map(i => this.chart[i].sym);
    if (got.length !== 4 || got.some((s, i) => s !== this.solution[i])) {
      return this.game.mistake('Symbol sequence wrong');
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Find the <b>code letters</b> in the chart, then click their symbols <em>in order</em>.` },
      {
        tier: 2,
        html: `Code letters: <b>${this.code.split('').join(' ')}</b>. First two symbols are <b>${this.solution[0]}</b> and <b>${this.solution[1]}</b>.`,
        highlight: '.chart',
      },
      { tier: 3, html: `Full answer (in order): <b>${this.solution.join(' ')}</b>.` },
    ];
  }
}
