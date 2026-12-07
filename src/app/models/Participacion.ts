export interface Participacion {
  id?: string;
  campaniaId: string;
  donanteId: string;
  rol: string;
  turno: string;
  fecha: string;
  horas: number;
  confirmada: boolean;
}
