import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { lastDigit, vowelsIn, isOdd, lettersIn, digitsIn } from '../services/utils';

/**
 * Renders the standard device header. Shows the serial and ALL the derived
 * facts a puzzle rule might reference, so the player never has to compute
 * them in their head. This is the "better clue indication" layer.
 *
 * Show/hide individual badges via inputs — a level only shows what its
 * rules actually use, so the manual stays honest.
 */
@Component({
  selector: 'app-device-frame',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="device-row">
      <div class="serial">SN: {{ serial }}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap">
        <div *ngIf="showParity" class="badge cyan">
          LAST: {{ lastChar }} → {{ lastDigitVal }} ({{ parityWord }})
        </div>
        <div *ngIf="showVowels" class="badge magenta">
          VOWELS: {{ vowelCount }}
        </div>
        <div *ngIf="showLetters" class="badge dim">
          LETTERS: {{ letterList.join('') }}
        </div>
        <div *ngIf="showDigits" class="badge dim">
          DIGITS: {{ digitList.join('') }}
        </div>
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class DeviceFrameComponent {
  @Input({ required: true }) serial!: string;
  @Input() showParity = false;
  @Input() showVowels = false;
  @Input() showLetters = false;
  @Input() showDigits = false;

  get lastChar() { return this.serial[this.serial.length - 1]; }
  get lastDigitVal() { return lastDigit(this.serial); }
  get parityWord() { return isOdd(this.lastDigitVal) ? 'ODD' : 'EVEN'; }
  get vowelCount() { return vowelsIn(this.serial); }
  get letterList() { return lettersIn(this.serial); }
  get digitList() { return digitsIn(this.serial); }
}
