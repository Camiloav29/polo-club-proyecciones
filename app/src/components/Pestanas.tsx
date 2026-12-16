import { useEffect, useMemo, useState } from 'react';
import type { Club, Parametros, Persona, Respuesta } from '../engine';
import { aQuienPreguntar, casosObservados, edadActual, esElegible, probabilidadPersona, retroactivo, sensibilidad } from '../engine';
import { MESES, millones, pct, pesos } from '../format';

type CambiarRespuesta = (id: number, r: Respuesta) => void;
interface Base { club: Club; p: Parametros }

const ESTADOS: Record<string, string> = {
  ACT: 'Activo', AUS: 'Ausente', VIT: 'Vitalicio', EXT: 'Extranjero', CON: 'Concurrente', CYG: 'Cónyuge',
  HIJ: 'Afiliado', HAU: 'Hijo ausente', NO: 'No ingresó', MEN: 'Menor',
};

const Sexo = ({ s, corto }: { s: Persona['sexo']; corto?: boolean }) => (
  <span className={`chip c${s}`}>{s === 'M' ? (corto ? 'H' : 'Hombre') : corto ? 'M' : 'Mujer'}</span>
);

export function BotonesRespuesta({ per, onChange }: { per: Persona; onChange: CambiarRespuesta }) {
  const sinResp = per.respuesta === 'sin_preguntar' || per.respuesta === 'personalizado';
  return (
    <span className="resp">
      <button className={per.respuesta === 'si' ? 'on' : ''} title="Confirmado: sí entra" onClick={() => onChange(per.id, 'si')}>✓</button>
      <button className={`no ${per.respuesta === 'no' ? 'on' : ''}`} title="Confirmado: no entra" onClick={() => onChange(per.id, 'no')}>✕</button>
      <button className={sinResp ? 'on' : ''} title="Sin preguntar" onClick={() => onChange(per.id, 'sin_preguntar')}>?</button>
    </span>
  );
}

export function APreguntar({ club, p, onChange }: Base & { onChange: CambiarRespuesta }) {
  const filas = useMemo(() => aQuienPreguntar(club, p), [club, p]);
  return (
    <section className="pane">
      <h2>A quién preguntar primero</h2>
      <p className="note">Hijos y nietos sin respuesta, ordenados por cuánto cambiaría la proyección si supiéramos qué van a hacer: incertidumbre p × (1 − p) por lo que pagarían hasta {p.anioBase + p.horizonte}. Registra la respuesta y la proyección se recalcula.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Nombre</th><th>Sexo</th><th className="n">Edad</th><th className="hide-s">Familia</th><th className="n">Cumple 18</th><th className="n">Prob.</th><th className="n hide-s">Si entra, paga</th><th>Respuesta</th></tr></thead>
          <tbody>
            {filas.map(({ persona: per, probabilidad, valor }) => {
              const der = club.derechos[per.derecho];
              return (
                <tr key={per.id}>
                  <td>{per.nombre} {per.parentesco === 'nieto' && <span className="chip cM">nieto</span>}</td>
                  <td><Sexo s={per.sexo} /></td>
                  <td className="n">{edadActual(per, p)}</td>
                  <td className="hide-s">Derecho {der.numero} · {club.personas[der.titularId].nombre}</td>
                  <td className="n">{per.anioNacimiento + 18}</td>
                  <td className="n">{pct(probabilidad)}</td>
                  <td className="n hide-s">{millones(valor)}</td>
                  <td><BotonesRespuesta per={per} onChange={onChange} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Alertas({ club, p }: Base) {
  const ahora = p.anioBase * 12 + p.mesActual;
  const proximos = club.personas
    .filter((per) => esElegible(per, p))
    .map((per) => ({ per, t: (per.anioNacimiento + 18) * 12 + per.mesNacimiento }))
    .filter((x) => x.t >= ahora && x.t <= ahora + 24)
    .sort((a, b) => a.t - b.t);
  const yrs = Array.from({ length: p.horizonte }, (_, i) => p.anioBase + 1 + i);
  const conteo = yrs.map((y) => {
    const a = club.personas.filter((per) => esElegible(per, p) && per.anioNacimiento + 18 === y);
    return [a.filter((x) => x.sexo === 'M').length, a.filter((x) => x.sexo === 'F').length];
  });
  const mx = Math.max(1, ...conteo.map(([h, m]) => h + m));
  const riesgo = club.derechos.filter((d) => {
    const t = club.personas[d.titularId];
    return edadActual(t, p) >= 75 && !d.miembros.some((m) => {
      const q = club.personas[m];
      return q.parentesco === 'hijo' && (q.estado === 'HIJ' || q.estado === 'HAU' || (q.estado === 'MEN' && probabilidadPersona(q, club, p) > 0));
    });
  });
  return (
    <section className="pane grid2">
      <div>
        <h2>Cumplen 18 en los próximos 24 meses</h2>
        <p className="note">Desde esa fecha deben afiliarse y pagar su tramo.</p>
        <div className="scroll">
          <table>
            <thead><tr><th>Cumple 18</th><th>Nombre</th><th>Sexo</th><th className="hide-s">Hijo de</th><th className="n">Prob.</th></tr></thead>
            <tbody>
              {proximos.map(({ per }) => (
                <tr key={per.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{MESES[per.mesNacimiento - 1]} {per.anioNacimiento + 18}</td>
                  <td>{per.nombre}</td>
                  <td><Sexo s={per.sexo} corto /></td>
                  <td className="hide-s">{per.padreId !== undefined ? club.personas[per.padreId].nombre : ''} · der. {club.derechos[per.derecho].numero}</td>
                  <td className="n">{pct(probabilidadPersona(per, club, p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <h2>Cuántos cumplen 18 cada año</h2>
        <p className="note">Hijos, y nietos desde {p.nietoEdadMinima} años. <span className="chip cM">Hombres</span> <span className="chip cF">Mujeres</span></p>
        {yrs.map((y, i) => (
          <div className="yb" key={y}>
            <span>{y}</span>
            <div className="s">
              <span style={{ width: `${(conteo[i][0] / mx) * 100}%`, background: 'var(--turf)' }} />
              <span style={{ width: `${(conteo[i][1] / mx) * 100}%`, background: 'var(--lea)' }} />
            </div>
            <span style={{ whiteSpace: 'nowrap' }}>{conteo[i][0]} H · {conteo[i][1]} M</span>
          </div>
        ))}
        <h2 style={{ marginTop: 22 }}>Derechos en riesgo</h2>
        <p className="note">Titular de 75 años o más, sin hijos afiliados y sin hijos menores que puedan entrar.</p>
        <div className="scroll">
          <table>
            <thead><tr><th className="n">Derecho</th><th>Titular</th><th className="n">Edad</th><th>Categoría</th></tr></thead>
            <tbody>
              {riesgo.map((d) => (
                <tr key={d.numero}><td className="n">{d.numero}</td><td>{club.personas[d.titularId].nombre}</td><td className="n">{edadActual(club.personas[d.titularId], p)}</td><td>{ESTADOS[d.categoria]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function Familias({ club, p, onChange }: Base & { onChange: CambiarRespuesta }) {
  const [q, setQ] = useState('');
  const t = q.trim().toLowerCase();
  const lista = club.derechos.filter((d) => !t || String(d.numero) === t || d.miembros.some((m) => club.personas[m].nombre.toLowerCase().includes(t)));
  return (
    <section className="pane">
      <h2>Familias por derecho</h2>
      <p className="note">Cada derecho con su núcleo. Para los menores marca la respuesta de la familia: ✓ sí entra, ✕ no entra, ? sin preguntar (usa la probabilidad del escenario).</p>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o número de derecho" style={{ width: 'min(100%, 420px)', marginBottom: 10 }} />
      {lista.map((d) => {
        const tit = club.personas[d.titularId];
        const n = d.miembros.filter((m) => ['hijo', 'nieto'].includes(club.personas[m].parentesco)).length;
        return (
          <details className="fam" key={d.numero}>
            <summary><b>Derecho {d.numero}</b><span>{tit.nombre}</span><span className="chip cM">{ESTADOS[d.categoria]}</span><span className="hint">{n} hijos y nietos</span></summary>
            {d.miembros.map((m) => {
              const per = club.personas[m];
              return (
                <div className="mem" key={m}>
                  <span>{per.nombre} <span className="hint" style={{ display: 'inline' }}>· {per.parentesco}</span></span>
                  <span>{edadActual(per, p)} años</span>
                  <span className="hide-s">{ESTADOS[per.estado]}</span>
                  <span>{per.estado === 'MEN' && edadActual(per, p) < 18 && (<><BotonesRespuesta per={per} onChange={onChange} /> <span className="hint" style={{ display: 'inline' }}>{pct(probabilidadPersona(per, club, p))}</span></>)}</span>
                </div>
              );
            })}
          </details>
        );
      })}
    </section>
  );
}

export function Sensibilidad({ club, p }: Base) {
  const [res, setRes] = useState<ReturnType<typeof sensibilidad> | null>(null);
  useEffect(() => {
    setRes(null);
    const t = setTimeout(() => setRes(sensibilidad(club, p)), 50);
    return () => clearTimeout(t);
  }, [club, p]);
  const mx = res ? Math.max(1, ...res.items.map((i) => Math.max(Math.abs(i.bajo), Math.abs(i.alto)))) : 1;
  const firmado = (v: number) => (v < 0 ? `−${millones(-v)}` : `+${millones(v)}`);
  return (
    <section className="pane">
      <h2>¿Qué supuesto pesa más en el recaudo de {p.anioBase + p.horizonte}?</h2>
      <p className="note">Cada barra mueve un solo supuesto hacia abajo y hacia arriba, con los demás fijos. Las más largas son las que más vale la pena precisar. Con «Aprender» activo, hijos e hijas pesan menos porque ya manda el dato real registrado.</p>
      {!res ? <p className="note">Calculando…</p> : (
        <>
          <p className="note">Recaudo esperado en este escenario: <b style={{ color: 'var(--ink)' }}>{millones(res.base)}</b></p>
          {res.items.map((i) => {
            const lo = Math.min(i.bajo, i.alto), hi = Math.max(i.bajo, i.alto);
            return (
              <div className="torn" key={i.nombre}>
                <span>{i.nombre} <span className="hint" style={{ display: 'inline', whiteSpace: 'nowrap' }}>{i.paso}</span></span>
                <div className="track">
                  <span style={{ left: '50%', width: 1, top: 0, bottom: 0, background: 'var(--ink)' }} />
                  <span style={{ left: `${50 + (Math.min(0, lo) / mx) * 48}%`, width: `${(Math.abs(Math.min(0, lo)) / mx) * 48}%`, background: 'var(--red)' }} />
                  <span style={{ left: '50%', width: `${(Math.max(0, hi) / mx) * 48}%`, background: 'var(--turf)' }} />
                </div>
                <span />
                <span className="hint">{firmado(lo)} a {firmado(hi)}</span>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

export function Aprendizaje({ club, p }: Base) {
  const o = casosObservados(club);
  return (
    <section className="pane">
      <h2>Lo que dicen los casos reales</h2>
      <p className="note">La probabilidad de cada grupo parte del supuesto del deslizador (con un peso de «casos imaginarios») y se corrige con los hijos e hijas que ya cumplieron 18 y entraron o no. Cuantos más casos se registren, más manda el dato real.</p>
      <div className="learn">
        {(['M', 'F'] as const).map((s) => {
          const prior = s === 'M' ? p.pHijo : p.pHija, { entraron: k, total: n } = o[s];
          const post = (prior * p.pesoPrior + k) / (p.pesoPrior + n), v = p.aprender ? post : prior;
          return (
            <div className="card" key={s}>
              <div style={{ font: '700 17px var(--display)' }}>{s === 'M' ? 'Hijos' : 'Hijas'}</div>
              <div className="big">{pct(v)}</div>
              <div className="hint" style={{ fontSize: 14 }}>Supuesto inicial {pct(prior)} (peso {p.pesoPrior} casos) + <b style={{ color: 'var(--ink)' }}>{k} de {n}</b> que ya cumplieron 18 entraron ({pct(n ? k / n : 0)}).</div>
              <div className="meter"><span style={{ width: `${v * 100}%`, background: s === 'M' ? 'var(--turf)' : 'var(--lea)' }} /></div>
              <div className="hint">El dato real pesa {pct(n / (n + p.pesoPrior))} en esta cifra.</div>
            </div>
          );
        })}
        <div className="card" style={{ background: 'var(--panel)' }}>
          <div style={{ font: '700 17px var(--display)' }}>Cómo se calcula</div>
          <p style={{ margin: '.4rem 0 0', fontSize: 14 }}>p = (supuesto × peso + entraron) ÷ (peso + casos). Es un modelo Beta-Binomial: con pocos casos manda el supuesto; con muchos, el dato. Desmarca «Aprender» para usar solo el deslizador.</p>
        </div>
      </div>
    </section>
  );
}

export function Retroactividad({ p }: { p: Parametros }) {
  const [cat, setCat] = useState(100), [meses, setMeses] = useState(18), [cuota, setCuota] = useState(p.cuotaBase), [iva, setIva] = useState(false);
  const total = retroactivo(meses, cuota, cat, iva);
  return (
    <section className="pane">
      <h2>Calculadora de retroactividad</h2>
      <p className="note">Meses inactivo × cuota vigente de su categoría. Sin intereses ni multa y sin tiempo máximo.</p>
      <div className="calc">
        <div className="card">
          <div className="sl"><label htmlFor="rCat">Categoría al reingresar</label>
            <select id="rCat" style={{ width: '100%' }} value={cat} onChange={(e) => setCat(+e.target.value)}>
              <option value={100}>Socio activo · 100 %</option>
              <option value={50}>Socio ausente / hijo 18–27 · 50 %</option>
              <option value={75}>Hijo 28–38 · 75 %</option>
              <option value={12.5}>Hijo ausente · 12,5 %</option>
              <option value={170}>Socio extranjero · 170 %</option>
            </select>
          </div>
          <div className="sl"><label htmlFor="rMeses">Meses inactivo</label><input id="rMeses" type="number" min={0} max={600} value={meses} onChange={(e) => setMeses(+e.target.value || 0)} style={{ width: '100%' }} /></div>
          <div className="sl"><label htmlFor="rCuota">Cuota plena vigente (sin IVA)</label><input id="rCuota" type="number" step={100} value={cuota} onChange={(e) => setCuota(+e.target.value || 0)} style={{ width: '100%' }} /></div>
          <label className="chk"><input type="checkbox" checked={iva} onChange={(e) => setIva(e.target.checked)} /> Sumar IVA 19 % (por confirmar con contabilidad)</label>
        </div>
        <div className="card" style={{ background: 'var(--panel)' }}>
          <div className="hint" style={{ fontSize: 15 }}>Debe pagar al reingresar</div>
          <div className="big">{pesos(total)}</div>
          <div className="hint" style={{ marginTop: 6 }}>{meses} meses × {pesos((cuota * cat) / 100)} por mes{iva ? ' + IVA 19 %' : ''}</div>
        </div>
      </div>
    </section>
  );
}
