// La sesión vive en cookies HttpOnly que JavaScript no puede leer. Aquí solo se
// recuerda que hay una, para no consultar la API por cada visitante anónimo.
const SESSION_KEY = "ms_sesion";

// Versiones anteriores guardaban aquí los tokens y los datos de la cuenta.
const LEGACY_KEYS = ["ms_access_token", "ms_refresh_token", "ms_auth_user"];

function withStorage<T>(action: (storage: Storage) => T, fallback: T): T {
  try {
    return action(window.localStorage);
  } catch {
    return fallback;
  }
}

withStorage((storage) => {
  LEGACY_KEYS.forEach((key) => storage.removeItem(key));
}, undefined);

export const sessionHint = {
  exists: (): boolean =>
    withStorage((storage) => storage.getItem(SESSION_KEY) === "1", false),

  set: (): void =>
    withStorage((storage) => storage.setItem(SESSION_KEY, "1"), undefined),

  clear: (): void =>
    withStorage((storage) => storage.removeItem(SESSION_KEY), undefined),
};
