import { useEffect, useState } from 'react';
import type { Club, Parametros, Respuesta, Resultado } from './engine';
import { ESCENARIOS, PARAMETROS_INICIALES, simular, type Escenario } from './engine';
import type { FuenteDatos } from './data/fuente';
import { GraficoAbanico, TITULOS, type Metrica } from './components/GraficoAbanico';
import { Alertas, APreguntar, Aprendizaje, Familias, Retroactividad, Sensibilidad } from './components/Pestanas';
import { millones, num, pct } from './format';

type Clave = 'pHijo' | 'pHija' | 'retiroAnual' | 'reingresoAnual' | 'incrementoAnual' | 'factorMortalidad' | 'minimoDerechos';
const DESLIZADORES: [Clave, string, number, number, number, (v: number) => string, string?][] = [
  ['pHijo', 'Hijo entra a los 18', 0, 1, 0.01, pct, 'Para hijos y nietos sin respuesta.'],
  ['pHija', 'Hija entra a los 18', 0, 1, 0.01, pct, 'El dato que no existe todavía. Muévelo y mira el efecto.'],
  ['retiroAnual', 'Retiro anual de socios', 0, 0.12, 0.005, pct],
  ['reingresoAnual', 'Reingreso anual', 0, 0.3, 0.01, pct, 'Vuelven pagando el retroactivo.'],
  ['incrementoAnual', 'Incremento anual de la cuota', 0, 0.15, 0.001, pct, 'Lo fija la junta. En 2026 fue 7,1 %.'],
  ['factorMortalidad', 'Ajuste de mortalidad', 0.6, 1.6, 0.05, (v) => `× ${v.toLocaleString('es-CO')}`],
  ['minimoDerechos', 'Mínimo de derechos activos', 80, 125, 1, num, 'Por debajo, la junta debe tomar medidas.'],
];
const PESTANAS = [
  ['preguntar', '¿A quién preguntar?'], ['alertas', 'Alertas 18 años'], ['familias', 'Familias'],
  ['sens', '¿Qué pesa más?'], ['aprend', 'Aprendizaje'], ['retro', 'Retroactividad'],
] as const;
type Pestana = (typeof PESTANAS)[number][0];

export default function App({ fuente }: { fuente: FuenteDatos }) {
  const [club, setClub] = useState<Club | null>(null);
  const [p, setP] = useState<Parametros>(PARAMETROS_INICIALES);
  const [escenario, setEscenario] = useState<Escenario | null>('medio');
  const [res, setRes] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [metrica, setMetrica] = useState<Metrica>('derechos');
  const [base, setBase] = useState<Record<Metrica, number[]> | null>(null);
  const [pestana, setPestana] = useState<Pestana>('preguntar');

  useEffect(() => { fuente.cargarClub().then(setClub); }, [fuente]);
  useEffect(() => {
    if (!club) return;
    setCalculando(true);
    const t = setTimeout(() => { setRes(simular(club, p)); setCalculando(false); }, 60);
    return () => clearTimeout(t);
  }, [club, p]);

  const cambiar = (k: Clave, v: number) => { setP((x) => ({ ...x, [k]: v })); setEscenario(null); };
  const elegir = (e: Escenario) => { setP((x) => ({ ...x, ...ESCENARIOS[e] })); setEscenario(e); };
  const responder = (id: number, r: Respuesta) => {
    setClub((c) => c && { ...c, personas: c.personas.map((x) => (x.id === id ? { ...x, respuesta: r } : x)) });
    void fuente.guardarRespuesta(id, r);
  };

  if (!club || !res) return <p className="pad" style={{ paddingTop: 40 }}>Cargando…</p>;
  const u = res.anios.length - 1, fin = res.anios[u];
  const delta = (m: Metrica, f: (n: number) => string) => {
    if (!base) return null;
    const d = res[m][u].p50 - base[m][u];
    return <div className={`d ${d >= 0 ? 'up' : 'dn'}`}>{d >= 0 ? '+' : '−'}{f(Math.abs(d))} vs. base</div>;
  };
  const riesgoFinal = res.probBajoMinimo[u];

  return (
    <>
      <header className="pad">
        <div className="wrap">
          <h1>Proyección de derechos</h1>
          <p className="sub">Polo Club · familias, hijos que cumplen 18 y recaudo de cuota de sostenimiento {p.anioBase}–{fin}</p>
          <p className="finding">
            {res.anioCritico ? (
              <>Con estos supuestos, desde <b>{res.anioCritico}</b> es más probable estar por debajo de {p.minimoDerechos} derechos que por encima. En {fin} quedarían cerca de <b>{num(res.derechos[u].p50)}</b>.</>
            ) : riesgoFinal > 0.1 ? (
              <>Con estos supuestos el club se mantiene por encima de {p.minimoDerechos} derechos, pero hay <b>{pct(riesgoFinal)}</b> de probabilidad de bajar del mínimo en {fin}.</>
            ) : (
              <>Con estos supuestos el club se mantiene por encima de {p.minimoDerechos} derechos hasta {fin}. Lo más probable es terminar con <b>{num(res.derechos[u].p50)}</b>.</>
            )}
          </p>
          <span className="demo">{fuente.nombre}. Ninguna persona es real.</span>
        </div>
      </header>

      <main className="pad">
        <div className="wrap">
          <div className="kpis">
            <div className="kpi"><div className="l">Derechos activos hoy</div><div className="v">{num(res.derechos[0].p50)}</div><div className="r">{p.anioBase}</div></div>
            <div className="kpi"><div className="l">Derechos activos {fin}</div><div className="v">{num(res.derechos[u].p50)}</div><div className="r">entre {num(res.derechos[u].p10)} y {num(res.derechos[u].p90)}</div>{delta('derechos', num)}</div>
            <div className="kpi"><div className="l">Personas que pagan {fin}</div><div className="v">{num(res.pagan[u].p50)}</div><div className="r">hoy {num(res.pagan[0].p50)}</div>{delta('pagan', num)}</div>
            <div className="kpi"><div className="l">Recaudo {fin}</div><div className="v">{millones(res.recaudo[u].p50)}</div><div className="r">hoy {millones(res.recaudo[0].p50)}</div>{delta('recaudo', millones)}</div>
            <div className="kpi"><div className="l">Riesgo bajo el mínimo {fin}</div><div className="v">{pct(riesgoFinal)}</div><div className="r">{res.anioCritico ? `año crítico ${res.anioCritico}` : 'sin año crítico'}</div></div>
          </div>

          <div className="main">
            <section className={`card ${calculando ? 'busy' : ''}`}>
              <div className="chead">
                <h2>{TITULOS[metrica]}</h2>
                <div className="seg">
                  {(['derechos', 'pagan', 'recaudo'] as Metrica[]).map((m) => (
                    <button key={m} aria-pressed={metrica === m} onClick={() => setMetrica(m)}>{{ derechos: 'Derechos', pagan: 'Personas que pagan', recaudo: 'Recaudo anual' }[m]}</button>
                  ))}
                </div>
              </div>
              <GraficoAbanico resultado={res} metrica={metrica} minimo={p.minimoDerechos} base={base} />
            </section>

            <aside className="card ctrl">
              <h3>Escenario</h3>
              <div className="presets">
                {(['pesimista', 'medio', 'optimista'] as Escenario[]).map((e) => (
                  <button key={e} className={`btn ${escenario === e ? 'on' : ''}`} onClick={() => elegir(e)}>{e[0].toUpperCase() + e.slice(1)}</button>
                ))}
              </div>
              <h3>Cuestiona los supuestos</h3>
              {DESLIZADORES.map(([k, etiqueta, min, max, paso, f, ayuda]) => (
                <div className="sl" key={k}>
                  <label htmlFor={`s-${k}`}><span>{etiqueta}</span><output>{f(p[k])}</output></label>
                  <input id={`s-${k}`} type="range" min={min} max={max} step={paso} value={p[k]} onChange={(e) => cambiar(k, +e.target.value)} />
                  {ayuda && <small>{ayuda}</small>}
                </div>
              ))}
              <label className="chk"><input type="checkbox" checked={p.aprender} onChange={(e) => setP((x) => ({ ...x, aprender: e.target.checked }))} /> Aprender de los casos reales registrados</label>
              <h3>Comparar</h3>
              <div className="row">
                <button className="btn pri" onClick={() => setBase({ derechos: res.derechos.map((b) => b.p50), pagan: res.pagan.map((b) => b.p50), recaudo: res.recaudo.map((b) => b.p50) })}>Fijar como base</button>
                {base && <button className="btn" onClick={() => setBase(null)}>Quitar base</button>}
              </div>
              <small className="hint" style={{ marginTop: 6 }}>Fija este escenario, cambia lo que quieras y verás la diferencia en el gráfico y en las cifras.</small>
            </aside>
          </div>

          <nav className="tabs" role="tablist">
            {PESTANAS.map(([id, t]) => (
              <button key={id} role="tab" aria-selected={pestana === id} onClick={() => setPestana(id)}>{t}</button>
            ))}
          </nav>
          {pestana === 'preguntar' && <APreguntar club={club} p={p} onChange={responder} />}
          {pestana === 'alertas' && <Alertas club={club} p={p} />}
          {pestana === 'familias' && <Familias club={club} p={p} onChange={responder} />}
          {pestana === 'sens' && <Sensibilidad club={club} p={p} />}
          {pestana === 'aprend' && <Aprendizaje club={club} p={p} />}
          {pestana === 'retro' && <Retroactividad p={p} />}
        </div>
      </main>
    </>
  );
}
