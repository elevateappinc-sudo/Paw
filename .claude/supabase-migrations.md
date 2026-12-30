# Migraciones de BD (Paw)

En Paw la BD vive **en el repo**: `supabase/migrations/*.sql` (en Gym las migraciones viven
en Gym-Infra; acá no). Las migraciones son **secuenciales y numeradas por fecha**
(`YYYYMMDDNNN_descripcion.sql`) y se aplican **en orden**.

| Entorno | Supabase ref |
|---|---|
| DEV | `qomzldpywoapcusavxqw` |
| PROD | `xqjecrcpkngguokbywex` |

> **Regla de oro:** aplicar **siempre a DEV primero**, probar, y luego a PROD. Nunca a PROD
> algo no probado en DEV.

## Crear una migración

1. Nuevo archivo en `supabase/migrations/` con el siguiente número de fecha
   (ej. `20261106002_mi_cambio.sql`). No reusar números ni editar migraciones ya aplicadas.
2. SQL idempotente donde se pueda (`create ... if not exists`, `drop ... if exists`).
3. Si toca RLS, incluir las políticas en la misma migración.

## Aplicar — método recomendado (workflow de GitHub)

Actions → **Desplegar a Supabase** → *Run workflow*, eligiendo `entorno` (`dev` o `prod`)
y dejando `migraciones` en true. Aplica solo lo pendiente y deja el detalle en el resumen
de la corrida.

Es manual a propósito: un despliegue a PROD se dispara cuando alguien lo decide, no al
mergear.

### ⚠️ `supabase db push` NO funciona en Paw

El historial del CLI y los archivos del repo usan numeraciones distintas, y **no coincide
ni una sola de las 28** (medido el 2026-12-30):

| | Ejemplo |
|---|---|
| Archivos del repo | `20260322001`, `20261110002` (9 dígitos) |
| `supabase_migrations.schema_migrations` | `20261008184454` (timestamp de 14) |

Las versiones remotas son timestamps reales de cuando cada cambio se aplicó **por el
dashboard**, con su SQL guardado en la columna `statements`. Nunca salieron de los archivos
del repo, así que el CLI no tiene cómo emparejarlas.

Para el CLI, entonces, **ninguna** figura como aplicada: un `db push` intentaría correr las
28 sobre una base que ya tiene el esquema, y cuatro no son idempotentes (`base_schema`,
`rls`, `modules`, `delete_triggers`). Falla.

**DEV y PROD además tienen historiales distintos entre sí** (28 filas contra 25, con
timestamps que no se cruzan): cada base se construyó por su lado.

#### Por qué no se "arregla" reescribiendo el historial

Se podría borrar `schema_migrations` y rellenarla con los nombres del repo. No se hizo, y
conviene no hacerlo:

- Esas 28 filas son el **único registro** de qué SQL se aplicó por dashboard y cuándo.
  Borrarlas pierde información que no está en ningún otro lado.
- No haría falta para nada: el esquema real **ya coincide** entre entornos — 54 tablas y
  107 políticas RLS en ambos (verificado el 2026-12-30).
- `supabase db push` seguiría sin ser el camino, porque el repo tampoco refleja esas 28.

En vez de eso se dejó un registro propio, `public.applied_migrations`, que sí usa los
nombres de archivo del repo y es el que consulta el workflow. Las dos tablas conviven:
la vieja como historial de lo aplicado por dashboard, la nueva como control de despliegue.

Hay un respaldo del historial viejo (DEV y PROD) en la bóveda local, en
`.credentials/paw/backups/`.

## Aplicar — a mano (una migración suelta)

```bash
psql "$DB_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -c "\i supabase/migrations/<archivo>.sql" \
  -c "insert into public.applied_migrations (filename) values ('<archivo>.sql')"
```

El `insert` importa: sin él el workflow la daría por pendiente y la reaplicaría.

Las cadenas de conexión están en la bóveda local (`D:\3_ELEVATE\.credentials\paw\db.env`).
El host del pooler es `aws-1-ca-central-1.pooler.supabase.com:5432` (no `aws-0`).

## Aplicar — método alterno (admin API, por si falla el CLI)

`POST /v1/projects/{ref}/database/migrations` con el SQL. Nota operativa (de `docs/setup.md`):
numera por **segundo**, así que al aplicar varias en lote dejar **~1.5 s entre llamadas** para
no colisionar los números. Útil cuando no hay acceso de red directo a la BD.

## Antes de aplicar a PROD (migraciones destructivas)

Si la migración **borra/renombra columnas, borra datos o cambia constraints**:
1. **Backup de PROD** antes (dashboard → Database → Backups, o `pg_dump`).
2. Revisar el diff con cuidado.
3. Aplicar y **verificar** que los datos esperados siguen ahí (no asumir por "éxito" del push).

## SQL Editor (manual, último recurso)

Dashboard → SQL Editor → pegar cada archivo **en orden**. Solo para casos puntuales; el
método de referencia es el CLI para que el historial de migraciones quede consistente.

## Seed

`supabase/seed/` tiene datos de ejemplo (ej. `directory_bogota.sql`, negocios/eventos de
Bogotá). Ejecutar **después** de la migración que crea esas tablas (PostGIS/negocios).

## Estado / notas
- Orden correcto de las antiguas: `modules` antes que `f3_clinical_records` (ver `docs/setup.md`).
- Detalle de cada migración y del estado por entorno: `docs/setup.md`.
