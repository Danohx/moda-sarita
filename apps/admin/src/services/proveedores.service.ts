import {
  proveedoresApi,
  type ProveedorPayload,
} from "@shared/api/proveedores.api";

export type { Proveedor, ProveedorPayload } from "@shared/api/proveedores.api";

export const proveedoresService = {
  async getList(includeInactive = false) {
    const response = await proveedoresApi.list({ includeInactive });
    return response.data ?? [];
  },

  /** Crea o actualiza según venga o no el id. */
  async save(id: number | null, payload: ProveedorPayload) {
    const response =
      id === null
        ? await proveedoresApi.create(payload)
        : await proveedoresApi.update(id, payload);
    return response.data;
  },

  async changeStatus(id: number, activo: boolean) {
    const response = await proveedoresApi.changeStatus(id, activo);
    return response.data;
  },
};
