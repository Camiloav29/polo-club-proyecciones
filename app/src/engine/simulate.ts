import type { Banda, Club, EventosAnio, Parametros, Persona, Resultado } from './types';
import { anios, cuotaMensual, esElegible, factorAnual, probabilidadMuerte, probabilidadPersona } from './rules';

/** Generador pseudoaleatorio con semilla (mulberry32): mismo azar entre escenarios. */
export function crearAzar(semilla: number): () => number {
  let s = semilla >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ACTIVO = 0, RETIRADO = 1, DEVUELTO = 2;
/** El que tiene el derecho paga según su propio tramo de edad. */
const SEGUN_TRAMO = -1;

const esDescendiente = (per: Persona) => per.parentesco === 'hijo' || per.parentesco === 'nieto';
const inicialmenteActivo = (per: Persona) =>
  per.parentesco === 'titular' || per.estado === 'HIJ' || per.estado === 'HAU';

/**
 * Simulación Monte Carlo de la evolución del club.
 * Cada año, en este orden: reingreso de retirados, fallecimiento o retiro de quien tiene el derecho,
 * fallecimiento o retiro de los demás miembros, y decisión de quienes cumplen 18.
 */
export function simular(club: Club, p: Parametros): Resultado {
  const yrs = anios(p), NY = yrs.length, N = club.personas.length, D = club.derechos.length, sims = p.simulaciones;
  const F = club.personas.map((per) => yrs.map((y) => factorAnual(per, y, p)));
  const C = yrs.map((y) => cuotaMensual(y, p) * 12);
  const PR = club.personas.map((per) => probabilidadPersona(per, club, p));
  const ELIG = club.personas.map((per) => esElegible(per, p));
  const R = crearAzar(p.semilla);

  const series = [0, 1, 2].map(() => Array.from({ length: NY }, () => new Float64Array(sims)));
  const ev = { ingresos: new Float64Array(NY), retiros: new Float64Array(NY), fallecimientos: new Float64Array(NY), reingresos: new Float64Array(NY), devueltos: new Float64Array(NY) };
  const vivo = new Uint8Array(N), activo = new Uint8Array(N), decidido = new Uint8Array(N);
  const estado = new Uint8Array(D), titular = new Int32Array(D), pct = new Float64Array(D), anioRetiro = new Int32Array(D), sinMenores = new Uint8Array(D);

  for (let k = 0; k < sims; k++) {
    for (let i = 0; i < N; i++) {
      const per = club.personas[i];
      vivo[i] = 1;
      activo[i] = inicialmenteActivo(per) ? 1 : 0;
      decidido[i] = per.estado === 'MEN' ? 0 : 1;
    }
    for (let d = 0; d < D; d++) {
      const der = club.derechos[d];
      estado[d] = ACTIVO; titular[d] = der.titularId; pct[d] = p.categorias[der.categoria] / 100; anioRetiro[d] = 0; sinMenores[d] = 0;
    }

    for (let yi = 0; yi < NY; yi++) {
      const y = yrs[yi];
      let nDerechos = 0, nPagan = 0, recaudo = 0;

      for (let d = 0; d < D; d++) {
        const der = club.derechos[d];
        if (yi > 0) {
          if (estado[d] === RETIRADO) {
            if (R() < p.reingresoAnual) {
              estado[d] = ACTIVO; ev.reingresos[yi]++;
              // retroactivo con la tarifa actual, sin intereses
              const pc = pct[d] === SEGUN_TRAMO ? 1 : pct[d];
              recaudo += (y - anioRetiro[d]) * C[yi] * pc;
            }
          } else if (estado[d] === ACTIVO) {
            const h = titular[d], hp = club.personas[h];
            if (R() < probabilidadMuerte(y - hp.anioNacimiento, hp.sexo, p)) {
              vivo[h] = 0; activo[h] = 0; ev.fallecimientos[yi]++;
              let heredero = -1;
              for (const m of der.miembros) {
                if (m !== h && vivo[m] && activo[m] && esDescendiente(club.personas[m])) { heredero = m; break; }
              }
              if (heredero >= 0) { titular[d] = heredero; pct[d] = p.herederoPaga100 ? 1 : SEGUN_TRAMO; }
              else if (der.conyugeId !== undefined && vivo[der.conyugeId] && hp.parentesco === 'titular') {
                titular[d] = der.conyugeId; pct[d] = p.porcentajeViuda / 100; activo[der.conyugeId] = 1;
              } else { estado[d] = DEVUELTO; ev.devueltos[yi]++; }
            } else if (pct[d] !== 0 && R() < p.retiroAnual) {
              let hijoAfiliado = false;
              for (const m of der.miembros) {
                if (m !== h && activo[m] && esDescendiente(club.personas[m])) { hijoAfiliado = true; break; }
              }
              // con hijo afiliado el derecho sigue (el hijo ya está aparte); los menores quedan inactivos
              ev.retiros[yi]++;
              if (hijoAfiliado) { pct[d] = 0; sinMenores[d] = 1; }
              else { estado[d] = RETIRADO; anioRetiro[d] = y; ev.devueltos[yi]++; }
            }
          }

          for (const m of der.miembros) {
            if (m === titular[d] || !vivo[m]) continue;
            const per = club.personas[m];
            if (R() < probabilidadMuerte(y - per.anioNacimiento, per.sexo, p)) {
              if (activo[m] && per.parentesco !== 'conyuge') ev.fallecimientos[yi]++;
              vivo[m] = 0; activo[m] = 0; continue;
            }
            if (activo[m] && per.parentesco !== 'conyuge' && R() < p.retiroAnual) { activo[m] = 0; ev.retiros[yi]++; }
            if (!decidido[m] && y - per.anioNacimiento >= 18 && ELIG[m]) {
              decidido[m] = 1;
              const puede = estado[d] === ACTIVO && !sinMenores[d] &&
                (per.parentesco === 'hijo' || (per.padreId !== undefined && activo[per.padreId] === 1));
              activo[m] = puede && R() < PR[m] ? 1 : 0;
              if (activo[m]) ev.ingresos[yi]++;
            }
          }
        }

        if (estado[d] === ACTIVO) {
          nDerechos++;
          const h = titular[d];
          const ph = pct[d] === SEGUN_TRAMO ? F[h][yi] : pct[d];
          if (ph > 0) { nPagan++; recaudo += ph * C[yi]; }
          for (const m of der.miembros) {
            if (m === h || !activo[m] || club.personas[m].parentesco === 'conyuge') continue;
            const f = F[m][yi];
            if (f > 0) { nPagan++; recaudo += f * C[yi]; }
          }
        }
      }
      series[0][yi][k] = nDerechos; series[1][yi][k] = nPagan; series[2][yi][k] = recaudo;
    }
  }

  const banda = (a: Float64Array): Banda => {
    const b = Float64Array.from(a).sort();
    const q = (x: number) => b[Math.min(b.length - 1, Math.floor(x * b.length))];
    let s = 0; for (const v of a) s += v;
    return { p10: q(0.1), p50: q(0.5), p90: q(0.9), media: s / a.length };
  };
  const probBajoMinimo = series[0].map((a) => { let c = 0; for (const v of a) if (v < p.minimoDerechos) c++; return c / a.length; });
  const ic = probBajoMinimo.findIndex((v) => v >= 0.5);
  return {
    anios: yrs,
    derechos: series[0].map(banda),
    pagan: series[1].map(banda),
    recaudo: series[2].map(banda),
    probBajoMinimo,
    anioCritico: ic >= 0 ? yrs[ic] : null,
    eventos: yrs.map((_, i): EventosAnio => ({
      ingresos: ev.ingresos[i] / sims, retiros: ev.retiros[i] / sims, fallecimientos: ev.fallecimientos[i] / sims,
      reingresos: ev.reingresos[i] / sims, devueltos: ev.devueltos[i] / sims,
    })),
  };
}

/** Cuánto pagaría una persona entre el año siguiente y el horizonte si entra (sin descuento). */
export function valorSiEntra(per: Persona, p: Parametros): number {
  let s = 0;
  for (const y of anios(p)) if (y > p.anioBase) s += factorAnual(per, y, p) * cuotaMensual(y, p) * 12;
  return s;
}

export interface CasoPorPreguntar { persona: Persona; probabilidad: number; valor: number; impacto: number }

/** Ranking de «a quién preguntar primero»: incertidumbre × lo que pagaría. */
export function aQuienPreguntar(club: Club, p: Parametros, limite = 20): CasoPorPreguntar[] {
  return club.personas
    .filter((per) => esElegible(per, p) && (per.respuesta === 'sin_preguntar' || per.respuesta === 'personalizado')
      && per.anioNacimiento + 18 <= p.anioBase + p.horizonte)
    .map((per) => {
      const probabilidad = probabilidadPersona(per, club, p), valor = valorSiEntra(per, p);
      return { persona: per, probabilidad, valor, impacto: probabilidad * (1 - probabilidad) * valor };
    })
    .filter((c) => c.valor > 0)
    .sort((a, b) => b.impacto - a.impacto)
    .slice(0, limite);
}

export interface Sensibilidad { nombre: string; paso: string; bajo: number; alto: number }

/** Tornado: mueve cada supuesto hacia abajo y hacia arriba y mide el recaudo esperado del último año. */
export function sensibilidad(club: Club, p: Parametros, sims = 300): { base: number; items: Sensibilidad[] } {
  const q = { ...p, simulaciones: sims };
  const ultimo = (x: Parametros) => simular(club, x).recaudo[p.horizonte].media;
  const base = ultimo(q);
  const pruebas: [keyof Parametros, string, number, string][] = [
    ['pHija', 'Hijas que entran', 0.1, '± 10 pts'],
    ['pHijo', 'Hijos que entran', 0.1, '± 10 pts'],
    ['retiroAnual', 'Retiro anual', 0.01, '± 1 pt'],
    ['reingresoAnual', 'Reingreso anual', 0.03, '± 3 pts'],
    ['incrementoAnual', 'Incremento de cuota', 0.02, '± 2 pts'],
    ['factorMortalidad', 'Mortalidad', 0.2, '± 0,2'],
  ];
  const items = pruebas.map(([clave, nombre, delta, paso]) => {
    const v = q[clave] as number;
    const bajo = ultimo({ ...q, [clave]: Math.max(0, v - delta) }) - base;
    const alto = ultimo({ ...q, [clave]: v + delta }) - base;
    return { nombre, paso, bajo, alto };
  });
  items.sort((a, b) => Math.max(Math.abs(b.bajo), Math.abs(b.alto)) - Math.max(Math.abs(a.bajo), Math.abs(a.alto)));
  return { base, items };
}
