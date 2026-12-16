import { useMemo, useState } from 'react';
import type { Club, Parametros, Respuesta, Resultado } from '../engine';
import { casosObservados, ESCENARIOS, eventosDelAnio, probabilidadGrupo, type Escenario } from '../engine';
import { GraficoAbanico, TITULOS, type Metrica } from './GraficoAbanico';
import { Aprendizaje, BotonesRespuesta } from './Pestanas';
import { descargarExcel } from '../export';
import { MESES, millones, num, pct, pesos } from '../format';

type Base = { club: Club; p: Parametros; res: Resultado };
const deCada100 = (v: number) => `${(Math.round(v * 1000) / 10).toLocaleString('es-CO')} de cada 100`;
const conDecimal = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-CO');

/* ===================== Resumen del año ===================== */
export function ResumenAnio({ club, p, res, anio, setAnio, onChange }: Base & { anio: number; setAnio: (a: number) => void; onChange: (id: number, r: Respuesta) => void }) {
  const i = Math.max(1, res.anios.indexOf(anio));
  const e = useMemo(() => eventosDelAnio(club, p, anio), [club, p, anio]);
  const ev = res.eventos[i], prev = i - 1;
  const hombres = e.cumplen18.filter((c) => c.persona.sexo === 'M').length;
  const sube = e.cambiosTramo.reduce((s, c) => s + c.diferenciaMensual, 0);
  const nombreDerecho = (d: number) => `${club.derechos[d].numero}`;

  const exportar = () => descargarExcel(`Resumen_${anio}`,
    ['Tipo', 'Mes', 'Nombre', 'Sexo', 'Derecho', 'Detalle'],
    [
      ...e.cumplen18.map((c) => ['Cumple 18', MESES[c.mes - 1], c.persona.nombre, c.persona.sexo === 'M' ? 'Hombre' : 'Mujer', nombreDerecho(c.persona.derecho), `Probabilidad de entrar ${Math.round(c.probabilidad * 100)} %`]),
      ...e.cambiosTramo.map((c) => ['Cambia de tramo', MESES[c.mes - 1], c.persona.nombre, c.persona.sexo === 'M' ? 'Hombre' : 'Mujer', nombreDerecho(c.persona.derecho), `Cumple ${c.edad}: pasa de ${c.antes} % a ${c.despues} % (+${Math.round(c.diferenciaMensual)} al mes)`]),
      ...e.derechosEnRiesgo.map((d) => ['Derecho a vigilar', '', d.titular.nombre, '', String(d.numero), `Titular de ${d.edad} años sin hijos que puedan heredar`]),
    ]);

  return (
    <>
      <div className="years" role="tablist" aria-label="Año">
        {res.anios.slice(1).map((y) => (
          <button key={y} className={`btn ${y === anio ? 'on' : ''}`} onClick={() => setAnio(y)}>{y}</button>
        ))}
      </div>

      <p className="lead">
        En <b>{anio}</b> lo más probable es cerrar con <b>{num(res.derechos[i].p50)} derechos activos</b> (entre {num(res.derechos[i].p10)} y {num(res.derechos[i].p90)})
        y <b>{num(res.pagan[i].p50)} personas pagando</b> cuota. El recaudo de cuota de sostenimiento sería de unos <b>{millones(res.recaudo[i].p50)}</b> sin IVA.
      </p>

      <div className="tiles">
        <div className="tile"><div className="l">Cumplen 18 años</div><div className="v">{e.cumplen18.length}</div><div className="r">{hombres} {hombres === 1 ? 'hombre' : 'hombres'} · {e.cumplen18.length - hombres} {e.cumplen18.length - hombres === 1 ? 'mujer' : 'mujeres'}</div><div className="r">Se espera que entren <b>{conDecimal(e.nuevosEsperados)}</b></div></div>
        <div className="tile"><div className="l">Cambian de tramo</div><div className="v">{e.cambiosTramo.length}</div><div className="r">Pagarán {pesos(sube)} más al mes en total</div></div>
        <div className="tile"><div className="l">Retiros esperados</div><div className="v">{conDecimal(ev.retiros)}</div><div className="r">Reingresos esperados {conDecimal(ev.reingresos)}</div></div>
        <div className="tile"><div className="l">Fallecimientos esperados</div><div className="v">{conDecimal(ev.fallecimientos)}</div><div className="r">Derechos devueltos {conDecimal(ev.devueltos)}</div></div>
        <div className="tile"><div className="l">Cambio de derechos frente a {res.anios[prev]}</div><div className="v">{(() => { const d = res.derechos[i].p50 - res.derechos[prev].p50; return `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d))}`; })()}</div><div className="r">{num(res.derechos[prev].p50)} → {num(res.derechos[i].p50)}</div></div>
      </div>
      <p className="hint" style={{ margin: '8px 0 0' }}>Quién cumple años y quién cambia de tramo se sabe por las fechas de nacimiento. Retiros y fallecimientos son un promedio estimado: se sabe cuántos podrían ser, no quiénes.</p>

      <div className="row" style={{ marginTop: 14 }}><button className="btn pri" onClick={exportar}>Descargar {anio} en Excel</button></div>

      <h2 className="sec">Cumplen 18 en {anio}</h2>
      <p className="note">Desde su cumpleaños deben afiliarse y pagar el {p.tramos[0].porcentaje} % de la cuota. Marca lo que diga la familia: ✓ sí entra, ✕ no entra, ? todavía no se sabe.</p>
      {e.cumplen18.length === 0 ? <p className="note">Nadie cumple 18 este año.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Mes</th><th>Nombre</th><th>Sexo</th><th className="hide-s">Hijo de</th><th className="n">Derecho</th><th className="n">Probabilidad</th><th>Respuesta</th></tr></thead>
          <tbody>{e.cumplen18.map(({ persona: per, probabilidad }) => (
            <tr key={per.id}>
              <td>{MESES[per.mesNacimiento - 1]}</td><td>{per.nombre}{per.parentesco === 'nieto' && <> <span className="chip cM">nieto</span></>}</td>
              <td><span className={`chip c${per.sexo}`}>{per.sexo === 'M' ? 'Hombre' : 'Mujer'}</span></td>
              <td className="hide-s">{per.padreId !== undefined ? club.personas[per.padreId].nombre : ''}</td>
              <td className="n">{nombreDerecho(per.derecho)}</td><td className="n">{pct(probabilidad)}</td>
              <td><BotonesRespuesta per={per} onChange={onChange} /></td>
            </tr>))}
          </tbody>
        </table></div>
      )}

      <div className="grid2" style={{ marginTop: 10 }}>
        <div>
          <h2 className="sec">Cambian de tramo en {anio}</h2>
          <p className="note">Hijos afiliados que cumplen {p.tramos[1]?.desde} o {p.tramos[2]?.desde} y pasan a pagar más desde su cumpleaños.</p>
          {e.cambiosTramo.length === 0 ? <p className="note">Nadie cambia de tramo este año.</p> : (
            <div className="scroll"><table>
              <thead><tr><th>Mes</th><th>Nombre</th><th className="n">Pasa de</th><th className="n">a</th><th className="n">Más al mes</th></tr></thead>
              <tbody>{e.cambiosTramo.map((c) => (
                <tr key={c.persona.id}><td>{MESES[c.mes - 1]}</td><td>{c.persona.nombre}</td><td className="n">{c.antes} %</td><td className="n">{c.despues} %</td><td className="n">{pesos(c.diferenciaMensual)}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
        <div>
          <h2 className="sec">Derechos a vigilar</h2>
          <p className="note">Titular de 75 años o más en {anio}, sin hijos afiliados ni menores que puedan entrar. Si falta el titular, el derecho podría devolverse.</p>
          <div className="scroll"><table>
            <thead><tr><th className="n">Derecho</th><th>Titular</th><th className="n">Edad</th></tr></thead>
            <tbody>{e.derechosEnRiesgo.map((d) => <tr key={d.numero}><td className="n">{d.numero}</td><td>{d.titular.nombre}</td><td className="n">{d.edad}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>
    </>
  );
}

/* ===================== Proyección y escenarios ===================== */
type Clave = 'pHijo' | 'pHija' | 'retiroAnual' | 'reingresoAnual' | 'incrementoAnual' | 'minimoDerechos';
const SUPUESTOS: [Clave, string, number, number, number, (v: number) => string][] = [
  ['pHijo', 'Hijos que entran al cumplir 18', 0, 1, 0.05, deCada100],
  ['pHija', 'Hijas que entran al cumplir 18', 0, 1, 0.05, deCada100],
  ['retiroAnual', 'Socios que se retiran cada año', 0, 0.12, 0.005, deCada100],
  ['reingresoAnual', 'Retirados que vuelven cada año', 0, 0.3, 0.01, deCada100],
  ['incrementoAnual', 'Aumento anual de la cuota', 0, 0.15, 0.001, pct],
  ['minimoDerechos', 'Mínimo de derechos para estar tranquilos', 80, 125, 1, num],
];
const DESCRIPCION: Record<Escenario, string> = {
  pesimista: 'Pocos jóvenes entran, más socios se retiran y la cuota sube menos.',
  medio: 'Lo que vemos hoy: la mayoría de hijos entra, pocas hijas, pocos retiros.',
  optimista: 'Más jóvenes entran, casi nadie se retira y la cuota sube más.',
};
export const HORIZONTES = [1, 3, 5, 10, 15, 20];

export function Proyeccion({ club, p, res, escenario, elegir, cambiar, setP, base, setBase }: Base & {
  escenario: Escenario | null; elegir: (e: Escenario) => void; cambiar: (k: keyof Parametros, v: number | boolean) => void;
  setP: (f: (x: Parametros) => Parametros) => void;
  base: Record<Metrica, number[]> | null; setBase: (b: Record<Metrica, number[]> | null) => void;
}) {
  const [metrica, setMetrica] = useState<Metrica>('derechos');
  const u = res.anios.length - 1, fin = res.anios[u], obs = casosObservados(club);
  const delta = (m: Metrica, f: (n: number) => string) => {
    if (!base || base[m].length !== res.anios.length) return null;
    const d = res[m][u].p50 - base[m][u];
    return <div className={`d ${d >= 0 ? 'up' : 'dn'}`}>{d >= 0 ? '+' : '−'}{f(Math.abs(d))} frente al escenario guardado</div>;
  };
  const riesgo = res.probBajoMinimo[u];

  return (
    <>
      <div className="explica">
        <b>¿Qué es un escenario?</b> Nadie sabe qué harán las familias en el futuro. Por eso la herramienta imagina <b>{num(p.simulaciones)} futuros posibles</b> con los supuestos
        que elijas y te muestra <b>lo más probable</b> y el <b>rango donde caen casi todos</b>. Empieza eligiendo uno de los tres escenarios. Si quieres, después ajusta los supuestos.
      </div>

      <div className="escenarios">
        {(['pesimista', 'medio', 'optimista'] as Escenario[]).map((e) => {
          const s = { ...p, ...ESCENARIOS[e] };
          return (
            <button key={e} className={`esc ${escenario === e ? 'on' : ''}`} onClick={() => elegir(e)} aria-pressed={escenario === e}>
              <span className="t">{e[0].toUpperCase() + e.slice(1)}</span>
              <span className="d">{DESCRIPCION[e]}</span>
              <span className="b">Hijos: {deCada100(s.pHijo)} · Hijas: {deCada100(s.pHija)}</span>
              <span className="b">Retiros: {deCada100(s.retiroAnual)} al año · Cuota: +{pct(s.incrementoAnual)}</span>
            </button>
          );
        })}
      </div>
      {!escenario && <p className="hint" style={{ marginTop: 8 }}>Estás usando supuestos propios. Elige un escenario para volver a uno predefinido.</p>}

      <div className="horiz">
        <span>¿Hasta qué año quieres ver?</span>
        {HORIZONTES.map((h) => (
          <button key={h} className={`btn ${p.horizonte === h ? 'on' : ''}`} onClick={() => { setBase(null); cambiar('horizonte', h); }}>{p.anioBase + h}</button>
        ))}
      </div>

      <p className="lead">
        {res.anioCritico
          ? <>Con estos supuestos, desde <b>{res.anioCritico}</b> lo más probable es estar <b>por debajo de {p.minimoDerechos} derechos</b>. En {fin} quedarían cerca de <b>{num(res.derechos[u].p50)}</b>.</>
          : riesgo > 0.1
            ? <>Con estos supuestos el club se mantiene por encima de {p.minimoDerechos} derechos, pero hay <b>{Math.round(riesgo * 100)} de cada 100</b> posibilidades de bajar del mínimo en {fin}.</>
            : <>Con estos supuestos el club se mantiene por encima de {p.minimoDerechos} derechos hasta {fin}. Lo más probable es terminar con <b>{num(res.derechos[u].p50)}</b>.</>}
      </p>

      <div className="kpis">
        <div className="kpi"><div className="l">Derechos activos hoy</div><div className="v">{num(res.derechos[0].p50)}</div><div className="r">{p.anioBase}</div></div>
        <div className="kpi"><div className="l">Derechos activos {fin}</div><div className="v">{num(res.derechos[u].p50)}</div><div className="r">entre {num(res.derechos[u].p10)} y {num(res.derechos[u].p90)}</div>{delta('derechos', num)}</div>
        <div className="kpi"><div className="l">Personas que pagan {fin}</div><div className="v">{num(res.pagan[u].p50)}</div><div className="r">hoy {num(res.pagan[0].p50)}</div>{delta('pagan', num)}</div>
        <div className="kpi"><div className="l">Recaudo {fin}</div><div className="v">{millones(res.recaudo[u].p50)}</div><div className="r">hoy {millones(res.recaudo[0].p50)}</div>{delta('recaudo', millones)}</div>
      </div>

      <div className="main">
        <section className="card">
          <div className="chead">
            <h2>{TITULOS[metrica]}</h2>
            <div className="seg">
              {(['derechos', 'pagan', 'recaudo'] as Metrica[]).map((m) => (
                <button key={m} aria-pressed={metrica === m} onClick={() => setMetrica(m)}>{{ derechos: 'Derechos', pagan: 'Personas que pagan', recaudo: 'Recaudo' }[m]}</button>
              ))}
            </div>
          </div>
          <GraficoAbanico resultado={res} metrica={metrica} minimo={p.minimoDerechos} base={base && base[metrica].length === res.anios.length ? base : null} />
          <p className="hint" style={{ marginTop: 8 }}>La <b>línea verde</b> es lo más probable. La <b>zona verde clara</b> es donde caen 8 de cada 10 futuros posibles: cuanto más ancha, más incierto. Pasa el mouse por los puntos para ver cada año.</p>
        </section>

        <aside className="card ctrl">
          <h3>Ajusta los supuestos</h3>
          {SUPUESTOS.map(([k, etiqueta, min, max, paso, f]) => (
            <div className="sl" key={k}>
              <label htmlFor={`s-${k}`}><span>{etiqueta}</span><output>{f(p[k])}</output></label>
              <input id={`s-${k}`} type="range" min={min} max={max} step={paso} value={p[k]} onChange={(e) => cambiar(k, +e.target.value)} />
              {(k === 'pHijo' || k === 'pHija') && p.aprender && (() => {
                const s = k === 'pHijo' ? 'M' : 'F', o = obs[s];
                return o.total > 0 ? <small>Con los {o.total} casos reales del club, el cálculo usa {deCada100(probabilidadGrupo(s, club, p))}.</small> : null;
              })()}
            </div>
          ))}
          <details className="avanzado">
            <summary>Ajustes avanzados</summary>
            <div className="sl">
              <label htmlFor="s-mort"><span>Ajuste de mortalidad</span><output>× {p.factorMortalidad.toLocaleString('es-CO')}</output></label>
              <input id="s-mort" type="range" min={0.6} max={1.6} step={0.05} value={p.factorMortalidad} onChange={(e) => cambiar('factorMortalidad', +e.target.value)} />
              <small>1 = curva normal por edad y sexo.</small>
            </div>
            <label className="chk"><input type="checkbox" checked={p.aprender} onChange={(e) => setP((x) => ({ ...x, aprender: e.target.checked }))} /> Corregir con los casos reales del club</label>
          </details>
          <h3>Comparar</h3>
          <div className="row">
            <button className="btn pri" onClick={() => setBase({ derechos: res.derechos.map((b) => b.p50), pagan: res.pagan.map((b) => b.p50), recaudo: res.recaudo.map((b) => b.p50) })}>Guardar para comparar</button>
            {base && <button className="btn" onClick={() => setBase(null)}>Quitar</button>}
          </div>
          <small className="hint" style={{ marginTop: 6 }}>Guarda este escenario, cambia lo que quieras y verás la diferencia en las cifras y en una línea punteada.</small>
        </aside>
      </div>
    </>
  );
}

/* ===================== Año por año ===================== */
export function AnioPorAnio({ res, p }: { res: Resultado; p: Parametros }) {
  const filas = res.anios.map((y, i) => ({
    y, d: res.derechos[i], pg: res.pagan[i].p50, rec: res.recaudo[i].p50, ev: res.eventos[i], riesgo: res.probBajoMinimo[i],
  }));
  const exportar = () => descargarExcel('Proyeccion_anio_por_anio',
    ['Año', 'Derechos activos (más probable)', 'Derechos mínimo probable', 'Derechos máximo probable', 'Personas que pagan', 'Recaudo cuota sin IVA', 'Entran a los 18', 'Retiros', 'Fallecimientos', 'Reingresos', 'Probabilidad de estar bajo el mínimo (%)'],
    filas.map((f, i) => [f.y, Math.round(f.d.p50), Math.round(f.d.p10), Math.round(f.d.p90), Math.round(f.pg), Math.round(f.rec),
      i ? +f.ev.ingresos.toFixed(1) : '', i ? +f.ev.retiros.toFixed(1) : '', i ? +f.ev.fallecimientos.toFixed(1) : '', i ? +f.ev.reingresos.toFixed(1) : '', Math.round(f.riesgo * 100)]));
  return (
    <>
      <p className="note">La misma proyección en forma de tabla, como en Excel. Las entradas, retiros y fallecimientos son promedios estimados. «Bajo el mínimo» es cuántas de cada 100 posibilidades hay de tener menos de {p.minimoDerechos} derechos.</p>
      <div className="row" style={{ marginBottom: 12 }}><button className="btn pri" onClick={exportar}>Descargar en Excel</button></div>
      <div className="scroll">
        <table className="excel">
          <thead><tr><th>Año</th><th className="n">Derechos activos</th><th className="n hide-s">Rango probable</th><th className="n">Personas que pagan</th><th className="n">Recaudo</th><th className="n">Entran a los 18</th><th className="n">Retiros</th><th className="n hide-s">Fallecimientos</th><th className="n hide-s">Reingresos</th><th className="n">Bajo el mínimo</th></tr></thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={f.y} className={f.d.p50 < p.minimoDerechos ? 'bajo' : ''}>
                <td><b>{f.y}</b>{i === 0 && <span className="hint" style={{ display: 'inline' }}> hoy</span>}</td>
                <td className="n">{num(f.d.p50)}</td><td className="n hide-s">{num(f.d.p10)}–{num(f.d.p90)}</td>
                <td className="n">{num(f.pg)}</td><td className="n">{millones(f.rec)}</td>
                <td className="n">{i ? conDecimal(f.ev.ingresos) : '—'}</td><td className="n">{i ? conDecimal(f.ev.retiros) : '—'}</td>
                <td className="n hide-s">{i ? conDecimal(f.ev.fallecimientos) : '—'}</td><td className="n hide-s">{i ? conDecimal(f.ev.reingresos) : '—'}</td>
                <td className="n">{Math.round(f.riesgo * 100)} de 100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ===================== Cómo funciona ===================== */
export function Ayuda({ club, p }: { club: Club; p: Parametros }) {
  const preguntas: [string, string][] = [
    ['¿De dónde salen los datos?', 'Del listado de socios con fechas de nacimiento, sexo, hijos y nietos. Hoy la herramienta muestra 120 familias inventadas; cuando el club entregue el Excel, se verán las cifras reales.'],
    ['¿Qué es un escenario?', 'Una forma de imaginar el futuro. Pesimista, medio y optimista ya vienen listos; también puedes mover los supuestos a tu gusto. Ninguno es «el correcto»: sirven para ver qué tan bien o mal le podría ir al club.'],
    ['¿Por qué hay un rango y no un solo número?', `Porque no sabemos qué decidirá cada familia. La herramienta imagina ${num(p.simulaciones)} futuros posibles y muestra lo más probable y el rango donde caen 8 de cada 10.`],
    ['¿Qué es el mínimo?', 'El número de derechos activos por debajo del cual la junta considera que hay que tomar medidas, por ejemplo abrir cupos a nuevos socios. Se puede cambiar.'],
    ['¿Qué pasa cuando alguien cumple 18?', `Debe afiliarse y paga el ${p.tramos[0].porcentaje} % de la cuota hasta los ${p.tramos[0].hasta}, el ${p.tramos[1]?.porcentaje} % hasta los ${p.tramos[1]?.hasta} y el 100 % desde los ${p.tramos[2]?.desde}. El cambio ocurre el mes del cumpleaños.`],
    ['¿Para qué marco ✓ ✕ ? en cada joven?', 'Cuando la familia confirma si su hijo o hija va a entrar, el cálculo deja de adivinar y la proyección se vuelve más precisa. La lista «A quién preguntar» dice por quién empezar.'],
  ];
  return (
    <>
      <h2 className="sec" style={{ marginTop: 0 }}>Cómo usarla cada mes</h2>
      <ol className="pasos">
        <li><b>Resumen del año:</b> mira quién cumple 18 el próximo año, quién cambia de tramo y qué derechos hay que vigilar.</li>
        <li><b>A quién preguntar:</b> llama a las familias de la lista y marca su respuesta (✓ sí, ✕ no).</li>
        <li><b>Proyección y escenarios:</b> revisa si el club se acerca al mínimo y cómo cambia con cada escenario.</li>
        <li><b>Año por año:</b> descarga la tabla en Excel para la junta.</li>
      </ol>
      <h2 className="sec">Preguntas frecuentes</h2>
      <div className="faq">
        {preguntas.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}
      </div>
      <Aprendizaje club={club} p={p} />
    </>
  );
}
