import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, HostListener, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level5',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <div class="dial-wrap">
      <div #dial class="dial" (mousedown)="onDown($event)">
        <div class="needle" [style.transform]="'rotate(' + needleAngle + 'deg)'"></div>
        <div class="ctr"></div>
      </div>
      <div>
        <div class="freq-display">{{ pad(current) }} Hz</div>
        <div class="signal-bar"><div class="signal-fill" [style.width.%]="signalPct"></div></div>
        <div class="badge dim" style="margin-top:8px">SIGNAL {{ Math.round(signalPct) }}%</div>
        <div *ngIf="signalPct >= 95" class="badge green" style="margin-top:6px">● LOCKED</div>
      </div>
    </div>

    <p style="color:var(--dim); text-align:center; font-size:11px">
      Drag the dial • ◄ / ► arrow keys for fine tune
    </p>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level5Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);
  @ViewChild('dial', { static: true }) dial!: ElementRef<HTMLElement>;

  serial = '';
  target = 0;
  current = 0;
  dragging = false;
  lastAngle = 0;
  Math = Math;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.target = 10 + rnd(80);
    this.current = rnd(100);
    this.game.setInstructions(`
      <p><b>Device 05 — Frequency Lock</b></p>
      <p>Tune to the hidden frequency, then DETONATE.</p>
      <div class="rule">The TARGET is hidden — the <b>signal bar</b> shows closeness.</div>
      <div class="rule"><span style="color:var(--red)">RED</span> = far. <span style="color:var(--yellow)">YELLOW</span> = close. <span style="color:var(--green)">GREEN</span> = locked.</div>
      <div class="rule">Drag the dial or use <b>◄ / ►</b> arrow keys for fine tuning.</div>
      <div class="rule note">CLUE — within ±1 of target is enough. A "● LOCKED" badge appears at 95%+.</div>
    `);
  }

  ngOnDestroy() {
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
  }

  pad(n: number) { return n.toString().padStart(3, '0'); }
  get needleAngle() { return (this.current / 100) * 360; }
  get signalPct() {
    const d = Math.abs(this.current - this.target);
    return Math.max(0, 100 - d * 3);
  }

  onDown(e: MouseEvent) {
    this.dragging = true;
    this.lastAngle = this.pointerAngle(e);
    window.addEventListener('mousemove', this.onMove);
    window.addEventListener('mouseup', this.onUp);
  }
  onMove = (e: MouseEvent) => {
    if (!this.dragging) return;
    const a = this.pointerAngle(e);
    let delta = a - this.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    this.lastAngle = a;
    this.current = (this.current + Math.round(delta / 3.6) + 100) % 100;
    this.cd.markForCheck();
  };
  onUp = () => {
    this.dragging = false;
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
  };

  private pointerAngle(e: MouseEvent) {
    const r = this.dial.nativeElement.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') { this.current = (this.current + 99) % 100; this.cd.markForCheck(); }
    else if (e.key === 'ArrowRight') { this.current = (this.current + 1) % 100; this.cd.markForCheck(); }
  }

  onDetonate() {
    if (Math.abs(this.current - this.target) > 1) return this.game.mistake('Off-frequency — signal too weak');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const dist = Math.abs(this.current - this.target);
    const dir = this.current < this.target ? 'CLOCKWISE (higher)' : 'COUNTER-CLOCKWISE (lower)';
    return [
      { tier: 1, html: `Trust the signal bar — every Hz toward green is correct.` },
      { tier: 2, html: `You're <b>${dist}</b> Hz away. Turn <b>${dir}</b>. Target is roughly in the range <b>${Math.max(0, this.target - 10)}–${Math.min(99, this.target + 10)}</b>.` },
      { tier: 3, html: `Tune to <b>${this.target}</b> Hz, then DETONATE.` },
    ];
  }
}
