import { NextResponse } from "next/server";

// Universal Links (iOS): declara que la app com.elevate.paw es dueña de este dominio,
// para que https://<dominio>/auth/callback abra la APP en vez de Safari.
// Se sirve en https://<dominio>/.well-known/apple-app-site-association
//
// Es el equivalente iOS de assetlinks.json (Android, ruta hermana de esta).
// Lo necesitan los DOS proveedores de OAuth: Google y Apple pasan ambos por
// signInWithProvider (src/hooks/useAuth.ts) -> navegador del sistema -> vuelta a la app
// por universal link, que DeepLinkHandler atiende en el evento appUrlOpen.
// Sin este archivo el usuario se queda en Safari y la sesión nunca vuelve a la app.
//
// Tres cosas que lo rompen y no son obvias:
//   1. Apple lee este archivo desde SU CDN al instalar la app, así que tiene que estar
//      desplegado ANTES de compilar y probar el binario.
//   2. No admite redirecciones ni Content-Type distinto de application/json.
//   3. Los `components` deben cubrir las mismas rutas que el intent-filter de Android
//      (`/auth/callback`, ver android/app/src/main/AndroidManifest.xml).
//
// El appID es "<TEAM_ID>.<BUNDLE_ID>". El Team es el mismo de las demás apps de la casa.

const TEAM_ID = "VCKJSHHNDM";
const BUNDLE_ID = "com.elevate.paw";

export const dynamic = "force-static";

export function GET() {
  const body = {
    applinks: {
      details: [
        {
          appIDs: [`${TEAM_ID}.${BUNDLE_ID}`],
          components: [
            {
              "/": "/auth/callback",
              comment: "Retorno del OAuth de Google/Apple: abre la app en vez de Safari.",
            },
            {
              "/": "/auth/callback/*",
              comment: "Cualquier subruta del callback.",
            },
          ],
        },
      ],
    },
  };

  return NextResponse.json(body, {
    headers: { "Content-Type": "application/json" },
  });
}
