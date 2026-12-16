# Plataforma de Proyección de Derechos — Polo Club

Herramienta interna para proyectar a 10 años cuántas familias y personas seguirán pagando la cuota de sostenimiento, cuánto se recaudará y desde cuándo el club estaría por debajo del mínimo de derechos activos. Incluye simulación Monte Carlo y supuestos editables por grupo y por persona.

| Archivo | Contenido |
|---|---|
| `docs/ESPECIFICACION.md` | Reglas de negocio, respuestas del cliente, modelo de probabilidades, pantallas, plataforma y pendientes |
| `docs/PROMPT_JULES.md` | Prompt para que Jules construya la aplicación por fases |
| `db/schema.sql` | Modelo de datos PostgreSQL/Supabase con datos iniciales |
| `plantillas/plantilla_carga_familias.csv` | Formato para la carga inicial de familias |
| `prototipo/index.html` | Prototipo funcional (ábrelo en el navegador). **Datos 100 % ficticios.** |

> ⚠️ Nunca subas a este repositorio los Excel reales de socios ni de facturación. Contienen datos personales (Ley 1581 de 2012). El `.gitignore` bloquea `.xlsx`, `.xlsm` y la carpeta `data/`.
