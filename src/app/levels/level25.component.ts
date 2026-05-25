import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

type Rule = 'arith' | 'geom' | 'sq' | 'fib';

@Component({
  selector: 'app-level25',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">SEQUENCE</div>
    </app-device-frame>

    <p style="text-align:center;font-size:22px;letter-spacing:.2em;margin:14px 0;color:var(--cyan)">
      {{ seq.join(' , ') }} , ?
    </p>

    <div class="btn-panel cols-4">
      <button *ngFor="let n of choices"
              class="pbtn"
              style="color: var(--yellow); border-color: var(--yellow);"
              [class.lit]="picked === n"
              [attr.data-n]="n"
              (click)="pick(n)">{{ n }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level25Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  rule: Rule = 'arith';
  seq: number[] = [];
  answer = 0;
  choices: number[] = [];
  picked: number | null = null;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.rule = pick<Rule>(['arith','geom','sq','fib']);
    this.generate();
    const decoys = new Set<number>([this.answer]);
    while (decoys.size < 6) decoys.add(this.answer + (rnd(2) ? 1 : -1) * (1 + rnd(12)));
    this.choices = shuffle([...decoys]);
    this.game.setInstructions(`
      <p><b>Device 25 — Pattern Completion</b></p>
      <p>The sequence follows one rule. Identify it and pick the next term.</p>
      <div class="rule">Possibilities: arithmetic (constant difference), geometric (constant ratio), squares (n²), or Fibonacci-like (sum of previous two).</div>
      <div class="rule note">CLUE — try differences first; if not constant, try ratios; if not, check for squares.</div>
    `);
  }

  private generate() {
    if (this.rule === 'arith') {
      const a = 3 + rnd(9), d = 3 + rnd(7);
      this.seq = [a, a + d, a + 2 * d, a + 3 * d, a + 4 * d];
      this.answer = a + 5 * d;
    } else if (this.rule === 'geom') {
      const a = 2 + rnd(4), r = 2 + rnd(3);
      this.seq = [a, a * r, a * r * r, a * r * r * r, a * r * r * r * r];
      this.answer = a * Math.pow(r, 5);
    } else if (this.rule === 'sq') {
      const start = 3 + rnd(5);
      this.seq = [start, start + 1, start + 2, start + 3, start + 4].map(n => n * n);
      this.answer = (start + 5) * (start + 5);
    } else {
      const a = 1 + rnd(5), b = 1 + rnd(5);
      this.seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b];
      this.answer = 3 * a + 5 * b;
    }
  }

  pick(n: number) { this.audio.click(); this.picked = n; }

  onDetonate() {
    if (this.picked === null) return this.game.mistake('No choice made');
    if (this.picked !== this.answer) return this.game.mistake(`Picked ${this.picked}, correct ${this.answer}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const names: Record<Rule, string> = { arith: 'arithmetic (add constant)', geom: 'geometric (multiply by constant)', sq: 'consecutive squares', fib: 'Fibonacci-like (sum of previous two)' };
    return [
      { tier: 1, html: `Look at differences between consecutive terms. Constant diff = arithmetic. Constant ratio = geometric.` },
      { tier: 2, html: `Pattern is <b>${names[this.rule]}</b>.` },
      { tier: 3, html: `Next term is <b>${this.answer}</b>.`, highlight: `.pbtn[data-n="${this.answer}"]` },
    ];
  }
}
