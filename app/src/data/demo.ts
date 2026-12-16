import type { CategoriaDerecho, Club, Derecho, Persona, Sexo } from '../engine';
import type { FuenteDatos } from './fuente';

/** 120 familias FICTICIAS con semilla fija. Ninguna persona es real. */
export function clubDemo(anioBase = 2026): Club {
  let sd = 20261126;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const AP = ['Arango', 'Botero', 'Cárdenas', 'Duque', 'Escobar', 'Fajardo', 'Gaitán', 'Herrera', 'Isaza', 'Jaramillo', 'Lleras', 'Mejía', 'Navarro', 'Ospina', 'Pardo', 'Quintero', 'Restrepo', 'Samper', 'Toro', 'Uribe', 'Vélez', 'Zuleta', 'Rengifo', 'Caro', 'Montoya', 'Salazar', 'Londoño', 'Holguín', 'Cabal', 'Echeverri'];
  const NM = ['Andrés', 'Felipe', 'Santiago', 'Juan Pablo', 'Nicolás', 'Tomás', 'Martín', 'Alejandro', 'Sebastián', 'Mateo', 'Simón', 'Emilio', 'Joaquín', 'Esteban', 'Federico', 'Ricardo', 'Luis', 'Camilo'];
  const NF = ['Camila', 'Valentina', 'Isabel', 'Mariana', 'Sofía', 'Luciana', 'Juliana', 'Antonia', 'Paula', 'Catalina', 'Laura', 'Manuela', 'Daniela', 'Gabriela', 'Teresa', 'Lucía'];
  const nombre = (s: Sexo) => (s === 'M' ? pick(NM) : pick(NF));
  const mes = () => 1 + Math.floor(rnd() * 12);

  const personas: Persona[] = [], derechos: Derecho[] = [];
  const nueva = (o: Omit<Persona, 'id' | 'respuesta'> & Partial<Pick<Persona, 'respuesta'>>): Persona => {
    const p: Persona = { respuesta: 'sin_preguntar', ...o, id: personas.length };
    personas.push(p);
    return p;
  };

  for (let n = 1; n <= 120; n++) {
    const r = rnd();
    let categoria: CategoriaDerecho = 'ACT', edad = 40 + Math.floor(rnd() * 38);
    if (n <= 17) { categoria = 'VIT'; edad = 76 + Math.floor(rnd() * 14); }
    else if (r < 0.06) categoria = 'AUS';
    else if (r < 0.08) categoria = 'EXT';
    else if (r < 0.09) categoria = 'CON';
    const apellidos = `${pick(AP)} ${pick(AP)}`, sx: Sexo = rnd() < 0.9 ? 'M' : 'F';
    const d = derechos.length;
    const t = nueva({ derecho: d, parentesco: 'titular', sexo: sx, anioNacimiento: anioBase - edad, mesNacimiento: mes(), nombre: `${nombre(sx)} ${apellidos}`, estado: categoria });
    const der: Derecho = { numero: n + 20, categoria, titularId: t.id, miembros: [t.id] };
    derechos.push(der);
    if (rnd() < 0.85) {
      const cs: Sexo = sx === 'M' ? 'F' : 'M';
      const c = nueva({ derecho: d, parentesco: 'conyuge', sexo: cs, anioNacimiento: t.anioNacimiento + Math.floor(rnd() * 7) - 2, mesNacimiento: mes(), nombre: `${nombre(cs)} ${pick(AP)}`, estado: 'CYG' });
      der.conyugeId = c.id; der.miembros.push(c.id);
    }
    const nHijos = edad < 45 ? 1 + Math.floor(rnd() * 3) : Math.floor(rnd() * 4.6);
    for (let k = 0; k < nHijos; k++) {
      const ka = Math.max(0, edad - 24 - Math.floor(rnd() * 16)), ks: Sexo = rnd() < 0.5 ? 'M' : 'F';
      const h = nueva({ derecho: d, parentesco: 'hijo', sexo: ks, anioNacimiento: anioBase - ka, mesNacimiento: mes(), nombre: `${nombre(ks)} ${apellidos}`, estado: 'MEN', padreId: t.id });
      if (ka >= 18) {
        const entro = rnd() < (ks === 'M' ? 0.74 : 0.21);
        h.estado = entro ? (rnd() < 0.22 ? 'HAU' : 'HIJ') : 'NO';
      } else {
        const q = rnd();
        if (q < 0.06) h.respuesta = 'si';
        else if (q < 0.11) h.respuesta = 'no';
        else if (q < 0.14) { h.respuesta = 'personalizado'; h.probabilidadPersonal = 0.8; }
      }
      der.miembros.push(h.id);
      if ((h.estado === 'HIJ' || h.estado === 'HAU') && ka >= 29) {
        const nn = Math.floor(rnd() * 3.2);
        for (let g = 0; g < nn; g++) {
          const ga = Math.floor(rnd() * Math.min(18, ka - 26)), gs: Sexo = rnd() < 0.5 ? 'M' : 'F';
          const nt = nueva({ derecho: d, parentesco: 'nieto', sexo: gs, anioNacimiento: anioBase - ga, mesNacimiento: mes(), nombre: `${nombre(gs)} ${apellidos.split(' ')[0]}`, estado: 'MEN', padreId: h.id });
          der.miembros.push(nt.id);
        }
      }
    }
  }
  return { personas, derechos };
}

export const fuenteDemo: FuenteDatos = {
  nombre: 'Datos ficticios de demostración',
  cargarClub: async () => clubDemo(new Date().getFullYear()),
  guardarRespuesta: async () => { /* en demo no se guarda */ },
};
