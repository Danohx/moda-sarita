import { useCallback, useEffect, useState } from "react";
import {
  configuracionService,
  type ConfigParametro,
  type MetodoPagoConfig,
} from "@admin/services/configuracion.service";
import {
  securityService,
  type SecurityEmployee,
  type SecurityPermission,
  type SecurityRole,
  type SecuritySession,
  type SecurityStatus,
} from "@admin/services/security.service";
import type { SettingsAccess } from "./settingsAccess";

async function runIf<T>(
  allowed: boolean,
  fn: () => Promise<T>,
  fallback: T,
): Promise<T> {
  if (!allowed) return fallback;
  return fn();
}

export function useSettingsData(access: SettingsAccess) {
  const {
    canViewEmployees,
    canViewRoles,
    canViewPaymentMethods,
    canViewStoreSettings,
    canViewInventorySettings,
    canViewCheckoutSettings,
    canViewSecurity,
  } = access;

  const [employees, setEmployees] = useState<SecurityEmployee[]>([]);
  const [roles, setRoles] = useState<SecurityRole[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<MetodoPagoConfig[]>([]);
  const [ticketParams, setTicketParams] = useState<ConfigParametro[]>([]);
  const [allPermissions, setAllPermissions] = useState<SecurityPermission[]>([]);
  const [securitySessions, setSecuritySessions] = useState<SecuritySession[]>([]);
  const [parametros, setParametros] = useState<ConfigParametro[]>([]);
  const [checkoutParams, setCheckoutParams] = useState<ConfigParametro[]>([]);
  const [inventoryParams, setInventoryParams] = useState<ConfigParametro[]>([]);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const shouldLoadBaseSettings =
        canViewPaymentMethods || canViewStoreSettings;

      const [
        data,
        inventarioParams,
        rolesData,
        permisosData,
        empleadosData,
        sesionesData,
        securityStatusData,
        parametrosData,
        checkoutParamsData,
      ] = await Promise.all([
        runIf(
          shouldLoadBaseSettings,
          () => configuracionService.getSettingsBase(),
          {
            metodosPago: [],
            ticketParams: [],
          },
        ),

        runIf(
          canViewInventorySettings,
          () => configuracionService.getInventoryParams(),
          [],
        ),

        runIf(canViewRoles, () => securityService.getRolesWithPermisos(), []),

        runIf(canViewRoles, () => securityService.getPermisos(), []),

        runIf(
          canViewEmployees,
          () => securityService.getEmployees({ includeInactive: true }),
          [],
        ),

        runIf(canViewSecurity, () => securityService.getSessions(), []),

        runIf(canViewSecurity, () => securityService.getSecurityStatus(), null),

        runIf(canViewStoreSettings, () => configuracionService.getParametros(), []),

        runIf(
          canViewCheckoutSettings,
          () => configuracionService.getCheckoutParams(),
          [],
        ),
      ]);

      setPaymentMethods(canViewPaymentMethods ? data.metodosPago : []);
      setTicketParams(canViewStoreSettings ? data.ticketParams : []);
      setInventoryParams(canViewInventorySettings ? inventarioParams : []);
      setRoles(canViewRoles ? rolesData : []);
      setAllPermissions(canViewRoles ? permisosData : []);
      setEmployees(canViewEmployees ? empleadosData : []);
      setSecuritySessions(canViewSecurity ? sesionesData : []);
      setSecurityStatus(canViewSecurity ? securityStatusData : null);
      setParametros(parametrosData);
      setCheckoutParams(canViewCheckoutSettings ? checkoutParamsData : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la configuración.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    canViewCheckoutSettings,
    canViewEmployees,
    canViewInventorySettings,
    canViewPaymentMethods,
    canViewRoles,
    canViewSecurity,
    canViewStoreSettings,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const actualizarParametros = useCallback(
    (guardados: ConfigParametro[]) =>
      setParametros((prev) => prev.map((p) => guardados.find((g) => g.clave === p.clave) ?? p)),
    [],
  );

  return {
    employees,
    setEmployees,
    roles,
    paymentMethods,
    setPaymentMethods,
    ticketParams,
    setTicketParams,
    allPermissions,
    securitySessions,
    setSecuritySessions,
    parametros,
    actualizarParametros,
    checkoutParams,
    setCheckoutParams,
    inventoryParams,
    setInventoryParams,
    securityStatus,
    setSecurityStatus,
    loading,
    setLoading,
    error,
    setError,
    load,
  };
}
