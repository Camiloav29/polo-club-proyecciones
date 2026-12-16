export const num = (n: number) => Math.round(n).toLocaleString('es-CO');
export const millones = (n: number) => `$${Math.round(n / 1e6).toLocaleString('es-CO')} M`;
export const pesos = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;
export const pct = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString('es-CO')}\u00a0%`;
export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
