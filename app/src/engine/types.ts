export type Sexo = 'M' | 'F';
export type Parentesco = 'titular' | 'conyuge' | 'hijo' | 'nieto';
/** Categoría de un derecho (la del titular). */
export type CategoriaDerecho = 'ACT' | 'AUS' | 'VIT' | 'EXT' | 'CON';
/**
 * Estado de una persona:
 * titular → su categoría · CYG cónyuge · HIJ hijo afiliado · HAU hijo ausente
 * NO mayor que no se afilió · MEN menor de 18
 */
export type Estado = CategoriaDerecho | 'CYG' | 'HIJ' | 'HAU' | 'NO' | 'MEN';
/** Respuesta de la familia para un menor: sí, no, sin preguntar o probabilidad propia. */
export type Respuesta = 'si' | 'no' | 'sin_preguntar' | 'personalizado';

export interface Persona {
  id: number;
  /** Índice del derecho en Club.derechos */
  derecho: number;
  parentesco: Parentesco;
  sexo: Sexo;
  anioNacimiento: number;
  /** 1 a 12 */
  mesNacimiento: number;
  nombre: string;
  estado: Estado;
  /** id del padre o madre (hijos y nietos) */
  padreId?: number;
  respuesta: Respuesta;
  /** 0 a 1, usada si respuesta = personalizado */
  probabilidadPersonal?: number;
}

export interface Derecho {
  numero: number;
  categoria: CategoriaDerecho;
  titularId: number;
  conyugeId?: number;
  /** ids de todas las personas del núcleo, titular incluido */
  miembros: number[];
}

export interface Club {
  personas: Persona[];
  derechos: Derecho[];
}

export interface Tramo {
  desde: number;
  /** null = sin límite */
  hasta: number | null;
  porcentaje: number;
}

export interface Parametros {
  anioBase: number;
  /** Mes actual (1–12): define quién ya cumplió años */
  mesActual: number;
  /** Cuota plena mensual sin IVA en el año base */
  cuotaBase: number;
  horizonte: number;
  pHijo: number;
  pHija: number;
  /** Casos imaginarios que respaldan pHijo/pHija (Beta-Binomial) */
  pesoPrior: number;
  aprender: boolean;
  nietoEdadMinima: number;
  retiroAnual: number;
  reingresoAnual: number;
  incrementoAnual: number;
  factorMortalidad: number;
  minimoDerechos: number;
  /** % de la cuota que paga la viuda o el viudo (pendiente confirmar) */
  porcentajeViuda: number;
  /** true: el hijo que hereda pasa a pagar 100 %. false: sigue en su tramo de edad */
  herederoPaga100: boolean;
  /** % de cuota por categoría de derecho */
  categorias: Record<CategoriaDerecho, number>;
  porcentajeHijoAusente: number;
  tramos: Tramo[];
  simulaciones: number;
  semilla: number;
  /** Opcional: reemplaza la curva de mortalidad (pruebas o tabla oficial) */
  mortalidad?: (edad: number, sexo: Sexo) => number;
}

export interface Banda {
  p10: number;
  p50: number;
  p90: number;
  media: number;
}

export interface Resultado {
  anios: number[];
  derechos: Banda[];
  pagan: Banda[];
  recaudo: Banda[];
  /** Probabilidad, por año, de quedar por debajo del mínimo de derechos */
  probBajoMinimo: number[];
  /** Primer año con probabilidad ≥ 50 % de estar bajo el mínimo */
  anioCritico: number | null;
  /** Movimientos esperados (promedio de las simulaciones) en cada año */
  eventos: EventosAnio[];
}

export interface EventosAnio {
  /** Jóvenes que entran al cumplir 18 */
  ingresos: number;
  /** Socios o hijos afiliados que se retiran */
  retiros: number;
  /** Fallecimientos de titulares o afiliados */
  fallecimientos: number;
  /** Derechos que vuelven pagando retroactivo */
  reingresos: number;
  /** Derechos que se devuelven al club (retiro o sin heredero) */
  devueltos: number;
}
