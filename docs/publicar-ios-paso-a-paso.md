# Publicar Paw en App Store — paso a paso

> **Para quien lo vaya a hacer sin haber tocado este proyecto antes.**
> No hace falta conocer el código. Lo que sí hace falta: acceso a
> `developer.apple.com` y `appstoreconnect.apple.com` con el equipo **ELEVATE CORP SAS**,
> y un **Mac con Xcode** para el paso 4.
>
> Última actualización: 2026-12-02.

---

## Antes de empezar: cómo se reparte el trabajo

Hay **dos documentos** y hacen cosas distintas:

| Documento | Para qué | Quién |
|---|---|---|
| **Este** | Los pasos en el navegador: App ID, ficha, envío a revisión | Vos, desde Windows |
| `handoff-ios-paw.md` (fuera del repo) | Compilar el `.ipa` | El dev con Mac |

El manual general de Gym (`Gym-Infra/docs/manuales/publicar-app-a-tiendas.md`) **no aplica
tal cual**: está escrito para un producto multi-marca con Vite y OTA. Paw es una sola
marca, con Next.js y sin OTA. Si lo abrís, usá solo las fases 8-10 (tiendas), y aun así
con cuidado.

### Lo que ya está hecho

- ✅ **Android**: v1.0 enviada a Google Play el 2026-11-23 (Colombia + Perú)
- ✅ **Ruta AASA** (universal links) desplegada y verificada en producción el 2026-12-02
- ⬜ **iOS**: nada. El proyecto `ios/` ni siquiera existe en el repo.

---

## Datos de la app (copiar tal cual)

| Campo | Valor |
|---|---|
| Bundle ID | `com.elevate.paw` |
| Nombre | `Paw` |
| Apple Team | **ELEVATE CORP SAS** (`VCKJSHHNDM`) |
| Versión | `1.0` · Build `1` |
| Dominio | `https://paw.elevateapp.co` |
| Categoría | Estilo de vida *(o Utilidades)* |
| Precio | Gratis |
| País | Colombia *(agregar Perú si se quiere igualar a Play)* |
| Idioma principal | **Español (México)** ← es el español LatAm de App Store |
| Política de privacidad | `https://paw.elevateapp.co/politicas-de-privacidad` |
| Copyright | `2026 Elevate Corp SAS` |

> El idioma "Español (México)" confunde, pero es el correcto: App Store no tiene `es-419`
> ni español de Colombia.

---

## Paso 1 — Crear el App ID (developer.apple.com)

**Esto es lo que más se pasa por alto y rompe el login sin dar ningún error.**

1. [developer.apple.com](https://developer.apple.com) → **Certificates, IDs & Profiles**
2. **Identifiers** → botón **`+`** → **App IDs** → **App** → Continue
3. Description: `Paw` · Bundle ID: **Explicit** → `com.elevate.paw`
4. En la lista de **Capabilities**, marcar **estas tres**:

| Capability | Para qué | Si falta |
|---|---|---|
| **Associated Domains** | Vincula la app con `paw.elevateapp.co` | El login con Google y Apple deja al usuario en Safari y nunca vuelve |
| **Sign in with Apple** | El botón "Continuar con Apple" | Ese botón falla en la app |
| **Push Notifications** | Notificaciones | Hoy no se usan, pero sin esto hay que **recompilar y resubir** el día que se activen |

5. Continue → Register

> ⚠️ Con firma automática, Xcode **crea el App ID solo** al compilar — pero puede crearlo
> **sin** las capabilities. El binario sale firmado, pasa revisión, y el login simplemente
> no funciona. Es un fallo silencioso. Por eso conviene crearlo acá primero.

> No confundir con el **Services ID `com.elevate.paw.web`**, que ya existe y es el que usa
> Supabase para el login con Apple en web. No se toca.

---

## Paso 2 — Crear la app en App Store Connect

1. [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **`+`** → **Nueva app**
2. Plataforma: **iOS** (solo iOS)
3. Nombre: `Paw` · Idioma principal: **Español (México)**
4. **ID de pack**: `com.elevate.paw` — si no aparece en el desplegable, **volvé al paso 1**
5. SKU: `paw-001` · Acceso: **Acceso ilimitado**

> **Paso 0 si aparece un banner rojo:** aceptar el contrato del Apple Developer Program.
> Lo hace el titular de la cuenta. Sin eso Apple no deja crear apps nuevas.

---

## Paso 3 — Llenar la ficha

Todo esto se hace **desde el navegador, sin el Mac**. Solo el recuadro de *Compilación*
queda vacío hasta que el dev suba el `.ipa`.

### Textos (se pueden ajustar)

**Texto promocional** (≤170 caracteres):
```
Todo el cuidado de tus mascotas en un solo lugar: salud, citas, gastos, paseos y la comunidad que las cuida.
```

**Descripción** (≤4000): reusar la de Google Play para que las dos tiendas digan lo mismo.

**Palabras clave** (≤100, separadas por coma, sin espacios):
```
mascotas,perros,gatos,veterinaria,salud,citas,vacunas,paseos,mascota perdida,cuidado
```

**URL de soporte / marketing:** `https://paw.elevateapp.co`

### Capturas — ojo con los tamaños

App Store **ya no acepta** `1242×2688`. Los tamaños válidos de iPhone hoy:

```
2556 × 1179   ·   1179 × 2556   ·   2622 × 1206   ·   1206 × 2622
```

Se capturan a viewport `393×852` con escala ×3. **No reescalar una imagen chica**: se ve
borrosa y Apple la rechaza.

Mínimo 3. Las **3 primeras** son las que salen en la hoja de instalación.

> **Regla 2.3.3:** las capturas deben mostrar **la app en uso**, no el login, el splash ni
> arte promocional. Es causal de rechazo.

**¿Hacen falta capturas de iPad?** Depende del binario, no de lo que uno quiera. Se
verifica **dentro del `.ipa`**:

```bash
python -c "import plistlib;print(plistlib.load(open('Payload/App.app/Info.plist','rb'))['UIDeviceFamily'])"
# [1]     -> solo iPhone, NO hacen falta
# [1, 2]  -> Apple EXIGE capturas de iPad (2048x2732)
```

En el handoff se le pidió al dev compilar con `TARGETED_DEVICE_FAMILY = 1` (solo iPhone),
justamente para no necesitarlas. **A Gym le costó un ciclo de revisión** no haberlo hecho.

### Menú izquierdo — los cuestionarios

- **Privacidad de la app**: qué datos se recogen (equivale al *Data safety* de Play; copiar
  de ahí para que no se contradigan)
- **Precio y disponibilidad**: Gratis + Colombia
- **Información de la app**: categoría + **clasificación por edad**

> Apple tiene un **cuestionario de edad nuevo** (obligatorio al enviar). Pregunta por
> controles parentales, verificación de edad, web sin restricciones, contenido generado por
> usuarios, redes sociales, mensajería, ubicación compartida y publicidad.
> **Paw tiene contenido de usuarios** (fotos de mascotas, reportes de mascotas perdidas,
> eventos), así que respondé eso con honestidad: mentir acá es rechazo seguro.

---

## Paso 4 — El `.ipa` (lo hace el dev con Mac)

Pasale **`handoff-ios-paw.md`**. Resumen de lo que hace:

```bash
npx cap add ios      # el proyecto iOS no existe: hay que crearlo

# Para tienda, SIEMPRE con PAW_STORE_BUILD=1: si el dominio no es produccion el
# build se cae aca, en vez de generar un .ipa que apunta a QA y se ve perfecto.
PAW_STORE_BUILD=1 npx cap sync ios
npx cap open ios
```

Y en Xcode: Team, versión 1.0 build 1, las tres capabilities, `TARGETED_DEVICE_FAMILY = 1`,
y los permisos del `Info.plist`.

> ⚠️ **No correr `cap sync` ni `cap add ios` desde Windows**: rompe el `Package.swift`.

Cuando suba el build, aparece en *Compilación* y ahí lo seleccionás.

---

## Paso 5 — Información para revisión (lo que más rechaza)

Bajá hasta **"Información para el equipo de revisión de apps"**.

**Paw abre en `/login`.** Si el revisor no puede entrar, el rechazo es automático.

1. ✅ Marcar **"Es necesario iniciar sesión"**
2. Usuario y contraseña de una cuenta real de **producción** → están en la bóveda local
   (`D:\3_ELEVATE\.credentials\paw\`), **nunca en el repo**
3. Datos de contacto: nombre + `admin@elevateapp.co`
4. **Notas**: ver abajo

### Qué poner en Notas

Apple rechaza con *Guideline 2.1 - Information Needed* cuando no entiende la app por su
cuenta. **A Vama Fit le pasó el 2026-11-30 y costó un ciclo completo.** Para no repetirlo,
poné desde el principio:

- Un **video de pantalla grabado en iPhone físico** (no simulador), que **empiece tocando
  el ícono** y muestre: registro, login, el recorrido principal y **la eliminación de
  cuenta**. Se sube en *Archivo adjunto*, justo debajo de Notas.
- Para qué sirve la app y a quién
- Cómo llegar a las funciones principales
- Los servicios externos: **Supabase** (datos y auth), **Firebase** (push), **Google
  Calendar** (citas), **Anthropic / Groq** (el asistente), **MapLibre + CARTO** (mapas)
- Que funciona igual en todas las regiones

> La **eliminación de cuenta** es obligatoria si la app permite registrarse, y el revisor
> la busca. En Paw está documentada en la política de privacidad (§6).

---

## Paso 6 — Enviar

**Agregar para revisión** → **Enviar a revisión**.

En *Publicación de la versión*, elegí:
- **Automáticamente** → sale publicada apenas aprueben
- **Manualmente** → queda esperando que le des el botón (más control)

Revisión de Apple: típicamente **1-3 días**, más estricta que Google.

> 📅 Apple avisa **gran volumen del 18 al 25 de diciembre de 2026**. Enviar antes.

---

## Si rechazan

No cunda el pánico: la mayoría de los rechazos son de información, no de código.

| Rechazo | Qué significa | Qué hacer |
|---|---|---|
| **2.1 Information Needed** | No entendieron la app | Video + notas completas. **No** hace falta recompilar |
| **2.1 Accessing the app** | No pudieron entrar | Verificar que la cuenta de revisión funcione en PROD |
| **2.3.3 Screenshots** | Capturas de login/splash | Cambiar por pantallas de la app en uso |
| **4.8 Sign in with Apple** | Hay login con Google sin el de Apple | Ya está implementado; verificar la capability |
| **5.1.1 Data collection** | Piden datos no necesarios | Revisar el registro |

Se responde en **"Responder al equipo de revisión de apps"**, o se edita la versión y se
reenvía. **No cancelar el envío** salvo que haya que cambiar el binario.

---

## Verificaciones que valen los 2 minutos

Antes de enviar:

```bash
# 1. La web responde (la app ES esta web; si se cae, la app se cae)
curl -sIL https://paw.elevateapp.co -o /dev/null -w "%{url_effective} -> %{http_code}\n"
# esperado: https://paw.elevateapp.co/login -> 200

# 2. Universal links (sin esto el login no vuelve a la app)
curl -sI https://paw.elevateapp.co/.well-known/apple-app-site-association
# esperado: 200 · Content-Type: application/json · SIN cabecera Location

# 3. Que el .ipa apunte a PRODUCCIÓN, no a QA
#    (descomprimir el .ipa primero: unzip Paw.ipa -d /tmp/paw)
grep -a -o "https://paw[a-z.-]*\.elevateapp\.co" /tmp/paw/Payload/App.app/capacitor.config.json | sort -u
# esperado: https://paw.elevateapp.co
# si dice paw-dev, el build está mal: el revisor vería el entorno de pruebas
```

La tercera es el riesgo propio de Paw y no existe en Gym: como la app carga la web en
vivo, un `.env` mal puesto manda al revisor a QA.

---

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Credenciales (cuenta de revisión, keystore) | `D:\3_ELEVATE\.credentials\paw\` — **nunca en el repo** |
| Handoff para el dev con Mac | `handoff-ios-paw.md` (fuera del repo) |
| Lo específico de Paw vs Gym | `docs/publicar-a-tiendas.md` |
| Procedimiento general (Gym, parcialmente aplicable) | `Gym-Infra/docs/manuales/publicar-app-a-tiendas.md` |
