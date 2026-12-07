import { Component, computed, ElementRef, inject, signal, ViewChild, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Donacion } from '../../models/Donacion';
import { Campania } from '../../models/Campania';
import { Donante } from '../../models/Donante';
import { DonacionesService } from '../../services/donaciones';
import { CampaniasService } from '../../services/campanias';
import { DonantesService } from '../../services/donantes';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
declare const bootstrap: any;

@Component({
  selector: 'app-crud-donaciones',
  imports: [ReactiveFormsModule, DatePipe, Alerta, Buscador, MatDialogModule, MatButtonModule],
  templateUrl: './crud-donaciones.html',
  styleUrl: './crud-donaciones.css',
})
export class CrudDonaciones {
  donaciones = signal<Donacion[]>([]);
  campanias = signal<Campania[]>([]);
  donantes = signal<Donante[]>([]);
  filtro = signal('');

  donacionesFiltradas = computed(() => {
    return this.donaciones()
      .map((d) => {
        const campania = this.campanias().find((c) => c.id == d.campaniaId);
        const donante = this.donantes().find((x) => x.id == d.donanteId);
        return {
          ...d,
          campaniaTitulo: campania ? campania.titulo : 'Sin campaña',
          donanteNombre: donante ? donante.nombres : 'Sin donante',
        };
      })
      .filter(
        (d) =>
          d.campaniaTitulo.toLowerCase().includes(this.filtro()) ||
          d.donanteNombre.toLowerCase().includes(this.filtro()) ||
          d.tipo.toLowerCase().includes(this.filtro()),
      );
  });

  mensaje = signal('');
  tipoMensaje = signal('success');

  private miservicio = inject(DonacionesService);
  private campaniasService = inject(CampaniasService);
  private donantesService = inject(DonantesService);
  private route = inject(ActivatedRoute);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');
  private formBuilder = inject(FormBuilder);

  formDonacion!: FormGroup;
  editingId: string | null = null;
  tipos = ['Ropa', 'Alimentos', 'Juguetes', 'Útiles'];
  hoy = new Date().toLocaleDateString('en-CA');
  modalRef: any;
  @ViewChild('donacionModalRef') modalElement!: ElementRef;

  ngOnInit(): void {
    this.cargar();
    this.campaniasService.getAll().subscribe({
      next: (data) => this.campanias.set(data),
      error: () => this.mostrar('danger', 'No se pudieron cargar las campañas.'),
    });
    this.donantesService.getAll().subscribe({
      next: (data) => this.donantes.set(data),
      error: () => this.mostrar('danger', 'No se pudieron cargar los donantes.'),
    });
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.modalRef = new bootstrap.Modal(this.modalElement.nativeElement);

    const campaniaId = this.route.snapshot.paramMap.get('campaniaId');
    if (campaniaId) {
      this.openNew();
      this.formDonacion.patchValue({ campaniaId: campaniaId });
    }
  }

  cargar() {
    this.miservicio.getAll().subscribe({
      next: (data) => this.donaciones.set(data),
      error: () => this.mostrar('danger', 'No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  initForm() {
    this.formDonacion = this.formBuilder.group({
      campaniaId: ['', Validators.required],
      donanteId: ['', Validators.required],
      tipo: ['', Validators.required],
      cantidad: [null, [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^[0-9]+$/)]],
      fecha: [this.hoy, Validators.required],
      observacion: ['', Validators.maxLength(100)],
      entregada: [false],
    });
  }

  mostrar(tipo: string, texto: string) {
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
  }

  openNew() {
    this.editingId = null;
    this.formDonacion.reset({ campaniaId: '', donanteId: '', fecha: this.hoy, observacion: '', entregada: false });
    this.modalRef.show();
  }

  openEdit(donacion: Donacion) {
    this.editingId = donacion.id!;
    this.formDonacion.patchValue(donacion);
    this.modalRef.show();
  }

  aceptaTipo(campania: Campania, tipo: string): boolean {
    if (tipo == 'Ropa') return campania.ropa;
    if (tipo == 'Alimentos') return campania.alimentos;
    if (tipo == 'Juguetes') return campania.juguetes;
    return campania.utiles;
  }

  save() {
    if (this.formDonacion.invalid) {
      this.formDonacion.markAllAsTouched();
      return;
    }
    const data = this.formDonacion.value;
    const campania = this.campanias().find((c) => c.id == data.campaniaId);

    if (campania && !this.aceptaTipo(campania, data.tipo)) {
      this.mostrar('danger', `La campaña "${campania.titulo}" no recibe donaciones de tipo ${data.tipo}.`);
      this.modalRef.hide();
      return;
    }
    if (campania && this.editingId == null && (!campania.activa || campania.fechaLimite < this.hoy)) {
      this.mostrar('danger', `La campaña "${campania.titulo}" ya no está recibiendo donaciones.`);
      this.modalRef.hide();
      return;
    }

    if (this.editingId != null) {
      this.miservicio.update({ ...data, id: this.editingId }).subscribe({
        next: () => {
          this.mostrar('success', 'Donación actualizada correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo actualizar la donación. Intente de nuevo.'),
      });
    } else {
      this.miservicio.add(data).subscribe({
        next: () => {
          this.mostrar('success', '¡Gracias! La donación se registró correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo registrar la donación. Intente de nuevo.'),
      });
    }
  }

  delete(donacion: Donacion) {
    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: { titulo: 'Eliminar donación', mensaje: `¿Está seguro de eliminar la donación de ${donacion.cantidad} unidades de ${donacion.tipo}?`, textoAceptar: 'Eliminar', textoCancelar: 'Cancelar' },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.miservicio.delete(donacion.id!).subscribe({
          next: () => {
            this.mostrar('success', 'Donación eliminada correctamente.');
            this.cargar();
          },
          error: () => this.mostrar('danger', 'No se pudo eliminar la donación.'),
        });
      }
    });
  }
}
