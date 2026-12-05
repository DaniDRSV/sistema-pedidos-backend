# Plan de respaldos y recuperación ante desastres (DRP)

Sistema: Odyssey, pedidos y delivery (célula CodeNest).

## Qué se protege

| Componente | Dónde vive | Cómo se recupera |
|---|---|---|
| Base de datos PostgreSQL | Supabase | Respaldo diario con `pg_dump` y restauración en un proyecto nuevo |
| Backend (API) | Render, desde la rama `main` | Redeploy del último commit estable |
| Frontend | Vercel, desde la rama `main` | Redeploy o rollback a un deployment anterior |
| Código fuente | GitHub | Repositorios con `main` protegida e historial completo |
| Secretos (`DATABASE_URL`, `JWT_SECRET`) | Variables de entorno de Render y GitHub Secrets | Se regeneran desde Supabase y se actualizan en Render |

## Objetivos

- **RPO (pérdida máxima de datos): 24 horas.** El respaldo propio corre todos los días a la 1:00 a. m. (hora de El Salvador).
- **RTO (tiempo para volver a operar): 1 hora.** Incluye crear la base nueva, restaurar el respaldo y redesplegar el backend.

## Estrategia de respaldo

1. **Respaldo lógico diario (propio).** El workflow `.github/workflows/backup.yml` ejecuta `pg_dump` contra Supabase y guarda `backup.sql` como artefacto de GitHub Actions durante 7 días. También se puede lanzar a mano desde Actions → Database backup → Run workflow.
2. **Respaldo de la plataforma.** Supabase ofrece respaldos según el plan contratado (Database → Backups). Se revisa ahí la disponibilidad real antes de depender de él.
3. **Código e infraestructura como código.** El despliegue se reconstruye desde `main` en minutos.

La cadena de conexión del respaldo se guarda en el secret `SUPABASE_DB_URL` y usa el **Session pooler** de Supabase, porque los runners de GitHub no siempre tienen IPv6.

## Procedimiento de recuperación

1. **Detectar.** `GET /health/ready` responde `503` o Render muestra errores de conexión en los logs.
2. **Descargar el último respaldo.** GitHub → Actions → Database backup → última ejecución exitosa → artefacto `db-backup-N`.
3. **Crear la base nueva.** Proyecto nuevo en Supabase (o restaurar el existente si solo se dañaron datos).
4. **Restaurar.**
   ```
   psql "postgresql://postgres.<proyecto>:<password>@<host>.pooler.supabase.com:5432/postgres" -f backup.sql
   ```
5. **Reconectar el backend.** Render → Environment → actualizar `DATABASE_URL` → Manual Deploy.
6. **Verificar.**
   - `GET /health/live` y `GET /health/ready` responden `200`.
   - Iniciar sesión con los tres roles y completar un pedido de prueba de punta a punta.
   - Comparar el conteo de `orders`, `order_items` y `products` con el respaldo.
7. **Comunicar** al equipo el incidente, la hora de recuperación y los datos que pudieran haberse perdido desde el último respaldo.

## Escenarios

| Escenario | Acción |
|---|---|
| Borrado accidental de datos | Restaurar el respaldo del día en una base temporal y copiar solo las filas afectadas |
| Supabase caído o proyecto eliminado | Procedimiento completo de recuperación en un proyecto nuevo |
| Deploy con errores en Render o Vercel | Rollback al deployment anterior desde el panel y revertir el commit en `main` |
| Credenciales filtradas | Reset de la contraseña en Supabase y nuevo `JWT_SECRET`; actualizar Render y GitHub Secrets |

## Responsables

| Rol | Persona |
|---|---|
| Ejecuta la recuperación | Andrés Javier Guzmán Lovo (Database Administrator) |
| Verifica la aplicación | Gilber Alexander Pacheco Canales (Backend) |
| Coordina y comunica | Daniel Alexander Díaz Rivas (Scrum Master) |

## Prueba del plan

Antes de cada entrega se lanza el respaldo manualmente, se restaura en una base local con `psql -f backup.sql` y se comprueba que el conteo de tablas y registros coincide.
