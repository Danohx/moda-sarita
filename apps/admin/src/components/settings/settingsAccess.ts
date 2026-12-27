import type { AuthUser } from "@shared/api/types";
import { canAccess } from "../../utils/permissions";

export const SETTINGS_PERMISSIONS = {
  employeesView: ["seguridad.empleados.view"],
  employeesManage: ["seguridad.empleados.manage"],

  rolesView: ["seguridad.roles.view", "seguridad.permisos.view"],
  rolesManage: ["seguridad.roles.manage", "seguridad.permisos.manage"],

  paymentMethodsView: ["configuracion.metodos_pago.view"],
  paymentMethodsManage: ["configuracion.metodos_pago.manage"],

  settingsView: ["configuracion.ajustes.view"],
  settingsManage: ["configuracion.ajustes.manage"],

  securityView: ["seguridad.sesiones.read"],
  securityManage: ["seguridad.sesiones.revoke"],

  auditView: [
    "seguridad.usuarios.manage",
    "seguridad.roles.manage",
    "configuracion.ajustes.manage",
  ],
} as const;

export function getSettingsAccess(user: AuthUser | null | undefined) {
  return {
    canViewEmployees: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.employeesView,
    }),
    canManageEmployees: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.employeesManage,
    }),
    canViewRoles: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.rolesView,
      mode: "all",
    }),
    canManageRoles: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.rolesManage,
      mode: "all",
    }),
    canViewPaymentMethods: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.paymentMethodsView,
    }),
    canManagePaymentMethods: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.paymentMethodsManage,
    }),
    canViewStoreSettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsView,
    }),
    canManageStoreSettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsManage,
    }),
    canViewInventorySettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsView,
    }),
    canManageInventorySettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsManage,
    }),
    canViewCheckoutSettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsView,
    }),
    canManageCheckoutSettings: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.settingsManage,
    }),
    canViewSecurity: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.securityView,
    }),
    canManageSecurity: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.securityManage,
    }),
    canViewAudit: canAccess(user, {
      permissions: SETTINGS_PERMISSIONS.auditView,
    }),
  };
}

export type SettingsAccess = ReturnType<typeof getSettingsAccess>;
