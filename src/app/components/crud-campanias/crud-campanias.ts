import { Component, computed, ElementRef, inject, signal, ViewChild, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Campania } from '../../models/Campania';
import { Beneficiario } from '../../models/Beneficiario';
import { Donacion } from '../../models/Donacion';
import { CampaniasService } from '../../services/campanias';
import { BeneficiariosService } from '../../services/beneficiarios';
import { DonacionesService } from '../../services/donaciones';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
declare const bootstrap: any;

@Component({
  selector: 'app-crud-campanias',
  imports: [ReactiveFormsModule, DatePipe, Alerta, Buscador, MatDialogModule, MatButtonModule],
  templateUrl: './crud-campanias.html',
  styleUrl: './crud-campanias.css',
})
export class CrudCampanias {
  campanias = signal<Campania[]>([]);
  beneficiarios = signal<Beneficiario[]>([]);
  donaciones = signal<Donacion[]>([]);
  filtro = signal('');

  campaniasFiltradas = computed(() => {
    return this.campanias()
      .map((c) => {
        const ben = this.beneficiarios().find((b) => b.id == c.beneficiarioId);
        return { ...c, beneficiarioNombre: ben ? ben.nombre : 'Sin beneficiario' };
      })
      .filter(
        (c) =>
          c.titulo.toLowerCase().includes(this.filtro()) ||
          c.beneficiarioNombre.toLowerCase().includes(this.filtro()) ||
          c.ubicacion.toLowerCase().includes(this.filtro()),
      );
  });

  mensaje = signal('');
  tipoMensaje = signal('success');

  private miservicio = inject(CampaniasService);
  private beneficiariosService = inject(BeneficiariosService);
  private donacionesService = inject(DonacionesService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');
  private formBuilder = inject(FormBuilder);

  formCampania!: FormGroup;
  editingId: string | null = null;
  errorTipos = false;
  hoy = new Date().toLocaleDateString('en-CA');
  modalRef: any;
  @ViewChild('campaniaModalRef') modalElement!: ElementRef;

  ngOnInit(): void {
    this.cargar();
    this.beneficiariosService.getAll().subscribe({
      next: (data) => this.beneficiarios.set(data),
      error: () => this.mostrar('danger', 'No se pudieron cargar los beneficiarios.'),
    });
    this.donacionesService.getAll().subscribe({
      next: (data) => this.donaciones.set(data),
    });
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.modalRef = new bootstrap.Modal(this.modalElement.nativeElement);
  }

  cargar() {
    this.miservicio.getAll().subscribe({
      next: (data) => this.campanias.set(data),
      error: () => this.mostrar('danger', 'No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  initForm() {
    this.formCampania = this.formBuilder.group({
      titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(60)]],
      descripcion: ['', [Validators.required, Validators.minLength(10)]],
      beneficiarioId: ['', Validators.required],
      ubicacion: ['', [Validators.required, Validators.minLength(5)]],
      fechaLimite: ['', Validators.required],
      meta: [null, [Validators.required, Validators.min(1), Validators.pattern(/^[0-9]+$/)]],
      ropa: [false],
      alimentos: [false],
      juguetes: [false],
      utiles: [false],
      activa: [true],
    });
  }

  mostrar(tipo: string, texto: string) {
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
  }

  openNew() {
    this.editingId = null;
    this.errorTipos = false;
    this.formCampania.reset({ beneficiarioId: '', ropa: false, alimentos: false, juguetes: false, utiles: false, activa: true });
    this.modalRef.show();
  }

  openEdit(campania: Campania) {
    this.editingId = campania.id!;
    this.errorTipos = false;
    this.formCampania.patchValue(campania);
    this.modalRef.show();
  }

  view(id: string | undefined) {
    this.router.navigate(['/campania-detalle', id]);
  }

  save() {
    const data = this.formCampania.value;
    this.errorTipos = !data.ropa && !data.alimentos && !data.juguetes && !data.utiles;

    if (this.formCampania.invalid || this.errorTipos) {
      this.formCampania.markAllAsTouched();
      return;
    }

    if (this.editingId != null) {
      this.miservicio.update({ ...data, id: this.editingId }).subscribe({
        next: () => {
          this.mostrar('success', 'Campaña actualizada correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo actualizar la campaña. Intente de nuevo.'),
      });
    } else {
      this.miservicio.add(data).subscribe({
        next: () => {
          this.mostrar('success', 'Campaña creada correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo crear la campaña. Intente de nuevo.'),
      });
    }
  }

  delete(campania: Campania) {
    const tieneDonaciones = this.donaciones().some((d) => d.campaniaId == campania.id);
    if (tieneDonaciones) {
      this.dialog.open(this.dialogo(), {
        width: '400px',
        data: { titulo: 'No se puede eliminar', mensaje: `La campaña "${campania.titulo}" ya tiene donaciones registradas. Puede desactivarla.` },
      });
      return;
    }

    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: { titulo: 'Eliminar campaña', mensaje: `¿Está seguro de eliminar la campaña "${campania.titulo}"?`, textoAceptar: 'Eliminar', textoCancelar: 'Cancelar' },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.miservicio.delete(campania.id!).subscribe({
          next: () => {
            this.mostrar('success', 'Campaña eliminada correctamente.');
            this.cargar();
          },
          error: () => this.mostrar('danger', 'No se pudo eliminar la campaña.'),
        });
      }
    });
  }
}
