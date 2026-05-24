import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-detonate-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="device-row center-row">
      <button class="detonate" (click)="press.emit()">▶ DETONATE</button>
    </div>
  `
})
export class DetonateButtonComponent {
  @Output() press = new EventEmitter<void>();
}
