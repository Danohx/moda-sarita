import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import { sessionHint } from "./storage";
import type { AuthUser, LoginPayload, LoginResponse } from "./types";

// La API deja la sesión en cookies; con 2FA pendiente todavía no hay sesión.
async function openSession(endpoint: string, body: unknown) {
  const response = await apiFetch<LoginResponse>(endpoint, {
    method: "POST",
    body,
    withAuth: false,
  });

  if (!response.requires2FA) sessionHint.set();

  return response;
}

export type RegisterPayload = {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  correo: string;
  contrasena: string;
  aceptaTerminos: boolean;
};

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiFetch<{ mensaje: string; userId: string }>(API_ENDPOINTS.auth.register, {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  verifyEmail: (payload: { token: string; contrasena: string }) =>
    openSession(API_ENDPOINTS.auth.verifyEmail, payload),

  login: (payload: LoginPayload) =>
    openSession(API_ENDPOINTS.auth.login, payload),

  verify2FA: (payload: { tempToken: string; otpCode: string }) =>
    openSession(API_ENDPOINTS.auth.verify2FA, payload),

  magicLink: (payload: { correo: string }) =>
    apiFetch<{ mensaje: string }>(API_ENDPOINTS.auth.magicLink, {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  verifyMagicLink: (payload: { token: string }) =>
    openSession(API_ENDPOINTS.auth.verifyMagicLink, payload),

  forgotPassword: (payload: { correo: string }) =>
    apiFetch<{ mensaje: string }>(API_ENDPOINTS.auth.forgotPassword, {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  resetPassword: (payload: { token: string; nuevaContrasena: string }) =>
    apiFetch<{ mensaje: string }>(API_ENDPOINTS.auth.resetPassword, {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  me: () =>
    apiFetch<AuthUser>(API_ENDPOINTS.auth.me, {
      method: "GET",
      withAuth: true,
    }),

  verifySession: async () => {
    try {
      const user = await authApi.me();
      return { ok: true, user };
    } catch {
      return { ok: false, user: null };
    }
  },

  logout: async () => {
    try {
      await apiFetch<void>(API_ENDPOINTS.auth.logout, {
        method: "POST",
        body: {},
        withAuth: false,
      });
    } finally {
      sessionHint.clear();
    }
  },

  revokeAll: () =>
    apiFetch<{ mensaje: string }>(API_ENDPOINTS.auth.revokeAll, {
      method: "POST",
      withAuth: true,
    }),
};