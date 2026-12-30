# auth-email-hook

Correos de **autenticación con la marca de Paw**, enviados por Resend.

Reemplaza los correos nativos de Supabase Auth, que llegan en inglés, sin marca y
desde `Supabase Auth <noreply@mail.app.supabase.io>`.

Adaptado del `auth-email-hook` de Gym-Infra. A diferencia de aquel, Paw es de una
sola marca: no hay resolución de tenant ni consulta a `commerce_config`.

## Qué cubre

| Tipo | Asunto |
|---|---|
| `signup` / `confirmation` | Confirma tu correo · Paw |
| `recovery` | Cambia tu contraseña · Paw |
| `magiclink` | Tu enlace de acceso · Paw |
| `invite` | Te invitaron a Paw |
| `email_change` | Confirma tu correo nuevo · Paw |
| `reauthentication` | Verifica tu identidad · Paw |

Cada correo va en HTML con la marca y en texto plano (mejora la entregabilidad).

## Deep link

El botón apunta a `/auth/v1/verify`, que tras validar redirige a `redirect_to`.
La app pasa `/auth/callback` como `redirect_to`, y esa ruta la interceptan el
App Link de Android y el Universal Link de iOS: **el botón abre la app**, no el
navegador.

Verificado en producción: `apple-app-site-association` y `assetlinks.json`
responden 200 y cubren `/auth/callback`.

## Secretos (en CADA proyecto: DEV y PROD)

| Secreto | Qué es |
|---|---|
| `SEND_EMAIL_HOOK_SECRET` | Lo genera Supabase al crear el hook (`v1,whsec_...`). **Pegar completo.** |
| `RESEND_API_KEY` | API key de Resend. Es el primer uso de Resend en Paw: hay que crearla. |
| `AUTH_EMAIL_FROM_DOMAIN` | Opcional. Default `elevateapp.co`. Dominio verificado en Resend. |
| `PAW_APP_ORIGIN` | Opcional. Default `https://paw.elevateapp.co`. Origen del logo. |
| `SUPABASE_URL` | Lo inyecta Supabase. |

```bash
supabase secrets set RESEND_API_KEY='re_...' --project-ref <ref>
supabase secrets set SEND_EMAIL_HOOK_SECRET='v1,whsec_...' --project-ref <ref>
```

## Despliegue

```bash
# El hook NO manda JWT de usuario: se valida por firma standardwebhooks.
supabase functions deploy auth-email-hook --project-ref <ref> --no-verify-jwt
```

PROD de Paw es `xqjecrcpkngguokbywex`.

## Registro del hook (Dashboard, en cada proyecto)

1. Authentication → Hooks → **Send Email Hook** → Enable.
2. Tipo: **HTTPS**. URL: `https://<ref>.supabase.co/functions/v1/auth-email-hook`.
3. Copiar el secreto generado y guardarlo como `SEND_EMAIL_HOOK_SECRET`.

## Prueba

Registra una cuenta nueva con un alias (`tucorreo+paw1@gmail.com`) y verifica:

- Remitente `Paw <noreply@elevateapp.co>`, no Supabase.
- Asunto y cuerpo en español, con el logo y el azul de Paw.
- El botón abre **la app** en un dispositivo con Paw instalada.

Repetir con "¿Olvidaste tu contraseña?" para cubrir `recovery`.

## Si algo falla

El hook **no bloquea** el flujo de auth: si Resend falla devolvemos 500 y GoTrue
reintenta. Si el secreto no está configurado, se acepta la petición con un log de
advertencia en vez de rechazar correos legítimos.

Los logs están en Dashboard → Edge Functions → `auth-email-hook`.
