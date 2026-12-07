import { Component, computed, ElementRef, inject, signal, ViewChild, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Beneficiario } from '../../models/Beneficiario';
import { Campania } from '../../models/Campania';
import { BeneficiariosService } from '../../services/beneficiarios';
import { CampaniasService } from '../../services/campanias';
import { Alerta } from '../shared/alerta/alerta';
import { Buscador } from '../shared/buscador/buscador';
declare const bootstrap: any;

@Component({
  selector: 'app-crud-beneficiarios',
  imports: [ReactiveFormsModule, Alerta, Buscador, MatDialogModule, MatButtonModule],
  templateUrl: './crud-beneficiarios.html',
  styleUrl: './crud-beneficiarios.css',
})
export class CrudBeneficiarios {
  beneficiarios = signal<Beneficiario[]>([]);
  campanias = signal<Campania[]>([]);
  filtro = signal('');

  beneficiariosFiltrados = computed(() => {
    return this.beneficiarios().filter(
      (b) =>
        b.nombre.toLowerCase().includes(this.filtro()) ||
        b.ciudad.toLowerCase().includes(this.filtro()) ||
        b.tipo.toLowerCase().includes(this.filtro()),
    );
  });

  mensaje = signal('');
  tipoMensaje = signal('success');

  private miservicio = inject(BeneficiariosService);
  private campaniasService = inject(CampaniasService);
  private dialog = inject(MatDialog);
  dialogo = viewChild.required<TemplateRef<any>>('dialogo');
  private formBuilder = inject(FormBuilder);

  formBeneficiario!: FormGroup;
  editingId: string | null = null;
  tipos = ['Persona', 'Familia', 'Comunidad', 'Fundación'];
  ciudades = ['Guayaquil', 'Durán', 'Daule', 'Samborondón', 'Milagro', 'Salinas'];
  modalRef: any;
  @ViewChild('beneficiarioModalRef') modalElement!: ElementRef;

  ngOnInit(): void {
    this.cargar();
    this.campaniasService.getAll().subscribe({
      next: (data) => this.campanias.set(data),
    });
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.modalRef = new bootstrap.Modal(this.modalElement.nativeElement);
  }

  cargar() {
    this.miservicio.getAll().subscribe({
      next: (data) => this.beneficiarios.set(data),
      error: () => this.mostrar('danger', 'No se pudo conectar con el servidor. Verifique que json-server esté corriendo.'),
    });
  }

  initForm() {
    this.formBeneficiario = this.formBuilder.group({
      nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
      tipo: ['', Validators.required],
      ciudad: ['', Validators.required],
      direccion: ['', [Validators.required, Validators.minLength(5)]],
      personas: [null, [Validators.required, Validators.min(1), Validators.max(5000)]],
      verificado: [false],
    });
  }

  mostrar(tipo: string, texto: string) {
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
  }

  openNew() {
    this.editingId = null;
    this.formBeneficiario.reset({ ciudad: '', verificado: false });
    this.modalRef.show();
  }

  openEdit(beneficiario: Beneficiario) {
    this.editingId = beneficiario.id!;
    this.formBeneficiario.patchValue(beneficiario);
    this.modalRef.show();
  }

  save() {
    if (this.formBeneficiario.invalid) {
      this.formBeneficiario.markAllAsTouched();
      return;
    }
    const data = this.formBeneficiario.value;

    if (this.editingId != null) {
      this.miservicio.update({ ...data, id: this.editingId }).subscribe({
        next: () => {
          this.mostrar('success', 'Beneficiario actualizado correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo actualizar el beneficiario. Intente de nuevo.'),
      });
    } else {
      this.miservicio.add(data).subscribe({
        next: () => {
          this.mostrar('success', 'Beneficiario registrado correctamente.');
          this.cargar();
          this.modalRef.hide();
        },
        error: () => this.mostrar('danger', 'No se pudo registrar el beneficiario. Intente de nuevo.'),
      });
    }
  }

  delete(beneficiario: Beneficiario) {
    const tieneCampanias = this.campanias().some((c) => c.beneficiarioId == beneficiario.id);
    if (tieneCampanias) {
      this.dialog.open(this.dialogo(), {
        width: '400px',
        data: { titulo: 'No se puede eliminar', mensaje: `${beneficiario.nombre} tiene campañas registradas a su favor.` },
      });
      return;
    }

    const ref = this.dialog.open(this.dialogo(), {
      width: '400px',
      data: { titulo: 'Eliminar beneficiario', mensaje: `¿Está seguro de eliminar a ${beneficiario.nombre}?`, textoAceptar: 'Eliminar', textoCancelar: 'Cancelar' },
    });
    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.miservicio.delete(beneficiario.id!).subscribe({
          next: () => {
            this.mostrar('success', 'Beneficiario eliminado correctamente.');
            this.cargar();
          },
          error: () => this.mostrar('danger', 'No se pudo eliminar el beneficiario.'),
        });
      }
    });
  }
}
