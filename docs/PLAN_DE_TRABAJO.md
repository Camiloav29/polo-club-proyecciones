# Plan de trabajo

> Jules dejó de recibir trabajo nuevo (solo lectura hasta el 31 de diciembre de 2026). Este plan lo sigue el equipo directamente.
> **Cambio de plataforma:** el destino final es **SharePoint** (ver `docs/SHAREPOINT.md`). La fase 1 ya está hecha en `app/`.

---

Eres el desarrollador principal de la **Plataforma de Proyección de Derechos del Polo Club**. Lee primero, completos, estos archivos del repositorio:

1. `docs/ESPECIFICACION.md`: reglas de negocio, respuestas del cliente, modelo de probabilidades, pantallas y pendientes.
2. `db/schema.sql`: modelo de datos en PostgreSQL con datos iniciales.
3. `prototipo/index.html`: prototipo funcional en un solo archivo. **Es la referencia de comportamiento y de diseño**: el motor Monte Carlo (`simulate`), el aprendizaje Beta-Binomial (`groupP`), «¿a quién preguntar?» (`renderVOI`), la sensibilidad (`renderTornado`) y la retroactividad. Respeta su lógica y su estética (verde cancha #14532d, acento cuero #b7791f, rojo de riesgo #c2362b, Archivo e Inter).
4. `plantillas/plantilla_carga_familias.csv`: formato de carga inicial.

## Objetivo

Convertir el prototipo en una aplicación web real, bonita, dinámica y amigable, en español (Colombia), para junta, gerencia y contabilidad. **No factura ni recibe pagos**: proyecta a 10 años cuántos derechos y personas seguirán pagando, cuánto se recaudará y cuándo el club cae bajo el mínimo, y permite cuestionar cada supuesto.

## Stack

- React 18 + TypeScript + Vite, Tailwind CSS, Recharts (o visx) para gráficos, TanStack Query.
- Supabase: PostgreSQL con `db/schema.sql` como migración inicial, Auth con proveedor **Azure (Microsoft Entra ID)** para que entren con sus cuentas Microsoft, y Row Level Security por rol.
- Motor de simulación en `src/engine/` como **TypeScript puro y sin dependencias de UI**, ejecutado en un **Web Worker**. Debe tener pruebas con Vitest.
- Despliegue en Vercel o Azure Static Web Apps. Variables en `.env.example`. **Nunca** subas datos reales al repositorio.

## Entregables por fases (un PR por fase)

**Fase 1: base y motor**
- Proyecto Vite + TS + Tailwind, lint y Vitest.
- `src/engine/`: tipos (`Persona`, `Derecho`, `Parametros`, `Resultado`), reglas (tramos de edad desde la tabla `reglas_edad`, `% categoría`, cambio en el **mes del cumpleaños**), mortalidad (Gompertz con factor; dejar interfaz para cargar la tabla SFC Res. 1555/2010), simulación Monte Carlo con semilla (números aleatorios comunes para comparar escenarios), percentiles P10/P50/P90, probabilidad bajo el mínimo, año crítico, valor de la información y sensibilidad.
- Pruebas que cubran: un hijo cumple 28 en junio y paga 6 meses al 50 % y 6 al 75 %; retroactivo de 18 meses = 18 × cuota vigente × %; retiro del titular con hijo afiliado (el hijo sigue pagando y los menores ya no pueden entrar); fallecimiento del titular con hijo afiliado (hereda y pasa a 100 %); sin heredero y con cónyuge (pasa a viuda con el % configurable); sin heredero y sin cónyuge (el derecho se devuelve); probabilidad 0 y 1 dan resultados deterministas.

**Fase 2: datos y login**
- Migraciones Supabase desde `db/schema.sql`, políticas RLS para administrador, analista, auxiliar y consulta (ver §6 de la especificación).
- Login con Microsoft. Pantalla de usuarios y roles (solo administrador).
- Importador de CSV/Excel con la plantilla: validación fila por fila, vista previa, errores claros (fecha inválida, documento duplicado, padre no encontrado) y carga transaccional.
- Datos de demostración ficticios (`supabase/seed.sql`) equivalentes a los del prototipo.

**Fase 3: pantallas**
- **Tablero**: frase de hallazgo, KPIs, gráfico de abanico (derechos, personas que pagan, recaudo), deslizadores, escenarios Pesimista/Medio/Optimista, guardar escenario con nombre, «Fijar como base» y comparar.
- **Familias**: árbol por derecho (titular → cónyuge → hijos → nietos) con edad, categoría y estado; marcar ✅ ❌ ❓ o % personalizado con fecha, fuente y nota (tabla `supuestos_persona`).
- **¿A quién preguntar?**: ranking por valor de la información, registrar respuesta y exportar como lista de llamadas.
- **Alertas**: cumplen 18 en 3, 6, 12 y 24 meses (filtros por sexo y familia), cambios de tramo a 28 y 39, nietos que llegan a 8 años y derechos en riesgo.
- **Aprendizaje**: Beta-Binomial por sexo con casos observados, con peso del supuesto inicial editable.
- **Sensibilidad** (tornado) y **calculadora de retroactividad**.
- **Configuración** (administrador): tarifas por vigencia, % de categorías, tramos de edad, parámetros y mínimo. Marcar visualmente las reglas «pendiente confirmar».

**Fase 4: reportes y cierre**
- Reportes: pirámide de edades, hijos que cumplen 18 por año y sexo, recaudo por categoría y año, escenarios guardados lado a lado, auditoría. Exportar a Excel (SheetJS) y PDF.
- Auditoría de cambios, accesibilidad (teclado, contraste AA), modo oscuro, diseño responsive (360 px a escritorio).
- `README.md` con instalación, variables, despliegue y cómo enlazarlo desde SharePoint o Teams.

## Reglas que no debes cambiar sin preguntar

- Se dice **derecho**, no acción. No se vende; al retirarse se devuelve.
- Los menores no pagan. A los 18 deciden si entran. Hijos e hijas pagan los mismos porcentajes.
- El cónyuge no paga. Si una hija tiene el derecho, paga ella.
- Retroactivo: con la tarifa **actual**, sin intereses y sin tiempo máximo.
- Los nietos entran a la proyección solo desde los 8 años (parámetro).
- Las reglas marcadas como pendientes en §9 de la especificación deben ser **configurables**, no fijas en el código.

## Calidad

Código en inglés y textos de la interfaz en español. Formato de moneda `es-CO` (por ejemplo, $1.876.200) y cifras grandes en millones. Componentes pequeños y tipados. Sin `any`. Cada PR con descripción, capturas y pruebas en verde.
