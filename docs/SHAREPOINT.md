# Llevar la herramienta a SharePoint

## Por qué no basta con subir el HTML

SharePoint Online no muestra como página web los archivos `.html` que se suben a una biblioteca: los descarga. Habilitar el «custom script» tampoco es una vía confiable, porque Microsoft lo restablece. La vía soportada es un **componente de SharePoint Framework (SPFx)**.

## Cómo queda

| Pieza | En SharePoint |
|---|---|
| Pantallas | Componente SPFx (React), en una página del sitio del club |
| Motor de proyección | `app/src/engine/` tal cual (TypeScript puro, sin cambios) |
| Datos | Listas de SharePoint: **Derechos**, **Personas**, **Supuestos**, **Tarifas**, **Parámetros**, **Escenarios** |
| Login y permisos | Cuentas Microsoft 365 del club. Acceso con grupos de SharePoint: Administradores, Analistas, Auxiliares y Consulta |
| Lectura y escritura | PnPjs dentro de la clase `FuenteSharePoint`, que implementa `app/src/data/fuente.ts` |

Los datos no salen de Microsoft 365. El componente usa los mismos permisos del sitio.

## Listas (columnas)

- **Derechos:** Número (número), Categoría (opción: ACT, AUS, VIT, EXT, CON), Titular (búsqueda → Personas), Estado (activo o devuelto), Fecha de otorgamiento.
- **Personas:** Nombre, Documento, Sexo (H/M), Fecha de nacimiento, Parentesco (titular, cónyuge, hijo, nieto), Derecho (búsqueda), Padre o madre (búsqueda → Personas), Estado (ACT, AUS, VIT, EXT, CON, CYG, HIJ, HAU, NO, MEN), Fecha de fallecimiento.
- **Supuestos:** Persona (búsqueda), Respuesta (sí, no, sin preguntar, personalizado), Probabilidad, Fecha, Fuente y Nota.
- **Tarifas:** Vigente desde, Cuota plena e Incremento %.
- **Parámetros:** Clave y Valor (por ejemplo, minimo_derechos = 110).
- **Escenarios:** Nombre, Parámetros (texto JSON), Creado por.

La carga inicial sale del Excel que se pidió por correo (`Formato_Informacion_Socios_Polo_Club.xlsx`).

## Qué se necesita del club

1. Un **sitio de SharePoint** para la herramienta, con acceso restringido.
2. Que el **administrador de Microsoft 365** suba el paquete `.sppkg` al **Catálogo de aplicaciones** y lo apruebe, una sola vez.
3. Quién va en cada grupo: administradores, analistas, auxiliares y consulta.

## Pasos de desarrollo

1. Crear la solución SPFx (React, TypeScript) en `sharepoint/`, con el motor de `app/src/engine/` reutilizado.
2. Implementar `FuenteSharePoint` con PnPjs: leer las listas y guardar las respuestas en «Supuestos».
3. Script para crear las listas (PnP PowerShell) y para importar el Excel.
4. `gulp bundle --ship` y `gulp package-solution --ship` → `polo-proyecciones.sppkg`.
5. Instalación en el sitio y prueba con usuarios reales.
