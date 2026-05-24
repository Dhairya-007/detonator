import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level26',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true"></app-device-frame>

    <div class="wires">
      <div *ngFor="let c of colors; let i = index"
           class="wire"
           [class.cut]="cut === i"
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
export class Level26Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  colors: string[] = [];
  cut: number | null = null;
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red','blue','yellow','green','white','black']);
    this.game.setInstructions(`
      <p><b>Device 26 — Priority Wire</b></p>
      <p>6 wires. Apply rules <b>in order</b>; cut the FIRST one that matches.</p>
      <div class="rule">1. More than 2 vowels in serial AND a <b style="color:var(--green)">GREEN</b> wire exists → cut the GREEN.</div>
      <div class="rule">2. Last digit is ODD AND a <b style="color:var(--red)">RED</b> wire exists → cut the LAST RED.</div>
      <div class="rule">3. Exactly one <b style="color:var(--cyan)">BLUE</b> wire → cut the FIRST BLUE.</div>
      <div class="rule">4. A <b style="color:var(--yellow)">YELLOW</b> exists → cut the LAST YELLOW.</div>
      <div class="rule">5. Otherwise → cut the LAST wire.</div>
      <div class="rule note">Cut EXACTLY ONE wire, then DETONATE.</div>
    `);
  }

  private solve(): number {
    const v = vowelsIn(this.serial);
    const odd = isOdd(lastDigit(this.serial));
    const idx = (color: string, last = false) => {
      const matches: number[] = [];
      this.colors.forEach((c, i) => { if (c === color) matches.push(i); });
      return last ? matches[matches.length - 1] : matches[0];
    };
    if (v > 2 && this.colors.includes('green')) return idx('green');
    if (odd && this.colors.includes('red')) return idx('red', true);
    if (this.colors.filter(c => c === 'blue').length === 1) return idx('blue');
    if (this.colors.includes('yellow')) return idx('yellow', true);
    return this.colors.length - 1;
  }

  cutWire(i: number) {
    if (this.cut !== null) return;
    this.audio.click();
    this.cut = i;
    const expected = this.solve();
    if (i !== expected) this.game.mistake(`Cut wire #${i + 1} (${this.colors[i]}) but expected #${expected + 1} (${this.colors[expected]})`);
    else this.game.pushLog({ text: `Cut wire #${i + 1} (${this.colors[i]})`, kind: 'ok' });
  }

  onDetonate() {
    if (this.cut === null) return this.game.mistake('No wire cut');
    if (this.cut !== this.solve()) return this.game.mistake('Wrong wire was cut');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const v = vowelsIn(this.serial);
    const odd = isOdd(lastDigit(this.serial));
    const expected = this.solve();
    let reason = 'rule 5 (no earlier rule matched)';
    if (v > 2 && this.colors.includes('green')) reason = `rule 1 (vowels=${v}>2 and GREEN exists)`;
    else if (odd && this.colors.includes('red')) reason = `rule 2 (last digit odd and RED exists)`;
    else if (this.colors.filter(c => c === 'blue').length === 1) reason = `rule 3 (exactly one BLUE)`;
    else if (this.colors.includes('yellow')) reason = `rule 4 (YELLOW exists)`;
    return [
      { tier: 1, html: `Stop at the FIRST rule that matches. Later rules don't apply once earlier ones do.` },
      { tier: 2, html: `Vowels=<b>${v}</b>. Parity=<b>${odd ? 'ODD' : 'EVEN'}</b>. Blue count=<b>${this.colors.filter(c=>c==='blue').length}</b>. First matching rule: <b>${reason}</b>.` },
      { tier: 3, html: `Cut wire <b>#${expected + 1}</b> (${this.colors[expected]}).`, highlight: `.wire[data-color="${this.colors[expected]}"]` },
    ];
  }
}
