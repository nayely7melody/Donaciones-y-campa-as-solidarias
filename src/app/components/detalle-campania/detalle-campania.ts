import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Campania } from '../../models/Campania';
import { Beneficiario } from '../../models/Beneficiario';
import { Donacion } from '../../models/Donacion';
import { CampaniasService } from '../../services/campanias';
import { BeneficiariosService } from '../../services/beneficiarios';
import { DonacionesService } from '../../services/donaciones';
import { Alerta } from '../shared/alerta/alerta';
import { Card } from '../shared/card/card';

@Component({
  selector: 'app-detalle-campania',
  imports: [DatePipe, RouterLink, Alerta, Card],
  templateUrl: './detalle-campania.html',
  styleUrl: './detalle-campania.css',
})
export class DetalleCampania {
  campania = signal<Campania | null>(null);
  beneficiario = signal<Beneficiario | null>(null);
  donaciones = signal<Donacion[]>([]);
  error = signal('');

  private campaniasService = inject(CampaniasService);
  private beneficiariosService = inject(BeneficiariosService);
  private donacionesService = inject(DonacionesService);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';

    this.campaniasService.getById(id).subscribe({
      next: (data) => {
        this.campania.set(data);
        this.beneficiariosService.getById(data.beneficiarioId).subscribe({
          next: (ben) => this.beneficiario.set(ben),
        });
      },
      error: () => this.error.set('No se encontró la campaña o el servidor no responde.'),
    });

    this.donacionesService.getAll().subscribe({
      next: (data) => this.donaciones.set(data.filter((d) => d.campaniaId == id)),
    });
  }

  totalRecaudado(): number {
    let total = 0;
    for (const d of this.donaciones()) total += Number(d.cantidad);
    return total;
  }
}
