const DEFAULT_PATH = "/mi-cuenta";
const PENDING_KEY = "ms_volver_a";

// Solo rutas de la tienda: "//otro-sitio.com" llevaría a la clienta a otra página.
export function safeReturnTo(value: string | null): string {
  return value && /^\/(?![/\\])/.test(value) ? value : DEFAULT_PATH;
}

// El correo de confirmación se abre en otra pestaña. Se recuerda a dónde iba la
// clienta; si confirma en otro dispositivo, llega a su cuenta.
export function rememberReturnTo(path: string): void {
  try {
    window.localStorage.setItem(PENDING_KEY, path);
  } catch {
    // Sin almacenamiento disponible se usa la ruta por defecto.
  }
}

export function takeReturnTo(): string {
  try {
    const path = window.localStorage.getItem(PENDING_KEY);
    window.localStorage.removeItem(PENDING_KEY);
    return safeReturnTo(path);
  } catch {
    return DEFAULT_PATH;
  }
}
