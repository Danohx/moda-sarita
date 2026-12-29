import { useState, type ReactElement } from "react";
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab,
  Alert,
} from "@mui/material";
import { Lock, People, Shield, CreditCard, Store, Inventory2, LocalShipping, History, Tune } from "@mui/icons-material";
import styles from "../../../styles/AdminSettings.module.css";
import { useAuth } from "@shared/context/AuthContext";
import { getCurrentUserId } from "../../utils/permissions";
import { AuditSection } from "../../components/settings/AuditSection";
import { CheckoutSection } from "../../components/settings/CheckoutSection";
import { EmployeesSection } from "../../components/settings/EmployeesSection";
import { InventorySection } from "../../components/settings/InventorySection";
import { OperationSection } from "../../components/settings/OperationSection";
import { PaymentMethodsSection } from "../../components/settings/PaymentMethodsSection";
import { RolesSection } from "../../components/settings/RolesSection";
import { SecuritySection } from "../../components/settings/SecuritySection";
import { StoreSection } from "../../components/settings/StoreSection";
import { getSettingsAccess } from "../../components/settings/settingsAccess";
import { useSettingsData } from "../../components/settings/useSettingsData";

type TabKey = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

type SettingsTabConfig = {
  index: TabKey;
  label: string;
  icon: ReactElement;
  visible: boolean;
};

export default function AdminSettings() {
  const { user } = useAuth();
  const currentUserId = getCurrentUserId(user);
  const access = getSettingsAccess(user);
  const data = useSettingsData(access);
  const { error, loading } = data;

  const [tabValue, setTabValue] = useState<TabKey>(0);

  const tabs: SettingsTabConfig[] = [
    {
      index: 0,
      label: "Empleados",
      icon: <People />,
      visible: access.canViewEmployees,
    },
    {
      index: 1,
      label: "Roles y Permisos",
      icon: <Shield />,
      visible: access.canViewRoles,
    },
    {
      index: 2,
      label: "Métodos de Pago",
      icon: <CreditCard />,
      visible: access.canViewPaymentMethods,
    },
    {
      index: 3,
      label: "Datos de la Tienda",
      icon: <Store />,
      visible: access.canViewStoreSettings,
    },
    {
      index: 4,
      label: "Inventario",
      icon: <Inventory2 />,
      visible: access.canViewInventorySettings,
    },
    {
      index: 8,
      label: "Operación",
      icon: <Tune />,
      visible: access.canViewStoreSettings,
    },
    {
      index: 5,
      label: "Seguridad",
      icon: <Lock />,
      visible: access.canViewSecurity,
    },
    {
      index: 6,
      label: "Bitácora",
      icon: <History />,
      visible: access.canViewAudit,
    },
    {
      index: 7,
      label: "Checkout",
      icon: <LocalShipping />,
      visible: access.canViewCheckoutSettings,
    },
  ];

  const visibleTabs = tabs.filter((tab) => tab.visible);

  // Si la pestaña elegida deja de estar permitida, se muestra la primera visible.
  const activeTab = visibleTabs.some((tab) => tab.index === tabValue)
    ? tabValue
    : (visibleTabs[0]?.index ?? 0);

  if (visibleTabs.length === 0) {
    return (
      <Box className={styles.root}>
        <Typography variant="h4" className={styles.title}>
          Configuración del Sistema
        </Typography>

        <Alert severity="warning" className={styles.alert}>
          No tienes permisos para consultar la configuración del sistema.
        </Alert>
      </Box>
    );
  }

  return (
    <Box className={styles.root}>
      <Typography variant="h4" className={styles.title}>
        Configuración del Sistema
      </Typography>

      {error && (
        <Alert severity="error" className={styles.alert}>
          {error}
        </Alert>
      )}

      {loading && (
        <Alert severity="info" className={styles.alert}>
          Cargando configuración…
        </Alert>
      )}

      {/* Tabs */}
      <Paper className={styles.tabsPaper}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setTabValue(v as TabKey)}
          className={styles.tabs}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          {visibleTabs.map((t) => (
            <Tab
              key={t.index}
              value={t.index}
              id={`settings-tab-${t.index}`}
              aria-controls={`settings-tabpanel-${t.index}`}
              icon={t.icon}
              iconPosition="start"
              label={t.label}
            />
          ))}
        </Tabs>
      </Paper>

      {access.canViewEmployees && (
        <EmployeesSection
          tabValue={activeTab}
          employees={data.employees}
          setEmployees={data.setEmployees}
          roles={data.roles}
          canManageEmployees={access.canManageEmployees}
          currentUserId={currentUserId}
          loading={data.loading}
          setLoading={data.setLoading}
          setError={data.setError}
          load={data.load}
        />
      )}

      {access.canViewRoles && (
        <RolesSection
          tabValue={activeTab}
          roles={data.roles}
          allPermissions={data.allPermissions}
          canManageRoles={access.canManageRoles}
          loading={data.loading}
          setLoading={data.setLoading}
          setError={data.setError}
          load={data.load}
        />
      )}

      {access.canViewPaymentMethods && (
        <PaymentMethodsSection
          tabValue={activeTab}
          paymentMethods={data.paymentMethods}
          setPaymentMethods={data.setPaymentMethods}
          canManagePaymentMethods={access.canManagePaymentMethods}
          setError={data.setError}
        />
      )}

      {access.canViewStoreSettings && (
        <StoreSection
          tabValue={activeTab}
          parametros={data.parametros}
          onParametros={data.actualizarParametros}
          ticketParams={data.ticketParams}
          setTicketParams={data.setTicketParams}
          canManageStoreSettings={access.canManageStoreSettings}
          loading={data.loading}
          setError={data.setError}
        />
      )}

      {access.canViewInventorySettings && (
        <InventorySection
          tabValue={activeTab}
          inventoryParams={data.inventoryParams}
          setInventoryParams={data.setInventoryParams}
          canManageInventorySettings={access.canManageInventorySettings}
          loading={data.loading}
          setError={data.setError}
        />
      )}

      {access.canViewSecurity && (
        <SecuritySection
          tabValue={activeTab}
          securitySessions={data.securitySessions}
          setSecuritySessions={data.setSecuritySessions}
          securityStatus={data.securityStatus}
          setSecurityStatus={data.setSecurityStatus}
          canViewSecurity={access.canViewSecurity}
          canManageSecurity={access.canManageSecurity}
          loading={data.loading}
          setError={data.setError}
        />
      )}

      {access.canViewAudit && (
        <AuditSection tabValue={activeTab} />
      )}

      {access.canViewStoreSettings && (
        <OperationSection
          tabValue={activeTab}
          parametros={data.parametros}
          puedeEditar={access.canManageStoreSettings}
          onGuardado={data.actualizarParametros}
        />
      )}

      {access.canViewCheckoutSettings && (
        <CheckoutSection
          tabValue={activeTab}
          checkoutParams={data.checkoutParams}
          setCheckoutParams={data.setCheckoutParams}
          canManageCheckoutSettings={access.canManageCheckoutSettings}
          loading={data.loading}
          setError={data.setError}
        />
      )}
    </Box>
  );
}
