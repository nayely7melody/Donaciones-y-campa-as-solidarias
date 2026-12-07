import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-alerta',
  imports: [],
  templateUrl: './alerta.html',
  styleUrl: './alerta.css',
})
export class Alerta {
  tipo = input<string>('success');
  mensaje = input<string>('');
  cerrar = output<void>();
}
