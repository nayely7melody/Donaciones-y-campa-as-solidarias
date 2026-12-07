import { Component, computed, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Campania } from '../../models/Campania';
import { Donacion } from '../../models/Donacion';
import { CampaniasService } from '../../services/campanias';
import { DonacionesService } from '../../services/donaciones';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
import { Card } from '../shared/card/card';

@Component({
  selector: 'app-catalogo-campanias',
  imports: [DatePipe, Alerta, Buscador, Card, MatDialogModule, MatButtonModule],
  templateUrl: './catalogo-campanias.html',
  styleUrl: './catalogo-campanias.css',
})
export class CatalogoCampanias {
  campanias = signal<Campania[]>([]);
  donaciones = signal<Donacion[]>([]);
  filtro = signal('');
  error = signal('');
  hoy = new Date().toLocaleDateString('en-CA');

  campaniasActivas = computed(() => {
    return this.campanias()
      .filter((c) => c.activa && c.fechaLimite >= this.hoy)
      .filter((c) => c.titulo.toLowerCase().includes(this.filtro()) || c.ubicacion.toLowerCase().includes(this.filtro()))
      .map((c) => {
        let recaudado = 0;
        for (const d of this.donaciones()) {
          if (d.campaniaId == c.id) recaudado += Number(d.cantidad);
        }
        return { ...c, recaudado };
      });
  });

  private campaniasService = inject(CampaniasService);
  private donacionesService = inject(DonacionesService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');

  ngOnInit(): void {
    forkJoin([this.campaniasService.getAll(), this.donacionesService.getAll()]).subscribe({
      next: ([campanias, donaciones]) => {
        this.campanias.set(campanias);
        this.donaciones.set(donaciones);
      },
      error: () => this.error.set('No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  vermas(id: string | undefined) {
    this.router.navigate(['/campania-detalle', id]);
  }

  donar(campania: Campania) {
    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: {
        titulo: 'Donar a la campaña',
        mensaje: `Va a registrar una donación para "${campania.titulo}". Lugar de recolección: ${campania.ubicacion}.`,
        textoAceptar: 'Continuar',
        textoCancelar: 'Cancelar',
      },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.router.navigate(['/donaciones', campania.id]);
      }
    });
  }
}
