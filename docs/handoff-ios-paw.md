# Handoff — compilar y publicar Paw en App Store

> **Esto es un prompt.** Pasáselo a Claude Code tal cual, abierto en el repo `5_Paw`.
> Fecha: 2026-12-02 · Repo en `main` @ `23d9f5c`.

---

## Para Claude: lo primero que tenés que entender

Vas a llevar **Paw** a App Store. La app **no existe en iOS todavía**: no hay carpeta
`ios/` en el repo. Esto no es recompilar, es crear el proyecto desde cero.

**Antes de hacer nada, leé estos dos archivos del repo:**

1. **`docs/publicar-ios-paso-a-paso.md`** ← la guía principal. Tiene el App ID, la ficha,
   los cuestionarios, el envío a revisión y una tabla de qué hacer ante cada rechazo.
2. `docs/publicar-a-tiendas.md` — contexto técnico de por qué Paw es distinto.

Si algo no queda claro, existe un manual general más viejo en
`Gym-Infra/docs/manuales/publicar-app-a-tiendas.md` (otro repo, puede que no lo tengas a
mano). **Está escrito para Gym, no para Paw**: habla de multi-tenant, de variables `VITE_`,
de OTA y de scripts como `set-brand.mjs` que **acá no existen**. Si lo consultás, serví
solo de las secciones de tiendas (fases 8 a 10) y **cambiá todos los valores por los de
Paw**: bundle `com.elevate.paw`, una sola marca, sin tenant y sin OTA.

### La diferencia de fondo con Gym (entendé esto o te vas a confundir)

`capacitor.config.ts` define `server.url`, así que el `.ipa` es **un contenedor** que abre
una WebView contra `https://paw.elevateapp.co`. **El HTML/JS no viaja dentro del binario.**

Consecuencias prácticas:

- **No hay bundle web que revisar.** Todo el checklist de Gym (tenant horneado, feed OTA,
  credenciales de kiosko) **no aplica acá**.
- `npm run build` **no es necesario** para el `.ipa`. Solo `npx cap sync ios`.
- La app muestra lo que ese dominio sirva ese día. Si producción se cae, la app se cae.

---

## Datos de la app

| Dato | Valor |
|---|---|
| Bundle identifier | `com.elevate.paw` |
| Nombre visible | `Paw` |
| Apple Team | `ELEVATE CORP SAS` (`VCKJSHHNDM`) |
| Certificado | `Apple Distribution: ELEVATE CORP SAS (VCKJSHHNDM)` |
| Versión / Build | `1.0` / `1` |
| Dominio PROD | `https://paw.elevateapp.co` |
| Dominio QA | `https://paw-dev.elevateapp.co` |

El Team y el certificado son **los mismos** que usan las otras apps de la casa. Con firma
automática Xcode genera el provisioning solo.

---

## Lo que YA está hecho (no lo rehagas)

- ✅ **Android** — v1.0 en Google Play desde el 2026-11-23 (Colombia + Perú)
- ✅ **Ruta AASA** (universal links) desplegada y verificada en PROD y QA el 2026-12-02:
  ```
  https://paw.elevateapp.co/.well-known/apple-app-site-association  → 200 · application/json
  ```
  Esto era el bloqueante. **Ya podés compilar.**

---

## TAREA 0 — Ponerte al día con el repo (hacelo SIEMPRE, antes que nada)

```bash
cd <ruta>/5_Paw
git checkout main
git pull origin main
git log --oneline -1          # anotá este commit: va en el reporte final
```

**Compilá desde `main`.** Es la rama de trabajo; `production` es solo el espejo de lo
desplegado.

### Pero mirá que `production` esté al día, y entendé por qué

Paw carga la web **en vivo** (`server.url`), así que el `.ipa` no lleva el código adentro:
muestra lo que sirva `https://paw.elevateapp.co`, que es el deploy de la rama
**`production`**. O sea:

| Rama | Qué define |
|---|---|
| `main` | el proyecto nativo que compilás (`ios/`, `Info.plist`, entitlements) |
| **`production`** | **lo que el usuario y el revisor de Apple van a ver** |

```bash
git fetch origin production
git log --oneline origin/production..origin/main
```

- **Sin salida** → `production` está al día ✅
- **Con commits listados** → hay cosas en `main` que **no están en producción**. Fijate si
  alguna toca la app; si toca, avisá antes de compilar. No promuevas vos: eso va por un PR
  `main → production`.

> ⚠️ **Lo crítico:** la ruta `apple-app-site-association` (universal links) tiene que estar
> **desplegada en producción** antes de que compiles. Si no, el login con Google y Apple
> deja al usuario en Safari y la sesión nunca vuelve — y el `.ipa` se ve perfecto igual.
>
> Ya está desplegada (2026-12-02), pero **verificalo igual**, son 2 segundos:
> ```bash
> curl -sI https://paw.elevateapp.co/.well-known/apple-app-site-association
> # esperado: 200 · Content-Type: application/json · SIN cabecera Location
> ```
> Si eso no da 200, **pará y avisá**. No compiles.

---

## TAREA 1 — Crear el proyecto iOS

```bash
npm install
npx cap add ios

# PAW_STORE_BUILD=1 es la red de seguridad: si el dominio no es produccion, el
# build se CAE aca mismo en vez de salir mal y parecer bien. Usalo SIEMPRE que
# el .ipa vaya a App Store.
PAW_STORE_BUILD=1 npx cap sync ios

npx cap open ios
```

> **Por que esa variable.** Paw carga la web en vivo (`server.url`), asi que el dominio
> no se ve en el binario: un `.ipa` compilado contra QA se ve perfecto y aun asi deja al
> revisor de Apple dentro del entorno de pruebas. Y como `.env.capacitor.local` esta
> gitignored, cada maquina tiene el suyo: nadie puede arreglarlo por PR. La verificacion
> vive en `capacitor.config.ts`, que si esta versionado.
>
> Si el build se cae con ese error, **no lo saltes**: quita `PAW_NATIVE_SERVER_URL` de tu
> `.env.capacitor.local` (el default ya es produccion) o ponle el dominio de PROD.

> ⚠️ **Solo en Mac.** Desde Windows `cap sync` rompe el `Package.swift`.
> Capacitor 8 usa **Swift Package Manager**, no CocoaPods: no corras `pod install`.

### En Xcode, configurá a mano

1. **Signing & Capabilities** → Team `ELEVATE CORP SAS`, *Automatically manage signing*
2. **General** → Version `1.0`, Build `1`, Display Name `Paw`
3. **`TARGETED_DEVICE_FAMILY = 1`** (solo iPhone)

   > Esto es a propósito. Con `1,2` (iPhone+iPad) Apple **exige capturas de iPad** —
   > a Gym le costó un ciclo de revisión. Paw es una WebView de layout móvil; en iPad se
   > vería estirada.

4. **Capabilities** → agregá las **tres**:
   - **Associated Domains**: `applinks:paw.elevateapp.co` y `applinks:paw-dev.elevateapp.co`
   - **Sign in with Apple**
   - **Push Notifications**

   > Sin *Associated Domains* el login con Google **y con Apple** deja al usuario en Safari
   > y la sesión nunca vuelve. Sin *Sign in with Apple* ese botón falla.
   > *Push* no se usa hoy, pero sin ella hay que recompilar el día que se active.

### Permisos del `Info.plist` — ya auditados, no agregues más

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Paw usa tu ubicación para mostrarte veterinarias, negocios y mascotas perdidas cerca de ti.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Paw accede a tus fotos para que puedas subir imágenes de tus mascotas.</string>
```

| Permiso | ¿Va? | Por qué |
|---|---|---|
| Ubicación | **Sí** | `getCurrentPosition` en 10 componentes |
| Fotos | **Sí** | `<input type="file" accept="image/*">` |
| **Cámara** | **NO** | Sin `getUserMedia`, sin plugin, inputs sin `capture` |

> ⚠️ **No agregues `NSCameraUsageDescription`.** Un permiso declarado y no usado es motivo
> de rechazo. Dato que lo confirma: Android declara **solo `INTERNET`** y pasó revisión
> de Play.

---

## TAREA 2 — Las capturas de pantalla (hacelo vos con el navegador)

Apple pide mínimo 3. **Hay una forma fácil que ya está probada**, y es la parte donde más
gente pierde tiempo.

### Por qué no sirve capturar "a ojo"

App Store exige el tamaño **nativo exacto**. Si tomás una captura chica y la agrandás, se
ve borrosa y **Apple la rechaza**. Y hay un detalle que confunde: si abrís el navegador a
1179px de ancho, la web renderiza su layout de **escritorio** y no parece un teléfono.

La solución es emular un iPhone: viewport de **393×852** con **`deviceScaleFactor: 3`**.
393×3 = 1179, 852×3 = 2556. Sale al tamaño exacto y nítido.

### Tamaños válidos (actualizado)

App Store **ya no acepta `1242×2688`** (el viejo iPhone 6.5"). Hoy:

```
2556 × 1179   ·   1179 × 2556   ·   2622 × 1206   ·   1206 × 2622
```

Usá **1179×2556**. Como el target es solo-iPhone (TAREA 1), **no hacen falta de iPad**.

### El atajo: usá el modo demo

Paw tiene un **modo demo con datos sembrados** (mascotas Luna, Milo y Coco; citas,
veterinarias, gastos) que **no requiere login**. Es ideal: pantallas llenas y sin datos
reales de nadie.

```
https://paw-dev.elevateapp.co/demo
```

**Probado con navegador real el 2026-12-02**, esto es lo que devuelve cada ruta:

| Ruta | Qué trae | Nota |
|---|---|---|
| `/home` | Luna, Clínica Huellas | ✅ buena para la 1ª |
| `/salud` | Luna, Dra. Pérez, Clínica Huellas | ✅ **la más rica en contenido** |
| `/mascotas` | Luna | ⚠️ **redirige a `/mascotas/pet-luna`** (es el detalle, no el listado) |
| `/citas` | Luna, Clínica Huellas | contenido escaso |
| `/explorar` | mapa | sin texto; revisá que el mapa haya pintado |

En **producción el modo demo está apagado** (redirige a `/home`), por eso se usa QA.

> ⚠️ **Dos trampas que ya me costaron intentos:**
> 1. **No uses `waitUntil: 'networkidle'`.** En `/explorar` el mapa mantiene conexiones
>    abiertas y nunca se cumple → `TimeoutError`. Usá `domcontentloaded` + una espera fija.
> 2. `/mascotas` **redirige** al detalle de una mascota. Si querés el listado, llegá por la
>    pestaña "Mascotas" del tab bar en vez de navegar por URL.

### El script

Guardalo **fuera del repo** (en un temporal) y corré `npm i -D playwright` si hace falta.

```js
import { chromium } from 'playwright';

const BASE = 'https://paw-dev.elevateapp.co';
const OUT  = './capturas';

// 393x852 @3x = 1179x2556, el tamaño exacto que pide App Store.
// NO reescalar: Apple rechaza las imágenes estiradas.
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: 'es-CO',
});

// El modo demo se activa con una cookie: así no hace falta login.
await ctx.addCookies([{ name: 'paw_demo', value: '1', domain: 'paw-dev.elevateapp.co', path: '/' }]);

const p = await ctx.newPage();
const esperar = (ms) => new Promise(r => setTimeout(r, ms));

// Modales (notificaciones, instalar app) tapan la pantalla y salen en momentos
// distintos, así que hay que barrerlos antes de CADA captura.
async function cerrarModales(page) {
  for (const txt of ['Ahora no', 'Omitir', 'Entendido', 'Cerrar']) {
    try {
      const b = page.locator(`button:has-text("${txt}"):visible`).first();
      if (await b.count()) { await b.click({ timeout: 1500 }); await esperar(400); }
    } catch {}
  }
}

const PANTALLAS = [
  ['01-inicio',    '/home'],
  ['02-salud',     '/salud'],      // la más rica en contenido
  ['03-mascotas',  '/mascotas'],   // ojo: redirige a /mascotas/pet-luna
  ['04-citas',     '/citas'],
  ['05-explorar',  '/explorar'],
];

// OJO: usar 'domcontentloaded', NO 'networkidle'. En /explorar el mapa mantiene
// conexiones abiertas y networkidle nunca se cumple -> TimeoutError. Probado.
await p.goto(`${BASE}/demo`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await esperar(2500);

for (const [nombre, ruta] of PANTALLAS) {
  await p.goto(`${BASE}${ruta}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await esperar(5000);           // que carguen imágenes y mapas
  await cerrarModales(p);
  await p.screenshot({ path: `${OUT}/${nombre}.png` });
  console.log('  ', nombre, '->', p.url());
}

await browser.close();
```

### Verificá el tamaño antes de subirlas

```bash
python -c "
from PIL import Image; import glob
for f in sorted(glob.glob('capturas/*.png')):
    print(f, Image.open(f).size)   # TODAS deben decir (1179, 2556)
"
```

Si alguna sale distinta, **no la subas**: App Store la rechaza.

### Qué capturar y qué NO

> **Guideline 2.3.3:** las capturas deben mostrar **la app en uso**. Apple rechaza las que
> son solo el login, el splash o arte promocional.

Las **3 primeras** son las que salen en la hoja de instalación, así que poné adelante las
que mejor muestren el producto. Sugerencia: inicio, mascotas, citas.

**Revisá cada PNG antes de subirlo.** Si una pantalla salió vacía o a medio cargar,
descartala o subí el tiempo de espera. Una pantalla vacía se lee como "app incompleta",
que es justo la causal `2.1 App Completeness`.

---

## TAREA 3 — Compilar y subir

```bash
cd ios/App

xcodebuild -scheme App -configuration Release \
  -archivePath ./build/Paw.xcarchive \
  -destination 'generic/platform=iOS' archive

xcodebuild -exportArchive \
  -archivePath ./build/Paw.xcarchive \
  -exportOptionsPlist ExportOptions.plist \
  -exportPath ./build
```

`ExportOptions.plist`:
```xml
<key>method</key><string>app-store-connect</string>
<key>teamID</key><string>VCKJSHHNDM</string>
<key>signingStyle</key><string>automatic</string>
<key>uploadSymbols</key><true/>
```

Validá antes de subir:
```bash
xcrun altool --validate-app -f build/Paw.ipa -t ios \
  --apiKey <KEY_ID> --apiIssuer <ISSUER_ID>
```

> Esperá **un solo warning**: el `90725` (SDK de iOS 27 obligatorio desde abril de 2027).
> Es informativo. **Cualquier otro warning o error: pará y avisá.**

---

## TAREA 4 — Verificar el `.ipa` (corré esto y pegá el resultado)

```bash
unzip -q Paw.ipa -d /tmp/paw
A=/tmp/paw/Payload/App.app

plutil -extract CFBundleIdentifier raw "$A/Info.plist"          # com.elevate.paw
plutil -extract CFBundleShortVersionString raw "$A/Info.plist"  # 1.0
plutil -extract CFBundleVersion raw "$A/Info.plist"             # 1
plutil -extract UIDeviceFamily raw "$A/Info.plist"              # [1]  <- solo iPhone

codesign -dv --entitlements :- "$A" 2>&1 | grep -E "Authority|applinks|aps-environment|apple-sign-in"
#   Authority=Apple Distribution: ELEVATE CORP SAS (VCKJSHHNDM)
#   applinks:paw.elevateapp.co  Y  applinks:paw-dev.elevateapp.co
#   aps-environment = production

# ⚠️ EL MÁS IMPORTANTE: que apunte a PRODUCCIÓN
grep -a -o "https://paw[a-z.-]*\.elevateapp\.co" "$A/capacitor.config.json" | sort -u
# esperado: https://paw.elevateapp.co
# si dice paw-dev, el build está MAL
```

> **El último es el riesgo propio de Paw y no existe en Gym.** Como la app carga la web en
> vivo, si compilás con el `.env` apuntando a QA, el revisor de Apple aterriza en el
> entorno de pruebas. Confirmá que `.env.capacitor.local` **no** tenga
> `PAW_NATIVE_SERVER_URL`, o que tenga el dominio de producción.

Y que la web esté arriba:
```bash
curl -sIL https://paw.elevateapp.co -o /dev/null -w "%{url_effective} -> %{http_code}\n"
# esperado: https://paw.elevateapp.co/login -> 200
```

---

## TAREA 5 — App Store Connect

**Seguí `docs/publicar-ios-paso-a-paso.md`**, que tiene el detalle. Resumen:

1. **App ID** en developer.apple.com con las 3 capabilities (paso 1 de la guía)
2. **Crear la app** en App Store Connect: `com.elevate.paw`, idioma **Español (México)**
3. **Ficha**: textos, las capturas de la TAREA 2, política de privacidad
   (`https://paw.elevateapp.co/politicas-de-privacidad`)
4. **Información para revisión** ← lo que más rechaza:
   - ✅ "Es necesario iniciar sesión" con credenciales de **producción**
   - **Un video** grabado en iPhone físico, que empiece tocando el ícono y muestre
     registro, login, recorrido y **eliminación de cuenta**
   - Notas explicando qué hace la app y los servicios externos: **Supabase** (datos/auth),
     **Firebase** (push), **Google Calendar** (citas), **Anthropic/Groq** (asistente),
     **MapLibre/CARTO** (mapas)

> **Mandá el video desde el primer envío.** A Vama Fit la rechazaron el 2026-11-30 con
> *Guideline 2.1 - Information Needed* justamente por no incluirlo, y costó un ciclo
> completo. La guía tiene el detalle de qué grabar.

---

## Lo que NO tenés que hacer

- ❌ **No envíes a revisión** sin avisar — falta llenar fichas y cuestionarios
- ❌ No corras `cap sync` desde Windows
- ❌ No toques `DeepLinkHandler.tsx` ni los hooks de push
- ❌ No subas versiones de Android
- ❌ No commitees `.env*`, `GoogleService-Info.plist` ni keystores
- ❌ No pongas atribución de IA en commits ni PRs (regla del repo)

---

## Reglas del repo (importantes)

- **Firma obligatoria**: la cuenta de GitHub es compartida. Todo commit y PR lleva
  `[NOMBRE]` en MAYÚSCULAS en el título y `Subido por: NOMBRE` en el cuerpo.
  Detalle en `.claude/commit-pr-rules.md`.
- **Nunca push directo** a `main` ni `production`: todo por PR.
- **Español de Colombia** (tuteo) en copy, docs y commits.

---

## Reporte al terminar

```
Rama / commit:
Xcode usado:
SHA-256 del .ipa:
Dominio dentro del .ipa:
Subido a App Store Connect: sí/no + hora
Validación de Apple (errores/warnings):

- [ ] `git pull origin main` hecho antes de empezar
- [ ] verificado que `production` no quedo atras de `main`
- [ ] la URL del apple-app-site-association da 200 en produccion
- [ ] proyecto iOS creado con `cap add ios` en Mac
- [ ] `cap sync` corrido con `PAW_STORE_BUILD=1` (sin que se cayera)
- [ ] bundle com.elevate.paw, versión 1.0, build 1
- [ ] TARGETED_DEVICE_FAMILY = 1 (solo iPhone)
- [ ] las 3 capabilities (Associated Domains, Sign in with Apple, Push)
- [ ] permisos: solo ubicación y fotos (NO cámara)
- [ ] capturas 1179x2556 verificadas con PIL
- [ ] el .ipa apunta a https://paw.elevateapp.co (no paw-dev)
- [ ] validación de Apple sin errores (solo el warning 90725)
- [ ] NO enviado a revisión
- [ ] el `ios/` nuevo commiteado en un PR aparte
```

Si algo no cuadra con lo que dice este documento, **pará y preguntá** antes de seguir.
