-- Plataforma de Proyección de Derechos — Polo Club
-- PostgreSQL / Supabase. Versión 0.1

create type rol_usuario as enum ('administrador','analista','auxiliar','consulta');
create type sexo as enum ('M','F');
create type estado_derecho as enum ('activo','devuelto');
create type parentesco as enum ('titular','conyuge','hijo','nieto','padre','viudo');
create type estado_afiliacion as enum ('menor','activo','ausente','inactivo','retirado','fallecido','no_ingreso');
create type respuesta_familia as enum ('confirmado_si','confirmado_no','sin_preguntar','personalizado');

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  nombre text not null,
  rol rol_usuario not null default 'consulta',
  activo boolean not null default true,
  ultimo_acceso timestamptz
);

create table personas (
  id uuid primary key default gen_random_uuid(),
  tipo_documento text default 'CC',
  documento text unique,
  nombres text not null,
  apellidos text not null,
  sexo sexo not null,
  fecha_nacimiento date not null,
  fecha_fallecimiento date,
  correo text,
  telefono text,
  direccion text,
  practica_polo boolean default false,
  creado_en timestamptz default now()
);

create table derechos (
  id uuid primary key default gen_random_uuid(),
  numero int unique not null,
  fecha_otorgamiento date,
  valor_pago_unico numeric(14,2),
  estado estado_derecho not null default 'activo',
  titular_id uuid references personas(id),
  fecha_devolucion date,
  observaciones text
);

-- Núcleo familiar y cadena: quién pertenece a qué derecho y de quién depende
create table vinculos (
  id uuid primary key default gen_random_uuid(),
  derecho_id uuid not null references derechos(id),
  persona_id uuid not null references personas(id),
  parentesco parentesco not null,
  padre_id uuid references personas(id),      -- de quién es hijo/nieto
  desde date not null default current_date,
  hasta date,
  unique (derecho_id, persona_id, desde)
);

create table categorias (
  codigo text primary key,                     -- ACT, AUS, VIT, HIJ, HAU, PCO, EXT, CON, VIU, CYG, MEN
  nombre text not null,
  porcentaje numeric(6,2),                     -- null = depende de reglas_edad (HIJ)
  usa_reglas_edad boolean default false,
  pendiente_confirmar boolean default false
);

create table reglas_edad (
  id serial primary key,
  edad_desde int not null,
  edad_hasta int,                              -- null = sin límite
  porcentaje numeric(6,2) not null,
  vigente_desde date not null default '2026-01-01',
  vigente_hasta date
);

create table tarifas (
  id serial primary key,
  vigente_desde date not null unique,
  cuota_plena numeric(14,2) not null,          -- cuota 100 % sin IVA
  incremento_pct numeric(6,3),
  acta_junta text
);

-- Historial de estados: base del retroactivo y del aprendizaje de probabilidades
create table afiliaciones (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas(id),
  derecho_id uuid not null references derechos(id),
  categoria text not null references categorias(codigo),
  estado estado_afiliacion not null,
  desde date not null,
  hasta date,
  motivo text
);

-- Supuesto de continuidad por persona (✅ ❌ ❓ 🎚️)
create table supuestos_persona (
  persona_id uuid primary key references personas(id),
  respuesta respuesta_familia not null default 'sin_preguntar',
  probabilidad numeric(5,4),                   -- usada si respuesta = personalizado
  fecha_consulta date,
  fuente text,                                 -- llamada, reunión, correo…
  nota text,
  actualizado_por uuid references usuarios(id),
  actualizado_en timestamptz default now()
);

create table parametros (
  clave text primary key,
  valor numeric not null,
  descripcion text
);

create table escenarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  parametros jsonb not null,
  creado_por uuid references usuarios(id),
  creado_en timestamptz default now()
);

create table auditoria (
  id bigserial primary key,
  tabla text not null,
  registro_id text not null,
  cambio jsonb not null,
  usuario_id uuid references usuarios(id),
  fecha timestamptz default now()
);

-- ===== Datos iniciales =====
insert into categorias values
 ('ACT','Socio activo',100,false,false),
 ('AUS','Socio ausente',50,false,false),
 ('VIT','Vitalicio',0,false,false),
 ('HIJ','Hijo/hija activo',null,true,false),
 ('HAU','Hijo/hija ausente',12.5,false,false),
 ('PCO','Padre concurrente',30,false,false),
 ('EXT','Socio extranjero',170,false,false),
 ('CON','Socio concurrente',60,false,true),
 ('VIU','Viuda/viudo de socio',0,false,true),
 ('CYG','Cónyuge',0,false,false),
 ('MEN','Menor de 18',0,false,false);

insert into reglas_edad (edad_desde, edad_hasta, porcentaje) values
 (18,27,50),(28,38,75),(39,null,100);           -- PENDIENTE confirmar (pregunta 10)

insert into tarifas (vigente_desde, cuota_plena, incremento_pct, acta_junta) values
 ('2026-01-01',1751750,null,null),
 ('2026-05-01',1876200,7.1,'Incremento 2026 con retroactivo ene–abr');

insert into parametros values
 ('horizonte_anios',10,'Años a proyectar'),
 ('p_hijo',0.70,'Probabilidad inicial de que un hijo entre a los 18'),
 ('p_hija',0.15,'Probabilidad inicial de que una hija entre a los 18'),
 ('peso_prior',4,'Casos imaginarios que respaldan la probabilidad inicial (Beta-Binomial)'),
 ('edad_min_nietos',8,'Edad desde la que un nieto entra a la proyección'),
 ('retiro_anual',0.02,'Probabilidad anual de retiro de un socio que paga'),
 ('reingreso_anual',0.05,'Probabilidad anual de reingreso de un retirado'),
 ('incremento_anual',0.071,'Incremento anual de la cuota (junta)'),
 ('factor_mortalidad',1.0,'Ajuste sobre la tabla de mortalidad'),
 ('minimo_derechos',110,'Mínimo de derechos activos'),
 ('umbral_riesgo',0.5,'Probabilidad a partir de la cual se marca año crítico'),
 ('simulaciones',2000,'Número de simulaciones Monte Carlo');

-- Seguridad por fila (Supabase): habilitar RLS y crear políticas por rol.
alter table personas enable row level security;
alter table vinculos enable row level security;
alter table supuestos_persona enable row level security;
