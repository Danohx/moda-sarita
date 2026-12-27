import { apiFetch } from "./client";
import type { ZonaEntrega } from "../utils/zonasEntrega";

type Respuesta<T> = { ok: boolean; data: T };
export type ZonaEntregaPayload = Omit<ZonaEntrega, "id">;

const ADMIN = "/configuracion/admin/zonas-entrega";

export const zonasEntregaApi = {
  listarTienda: () =>
    apiFetch<Respuesta<ZonaEntrega[]>>("/configuracion/tienda/zonas-entrega", {
      method: "GET",
      withAuth: false,
    }),
  listar: () => apiFetch<Respuesta<ZonaEntrega[]>>(ADMIN, { method: "GET" }),
  crear: (payload: ZonaEntregaPayload) =>
    apiFetch<Respuesta<ZonaEntrega>>(ADMIN, { method: "POST", body: payload }),
  actualizar: (id: string, payload: ZonaEntregaPayload) =>
    apiFetch<Respuesta<ZonaEntrega>>(`${ADMIN}/${id}`, { method: "PUT", body: payload }),
  eliminar: (id: string) =>
    apiFetch<{ ok: boolean }>(`${ADMIN}/${id}`, { method: "DELETE" }),
};
