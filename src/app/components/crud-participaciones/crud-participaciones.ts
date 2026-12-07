import { Component, computed, ElementRef, inject, signal, ViewChild, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Participacion } from '../../models/Participacion';
import { Campania } from '../../models/Campania';
import { Donante } from '../../models/Donante';
import { ParticipacionesService } from '../../services/participaciones';
import { CampaniasService } from '../../services/campanias';
import { DonantesService } from '../../services/donantes';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
declare const bootstrap: any;

@Component({
  selector: 'app-crud-participaciones',
  imports: [ReactiveFormsModule, DatePipe, Alerta, Buscador, MatDialogModule, MatButtonModule],
  templateUrl: './crud-participaciones.html',
  styleUrl: './crud-participaciones.css',
})
export class CrudParticipaciones {
  participaciones = signal<Participacion[]>([]);
  campanias = signal<Campania[]>([]);
  donantes = signal<Donante[]>([]);
  filtro = signal('');

  participacionesFiltradas = computed(() => {
    return this.participaciones()
      .map((p) => {
        const campania = this.campanias().find((c) => c.id == p.campaniaId);
        const voluntario = this.donantes().find((d) => d.id == p.donanteId);
        return {
          ...p,
          campaniaTitulo: campania ? campania.titulo : 'Sin campaña',
          voluntarioNombre: voluntario ? voluntario.nombres : 'Sin voluntario',
        };
      })
      .filter(
        (p) =>
          p.campaniaTitulo.toLowerCase().includes(this.filtro()) ||
          p.voluntarioNombre.toLowerCase().includes(this.filtro()) ||
          p.rol.toLowerCase().includes(this.filtro()),
      );
  });

  voluntarios = computed(() => this.donantes().filter((d) => d.voluntario));

  mensaje = signal('');
  tipoMensaje = signal('success');

  private miservicio = inject(ParticipacionesService);
  private campaniasService = inject(CampaniasService);
  private donantesService = inject(DonantesService);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');
  private formBuilder = inject(FormBuilder);

  formParticipacion!: FormGroup;
  editingId: string | null = null;
  roles = ['Recolección', 'Clasificación', 'Entrega', 'Difusión'];
  turnos = ['Mañana', 'Tarde', 'Noche'];
  hoy = new Date().toLocaleDateString('en-CA');
  modalRef: any;
  @ViewChild('participacionModalRef') modalElement!: ElementRef;

  ngOnInit(): void {
    this.cargar();
    this.campaniasService.getAll().subscribe({
      next: (data) => this.campanias.set(data),
      error: () => this.mostrar('danger', 'No se pudieron cargar las campañas.'),
    });
    this.donantesService.getAll().subscribe({
      next: (data) => this.donantes.set(data),
      error: () => this.mostrar('danger', 'No se pudieron cargar los voluntarios.'),
    });
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.modalRef = new bootstrap.Modal(this.modalElement.nativeElement);
  }

  cargar() {
    this.miservicio.getAll().subscribe({
      next: (data) => this.participaciones.set(data),
      error: () => this.mostrar('danger', 'No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  initForm() {
    this.formParticipacion = this.formBuilder.group({
      campaniaId: ['', Validators.required],
      donanteId: ['', Validators.required],
      rol: ['', Validators.required],
      turno: ['', Validators.required],
      fecha: ['', Validators.required],
      horas: [null, [Validators.required, Validators.min(1), Validators.max(12), Validators.pattern(/^[0-9]+$/)]],
      confirmada: [false],
    });
  }

  mostrar(tipo: string, texto: string) {
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
  }

  openNew() {
    this.editingId = null;
    this.formParticipacion.reset({ campaniaId: '', donanteId: '', turno: '', confirmada: false });
    this.modalRef.show();
  }

  openEdit(participacion: Participacion) {
    this.editingId = participacion.id!;
    this.formParticipacion.patchValue(participacion);
    this.modalRef.show();
  }

  save() {
    if (this.formParticipacion.invalid) {
      this.formParticipacion.markAllAsTouched();
      return;
    }
    const data = this.formParticipacion.value;
    const campania = this.campanias().find((c) => c.id == data.campaniaId);

    const repetida = this.participaciones().some(
      (p) => p.campaniaId == data.campaniaId && p.donanteId == data.donanteId && p.id != this.editingId,
    );
    if (repetida) {
      this.mostrar('danger', 'Este voluntario ya está inscrito en esa campaña.');
      this.modalRef.hide();
      return;
    }
    if (campania && this.editingId == null && (!campania.activa || campania.fechaLimite < this.hoy)) {
      this.mostrar('danger', `La campaña "${campania.titulo}" ya no está recibiendo voluntarios.`);
      this.modalRef.hide();
      return;
    }
    if (campania && data.fecha > campania.fechaLimite) {
      this.mostrar('danger', `La fecha de participación no puede ser posterior a la fecha límite de la campaña.`);
      this.modalRef.hide();
      return;
    }

    if (this.editingId != null) {
      this.miservicio.update({ ...data, id: this.editingId }).subscribe({
        next: () => {
          this.mostrar('success', 'Participación actualizada correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo actualizar la participación. Intente de nuevo.'),
      });
    } else {
      this.miservicio.add(data).subscribe({
        next: () => {
          this.mostrar('success', 'El voluntario se unió a la campaña correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo registrar la participación. Intente de nuevo.'),
      });
    }
  }

  delete(participacion: Participacion) {
    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: { titulo: 'Eliminar participación', mensaje: '¿Está seguro de eliminar esta participación?', textoAceptar: 'Eliminar', textoCancelar: 'Cancelar' },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.miservicio.delete(participacion.id!).subscribe({
          next: () => {
            this.mostrar('success', 'Participación eliminada correctamente.');
            this.cargar();
          },
          error: () => this.mostrar('danger', 'No se pudo eliminar la participación.'),
        });
      }
    });
  }
}
