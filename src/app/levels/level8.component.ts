import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

/** Light state: 0=red, 1=yellow, 2=green */
@Component({
  selector: 'app-level8',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge" [style.color]="locked ? 'var(--red)' : 'var(--green)'">
        {{ locked ? 'LIGHTS LOCKED' : 'LIGHTS UNLOCKED' }}
      </div>
    </app-device-frame>

    <div class="modules">
      <div class="module-card">
        <h4>MODULE A — LIGHTS</h4>
        <div style="display:flex; gap:14px; justify-content:center">
          <div *ngFor="let l of lights; let i = index"
               style="text-align:center; cursor:pointer"
               (click)="cycleLight(i)">
            <div class="light"
                 [class.red]="l === 0"
                 [class.on]="l === 1"
                 [class.green]="l === 2"
                 style="width:38px; height:38px"></div>
            <div style="font-size:11px; color:var(--dim)">{{ i + 1 }}</div>
          </div>
        </div>
        <div class="badge dim" style="margin-top:10px; display:block; text-align:center">
          PLAN: cut [{{ planText() }}]
        </div>
      </div>

      <div class="module-card">
        <h4>MODULE B — WIRES</h4>
        <div class="wires">
          <div *ngFor="let c of wires; let i = index"
               class="wire"
               [class.cut]="cuts.includes(i)"
               [style.--c]="cssColor(c)"
               [attr.data-idx]="i"
               (click)="cutWire(i)">
            <div class="index">{{ i + 1 }}</div>
            <div class="strand"></div>
            <div class="tag">{{ c.toUpperCase() }}</div>
          </div>
        </div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level8Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  lights: number[] = [0, 0, 0];
  wires: string[] = [];
  cuts: number[] = [];
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.lights = [rnd(3), rnd(3), rnd(3)];
    const pool = shuffle(['red', 'blue', 'yellow', 'green', 'white']);
    this.wires = pool.slice(0, 3);
    this.game.setInstructions(`
      <p><b>Device 08 — Multi-Module</b></p>
      <p>Two linked modules. Lights dictate the wire-cut plan.</p>
      <div class="rule">Click a light to cycle: <b style="color:var(--red)">RED</b> → <b style="color:var(--yellow)">YELLOW</b> → <b style="color:var(--green)">GREEN</b>.</div>
      <div class="rule">For each light at position 1..3:</div>
      <div class="rule">• <b style="color:var(--red)">RED</b> → cut the wire at the <b>same</b> index.</div>
      <div class="rule">• <b style="color:var(--yellow)">YELLOW</b> → cut the wire at <b>index + 1</b> (wraps).</div>
      <div class="rule">• <b style="color:var(--green)">GREEN</b> → cut <b>nothing</b> for that light.</div>
      <div class="rule">First cut <b>locks</b> the lights — set them all first.</div>
      <div class="rule note">CLUE — "PLAN" badge under the lights shows the wires the current settings will require.</div>
    `);
  }

  get locked() { return this.cuts.length > 0; }

  cycleLight(i: number) {
    if (this.locked) return;
    this.audio.click();
    this.lights = this.lights.map((v, idx) => idx === i ? (v + 1) % 3 : v);
  }

  solution(): number[] {
    const seq: number[] = [];
    this.lights.forEach((c, i) => {
      if (c === 0) seq.push(i);
      else if (c === 1) seq.push((i + 1) % 3);
    });
    return seq;
  }

  planText(): string {
    const sol = this.solution();
    return sol.length ? sol.map(i => i + 1).join(', ') : 'NONE — just DETONATE';
  }

  cutWire(i: number) {
    if (this.cuts.includes(i)) return;
    this.audio.click();
    const sol = this.solution();
    const expected = sol[this.cuts.length];
    if (expected === undefined) return this.game.mistake('Extra cut not expected');
    if (i === expected) {
      this.cuts = [...this.cuts, i];
      this.game.pushLog({ text: `Cut wire ${i + 1} (correct)`, kind: 'ok' });
    } else {
      this.game.mistake(`Wire ${i + 1} not next in sequence (expected ${expected + 1})`);
    }
  }

  onDetonate() {
    const sol = this.solution();
    if (this.cuts.length !== sol.length) return this.game.mistake('Sequence incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const lightWord = (n: number) => (['RED', 'YELLOW', 'GREEN'][n]);
    const list = this.lights.map((l, i) => `L${i + 1}=${lightWord(l)}`).join(', ');
    const sol = this.solution();
    return [
      { tier: 1, html: `Lights drive the plan — once you cut any wire, lights lock. Set them first.` },
      { tier: 2, html: `Current lights: <b>${list}</b> → required cuts: <b>${sol.length ? sol.map(i => i + 1).join(', ') : 'NONE'}</b>. You can change lights anytime before cutting.` },
      {
        tier: 3,
        html: sol.length
          ? `Cut wires in this order: <b>${sol.map(i => i + 1).join(' → ')}</b>, then DETONATE.`
          : `All lights GREEN means cut NOTHING — just DETONATE.`,
        highlight: sol.length ? `.wire[data-idx="${sol[0]}"]` : undefined,
      },
    ];
  }
}
