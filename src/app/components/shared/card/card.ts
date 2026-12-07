import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type CardVariant = 'default' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-card',
  templateUrl: './card.html',
  styleUrl: './card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Card {
  title = input.required<string>();
  subtitle = input<string>();
  image = input<string>();
  badge = input<string>();
  variant = input<CardVariant>('default');
  clickable = input(false);

  cardClick = output<void>();

  onActivate() {
    if (this.clickable()) {
      this.cardClick.emit();
    }
  }
}