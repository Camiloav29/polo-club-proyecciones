import { useEffect, useState } from 'react';
import type { Club, Parametros, Respuesta, Resultado } from './engine';
import { ESCENARIOS, PARAMETROS_INICIALES, simular, type Escenario } from './engine';
import type { FuenteDatos } from './data/fuente';
import type { Metrica } from './components/GraficoAbanico';
import { Alertas, APreguntar, Familias, Retroactividad, Sensibilidad } from './components/Pestanas';
import { AnioPorAnio, Ayuda, Proyeccion, ResumenAnio } from './components/Paginas';

type Pagina = 'resumen' | 'proyeccion' | 'tabla' | 'cumplen18' | 'familias' | 'preguntar' | 'sens' | 'retro' | 'ayuda';
const MENU: { grupo: string; items: [Pagina, string, string][] }[] = [
  { grupo: 'Seguimiento', items: [
    ['resumen', 'Resumen del año', 'Qué se espera en el año: quién cumple 18, quién cambia de tramo, retiros y derechos a vigilar.'],
    ['cumplen18', 'Cumplen 18', 'Hijos y nietos que cumplen 18 pronto, por año y por sexo.'],
    ['preguntar', 'A quién preguntar', 'Familias por llamar primero: son las que más cambian la proyección cuando se conoce su respuesta.'],
    ['familias', 'Familias', 'Cada derecho con su núcleo familiar.'],
  ] },
  { grupo: 'Planeación', items: [
    ['proyeccion', 'Proyección y escenarios', 'Cómo podría evolucionar el club según el escenario que elijas.'],
    ['tabla', 'Año por año', 'La proyección en tabla, lista para descargar en Excel.'],
    ['sens', '¿Qué pesa más?', 'Qué supuesto cambia más el recaudo.'],
  ] },
  { grupo: 'Herramientas', items: [
    ['retro', 'Retroactividad', 'Cuánto debe pagar un socio que vuelve.'],
    ['ayuda', 'Cómo funciona', 'Guía rápida y preguntas frecuentes.'],
  ] },
];
const TODAS = MENU.flatMap((g) => g.items);

export default function App({ fuente }: { fuente: FuenteDatos }) {
  const hoy = new Date();
  const [club, setClub] = useState<Club | null>(null);
  const [p, setP] = useState<Parametros>({ ...PARAMETROS_INICIALES, anioBase: hoy.getFullYear(), mesActual: hoy.getMonth() + 1 });
  const [escenario, setEscenario] = useState<Escenario | null>('medio');
  const [res, setRes] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [base, setBase] = useState<Record<Metrica, number[]> | null>(null);
  const [pagina, setPagina] = useState<Pagina>('resumen');
  const [anio, setAnio] = useState(hoy.getFullYear() + 1);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => { fuente.cargarClub().then(setClub); }, [fuente]);
  useEffect(() => {
    if (!club) return;
    setCalculando(true);
    const t = setTimeout(() => { setRes(simular(club, p)); setCalculando(false); }, 60);
    return () => clearTimeout(t);
  }, [club, p]);
  useEffect(() => { if (anio > p.anioBase + p.horizonte) setAnio(p.anioBase + p.horizonte); }, [p.horizonte, p.anioBase, anio]);

  const cambiar = (k: keyof Parametros, v: number | boolean) => { setP((x) => ({ ...x, [k]: v })); if (k !== 'horizonte') setEscenario(null); };
  const elegir = (e: Escenario) => { setP((x) => ({ ...x, ...ESCENARIOS[e] })); setEscenario(e); };
  const responder = (id: number, r: Respuesta) => {
    setClub((c) => c && { ...c, personas: c.personas.map((x) => (x.id === id ? { ...x, respuesta: r } : x)) });
    void fuente.guardarRespuesta(id, r);
  };
  const ir = (pg: Pagina) => { setPagina(pg); setMenuAbierto(false); window.scrollTo(0, 0); };

  const actual = TODAS.find(([id]) => id === pagina)!;
  const nombreEscenario = escenario ? escenario[0].toUpperCase() + escenario.slice(1) : 'Personalizado';

  return (
    <div className="layout">
      <aside className={`side ${menuAbierto ? 'abierto' : ''}`}>
        <div className="marca">
          <div className="club">Polo Club</div>
          <div className="app">Proyección de derechos</div>
        </div>
        <nav>
          {MENU.map((g) => (
            <div key={g.grupo} className="grupo">
              <div className="gt">{g.grupo}</div>
              {g.items.map(([id, t]) => (
                <button key={id} className={pagina === id ? 'on' : ''} aria-current={pagina === id ? 'page' : undefined} onClick={() => ir(id)}>{t}</button>
              ))}
            </div>
          ))}
        </nav>
        <div className="pie">{fuente.nombre}. Ninguna persona es real.</div>
      </aside>
      {menuAbierto && <div className="velo" onClick={() => setMenuAbierto(false)} />}

      <div className="contenido">
        <div className="barra-movil">
          <button className="btn" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">☰ Menú</button>
          <span>Polo Club · Proyección</span>
        </div>
        <header className="phead">
          <div>
            <h1>{actual[1]}</h1>
            <p className="sub">{actual[2]}</p>
          </div>
          <button className="estado" onClick={() => ir('proyeccion')} title="Cambiar escenario">
            <span>Escenario <b>{nombreEscenario}</b></span>
            <span>Hasta <b>{p.anioBase + p.horizonte}</b></span>
          </button>
        </header>

        <main className={`pagina ${calculando ? 'busy' : ''}`}>
          {!club || !res ? <p className="note">Calculando…</p> : (
            <>
              {pagina === 'resumen' && <ResumenAnio club={club} p={p} res={res} anio={anio} setAnio={setAnio} onChange={responder} />}
              {pagina === 'proyeccion' && <Proyeccion club={club} p={p} res={res} escenario={escenario} elegir={elegir} cambiar={cambiar} setP={setP} base={base} setBase={setBase} />}
              {pagina === 'tabla' && <AnioPorAnio res={res} p={p} />}
              {pagina === 'cumplen18' && <Alertas club={club} p={p} />}
              {pagina === 'preguntar' && <APreguntar club={club} p={p} onChange={responder} />}
              {pagina === 'familias' && <Familias club={club} p={p} onChange={responder} />}
              {pagina === 'sens' && <Sensibilidad club={club} p={p} />}
              {pagina === 'retro' && <Retroactividad p={p} />}
              {pagina === 'ayuda' && <Ayuda club={club} p={p} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
