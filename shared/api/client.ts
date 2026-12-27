import { API_CONFIG } from "./config";
import { ApiError, extractErrorMessage, isApiError } from "./errors";
import { sessionHint } from "./storage";
import { API_ENDPOINTS } from "./endpoints";
import type { ApiRequestOptions, QueryParams } from "./types";

let refreshPromise: Promise<boolean> | null = null;

function buildUrl(endpoint: string, query?: QueryParams): string {
  const url = new URL(`${API_CONFIG.baseUrl}${endpoint}`);

  if (!query) return url.toString();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== "") {
          url.searchParams.append(key, String(item));
        }
      });
      return;
    }

    if (typeof value === "object") {
      Object.entries(value).forEach(([nestedKey, nestedValue]) => {
        if (
          nestedValue !== undefined &&
          nestedValue !== null &&
          nestedValue !== ""
        ) {
          url.searchParams.append(`${key}.${nestedKey}`, String(nestedValue));
        }
      });
      return;
    }

    url.searchParams.set(key, String(value));
  });

  return url.toString();
}

async function parseResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  return response.text();
}

async function request<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
  retryOn401 = true,
): Promise<T> {
  const {
    method = "GET",
    body,
    headers = {},
    signal,
    isFormData = false,
    withAuth = true,
    query,
  } = options;

  const finalHeaders = new Headers(headers);

  if (!isFormData) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(buildUrl(endpoint, query), {
    method,
    headers: finalHeaders,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? (body as BodyInit)
          : JSON.stringify(body),
    credentials: API_CONFIG.withCredentials ? "include" : "same-origin",
    signal,
  });

  const parsed = await parseResponse(response);

  if (response.ok) {
    return parsed as T;
  }

  if (
    response.status === 401 &&
    retryOn401 &&
    withAuth &&
    endpoint !== API_ENDPOINTS.auth.refreshToken &&
    endpoint !== API_ENDPOINTS.auth.login
  ) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return request<T>(endpoint, options, false);
    }
  }

  throw new ApiError({
    message: extractErrorMessage(parsed, `Error HTTP ${response.status}`),
    status: response.status,
    payload: (parsed ?? null) as never,
  });
}

async function requestBlob(
  endpoint: string,
  options: ApiRequestOptions = {},
  retryOn401 = true,
): Promise<Blob> {
  const {
    method = "GET",
    body,
    headers = {},
    signal,
    isFormData = false,
    withAuth = true,
    query,
  } = options;

  const finalHeaders = new Headers(headers);

  if (!isFormData && body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(buildUrl(endpoint, query), {
    method,
    headers: finalHeaders,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? (body as BodyInit)
          : JSON.stringify(body),
    credentials: API_CONFIG.withCredentials ? "include" : "same-origin",
    signal,
  });

  if (response.ok) {
    return response.blob();
  }

  const parsed = await parseResponse(response);

  if (
    response.status === 401 &&
    retryOn401 &&
    withAuth &&
    endpoint !== API_ENDPOINTS.auth.refreshToken &&
    endpoint !== API_ENDPOINTS.auth.login
  ) {
    const refreshed = await tryRefreshToken();

    if (refreshed) {
      return requestBlob(endpoint, options, false);
    }
  }

  throw new ApiError({
    message: extractErrorMessage(parsed, `Error HTTP ${response.status}`),
    status: response.status,
    payload: (parsed ?? null) as never,
  });
}

// La API renueva la cookie de acceso; aquí solo se sabe si lo consiguió.
async function tryRefreshToken(): Promise<boolean> {
  if (!sessionHint.exists()) return false;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await request(
          API_ENDPOINTS.auth.refreshToken,
          { method: "POST", body: {}, withAuth: false },
          false,
        );
        return true;
      } catch (error) {
        // Un fallo de red o del servidor no significa que la sesión terminó.
        if (isApiError(error) && [401, 403].includes(error.status)) {
          sessionHint.clear();
        }
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export const apiClient = {
  get: <T>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => request<T>(endpoint, { ...options, method: "GET" }),

  post: <T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => request<T>(endpoint, { ...options, method: "POST", body }),

  put: <T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => request<T>(endpoint, { ...options, method: "PUT", body }),

  patch: <T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => request<T>(endpoint, { ...options, method: "PATCH", body }),

  delete: <T>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) => request<T>(endpoint, { ...options, method: "DELETE" }),
};

export async function apiFetch<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  return request<T>(endpoint, options);
}

export async function apiFetchBlob(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<Blob> {
  return requestBlob(endpoint, options);
}

export { ApiError, isApiError, toApiError } from "./errors";