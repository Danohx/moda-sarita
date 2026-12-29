import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";

export type AuditLogApi = {
  id: number | string;
  modulo: string;
  accion: string;
  descripcion?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  usuario_email?: string | null;
};

export type AuditLogsParams = {
  q?: string;
  modulo?: string;
  desde?: string;
  hasta?: string;
  tecnicos?: boolean;
  offset?: number;
};

export type ListAuditLogsResponse = {
  ok: boolean;
  data: AuditLogApi[];
  pagination: { total: number; limit: number; offset: number; hasMore: boolean };
};

export const auditLogsApi = {
  list: (params: AuditLogsParams = {}) => {
    const query = new URLSearchParams();
    for (const [clave, valor] of Object.entries(params)) if (valor) query.set(clave, String(valor));
    return apiFetch<ListAuditLogsResponse>(`${API_ENDPOINTS.auditLogs.list}?${query}`);
  },

  modulos: () => apiFetch<{ ok: boolean; data: string[] }>(API_ENDPOINTS.auditLogs.modulos),
};
