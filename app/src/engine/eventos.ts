import type { Club, Parametros, Persona } from './types';
import { cuotaMensual, edadActual, esElegible, porcentajeTramo, probabilidadPersona } from './rules';

export interface CumpleDieciocho { persona: Persona; mes: number; probabilidad: number }
export interface CambioTramo { persona: Persona; mes: number; edad: number; antes: number; despues: number; diferenciaMensual: number }
export interface DerechoEnRiesgo { numero: number; titular: Persona; edad: number }

export interface EventosConocidos {
  anio: number;
  cumplen18: CumpleDieciocho[];
  /** Suma de probabilidades: cuántos se espera que entren */
  nuevosEsperados: number;
  cambiosTramo: CambioTramo[];
  /** Nietos que llegan a la edad mínima y entran a la proyección */
  nietosQueEntran: Persona[];
  derechosEnRiesgo: DerechoEnRiesgo[];
}

/**
 * Lo que ya se sabe que pasa en un año a partir de las fechas de nacimiento:
 * quiénes cumplen 18, quiénes cambian de tramo y qué derechos hay que vigilar.
 */
export function eventosDelAnio(club: Club, p: Parametros, anio: number): EventosConocidos {
  const cumplen18 = club.personas
    .filter((per) => esElegible(per, p) && per.anioNacimiento + 18 === anio)
    .map((per) => ({ persona: per, mes: per.mesNacimiento, probabilidad: probabilidadPersona(per, club, p) }))
    .sort((a, b) => a.mes - b.mes);

  const cuota = cuotaMensual(anio, p);
  const cambiosTramo: CambioTramo[] = [];
  for (const per of club.personas) {
    if (per.estado !== 'HIJ') continue;
    const edad = anio - per.anioNacimiento;
    const antes = porcentajeTramo(edad - 1, p.tramos), despues = porcentajeTramo(edad, p.tramos);
    if (antes !== despues && edad > 18) {
      cambiosTramo.push({ persona: per, mes: per.mesNacimiento, edad, antes, despues, diferenciaMensual: (cuota * (despues - antes)) / 100 });
    }
  }
  cambiosTramo.sort((a, b) => a.mes - b.mes);

  const nietosQueEntran = club.personas.filter(
    (per) => per.parentesco === 'nieto' && per.estado === 'MEN' && anio - per.anioNacimiento === p.nietoEdadMinima,
  );

  const edadEnAnio = (per: Persona) => edadActual(per, p) + (anio - p.anioBase);
  const derechosEnRiesgo = club.derechos
    .filter((d) => {
      const t = club.personas[d.titularId];
      if (edadEnAnio(t) < 75) return false;
      return !d.miembros.some((m) => {
        const q = club.personas[m];
        return q.parentesco === 'hijo' && (q.estado === 'HIJ' || q.estado === 'HAU' || (q.estado === 'MEN' && probabilidadPersona(q, club, p) > 0));
      });
    })
    .map((d) => ({ numero: d.numero, titular: club.personas[d.titularId], edad: edadEnAnio(club.personas[d.titularId]) }))
    .sort((a, b) => b.edad - a.edad);

  return {
    anio,
    cumplen18,
    nuevosEsperados: cumplen18.reduce((s, c) => s + c.probabilidad, 0),
    cambiosTramo,
    nietosQueEntran,
    derechosEnRiesgo,
  };
}
