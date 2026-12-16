import type { Club, Parametros, Persona, Sexo, Tramo } from './types';

export const PARAMETROS_INICIALES: Parametros = {
  anioBase: 2026,
  mesActual: 12,
  cuotaBase: 1876200,
  horizonte: 10,
  pHijo: 0.7,
  pHija: 0.15,
  pesoPrior: 4,
  aprender: true,
  nietoEdadMinima: 8,
  retiroAnual: 0.02,
  reingresoAnual: 0.05,
  incrementoAnual: 0.071,
  factorMortalidad: 1,
  minimoDerechos: 110,
  porcentajeViuda: 0,
  herederoPaga100: true,
  categorias: { ACT: 100, AUS: 50, VIT: 0, EXT: 170, CON: 60 },
  porcentajeHijoAusente: 12.5,
  tramos: [
    { desde: 18, hasta: 27, porcentaje: 50 },
    { desde: 28, hasta: 38, porcentaje: 75 },
    { desde: 39, hasta: null, porcentaje: 100 },
  ],
  simulaciones: 1000,
  semilla: 7,
};

export type Escenario = 'pesimista' | 'medio' | 'optimista';
export const ESCENARIOS: Record<Escenario, Partial<Parametros>> = {
  pesimista: { pHijo: 0.5, pHija: 0.05, retiroAnual: 0.04, reingresoAnual: 0.02, incrementoAnual: 0.05, factorMortalidad: 1.15 },
  medio: { pHijo: 0.7, pHija: 0.15, retiroAnual: 0.02, reingresoAnual: 0.05, incrementoAnual: 0.071, factorMortalidad: 1 },
  optimista: { pHijo: 0.85, pHija: 0.35, retiroAnual: 0.01, reingresoAnual: 0.08, incrementoAnual: 0.09, factorMortalidad: 0.9 },
};

export const anios = (p: Parametros): number[] =>
  Array.from({ length: p.horizonte + 1 }, (_, i) => p.anioBase + i);

/** Edad cumplida en un mes dado (el tramo cambia el mes del cumpleaños). */
export const edadEn = (per: Persona, anio: number, mes: number): number =>
  anio - per.anioNacimiento - (mes < per.mesNacimiento ? 1 : 0);

export const edadActual = (per: Persona, p: Parametros): number => edadEn(per, p.anioBase, p.mesActual);

export function porcentajeTramo(edad: number, tramos: Tramo[]): number {
  for (const t of tramos) if (edad >= t.desde && (t.hasta === null || edad <= t.hasta)) return t.porcentaje;
  return 0;
}

/** Cuota plena mensual del año, aplicando el incremento anual. */
export const cuotaMensual = (anio: number, p: Parametros): number =>
  p.cuotaBase * Math.pow(1 + p.incrementoAnual, anio - p.anioBase);

/**
 * Fracción de la cuota plena anual que paga la persona en el año si está activa:
 * titular según su categoría, hijo ausente fijo, hijo afiliado mes a mes según su edad.
 */
export function factorAnual(per: Persona, anio: number, p: Parametros): number {
  if (per.parentesco === 'titular' && per.estado in p.categorias) {
    return p.categorias[per.estado as keyof Parametros['categorias']] / 100;
  }
  if (per.estado === 'HAU') return p.porcentajeHijoAusente / 100;
  let s = 0;
  for (let m = 1; m <= 12; m++) s += porcentajeTramo(edadEn(per, anio, m), p.tramos);
  return s / 1200;
}

/** Probabilidad anual de fallecer (Gompertz aproximada; reemplazable por tabla oficial). */
export function probabilidadMuerte(edad: number, sexo: Sexo, p: Parametros): number {
  if (p.mortalidad) return p.mortalidad(edad, sexo);
  const mu = 0.00005 * Math.exp(0.088 * edad) * (sexo === 'F' ? 0.6 : 1) * p.factorMortalidad;
  return 1 - Math.exp(-mu);
}

/** Hijos que ya cumplieron 18: cuántos entraron (k) de cuántos (n), por sexo. */
export function casosObservados(club: Club): Record<Sexo, { entraron: number; total: number }> {
  const o = { M: { entraron: 0, total: 0 }, F: { entraron: 0, total: 0 } };
  for (const per of club.personas) {
    if (per.parentesco !== 'hijo' || per.estado === 'MEN') continue;
    o[per.sexo].total++;
    if (per.estado !== 'NO') o[per.sexo].entraron++;
  }
  return o;
}

/** Probabilidad del grupo: supuesto inicial corregido con los casos reales (Beta-Binomial). */
export function probabilidadGrupo(sexo: Sexo, club: Club, p: Parametros): number {
  const prior = sexo === 'M' ? p.pHijo : p.pHija;
  if (!p.aprender) return prior;
  const { entraron, total } = casosObservados(club)[sexo];
  return (prior * p.pesoPrior + entraron) / (p.pesoPrior + total);
}

export function probabilidadPersona(per: Persona, club: Club, p: Parametros): number {
  switch (per.respuesta) {
    case 'si': return 1;
    case 'no': return 0;
    case 'personalizado': return per.probabilidadPersonal ?? probabilidadGrupo(per.sexo, club, p);
    default: return probabilidadGrupo(per.sexo, club, p);
  }
}

/** Menor que todavía puede entrar dentro de la proyección (hijo, o nieto desde la edad mínima). */
export function esElegible(per: Persona, p: Parametros): boolean {
  if (per.estado !== 'MEN') return false;
  const edad = edadActual(per, p);
  if (edad >= 18) return false;
  return per.parentesco === 'hijo' || (per.parentesco === 'nieto' && edad >= p.nietoEdadMinima);
}

/** Retroactivo por reingreso: meses inactivo × cuota vigente × % de su categoría. Sin intereses. */
export function retroactivo(meses: number, cuotaVigente: number, porcentaje: number, conIva = false): number {
  const base = meses * cuotaVigente * (porcentaje / 100);
  return conIva ? base * 1.19 : base;
}
