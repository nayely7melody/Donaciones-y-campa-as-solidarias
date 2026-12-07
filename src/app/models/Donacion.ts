export interface Donacion {
  id?: string;
  campaniaId: string;
  donanteId: string;
  tipo: string;
  cantidad: number;
  fecha: string;
  entregada: boolean;
  observacion: string;
}
