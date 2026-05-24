import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

interface Stage { display: number; buttons: number[]; }

@Component({
  selector: 'app-level4',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <div class="device-row center-row">
      <div class="lcd">{{ stageIdx >= 4 ? '──' : padded(stages[stageIdx].display) }}</div>
    </div>

    <div class="stage-dots">
      <div *ngFor="let _ of [0,1,2,3]; let i = index"
           class="stage-dot"
           [class.done]="i < stageIdx"
           [class.active]="i === stageIdx"></div>
    </div>

    <div class="btn-panel cols-4" *ngIf="stageIdx < 4">
      <button *ngFor="let v of stages[stageIdx].buttons; let i = index"
              class="pbtn"
              [attr.data-idx]="i"
              style="color: var(--cyan); border-color: var(--cyan);"
              (click)="press(i)">
        {{ v }}
      </button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level4Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  stages: Stage[] = [];
  solution: number[] = [];
  stageIdx = 0;
  picks: number[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.stages = Array.from({ length: 4 }, () => ({
      display: rnd(10),
      buttons: shuffle([rnd(10), rnd(10), rnd(10), rnd(10)]),
    }));
    this.solution = this.solve();
    this.game.startTimer(120);
    this.game.setInstructions(`
      <p><b>Device 04 — Display Module</b></p>
      <p>4 stages. The display shows a digit. Pick one button per stage.</p>
      <div class="rule">STAGE 1 — press the button whose <b>label matches</b> the display. If none match, the <b>leftmost</b>.</div>
      <div class="rule">STAGE 2 — press the button in the <b>same position</b> as Stage 1.</div>
      <div class="rule">STAGE 3 — press the button whose label equals <b>(display − Stage 1's digit) mod 10</b>.</div>
      <div class="rule">STAGE 4 — press the button at position <b>(display mod 4)</b> (positions 0..3 left→right).</div>
      <div class="rule note">CLUE — earlier stages affect later ones. The cyan dot is the active stage.</div>
    `);
  }

  padded(n: number) { return n.toString().padStart(2, '0'); }

  private solve(): number[] {
    const picks: number[] = [];
    let s1Pos = 0, s1Digit = 0;
    for (let s = 0; s < 4; s++) {
      const st = this.stages[s];
      let pos: number;
      if (s === 0) {
        const idx = st.buttons.indexOf(st.display);
        pos = idx >= 0 ? idx : 0;
        s1Pos = pos; s1Digit = st.buttons[pos];
      } else if (s === 1) {
        pos = s1Pos;
      } else if (s === 2) {
        const target = ((st.display - s1Digit) % 10 + 10) % 10;
        const idx = st.buttons.indexOf(target);
        pos = idx >= 0 ? idx : 0;
      } else {
        pos = st.display % 4;
      }
      picks.push(pos);
    }
    return picks;
  }

  press(i: number) {
    this.audio.click();
    if (i === this.solution[this.stageIdx]) {
      this.picks = [...this.picks, i];
      this.stageIdx++;
      this.game.pushLog({ text: `Stage ${this.stageIdx} OK`, kind: 'ok' });
    } else {
      this.game.mistake(`Stage ${this.stageIdx + 1}: position ${i} wrong (expected ${this.solution[this.stageIdx]})`);
    }
  }

  onDetonate() {
    if (this.stageIdx < 4) return this.game.mistake('Stages incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const s0 = this.stages[0];
    const s1Match = s0.buttons.indexOf(s0.display);
    const s1Text = s1Match >= 0
      ? `Stage 1: button labeled <b>${s0.display}</b> is at position <b>${s1Match}</b>.`
      : `Stage 1: display <b>${s0.display}</b> not on any button → press <b>leftmost (position 0)</b>.`;
    return [
      { tier: 1, html: `Solve <b>one stage at a time</b>. Stage 1 unlocks the rest; the cyan dot shows your current stage.` },
      { tier: 2, html: `${s1Text} Remember Stage 1's pick — Stages 2 and 3 reference it.` },
      {
        tier: 3,
        html: `Press positions <b>${this.solution.map(i => i + 1).join(' → ')}</b> across the 4 stages.`,
      },
    ];
  }
}
