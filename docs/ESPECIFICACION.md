# Plataforma de Proyección de Derechos — Polo Club

**Versión:** 0.1 (borrador para validar con el cliente)
**Fecha:** 26 de noviembre de 2026
**Alcance:** herramienta interna para **proyectar a 10 años** cuántas familias y personas seguirán pagando, cuánto se recaudará y cuándo el club caería por debajo del mínimo. No factura ni recibe pagos: eso lo sigue haciendo contabilidad.

---

## 1. El problema en una frase

El club no quiere vender derechos a gente nueva. Quiere que los derechos actuales sigan pasando de padres a hijos. La plataforma debe responder: **¿cuántos seguirán pagando año a año, cuánto se recaudará y desde cuándo habría que tomar medidas?** Y debe permitir **cuestionar cada supuesto**: «¿y si las 4 hijas de esta familia sí entran?», «¿y si no?».

## 2. Lo que sabemos hoy (de los archivos y de las respuestas)

### 2.1 Datos encontrados en los archivos del cliente

| Fuente | Contenido | Lo que falta para proyectar |
|---|---|---|
| Listado de socios (oct. 2025) | 227 personas: ~129 activos (8 ausentes), 40 vitalicios, 42 hijos de socio (15 ausentes), 8 viudas, 3 padres concurrentes, 3 extranjeros. Número de **derecho**, documento, cónyuge, correos, teléfonos y dirección. | **Fecha de nacimiento, sexo, hijos menores de 18 y nietos.** Sin esto no hay proyección. |
| Facturación mensual 2026 (ene–ago) | Cuota de sostenimiento por categoría, servicios (pesebreras, mangas, lockers, clases), IVA 19 %, retroactivo del incremento cobrado en mayo. | Categorías escritas de varias formas («H.ACTIVO», «H. ACTIVO», «VITACILIO»…). Las columnas cambian de mes a mes. |

### 2.2 Tarifas de cuota de sostenimiento 2026 (sin IVA)

| Categoría | Ene–Abr 2026 | Desde mayo 2026 | % de la cuota plena |
|---|---:|---:|---:|
| Socio activo | $1.751.750 | $1.876.200 | 100 % |
| Hijo activo / socio ausente | $875.875 | $938.100 | 50 % |
| Hijo ausente | $218.969 | $234.600 | 12,5 % |
| Padre concurrente | $526.626 | $562.900 | 30 % |
| Socio extranjero | $2.977.975 | $3.189.400 | 170 % |
| Socio concurrente / tarifa de 60 % (6 personas en agosto) | — | $1.125.700 | 60 % ❓ |
| Vitalicio | $0 | $0 | 0 % |

Incremento 2026: **7,1 %**, aprobado por junta y aplicado en mayo con retroactivo de enero a abril.

### 2.3 Respuestas del cliente organizadas

| # | Tema | Respuesta | Regla que se deriva |
|---|---|---|---|
| 1 | Número de derechos | Varía; el dato está en los archivos. | El número de derechos **no es fijo**: se calcula de la base. |
| 2 | Acción vs. suscripción | El derecho es un **pago único**; aparte la cuota mensual. | Dos conceptos: valor del derecho (único) y cuota de sostenimiento (mensual). La proyección se centra en la cuota. |
| 3 | Valor comercial | No tiene. | No se proyecta valorización del derecho. |
| 4 | ¿Se vende? | No es acción, es **derecho**, y **no se vende**. | Usar siempre el término «derecho». No hay mercado secundario. |
| 5 | Retiro | El derecho **se devuelve** al club. | Un retiro definitivo reduce el número de derechos activos. |
| 6 | Fallecimiento | Lo hereda **el hijo**; si una hija lo quiere heredar, también puede. | Al morir el titular, el derecho pasa a un hijo afiliado (o hija que acepte). Si nadie lo toma, se devuelve. |
| 7 | Cuota | Mensual; varía según la calidad del socio y los servicios. | La proyección usa la **cuota de sostenimiento por categoría**. Los servicios quedan fuera (opcional: promedio por derecho). |
| 8 | Incremento | Lo fija la **junta**. | Parámetro editable por año (por defecto 7,1 %). |
| 9 | Recargos | Intereses de mora. | Fuera del alcance de la proyección (no factura). |
| 10 | Rangos de edad | **Pendiente.** | Por defecto: 18–27 = 50 %, 28–38 = 75 %, 39+ = 100 %. Editable. Confirmar si la tarifa de 60 % es uno de esos tramos. |
| 11 | Cambio de tramo | El **día del cumpleaños**. | Cálculo mensual con prorrateo desde el mes del cumpleaños. |
| 12 | Afiliación a los 18 | Obligatoria; paga solo un porcentaje. | A los 18 se activa el **evento de decisión**: entra pagando el % de su tramo o no entra. |
| 13 | Antes de los 18 | No pagan. | Menores = $0, pero se cuentan como **futuro potencial**. |
| 14 | ¿Bajo qué derecho paga el hijo? | Bajo el del padre, como una **cadena**. | El hijo se vincula al derecho del padre (derecho padre → derivados). |
| 15 | Hijastros, adoptados, exterior | Son hijos; los que están de viaje son **socios ausentes**. | Mismo trato que un hijo. Viaje = categoría ausente. |
| 16 | Hijas que se afilian | Pagan los mismos porcentajes. | Mismas reglas de tarifa para hombres y mujeres. |
| 17 | Histórico de continuidad | **No se tiene el dato. ES LO IMPORTANTE.** | La probabilidad de que una hija o un hijo continúe es **un supuesto editable** que la plataforma va **aprendiendo** con las respuestas que se registren (ver §4). |
| 18 | Cónyuge | No paga; solo paga la hija, que es la que tiene el derecho. | El cónyuge de quien tiene el derecho = $0, pero queda en el núcleo. |
| 19 | Cónyuge de hijo vs. de hija | Las mismas reglas. | Una sola regla para cónyuges. |
| 20 | Divorcio / fallecimiento del cónyuge | No continúa, pero está **en validación**. | Por defecto sale del núcleo. Marcar como regla pendiente. |
| 21 | Nietos | No en la proyección todavía; sí en reportes cuando tengan **8 a 10 años** (les falten 8–10 años para cumplir 18). | Nietos con edad ≥ 8 años entran a la proyección (parámetro editable). Los menores solo aparecen en reportes. |
| 22 | Retroactividad | Con la **tarifa actual**. | Retroactivo = meses inactivo × cuota vigente de su categoría. |
| 23 | Intereses en retroactivo | No. | Sin intereses ni multa. |
| 24 | Tiempo máximo para volver | No hay. | Reingreso posible en cualquier momento. |
| 25 | Si el titular se retira | Su núcleo queda inactivo, **pero el hijo mayor de edad no se retira** porque ya está aparte. | Retiro del titular arrastra a cónyuge y menores; los hijos ya afiliados siguen. |
| 26 | Suspensión temporal | Se usa la categoría **socio ausente**. | Ausente = 50 % (socio) o 12,5 % (hijo). |
| 27 | Usuarios | Junta, gerencia y contabilidad. | Perfiles de consulta. |
| 28 | Perfiles | Analista y auxiliar. | Roles: Administrador, Analista, Auxiliar y Consulta (§6). |
| 29 | Información actual | Excel. | Carga inicial desde Excel/CSV con plantilla (§5.3). |
| 30 | Horizonte | **10 años.** | Proyección 2027–2036 (configurable). |
| 31 | Pagos en línea | No; solo la proyección con la información que se tiene, para saber qué medidas tomar cuando estén cerca del mínimo. | El corazón es el **motor de proyección y escenarios**. |
| 32 | Alertas | Hijos que cumplen 18, si son niñas o niños, de quién son. Todas las proyecciones posibles, muy dinámico. | Módulo de alertas y de «¿qué pasa si…?» (§4 y §7). |
| 33 | Reportes | Todos los posibles. | Catálogo de reportes (§7). |

## 3. Reglas de negocio

### 3.1 Conceptos

- **Derecho:** el cupo de una familia en el club. Tiene número (ej. 63). Se otorga con un pago único, **no se vende** y se **devuelve** al retirarse.
- **Titular:** la persona que tiene el derecho.
- **Núcleo familiar:** titular, cónyuge, hijos y (desde los 8 años) nietos, vinculados al derecho.
- **Cadena:** los hijos afiliados pagan bajo el derecho del padre. Si el titular muere, un hijo (o una hija que acepte) hereda el derecho y la cadena continúa.

### 3.2 Categorías y porcentaje de cuota

| Código | Categoría | % cuota | Notas |
|---|---|---:|---|
| ACT | Socio activo | 100 | |
| AUS | Socio ausente (viaje, suspensión) | 50 | |
| VIT | Vitalicio | 0 | Cuenta como derecho activo, no paga. ¿Cómo se llega a vitalicio? **Pendiente.** |
| HIJ | Hijo/hija activo | según edad | 18–27: 50 %, 28–38: 75 %, 39+: 100 % (**pendiente confirmar**) |
| HAU | Hijo/hija ausente | 12,5 | |
| PCO | Padre concurrente | 30 | |
| EXT | Socio extranjero | 170 | |
| CON | Socio concurrente | 60 | **Pendiente confirmar** |
| VIU | Viuda/viudo de socio | por confirmar | No aparece en la facturación; se deja editable (0 % por defecto). |
| CYG | Cónyuge | 0 | Hace parte del núcleo, no paga. |
| MEN | Menor de 18 | 0 | Futuro potencial. |

### 3.3 Eventos que cambian el estado de una persona

| Evento | Qué pasa | Efecto en el recaudo |
|---|---|---|
| Cumple 18 | Decide: entra (paga su tramo) o no entra. | + tramo de edad desde el mes del cumpleaños |
| Cumple 28 / 39 | Cambia de tramo. | Sube a 75 % / 100 % desde ese mes |
| Pasa a ausente | Cambia de categoría. | Baja a 50 % / 12,5 % |
| Retiro del titular | El derecho se devuelve. Cónyuge y menores quedan inactivos; los hijos ya afiliados siguen. | − cuota del titular; los menores pierden su futuro |
| Reingreso | Vuelve pagando el retroactivo con la tarifa actual, sin intereses. | + retroactivo único + cuota desde el reingreso |
| Fallecimiento del titular | Hereda un hijo afiliado o una hija que acepte; si no hay, pasa a viuda o se devuelve. | El heredero pasa a pagar 100 % (supuesto por confirmar) |
| Hija con derecho propio | Su cónyuge entra al núcleo sin pagar. | + cuota de la hija |

### 3.4 Retroactividad (fórmula)

```
retroactivo = meses_inactivo × cuota_vigente_hoy × %_categoría_al_reingresar
```

Sin intereses ni multa, sin tiempo máximo. Ejemplo: un socio activo inactivo 18 meses que vuelve en 2026 → 18 × $1.876.200 = **$33.771.600** (más IVA si aplica: **confirmar con contabilidad**).

## 4. Cómo cuestionar las probabilidades (el corazón de la herramienta)

El dato más importante, **¿qué porcentaje de hijas e hijos continúa?**, no existe. Por eso la plataforma no debe dar *un* número. Debe mostrar un **rango** y dejar que cada persona de la junta mueva los supuestos y vea el efecto al instante.

### 4.1 Cuatro niveles de supuesto (del más general al más específico)

1. **Supuestos globales** (deslizadores): probabilidad de que un **hijo** entre a los 18, de que una **hija** entre, de que un **nieto/nieta** entre, retiro anual de socios, reingreso anual de retirados, incremento anual de la cuota, ajuste de mortalidad.
2. **Escenarios guardados:** *Pesimista*, *Medio* y *Optimista* con valores predefinidos, más los que cree cada analista («Junta dic-2026», «Si no entra ninguna hija»…).
3. **Supuesto por familia o por persona:** cada hijo menor tiene un estado:
   - ✅ **Confirmado sí** → probabilidad 100 %
   - ❌ **Confirmado no** → 0 %
   - ❓ **Sin preguntar** → usa la probabilidad global de su grupo
   - 🎚️ **Personalizado** → el analista pone el % (ej. «practica polo, 90 %»)
4. **Aprendizaje con las respuestas** (pregunta 17): cada vez que se registra lo que realmente pasó (una hija cumplió 18 y entró o no) o una respuesta de la familia, la probabilidad del grupo **se actualiza sola**. Se usa un modelo **Beta-Binomial**: se parte de una suposición inicial con poco peso (p. ej. 15 % para hijas, equivalente a «4 casos imaginarios») y se va corrigiendo con los casos reales:

   ```
   p_hijas = (α + hijas_que_entraron) / (α + β + hijas_consultadas)
   ```

   Con 2 de 6 hijas confirmando, el 15 % inicial sube a ~26 %. Con 20 casos, el dato real domina. Así la pregunta 17 se responde **sola con el uso**, y la herramienta muestra cuántos casos respaldan cada número.

### 4.2 Simulación de Monte Carlo (por qué un rango y no un número)

Para cada año de los próximos 10, el motor «juega» el futuro **2.000 veces**. En cada juego, cada persona decide al azar según su probabilidad (si entra a los 18, si se retira, si fallece, si reingresa). Con esos 2.000 futuros se muestra:

- **Banda de confianza:** P10 (pesimista realista), P50 (lo más probable) y P90 (optimista realista) de derechos activos, personas que pagan y recaudo anual.
- **Probabilidad de caer bajo el mínimo:** «En 2031 hay 34 % de probabilidad de tener menos de 110 derechos activos».
- **Año crítico:** el primer año en que esa probabilidad pasa del umbral de riesgo (ej. 50 %).
- **Brecha:** cuántos derechos o cuánto recaudo faltan en el escenario P10 para llegar al mínimo, es decir, cuántos socios nuevos haría falta admitir.

### 4.3 Comparar «¿y si…?» lado a lado

Botón **«Comparar con…»**: fija el escenario actual como base y muestra la diferencia contra el modificado. Ejemplo: «Si las 4 hijas de la familia X entran: +$38,5 M en 10 años y +4 personas pagando desde 2031».

### 4.4 «¿A quién preguntar primero?» (valor de la información)

Preguntarle a cada familia cuesta tiempo. La plataforma ordena a los hijos **sin preguntar** por **cuánto cambiaría la proyección si supiéramos la respuesta**:

```
impacto = p × (1 − p) × recaudo_esperado_10_años_de_esa_persona
```

Arriba quedan los casos más inciertos y que más pesan (p. ej., hijas de 16 a 17 años de familias activas). Esa lista se vuelve el plan de llamadas de gerencia. Cada respuesta registrada mejora la proyección y el aprendizaje del §4.1.

### 4.5 Sensibilidad («¿qué supuesto pesa más?»)

Gráfico tornado: mueve cada supuesto global ±10 puntos y muestra cuánto cambia el recaudo de 2036. Así la junta ve si lo que más importa es la tasa de hijas, el retiro o el incremento.

### 4.6 Mortalidad

Probabilidad anual de fallecer por edad y sexo. Para el prototipo se usa una curva de Gompertz aproximada. Para producción se recomienda cargar la **tabla de mortalidad de rentistas válidos de la Superintendencia Financiera (Resolución 1555 de 2010)**, con un factor de ajuste editable.

## 5. Modelo de datos

Ver `db/schema.sql` (PostgreSQL). Resumen:

| Tabla | Para qué | Campos clave |
|---|---|---|
| `usuarios` | Login y rol | email, nombre, rol, activo, ultimo_acceso |
| `derechos` | Los cupos del club | numero, fecha_otorgamiento, valor_pago_unico, estado (activo, devuelto), titular_id |
| `personas` | Todos: titulares, cónyuges, hijos, nietos | documento, nombres, apellidos, **sexo**, **fecha_nacimiento**, fecha_fallecimiento, contacto, practica_polo |
| `vinculos` | Quién pertenece a qué derecho y de quién depende (la cadena) | derecho_id, persona_id, parentesco, padre_id, desde, hasta |
| `categorias` | Tabla de % de cuota | codigo, nombre, porcentaje, pendiente_confirmar |
| `reglas_edad` | Tramos 18–27, 28–38, 39+ | edad_desde, edad_hasta, porcentaje, vigente_desde |
| `tarifas` | Cuota plena por periodo | vigente_desde, cuota_plena, incremento_pct, acta_junta |
| `afiliaciones` | Historial de estados (para retroactivo y aprendizaje) | persona_id, derecho_id, categoria, estado, desde, hasta, motivo |
| `supuestos_persona` | El estado ✅ ❌ ❓ 🎚️ de cada hijo | persona_id, respuesta, probabilidad, fecha_consulta, fuente, nota |
| `parametros` | Supuestos globales y el mínimo | clave, valor, descripcion |
| `escenarios` | Escenarios guardados | nombre, parametros (JSON), creado_por, fecha |
| `auditoria` | Quién cambió qué | tabla, registro, cambio, usuario, fecha |

### 5.3 Carga inicial

Plantilla `plantillas/plantilla_carga_familias.csv`: una fila por persona con `numero_derecho`, `parentesco`, `documento_padre`, `sexo` y `fecha_nacimiento`. La gerencia completa **fecha de nacimiento, sexo y los hijos menores** a partir del listado actual. Es la tarea crítica para arrancar.

## 6. Roles

| Rol | Ve | Edita |
|---|---|---|
| Administrador | Todo | Usuarios, tarifas, categorías, reglas |
| Analista | Todo | Supuestos, escenarios, estados ✅ ❌ ❓, personas |
| Auxiliar | Personas y familias | Datos de personas, carga de archivos, respuestas de familias |
| Consulta (junta, gerencia, contabilidad) | Tablero, escenarios y reportes | Puede jugar con los deslizadores, pero no guarda cambios |

Datos personales y de menores: acceso restringido, registro de auditoría y cumplimiento de la **Ley 1581 de 2012** (autorización de tratamiento de datos, finalidad, seguridad).

## 7. Pantallas y reportes

1. **Tablero:** derechos activos, personas que pagan, recaudo anual proyectado con banda P10–P90, año crítico, probabilidad bajo el mínimo.
2. **Supuestos y escenarios:** deslizadores, escenarios guardados y «comparar con…».
3. **Familias:** árbol por derecho (titular → cónyuge → hijos → nietos) con estado y probabilidad de cada uno.
4. **¿A quién preguntar?:** ranking de valor de la información con botón para registrar la respuesta.
5. **Alertas:** hijos que cumplen 18 en los próximos 3, 6, 12 y 24 meses (por sexo y por familia), cambios de tramo (28, 39), nietos que llegan a 8 años.
6. **Calculadora de retroactividad.**
7. **Reportes:** pirámide de edades, hijos por cumplir 18 por año y sexo, recaudo por categoría, sensibilidad (tornado), aprendizaje («de 12 hijas, 3 entraron»), derechos en riesgo (titular mayor sin heredero afiliado) y exportación a Excel y PDF.

## 8. Plataforma recomendada

| Opción | A favor | En contra | Veredicto |
|---|---|---|---|
| **SharePoint + listas + Power Apps/Power BI** | Ya tienen Microsoft 365. Login incluido. | La simulación de Monte Carlo y el «¿y si…?» por persona son muy difíciles de hacer en Power Apps o DAX. Queda rígido y poco amigable. | Bien para guardar datos; débil para lo valioso. |
| **Power Pages** | Portal web con login. | Está pensado para **usuarios externos** (clientes, proveedores). Aquí todos son internos. Licencia por sitio y la misma limitación de cálculo. | No recomendado. |
| **Aplicación web a medida (recomendada)** | El motor de probabilidades se programa a gusto, es rápida, bonita y dinámica. Login con las **cuentas Microsoft** del club. Se publica como enlace o pestaña dentro de SharePoint o Teams. | Requiere desarrollo (lo puede arrancar Jules desde el repositorio). | ✅ **Recomendada.** |

**Arquitectura propuesta:** React + TypeScript (Vite), Tailwind y una librería de gráficos. Supabase (PostgreSQL con políticas de seguridad por fila) con login de Microsoft (Azure/Entra ID). Hospedaje en Vercel o Azure Static Web Apps, y un enlace en SharePoint. El motor de simulación corre en el navegador, en un Web Worker, para que sea instantáneo.

## 9. Pendientes por confirmar con el cliente

1. Rangos de edad exactos y si el **60 %** corresponde a un tramo (pregunta 10).
2. ¿Cómo se llega a **vitalicio**? (edad, años de antigüedad).
3. ¿Las **viudas** pagan? ¿Qué porcentaje?
4. Regla de **divorcio** (en validación).
5. ¿El retroactivo lleva IVA?
6. ¿El hijo que hereda el derecho pasa a pagar 100 % de inmediato o sigue en su tramo de edad?
7. Valor del pago único del derecho, si se quiere incluir en reportes.
8. **Completar fechas de nacimiento, sexo, hijos menores y nietos** en la plantilla de carga (crítico).
9. Mínimo de derechos activos o recaudo con el que la junta considera que hay que actuar.
