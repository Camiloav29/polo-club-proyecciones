import { useEffect, useRef, useState } from 'react';
import type { Banda, Resultado } from '../engine';
import { millones, num } from '../format';

export type Metrica = 'derechos' | 'pagan' | 'recaudo';
export const TITULOS: Record<Metrica, string> = {
  derechos: 'Derechos activos',
  pagan: 'Personas que pagan cuota',
  recaudo: 'Recaudo anual de cuota, en millones (sin IVA)',
};

interface Props { resultado: Resultado; metrica: Metrica; minimo: number; base: Record<Metrica, number[]> | null }

/** Abanico P10–P90 con la línea P50, el mínimo y el escenario base fijado. */
export function GraficoAbanico({ resultado, metrica, minimo, base }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ W: 800, H: 400 });
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTam({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { W, H } = tam, serie: Banda[] = resultado[metrica], yrs = resultado.anios, esDinero = metrica === 'recaudo';
  const ml = esDinero ? 64 : 44, mr = W < 520 ? 56 : 80, mt = 16, mb = 30;
  let lo = Math.min(...serie.map((v) => v.p10)), hi = Math.max(...serie.map((v) => v.p90));
  if (metrica === 'derechos') { lo = Math.min(lo, minimo); hi = Math.max(hi, minimo); }
  if (base) { lo = Math.min(lo, ...base[metrica]); hi = Math.max(hi, ...base[metrica]); }
  const pad = (hi - lo) * 0.08 || 1;
  lo = Math.max(0, lo - pad); hi += pad;
  const bruto = (hi - lo) / 5, mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const paso = [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => x >= bruto) ?? bruto;
  lo = Math.floor(lo / paso) * paso; hi = Math.ceil(hi / paso) * paso;
  const X = (i: number) => ml + ((W - ml - mr) * i) / (yrs.length - 1);
  const Y = (v: number) => mt + (H - mt - mb) * (1 - (v - lo) / (hi - lo));
  const etiqueta = (v: number) => (esDinero ? Math.round(v / 1e6).toLocaleString('es-CO') : num(v));
  const ticks: number[] = [];
  for (let v = lo; v <= hi + paso / 2; v += paso) ticks.push(v);
  const banda = serie.map((v, i) => `${X(i)},${Y(v.p90)}`).join(' ') + ' ' + serie.map((v, i) => `${X(i)},${Y(v.p10)}`).reverse().join(' ');
  const ultimo = serie[serie.length - 1];

  return (
    <>
      <div className="fig" ref={caja}>
        <svg role="img" aria-label={`Proyección de ${TITULOS[metrica]}`}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={ml} x2={W - mr} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
              <text x={ml - 6} y={Y(v) + 4} textAnchor="end">{etiqueta(v)}</text>
            </g>
          ))}
          {yrs.map((y, i) => (W < 520 && i % 2 ? null : <text key={y} x={X(i)} y={H - 8} textAnchor="middle">{y}</text>))}
          <polygon points={banda} fill="var(--band)" opacity={0.55} />
          {metrica === 'derechos' && (
            <g>
              <line x1={ml} x2={W - mr} y1={Y(minimo)} y2={Y(minimo)} stroke="var(--red)" strokeWidth={2} strokeDasharray="6 5" />
              <text x={ml + 6} y={Y(minimo) - 6} style={{ fill: 'var(--red)' }}>Mínimo {minimo}</text>
            </g>
          )}
          {base && <polyline points={base[metrica].map((v, i) => `${X(i)},${Y(v)}`).join(' ')} fill="none" stroke="var(--lea)" strokeWidth={2.5} strokeDasharray="3 4" />}
          <polyline points={serie.map((v, i) => `${X(i)},${Y(v.p50)}`).join(' ')} fill="none" stroke="var(--turf)" strokeWidth={3.5} strokeLinejoin="round" />
          {serie.map((v, i) => (
            <circle key={i} cx={X(i)} cy={Y(v.p50)} r={3.5} fill="var(--turf)">
              <title>{`${yrs[i]}: ${esDinero ? millones(v.p50) : num(v.p50)} (P10 ${esDinero ? millones(v.p10) : num(v.p10)} · P90 ${esDinero ? millones(v.p90) : num(v.p90)})`}</title>
            </circle>
          ))}
          <text x={W - mr + 8} y={Y(ultimo.p50) + 4} style={{ fill: 'var(--ink)', fontWeight: 600 }}>
            {esDinero ? `${etiqueta(ultimo.p50)} M` : num(ultimo.p50)}
          </text>
        </svg>
      </div>
      <div className="leg">
        <span><i style={{ background: 'var(--turf)', height: 4 }} />Lo más probable (P50)</span>
        <span><i style={{ background: 'var(--band)' }} />8 de cada 10 futuros caen aquí (P10–P90)</span>
        {metrica === 'derechos' && <span><i style={{ background: 'var(--red)', height: 3 }} />Mínimo</span>}
        {base && <span><i style={{ background: 'var(--lea)', height: 3 }} />Escenario base fijado</span>}
      </div>
    </>
  );
}
