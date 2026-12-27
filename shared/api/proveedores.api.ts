import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";

export type Proveedor = {
  id: number;
  empresa: string;
  nombre_contacto: string | null;
  telefono: string;
  email: string | null;
  direccion: string | null;
  activo: boolean;
};

export type ProveedorPayload = {
  empresa: string;
  telefono: string;
  nombre_contacto: string | null;
  email: string | null;
  direccion: string | null;
};

type ProveedorResponse = { ok: boolean; data: Proveedor };

export const proveedoresApi = {
  list: (params: { q?: string; includeInactive?: boolean } = {}) =>
    apiFetch<{ ok: boolean; data: Proveedor[] }>(
      API_ENDPOINTS.proveedores.list,
      { method: "GET", query: params },
    ),

  create: (payload: ProveedorPayload) =>
    apiFetch<ProveedorResponse>(API_ENDPOINTS.proveedores.list, {
      method: "POST",
      body: payload,
    }),

  update: (id: number, payload: ProveedorPayload) =>
    apiFetch<ProveedorResponse>(API_ENDPOINTS.proveedores.byId(id), {
      method: "PATCH",
      body: payload,
    }),

  changeStatus: (id: number, activo: boolean) =>
    apiFetch<ProveedorResponse>(API_ENDPOINTS.proveedores.status(id), {
      method: "PATCH",
      body: { activo },
    }),
};
