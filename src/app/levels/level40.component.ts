import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

interface Light { id: number; color: 'red' | 'yellow' | 'green'; }

@Component({
  selector: 'app-level40',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Press each light EXACTLY ONCE. A light may only be pressed if NONE of the lights to its left have a higher "priority":
      GREEN &gt; YELLOW &gt; RED.
    </p>

    <div style="display:flex;gap:10px;justify-content:center;margin:14px 0">
      <div *ngFor="let l of lights"
           class="relay-light"
           [class.red]="l.color === 'red'"
           [class.on]="l.color === 'yellow'"
           [class.green]="l.color === 'green'"
           [class.done]="pressed.includes(l.id)"
           [attr.data-id]="l.id"
           (click)="press(l.id)">
        {{ pressed.includes(l.id) ? '✓' : l.id }}
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level40Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  lights: Light[] = [];
  pressed: number[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const colors = shuffle(['red','red','yellow','yellow','green','green'] as const).slice(0, 5);
    this.lights = colors.map((c, i) => ({ id: i + 1, color: c }));
    this.game.setInstructions(`
      <p><b>Device 40 — Relay Sequence</b></p>
      <p>5 lights. Press each once. Constraint: a light is only allowed if no <em>higher-priority</em> light to its left is still unpressed.</p>
      <div class="rule">Priority: GREEN &gt; YELLOW &gt; RED.</div>
      <div class="rule note">Algorithm: at each step, press the leftmost light whose color is the highest-priority among unpressed lights to its left (inclusive).</div>
    `);
  }

  private rank(c: Light['color']) { return c === 'green' ? 3 : c === 'yellow' ? 2 : 1; }

  private allowed(id: number): boolean {
    const idx = this.lights.findIndex(l => l.id === id);
    if (idx < 0 || this.pressed.includes(id)) return false;
    // any unpressed light to the left with higher priority blocks it.
    for (let i = 0; i < idx; i++) {
      const l = this.lights[i];
      if (!this.pressed.includes(l.id) && this.rank(l.color) > this.rank(this.lights[idx].color)) return false;
    }
    return true;
  }

  press(id: number) {
    if (this.pressed.includes(id)) return;
    this.audio.click();
    if (!this.allowed(id)) return this.game.mistake(`Light ${id} blocked by a higher-priority unpressed light to its left`);
    this.pressed = [...this.pressed, id];
    this.game.pushLog({ text: `Pressed light ${id}`, kind: 'ok' });
  }

  private solveOrder(): number[] {
    // Simulate: repeatedly find an allowed light.
    const order: number[] = [];
    const done = new Set<number>();
    while (done.size < this.lights.length) {
      let picked = -1;
      for (const l of this.lights) {
        if (done.has(l.id)) continue;
        const idx = this.lights.findIndex(x => x.id === l.id);
        let blocked = false;
        for (let i = 0; i < idx; i++) {
          const ll = this.lights[i];
          if (!done.has(ll.id) && this.rank(ll.color) > this.rank(l.color)) { blocked = true; break; }
        }
        if (!blocked) { picked = l.id; break; }
      }
      if (picked < 0) break;
      order.push(picked);
      done.add(picked);
    }
    return order;
  }

  onDetonate() {
    if (this.pressed.length !== this.lights.length) return this.game.mistake('Not all lights pressed');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const order = this.solveOrder();
    return [
      { tier: 1, html: `Always press the leftmost light of the highest-priority color remaining.` },
      { tier: 2, html: `GREEN lights go first wherever they sit. Then YELLOWs. Then REDs — but only when nothing higher to their left remains.` },
      { tier: 3, html: `Order: <b>${order.join(' → ')}</b>.`, highlight: `.relay-light[data-id="${order[0]}"]` },
    ];
  }
}
