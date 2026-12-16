# Plataforma de Proyección de Derechos — Polo Club

Herramienta interna para proyectar a 10 años cuántas familias y personas seguirán pagando la cuota de sostenimiento, cuánto se recaudará y desde cuándo el club estaría por debajo del mínimo de derechos activos. Usa una simulación Monte Carlo con supuestos que se pueden cuestionar por grupo y por persona.

## Ver la aplicación en tu computador (Visual Studio Code)

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
cd app
npm install      # solo la primera vez
npm run dev      # abre http://localhost:5173
```

Otros comandos:

```bash
npm test         # pruebas del motor de proyección
npm run build    # versión final en app/dist
```

La pantalla principal es el **Resumen del año** (por defecto, el año siguiente): quién cumple 18, quién cambia de tramo, retiros esperados y derechos a vigilar. Desde el menú lateral se llega a la proyección con escenarios (de 1 a 20 años), la tabla año por año descargable en Excel y la guía «Cómo funciona».

Por ahora usa **120 familias ficticias**. Cuando llegue el Excel con la información real, se carga en SharePoint (ver `docs/SHAREPOINT.md`).

## Qué hay en el repositorio

| Carpeta / archivo | Contenido |
|---|---|
| `app/` | Aplicación React + TypeScript (Vite) |
| `app/src/engine/` | Motor de proyección: reglas, simulación, aprendizaje, «a quién preguntar», sensibilidad y retroactivo. TypeScript puro, con pruebas |
| `app/src/data/` | Fuente de datos: hoy demo; luego SharePoint |
| `app/src/components/` | Gráfico y pestañas |
| `docs/ESPECIFICACION.md` | Reglas de negocio, respuestas del cliente y pendientes |
| `docs/SHAREPOINT.md` | Cómo se lleva a SharePoint y qué se necesita del club |
| `docs/PLAN_DE_TRABAJO.md` | Fases de desarrollo |
| `db/schema.sql` | Modelo de datos de referencia |
| `plantillas/` | Formato de carga |
| `prototipo/index.html` | Primer prototipo en un solo archivo |

> ⚠️ Nunca subas a este repositorio los Excel reales de socios ni de facturación. Tienen datos personales (Ley 1581 de 2012). El `.gitignore` bloquea `.xlsx`, `.xlsm` y la carpeta `data/`.
