import type { CapacitorConfig } from '@capacitor/cli';
import { config as loadEnv } from 'dotenv';

// capacitor.config corre en Node (CLI de Capacitor), fuera de Next: cargar el .env a mano.
// CAP_ENV_FILE permite elegir el archivo (default .env.capacitor.local, gitignored).
loadEnv({ path: process.env.CAP_ENV_FILE || '.env.capacitor.local' });

// Dominio que carga la WebView nativa. Default PROD; para QA/local se sobreescribe por env.
//   PROD (tienda):  https://paw.elevateapp.co
//   QA (device):    https://paw-dev.elevateapp.co
//   Local:          http://<ip-LAN>:3004
const SERVER_URL = process.env.PAW_NATIVE_SERVER_URL || 'https://paw.elevateapp.co';

// El dominio de PRODUCCION: el unico valido para un build que va a las tiendas.
const PROD_URL = 'https://paw.elevateapp.co';

// Red de seguridad para builds de tienda.
//
// Paw carga la web EN VIVO (server.url), asi que el dominio no se ve en el binario:
// un .ipa/.aab compilado contra QA se ve perfecto y, aun asi, deja al revisor de Apple
// (o al usuario) dentro del entorno de pruebas. El .env.capacitor.local esta gitignored,
// o sea que cada maquina tiene el suyo y nadie puede arreglarlo por PR: por eso la
// verificacion vive aca, en el codigo versionado.
//
// Para un build de tienda, exporta PAW_STORE_BUILD=1 y el build se cae si el dominio
// no es produccion, en vez de salir mal y parecer bien.
if (process.env.PAW_STORE_BUILD === '1' && SERVER_URL !== PROD_URL) {
  throw new Error(
    `[capacitor.config] Build de tienda apuntando a un dominio que NO es produccion.\n` +
      `  esperado: ${PROD_URL}\n` +
      `  recibido: ${SERVER_URL}\n` +
      `  Arreglo: quita PAW_NATIVE_SERVER_URL de .env.capacitor.local (el default ya es\n` +
      `  produccion) o ponle ${PROD_URL}.`,
  );
}

const config: CapacitorConfig = {
  appId: 'com.elevate.paw',
  appName: 'Paw',
  // En modo server.url el sitio se carga en vivo; webDir solo necesita un fallback sin red.
  webDir: 'public',
  server: {
    url: SERVER_URL,
    // cleartext solo para builds locales contra http://; en PROD/QA (https) queda en false.
    cleartext: SERVER_URL.startsWith('http://'),
    // Dominios a los que la WebView puede navegar sin abrir el navegador externo.
    allowNavigation: ['paw.elevateapp.co', 'paw-dev.elevateapp.co'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#0b1220',
      showSpinner: false,
    },
  },
};

export default config;
