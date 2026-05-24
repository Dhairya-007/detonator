import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level36',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">RATIO: {{ ratioA }} : {{ ratioB }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Set two sliders so their values match the RATIO (and total at least 10).
    </p>

    <div style="margin:14px 0">
      <div *ngFor="let v of sliders; let i = index" style="margin:8px 0;display:flex;gap:10px;align-items:center">
        <span style="width:70px;color:var(--dim);font-size:11px">SLIDER {{ i + 1 }}</span>
        <input type="range" min="0" max="20" [value]="v" (input)="onSlider(i, $event)" style="flex:1" />
        <span class="badge cyan" style="width:48px;text-align:center">{{ v }}</span>
      </div>
    </div>

    <div style="text-align:center" class="badge"
         [class.green]="valid" [class.red]="!valid">
      RATIO {{ sliders[0] }}:{{ sliders[1] }} {{ valid ? '✓' : '' }}
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level36Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  ratioA = 0; ratioB = 0;
  sliders = [0, 0];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const pairs = [[1,2],[1,3],[2,3],[2,5],[3,4],[3,5]];
    [this.ratioA, this.ratioB] = pick(pairs);
    this.game.setInstructions(`
      <p><b>Device 36 — Ratio Calibration</b></p>
      <p>Two sliders, each 0–20.</p>
      <div class="rule">SLIDER 1 : SLIDER 2 must equal RATIO when reduced.</div>
      <div class="rule">Total (SLIDER 1 + SLIDER 2) must be at least 10.</div>
      <div class="rule note">EXAMPLE — ratio 1:2 with total ≥10 → could be (4,8), (5,10), (6,12), etc.</div>
    `);
  }

  onSlider(i: number, e: Event) {
    this.audio.click();
    const v = +(e.target as HTMLInputElement).value;
    this.sliders = this.sliders.map((s, j) => j === i ? v : s);
  }

  get valid(): boolean {
    const [a, b] = this.sliders;
    if (a + b < 10) return false;
    if (a === 0 || b === 0) return false;
    return a * this.ratioB === b * this.ratioA;
  }

  onDetonate() {
    if (!this.valid) return this.game.mistake('Sliders do not match ratio or total < 10');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    // Find a valid pair: multiplier k such that k*ratioA + k*ratioB >= 10.
    let k = 1;
    while ((this.ratioA + this.ratioB) * k < 10 && k <= 20) k++;
    const a = this.ratioA * k, b = this.ratioB * k;
    return [
      { tier: 1, html: `Cross-multiply: a/b = ratioA/ratioB → a·ratioB = b·ratioA.` },
      { tier: 2, html: `Smallest multiplier that hits total ≥10 is <b>${k}</b> (gives ${a}+${b}=${a+b}).` },
      { tier: 3, html: `Set SLIDER 1 = <b>${a}</b>, SLIDER 2 = <b>${b}</b>.` },
    ];
  }
}
