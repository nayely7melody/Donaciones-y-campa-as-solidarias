import { Component, computed, ElementRef, inject, signal, ViewChild, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Donante } from '../../models/Donante';
import { Donacion } from '../../models/Donacion';
import { DonantesService } from '../../services/donantes';
import { DonacionesService } from '../../services/donaciones';
import { Participacion } from '../../models/Participacion';
import { ParticipacionesService } from '../../services/participaciones';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
declare const bootstrap: any;

@Component({
  selector: 'app-crud-donantes',
  imports: [ReactiveFormsModule, Alerta, Buscador, MatDialogModule, MatButtonModule],
  templateUrl: './crud-donantes.html',
  styleUrl: './crud-donantes.css',
})
export class CrudDonantes {
  donantes = signal<Donante[]>([]);
  donaciones = signal<Donacion[]>([]);
  participaciones = signal<Participacion[]>([]);
  filtro = signal('');

  donantesFiltrados = computed(() => {
    return this.donantes().filter(
      (d) =>
        d.nombres.toLowerCase().includes(this.filtro()) ||
        d.cedula.includes(this.filtro()) ||
        d.correo.toLowerCase().includes(this.filtro()),
    );
  });

  mensaje = signal('');
  tipoMensaje = signal('success');

  private miservicio = inject(DonantesService);
  private donacionesService = inject(DonacionesService);
  private participacionesService = inject(ParticipacionesService);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');
  private formBuilder = inject(FormBuilder);

  formDonante!: FormGroup;
  editingId: string | null = null;
  tipos = ['Persona', 'Empresa'];
  modalRef: any;
  @ViewChild('donanteModalRef') modalElement!: ElementRef;

  ngOnInit(): void {
    this.cargar();
    this.donacionesService.getAll().subscribe({
      next: (data) => this.donaciones.set(data),
    });
    this.participacionesService.getAll().subscribe({
      next: (data) => this.participaciones.set(data),
    });
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.modalRef = new bootstrap.Modal(this.modalElement.nativeElement);
  }

  cargar() {
    this.miservicio.getAll().subscribe({
      next: (data) => this.donantes.set(data),
      error: () => this.mostrar('danger', 'No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  initForm() {
    this.formDonante = this.formBuilder.group({
      nombres: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
      cedula: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      correo: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required, Validators.pattern(/^0[0-9]{8,9}$/)]],
      tipo: ['', Validators.required],
      voluntario: [false],
    });
  }

  mostrar(tipo: string, texto: string) {
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
  }

  openNew() {
    this.editingId = null;
    this.formDonante.reset({ tipo: '', voluntario: false });
    this.modalRef.show();
  }

  openEdit(donante: Donante) {
    this.editingId = donante.id!;
    this.formDonante.patchValue(donante);
    this.modalRef.show();
  }

  save() {
    if (this.formDonante.invalid) {
      this.formDonante.markAllAsTouched();
      return;
    }
    const data = this.formDonante.value;

    const repetido = this.donantes().some((d) => d.cedula == data.cedula && d.id != this.editingId);
    if (repetido) {
      this.mostrar('danger', `Ya existe un donante con la cédula ${data.cedula}.`);
      this.modalRef.hide();
      return;
    }

    if (this.editingId != null) {
      this.miservicio.update({ ...data, id: this.editingId }).subscribe({
        next: () => {
          this.mostrar('success', 'Donante actualizado correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo actualizar el donante. Intente de nuevo.'),
      });
    } else {
      this.miservicio.add(data).subscribe({
        next: () => {
          this.mostrar('success', 'Donante registrado correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo registrar el donante. Intente de nuevo.'),
      });
    }
  }

  delete(donante: Donante) {
    const tieneDonaciones = this.donaciones().some((d) => d.donanteId == donante.id);
    const tieneParticipaciones = this.participaciones().some((p) => p.donanteId == donante.id);
    if (tieneDonaciones || tieneParticipaciones) {
      this.dialog.open(this.dialogo(), {
        width: '400px',
        data: { titulo: 'No se puede eliminar', mensaje: `${donante.nombres} tiene donaciones o participaciones registradas.` },
      });
      return;
    }

    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: { titulo: 'Eliminar donante', mensaje: `¿Está seguro de eliminar a ${donante.nombres}?`, textoAceptar: 'Eliminar', textoCancelar: 'Cancelar' },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.miservicio.delete(donante.id!).subscribe({
          next: () => {
            this.mostrar('success', 'Donante eliminado correctamente.');
            this.cargar();
          },
          error: () => this.mostrar('danger', 'No se pudo eliminar el donante.'),
        });
      }
    });
  }
}
