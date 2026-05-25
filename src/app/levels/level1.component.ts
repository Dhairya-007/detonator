import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level1',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true"></app-device-frame>

    <div class="wires">
      <div *ngFor="let c of colors; let i = index"
           class="wire"
           [class.cut]="cuts.includes(i)"
           [style.--c]="cssColor(c)"
           [attr.data-color]="c"
           (click)="cutWire(i)">
        <div class="index">{{ i + 1 }}</div>
        <div class="strand"></div>
        <div class="tag">{{ c.toUpperCase() }}</div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level1Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  colors: string[] = [];
  cuts: number[] = [];
  armed = false;
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red', 'blue', 'yellow']);
    this.game.setInstructions(`
      <p><b>Device 01 — Basic Trigger</b></p>
      <p>This is a starter device. Two steps only.</p>
      <div class="rule">RULE A — If the serial's last digit is <b>ODD</b>, cut the <b style="color:var(--cyan)">BLUE</b> wire.</div>
      <div class="rule">RULE B — Otherwise, cut the <b style="color:var(--red)">RED</b> wire.</div>
      <div class="rule">RULE C — Then press <b style="color:var(--red)">DETONATE</b>.</div>
      <div class="rule note">CLUE — Serial always ends with a digit. The badge above shows ODD/EVEN for you.</div>
      <p style="color:var(--dim)">Cutting an extra wire counts as a mistake. No timer — take your time.</p>
    `);
  }

  get correctColor(): 'blue' | 'red' {
    return isOdd(lastDigit(this.serial)) ? 'blue' : 'red';
  }
  get correctIndex(): number { return this.colors.indexOf(this.correctColor); }

  cutWire(i: number) {
    if (this.cuts.includes(i)) return;
    this.audio.click();
    this.cuts = [...this.cuts, i];
    const c = this.colors[i];
    this.game.pushLog({ text: `Cut ${c} wire`, kind: 'info' });
    if (c === this.correctColor) {
      this.armed = true;
      this.game.pushLog({ text: 'Device armed — primed for detonation', kind: 'ok' });
    } else {
      this.armed = false;
      this.game.mistake(`Wrong wire cut: ${c} (expected ${this.correctColor})`);
    }
  }

  onDetonate() {
    if (!this.armed) return this.game.mistake('Detonator pressed without arming the device');
    const wrong = this.cuts.filter(i => this.colors[i] !== this.correctColor).length;
    if (wrong > 0) return this.game.mistake('Wrong wires were cut earlier');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const parity = isOdd(d) ? 'ODD' : 'EVEN';
    const colorWord = this.correctColor.toUpperCase();
    return [
      {
        tier: 1,
        html: `Only the <b>last character of the serial</b> matters. It's always a digit — check its parity.`,
        highlight: '.serial',
      },
      {
        tier: 2,
        html: `Serial ends in <b>${d}</b> → that's <b>${parity}</b>. Rule ${isOdd(d) ? 'A applies' : 'B applies'} → target is <b>${colorWord}</b>.`,
      },
      {
        tier: 3,
        html: `Cut wire <b>#${this.correctIndex + 1}</b> (the <span style="color:${cssColor(this.correctColor)}">${colorWord}</span> one), then press DETONATE. Reason: last digit ${d} is ${parity.toLowerCase()}.`,
        highlight: `.wire[data-color="${this.correctColor}"]`,
      },
    ];
  }
}
