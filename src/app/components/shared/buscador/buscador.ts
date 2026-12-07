import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-buscador',
  imports: [],
  templateUrl: './buscador.html',
  styleUrl: './buscador.css',
})
export class Buscador {
  placeholder = input<string>('Buscar...');
  buscar = output<string>();

  onBuscar(caja: HTMLInputElement) {
    this.buscar.emit(caja.value.toLowerCase());
  }

  limpiar(caja: HTMLInputElement) {
    caja.value = '';
    this.buscar.emit('');
  }
}
