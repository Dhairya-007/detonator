import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lastDigit, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level34',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true">
      <div class="badge cyan">GRID 7×5</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      X = last digit of serial mod 7. Y = vowel count mod 5. Click the right cell.
    </p>

    <div class="coord-grid">
      <div *ngFor="let row of [0,1,2,3,4]; let r = index" class="cg-row">
        <div *ngFor="let col of [0,1,2,3,4,5,6]; let c = index"
             class="cg-cell"
             [class.picked]="picked && picked[0] === r && picked[1] === c"
             [attr.data-rc]="r + '-' + c"
             (click)="pick(r, c)">
          <span class="cg-coord">{{ c }},{{ r }}</span>
        </div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level34Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  picked: [number, number] | null = null;
  targetX = 0; targetY = 0;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.targetX = lastDigit(this.serial) % 7;
    this.targetY = vowelsIn(this.serial) % 5;
    this.game.setInstructions(`
      <p><b>Device 34 — Coordinate Plot</b></p>
      <p>A 7×5 grid. Each cell shows its (X,Y) coordinates.</p>
      <div class="rule">TARGET X = (serial's last digit) mod 7.</div>
      <div class="rule">TARGET Y = (vowel count) mod 5.</div>
      <div class="rule">Click cell (X,Y). Origin (0,0) is top-left.</div>
    `);
  }

  pick(r: number, c: number) {
    this.audio.click();
    this.picked = [r, c];
  }

  onDetonate() {
    if (!this.picked) return this.game.mistake('No cell picked');
    const [r, c] = this.picked;
    if (c !== this.targetX || r !== this.targetY) {
      return this.game.mistake(`Picked (${c},${r}), target (${this.targetX},${this.targetY})`);
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const v = vowelsIn(this.serial);
    return [
      { tier: 1, html: `The badges next to the serial give you the two inputs you need.` },
      { tier: 2, html: `Last digit = <b>${d}</b>, ${d} mod 7 = <b>${this.targetX}</b>. Vowels = <b>${v}</b>, ${v} mod 5 = <b>${this.targetY}</b>.` },
      { tier: 3, html: `Click cell <b>(${this.targetX}, ${this.targetY})</b>.`, highlight: `.cg-cell[data-rc="${this.targetY}-${this.targetX}"]` },
    ];
  }
}
