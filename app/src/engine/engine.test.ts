import { describe, expect, it } from 'vitest';
import type { Club, Parametros, Persona } from './types';
import {
  PARAMETROS_INICIALES, aQuienPreguntar, factorAnual, probabilidadGrupo, retroactivo, simular,
} from './index';

/** Mundo sin azar: nadie muere, nadie se retira ni reingresa, cuota fija. */
const fijo = (extra: Partial<Parametros> = {}): Parametros => ({
  ...PARAMETROS_INICIALES,
  retiroAnual: 0, reingresoAnual: 0, incrementoAnual: 0, aprender: false,
  simulaciones: 200, horizonte: 4, mortalidad: () => 0, ...extra,
});

function persona(id: number, o: Partial<Persona>): Persona {
  return {
    id, derecho: 0, parentesco: 'hijo', sexo: 'M', anioNacimiento: 2000, mesNacimiento: 1,
    nombre: `P${id}`, estado: 'MEN', respuesta: 'sin_preguntar', ...o,
  };
}

/** Un derecho: titular de 60 años, cónyuge y los hijos indicados. */
function familia(hijos: Partial<Persona>[], titular: Partial<Persona> = {}): Club {
  const personas: Persona[] = [
    persona(0, { parentesco: 'titular', estado: 'ACT', anioNacimiento: 1966, ...titular }),
    persona(1, { parentesco: 'conyuge', estado: 'CYG', sexo: 'F', anioNacimiento: 1968 }),
    ...hijos.map((h, i) => persona(i + 2, { padreId: 0, ...h })),
  ];
  return { personas, derechos: [{ numero: 1, categoria: 'ACT', titularId: 0, conyugeId: 1, miembros: personas.map((x) => x.id) }] };
}

const C = PARAMETROS_INICIALES.cuotaBase * 12;

describe('reglas de cuota', () => {
  it('cambia de tramo el mes del cumpleaños: cumple 28 en julio → 6 meses al 50 % y 6 al 75 %', () => {
    const p = persona(9, { estado: 'HIJ', anioNacimiento: 1998, mesNacimiento: 7 });
    expect(factorAnual(p, 2026, PARAMETROS_INICIALES)).toBeCloseTo((6 * 50 + 6 * 75) / 1200, 10);
  });

  it('retroactivo = meses × cuota vigente × %, sin intereses', () => {
    expect(retroactivo(18, 1876200, 100)).toBe(33771600);
    expect(retroactivo(10, 1876200, 50)).toBe(9381000);
    expect(retroactivo(1, 1000, 100, true)).toBeCloseTo(1190);
  });

  it('aprende de los casos reales (Beta-Binomial)', () => {
    const club = familia([
      { sexo: 'F', estado: 'HIJ' }, { sexo: 'F', estado: 'HIJ' },
      { sexo: 'F', estado: 'NO' }, { sexo: 'F', estado: 'NO' }, { sexo: 'F', estado: 'NO' }, { sexo: 'F', estado: 'NO' },
    ]);
    const p = { ...PARAMETROS_INICIALES, pHija: 0.15, pesoPrior: 4, aprender: true };
    expect(probabilidadGrupo('F', club, p)).toBeCloseTo((0.15 * 4 + 2) / 10, 10);
  });
});

describe('simulación', () => {
  it('con probabilidad 1 el hijo entra a los 18 y paga su tramo; resultado determinista', () => {
    const club = familia([{ anioNacimiento: 2010, mesNacimiento: 1, respuesta: 'si' }]);
    const r = simular(club, fijo());
    const i2028 = r.anios.indexOf(2028);
    expect(r.recaudo[i2028].p10).toBeCloseTo(r.recaudo[i2028].p90);
    expect(r.recaudo[i2028].p50).toBeCloseTo(C * (1 + 0.5));
    expect(r.pagan[i2028].p50).toBe(2);
  });

  it('con probabilidad 0 el hijo no entra', () => {
    const club = familia([{ anioNacimiento: 2010, respuesta: 'no' }]);
    const r = simular(club, fijo());
    expect(r.pagan[r.pagan.length - 1].p50).toBe(1);
    expect(r.recaudo[r.recaudo.length - 1].p50).toBeCloseTo(C);
  });

  it('retiro del titular con hijo afiliado: el derecho sigue y el menor ya no puede entrar', () => {
    const club = familia([
      { estado: 'HIJ', anioNacimiento: 1996 },
      { anioNacimiento: 2010, respuesta: 'si' },
    ]);
    // retiro seguro: en 2027 se retira el titular (el derecho sigue por el hijo afiliado) y luego el hijo
    const r = simular(club, fijo({ retiroAnual: 1 }));
    expect(r.derechos[r.anios.indexOf(2027)].p50).toBe(1);
    // el menor cumple 18 en 2028 con respuesta «sí», pero su núcleo quedó inactivo: nadie paga
    expect(r.pagan[r.anios.indexOf(2029)].p50).toBe(0);
  });

  it('fallece el titular con hijo afiliado: el hijo hereda y paga 100 %', () => {
    const club = familia([{ estado: 'HIJ', anioNacimiento: 1996, mesNacimiento: 1 }], { anioNacimiento: 1940 });
    const r = simular(club, fijo({ mortalidad: (edad) => (edad >= 80 ? 1 : 0) }));
    const i = r.anios.indexOf(2027);
    expect(r.derechos[i].p50).toBe(1);
    expect(r.pagan[i].p50).toBe(1);
    expect(r.recaudo[i].p50).toBeCloseTo(C);
  });

  it('fallece el titular sin heredero y con cónyuge: pasa a la viuda con su %', () => {
    const club = familia([], { anioNacimiento: 1940 });
    const r = simular(club, fijo({ mortalidad: (edad) => (edad >= 80 ? 1 : 0), porcentajeViuda: 50 }));
    const i = r.anios.indexOf(2027);
    expect(r.derechos[i].p50).toBe(1);
    expect(r.recaudo[i].p50).toBeCloseTo(C * 0.5);
  });

  it('fallece el titular sin heredero ni cónyuge: el derecho se devuelve', () => {
    const club = familia([], { anioNacimiento: 1940 });
    club.derechos[0].conyugeId = undefined;
    club.derechos[0].miembros = [0];
    club.personas = [club.personas[0]];
    const r = simular(club, fijo({ mortalidad: (edad) => (edad >= 80 ? 1 : 0) }));
    expect(r.derechos[r.anios.indexOf(2027)].p50).toBe(0);
  });

  it('marca el año crítico cuando es más probable estar bajo el mínimo', () => {
    const club = familia([], { anioNacimiento: 1940 });
    club.derechos[0].conyugeId = undefined;
    const r = simular(club, fijo({ mortalidad: (edad) => (edad >= 80 ? 1 : 0), minimoDerechos: 1, porcentajeViuda: 0 }));
    expect(r.anioCritico).toBe(2027);
  });

  it('«a quién preguntar» deja fuera a quien ya respondió', () => {
    const club = familia([
      { anioNacimiento: 2010, respuesta: 'si' },
      { anioNacimiento: 2011, sexo: 'F' },
    ]);
    const lista = aQuienPreguntar(club, fijo({ horizonte: 10 }));
    expect(lista).toHaveLength(1);
    expect(lista[0].persona.sexo).toBe('F');
  });
});

describe('eventos del año', () => {
  it('cuenta al hijo que entra a los 18 en los movimientos esperados', () => {
    const club = familia([{ anioNacimiento: 2010, mesNacimiento: 3, respuesta: 'si' }]);
    const r = simular(club, fijo());
    expect(r.eventos[r.anios.indexOf(2028)].ingresos).toBe(1);
    expect(r.eventos[r.anios.indexOf(2027)].ingresos).toBe(0);
  });

  it('lista quién cumple 18 y quién cambia de tramo en el año', async () => {
    const { eventosDelAnio } = await import('./eventos');
    const club = familia([
      { anioNacimiento: 2009, mesNacimiento: 5, sexo: 'F' },
      { estado: 'HIJ', anioNacimiento: 1999, mesNacimiento: 8 },
    ]);
    const e = eventosDelAnio(club, fijo(), 2027);
    expect(e.cumplen18).toHaveLength(1);
    expect(e.cumplen18[0].mes).toBe(5);
    expect(e.cambiosTramo).toHaveLength(1);
    expect(e.cambiosTramo[0]).toMatchObject({ edad: 28, antes: 50, despues: 75 });
  });
});
