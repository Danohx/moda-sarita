import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";

type Respuesta = { ok: boolean; msg: string };

const enviar = async (url: string, body: Record<string, unknown> = {}) =>
  (await apiFetch<Respuesta>(url, { method: "POST", body, withAuth: false })).msg;

/** La suscripción empieza cuando la persona confirma desde su correo. */
export const solicitarSuscripcion = (email: string) =>
  enviar(API_ENDPOINTS.suscripcion.solicitar, { email, acepta: true });

export const confirmarSuscripcion = (token: string) => enviar(API_ENDPOINTS.suscripcion.confirmar, { token });

export const darseDeBaja = (token: string) => enviar(API_ENDPOINTS.suscripcion.baja(token));
