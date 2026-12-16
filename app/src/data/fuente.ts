import type { Club, Respuesta } from '../engine';

/**
 * De dónde salen los datos. Hoy: datos ficticios de demostración.
 * En SharePoint se implementa con listas (Socios, Hijos y nietos, Supuestos) usando PnPjs,
 * sin cambiar el motor ni las pantallas.
 */
export interface FuenteDatos {
  nombre: string;
  cargarClub(): Promise<Club>;
  guardarRespuesta(personaId: number, respuesta: Respuesta, probabilidad?: number): Promise<void>;
}
