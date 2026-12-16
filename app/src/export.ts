/** Descarga una tabla como archivo que Excel abre directo (separador «;», tildes correctas). */
export function descargarExcel(nombre: string, encabezados: string[], filas: (string | number)[][]) {
  const celda = (v: string | number) => {
    const t = typeof v === 'number' ? v.toLocaleString('es-CO', { maximumFractionDigits: 2, useGrouping: false }) : v;
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const csv = [encabezados, ...filas].map((f) => f.map(celda).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = `${nombre}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
