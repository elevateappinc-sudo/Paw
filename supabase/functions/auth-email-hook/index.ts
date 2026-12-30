// PAW · auth-email-hook (Send Email Hook de Supabase Auth)
//
// Reemplaza los correos nativos de Supabase Auth, que llegan en inglés, sin
// marca y desde "Supabase Auth <noreply@mail.app.supabase.io>". Esta función
// los envía por Resend con la identidad de Paw y en español.
//
// Se registra en: Dashboard -> Authentication -> Hooks -> Send Email Hook.
// Al registrarlo Supabase genera un secreto `v1,whsec_...` que hay que guardar
// como secreto `SEND_EMAIL_HOOK_SECRET` del proyecto.
//
// Tipos cubiertos: signup/confirmation, recovery, magiclink, invite,
// email_change y reauthentication.
//
// Sin regresión: si Resend falla devolvemos error y GoTrue reintenta; si no hay
// secreto configurado se acepta con log en vez de bloquear correos legítimos.
//
// Adaptado del auth-email-hook de Gym-Infra. A diferencia de aquel, Paw es de
// una sola marca: no hay resolución de tenant ni consulta a commerce_config.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
// Secreto que genera Supabase al crear el Send Email Hook (formato `v1,whsec_...`).
const HOOK_SECRET = Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "";
// Dominio verificado en Resend para el remitente.
const FROM_DOMAIN = Deno.env.get("AUTH_EMAIL_FROM_DOMAIN") ?? "elevateapp.co";
// Origen público de la app, para el logo del correo.
const APP_ORIGIN = Deno.env.get("PAW_APP_ORIGIN") ?? "https://paw.elevateapp.co";

const resend = new Resend(RESEND_API_KEY);

const BRAND = {
  name: "Paw",
  color: "#1B3266",
  logo: `${APP_ORIGIN}/icon-192.png`,
  supportEmail: "hola@elevateapp.co",
} as const;

// ── Payload del hook (GoTrue "Send Email") ──────────────────────────────────
interface HookUser {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}
interface HookEmailData {
  token: string;
  token_hash: string;
  redirect_to: string;
  email_action_type: string;
  site_url?: string;
}
interface HookPayload {
  user: HookUser;
  email_data: HookEmailData;
}

// Link de acción: GoTrue da token_hash + tipo + redirect_to; armamos el verify.
// redirect_to apunta a /auth/callback, que el App Link de Android y el
// Universal Link de iOS interceptan: el botón abre la app, no el navegador.
function buildActionUrl(emailData: HookEmailData): string {
  const params = new URLSearchParams({
    token: emailData.token_hash,
    type: emailData.email_action_type,
    redirect_to: emailData.redirect_to,
  });
  return `${SUPABASE_URL}/auth/v1/verify?${params.toString()}`;
}

// ── Copy por tipo de correo (es-CO, tuteo) ──────────────────────────────────
interface Copy {
  subject: string;
  greeting: string;
  intro: string;
  cta: string;
  disclaimer: string;
}

function copyForAction(actionType: string): Copy {
  switch (actionType) {
    case "signup":
    case "confirmation":
      return {
        subject: "Confirma tu correo · Paw",
        greeting: "Bienvenido a Paw",
        intro:
          "Solo falta un paso: confirma tu correo para empezar a cuidar a tus mascotas desde la app.",
        cta: "Confirmar mi correo",
        disclaimer: "Si no creaste esta cuenta, puedes ignorar este mensaje.",
      };
    case "recovery":
      return {
        subject: "Cambia tu contraseña · Paw",
        greeting: "Cambia tu contraseña",
        intro:
          "Recibimos una solicitud para cambiar la contraseña de tu cuenta. El enlace vence en una hora.",
        cta: "Crear una contraseña nueva",
        disclaimer: "Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.",
      };
    case "magiclink":
      return {
        subject: "Tu enlace de acceso · Paw",
        greeting: "Entra a Paw",
        intro: "Toca el botón para entrar sin contraseña. El enlace vence en una hora.",
        cta: "Entrar a Paw",
        disclaimer: "Si no pediste este enlace, puedes ignorar este mensaje.",
      };
    case "invite":
      return {
        subject: "Te invitaron a Paw",
        greeting: "Te invitaron a Paw",
        intro:
          "Alguien quiere compartir contigo el cuidado de su mascota. Acepta la invitación para empezar.",
        cta: "Aceptar la invitación",
        disclaimer: "Si no esperabas esta invitación, puedes ignorar este mensaje.",
      };
    case "email_change":
      return {
        subject: "Confirma tu correo nuevo · Paw",
        greeting: "Confirma el cambio",
        intro: "Pediste cambiar el correo de tu cuenta. Confírmalo para que quede activo.",
        cta: "Confirmar el cambio",
        disclaimer: "Si no lo pediste, ignora este mensaje y escríbenos.",
      };
    case "reauthentication":
      return {
        subject: "Verifica tu identidad · Paw",
        greeting: "Verifica tu identidad",
        intro: "Para continuar con esta acción necesitamos confirmar que eres tú.",
        cta: "Verificar",
        disclaimer: "Si no fuiste tú, cambia tu contraseña cuanto antes.",
      };
    default:
      return {
        subject: "Paw",
        greeting: "Hola",
        intro: "Toca el botón para continuar.",
        cta: "Continuar",
        disclaimer: "Si no esperabas este mensaje, puedes ignorarlo.",
      };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderEmail(
  actionUrl: string,
  actionType: string,
  fullName: string,
): { subject: string; html: string; text: string } {
  const { subject, greeting, intro, cta, disclaimer } = copyForAction(actionType);
  const nombre = fullName ? ` ${escapeHtml(fullName.split(/\s+/)[0])}` : "";

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f5fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2f5fa;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(27,50,102,0.12);">

          <!-- Cabecera con el logo -->
          <tr>
            <td style="padding:32px 40px 24px;text-align:center;border-bottom:1px solid #e4e8f0;">
              <img src="${BRAND.logo}" alt="Paw" width="56" height="56" style="display:block;margin:0 auto 10px;border-radius:14px;" />
              <p style="margin:0;font-size:20px;font-weight:700;color:${BRAND.color};letter-spacing:-0.01em;">Paw</p>
            </td>
          </tr>

          <!-- Cuerpo -->
          <tr>
            <td style="padding:32px 40px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#0f172a;">${greeting}${nombre}</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.6;">${intro}</p>

              <a href="${actionUrl}" style="display:block;text-align:center;background-color:${BRAND.color};color:#ffffff;font-size:15px;font-weight:600;padding:14px 24px;border-radius:10px;text-decoration:none;">
                ${cta}
              </a>

              <p style="margin:20px 0 0;font-size:13px;color:#94a3b8;text-align:center;line-height:1.5;">${disclaimer}</p>

              <p style="margin:24px 0 0;font-size:12px;color:#94a3b8;line-height:1.5;word-break:break-all;">
                ¿El botón no funciona? Copia este enlace en tu navegador:<br />
                <a href="${actionUrl}" style="color:${BRAND.color};">${actionUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Pie -->
          <tr>
            <td style="padding:20px 40px;text-align:center;border-top:1px solid #e4e8f0;">
              <p style="margin:0 0 4px;font-size:12px;color:#94a3b8;">Paw · el cuidado de tus mascotas en un solo lugar</p>
              <p style="margin:0;font-size:12px;color:#94a3b8;">Powered by <strong>Elevate</strong></p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  // Alternativa en texto plano: mejora la entregabilidad y sirve en clientes
  // que no cargan HTML.
  const nombrePlano = fullName ? ` ${fullName.split(/\s+/)[0]}` : "";
  const text = `${greeting}${nombrePlano}

${intro}

${cta}: ${actionUrl}

${disclaimer}

Paw · el cuidado de tus mascotas en un solo lugar`;

  return { subject, html, text };
}

serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const raw = await req.text();

  // Verificación de firma standardwebhooks. Si hay secreto y la firma no
  // valida, rechazamos. Si NO hay secreto (mal configurado), degradamos a
  // aceptar con log para no bloquear correos de auth en producción.
  let payload: HookPayload;
  try {
    if (HOOK_SECRET) {
      // Supabase entrega el secreto como `v1,whsec_<base64>`; standardwebhooks
      // espera solo la parte base64.
      const wh = new Webhook(HOOK_SECRET.replace("v1,whsec_", ""));
      payload = wh.verify(raw, Object.fromEntries(req.headers)) as HookPayload;
    } else {
      console.warn("auth-email-hook: SEND_EMAIL_HOOK_SECRET sin configurar — firma NO verificada");
      payload = JSON.parse(raw) as HookPayload;
    }
  } catch (err) {
    console.error("auth-email-hook: firma inválida", err);
    return new Response(JSON.stringify({ error: { message: "invalid signature" } }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const { user, email_data } = payload;

    if (!user?.email) {
      console.error("auth-email-hook: payload sin correo de destino");
      return new Response(JSON.stringify({ error: { message: "missing recipient" } }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const meta = user.user_metadata ?? {};
    const fullName = (meta.full_name as string) || (meta.name as string) || "";
    const actionUrl = buildActionUrl(email_data);
    const { subject, html, text } = renderEmail(actionUrl, email_data.email_action_type, fullName);

    const { error: sendError } = await resend.emails.send({
      from: `Paw <noreply@${FROM_DOMAIN}>`,
      to: [user.email],
      replyTo: BRAND.supportEmail,
      subject,
      html,
      text,
    });

    if (sendError) {
      console.error("auth-email-hook: error de Resend", sendError);
      return new Response(JSON.stringify({ error: { message: "send failed" } }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    console.log(`auth-email-hook OK type=${email_data.email_action_type}`);
    // Respuesta 200 vacía => GoTrue NO manda su correo nativo (lo mandamos nosotros).
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("auth-email-hook: error inesperado", err);
    return new Response(JSON.stringify({ error: { message: "internal error" } }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
