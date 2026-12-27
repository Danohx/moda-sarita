import { useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { Add, Edit, Lock, LockOpen } from "@mui/icons-material";
import styles from "../../../styles/AdminSettings.module.css";
import {
  securityService,
  type SecurityPermission,
  type SecurityRole,
} from "@admin/services/security.service";
import {
  ROLE_PERMISSION_PRESETS,
  type RolePermissionPreset,
} from "./rolePermissionPresets";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";

type RolesSectionProps = {
  tabValue: number;
  roles: SecurityRole[];
  allPermissions: SecurityPermission[];
  canManageRoles: boolean;
  loading: boolean;
  setLoading: SetState<boolean>;
  setError: SetState<string | null>;
  load: () => Promise<void>;
};

export function RolesSection({
  tabValue,
  roles,
  allPermissions,
  canManageRoles,
  loading,
  setLoading,
  setError,
  load,
}: RolesSectionProps) {
  const [openRoleModal, setOpenRoleModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SecurityRole | null>(null);
  const [roleForm, setRoleForm] = useState({
    name: "",
    permissions: [] as string[],
  });

  const openNewRole = () => {
    if (!canManageRoles) {
      setError("No tienes permiso para crear roles.");
      return;
    }

    setSelectedRole(null);
    setRoleForm({ name: "", permissions: [] });
    setOpenRoleModal(true);
  };

  const openEditRole = (r: SecurityRole) => {
    setSelectedRole(r);
    setRoleForm({ name: r.name ?? "", permissions: r.permissions ?? [] });
    setOpenRoleModal(true);
  };

  const submitRole = async () => {
    if (!canManageRoles) {
      setError("No tienes permiso para guardar roles o permisos.");
      return;
    }

    const name = roleForm.name.trim();

    if (!name) {
      setError("El nombre del rol es requerido.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (selectedRole) {
        await securityService.updateRole(selectedRole.id, {
          name,
          descripcion: selectedRole.descripcion ?? null,
        });

        await securityService.setRolePermissions(
          selectedRole.id,
          roleForm.permissions,
        );
      } else {
        await securityService.createRole({
          name,
          descripcion: null,
          permissions: roleForm.permissions,
        });
      }

      setOpenRoleModal(false);
      setSelectedRole(null);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el rol.",
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleRoleStatus = async (role: SecurityRole) => {
    if (!canManageRoles) {
      setError("No tienes permiso para activar o desactivar roles.");
      return;
    }

    if (role.isSystem) return;

    setLoading(true);
    setError(null);

    try {
      await securityService.updateRoleStatus(role.id, !role.activo);
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del rol.",
      );
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (permId: string) => {
    setRoleForm((prev) => {
      const has = prev.permissions.includes(permId);
      const next = has
        ? prev.permissions.filter((p) => p !== permId)
        : [...prev.permissions, permId];
      return { ...prev, permissions: next };
    });
  };

  const rolePermissionsDisabled =
    (selectedRole?.isSystem ?? false) || !canManageRoles;

  const selectAllPermissions = () => {
    if (rolePermissionsDisabled) return;
    setRoleForm((prev) => ({
      ...prev,
      permissions: allPermissions.map((permission) => permission.id),
    }));
  };

  const clearAllPermissions = () => {
    if (rolePermissionsDisabled) return;
    setRoleForm((prev) => ({ ...prev, permissions: [] }));
  };

  const togglePermissionCategory = (permissions: SecurityPermission[]) => {
    if (rolePermissionsDisabled) return;

    const categoryIds = permissions.map((permission) => permission.id);
    const selected = new Set(roleForm.permissions);
    const allSelected = categoryIds.every((id) => selected.has(id));

    if (allSelected) {
      categoryIds.forEach((id) => selected.delete(id));
    } else {
      categoryIds.forEach((id) => selected.add(id));
    }

    setRoleForm((prev) => ({
      ...prev,
      permissions: Array.from(selected),
    }));
  };

  const applyPermissionPreset = (preset: RolePermissionPreset) => {
    if (rolePermissionsDisabled) return;

    const available = new Set(
      allPermissions.map((permission) => permission.id),
    );
    const nextPermissions = preset.permissions.filter((permission) =>
      available.has(permission),
    );

    setRoleForm((prev) => ({
      ...prev,
      permissions: Array.from(new Set(nextPermissions)),
    }));
  };

  const permissionsByCategory = useMemo(() => {
    return allPermissions.reduce<Record<string, SecurityPermission[]>>(
      (acc, permission) => {
        const category = permission.category || "General";

        if (!acc[category]) {
          acc[category] = [];
        }

        acc[category].push(permission);
        return acc;
      },
      {},
    );
  }, [allPermissions]);

  return (
    <>
      <TabPanel value={tabValue} index={1}>
        <Box className={styles.sectionHeader}>
          <Typography variant="h6" className={styles.sectionTitle}>
            Roles y Permisos
          </Typography>

          {canManageRoles && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={openNewRole}
              className={styles.primaryBtn}
            >
              Nuevo Rol
            </Button>
          )}
        </Box>

        {roles.length === 0 ? (
          <Alert severity="info" className={styles.alert}>
            Sin roles aún. Esta parte queda pendiente para conectar al módulo
            de seguridad.
          </Alert>
        ) : (
          <Paper className={styles.paper}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow className={styles.tableHeadRow}>
                    <TableCell className={styles.th}>
                      Nombre del Rol
                    </TableCell>
                    <TableCell className={styles.th}>Permisos</TableCell>
                    <TableCell className={styles.th}>Usuarios</TableCell>
                    <TableCell className={styles.th} align="center">
                      Estado
                    </TableCell>
                    <TableCell className={styles.th} align="center">
                      Acciones
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {roles.map((role) => (
                    <TableRow
                      key={role.id}
                      hover
                      className={styles.tableRowHover}
                    >
                      <TableCell>
                        <Box className={styles.rowFlex}>
                          <Typography fontWeight="bold">
                            {role.name}
                          </Typography>

                          {role.isSystem && (
                            <Chip
                              label="Sistema"
                              size="small"
                              className={styles.chipSystem}
                            />
                          )}
                        </Box>

                        {role.descripcion && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {role.descripcion}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {role.permissions?.[0] === "all"
                            ? "Todos los permisos"
                            : `${role.permissions?.length ?? 0} permisos`}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography fontWeight="bold" component="span">
                          {role.userCount ?? 0}
                        </Typography>{" "}
                        usuarios
                      </TableCell>

                      <TableCell align="center">
                        {role.isSystem ? (
                          <Chip
                            label="Protegido"
                            size="small"
                            className={styles.chipSystem}
                          />
                        ) : (
                          <Chip
                            label={role.activo ? "Activo" : "Inactivo"}
                            size="small"
                            className={
                              role.activo ? styles.chipOk : styles.chipBad
                            }
                          />
                        )}
                      </TableCell>

                      <TableCell align="center">
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "center",
                            gap: 1,
                            flexWrap: "wrap",
                          }}
                        >
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Edit />}
                            onClick={() => openEditRole(role)}
                            className={styles.outlinedPinkBtn}
                          >
                            {canManageRoles && !role.isSystem
                              ? "Editar"
                              : "Ver"}
                          </Button>

                          {canManageRoles && !role.isSystem && (
                            <IconButton
                              size="small"
                              className={
                                role.activo
                                  ? styles.iconRed
                                  : styles.iconGreen
                              }
                              onClick={() => toggleRoleStatus(role)}
                              disabled={loading}
                              title={
                                role.activo ? "Desactivar rol" : "Activar rol"
                              }
                            >
                              {role.activo ? <Lock /> : <LockOpen />}
                            </IconButton>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}
      </TabPanel>

      <Dialog
        open={openRoleModal}
        onClose={() => {
          setOpenRoleModal(false);
          setSelectedRole(null);
        }}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          className: styles.roleDialogPaper,
        }}
      >
        <DialogTitle className={styles.dialogTitle}>
          {selectedRole ? `Editar Rol: ${selectedRole.name}` : "Nuevo Rol"}
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <TextField
            fullWidth
            label="Nombre del Rol"
            value={roleForm.name}
            onChange={(e) =>
              setRoleForm((p) => ({ ...p, name: e.target.value }))
            }
            placeholder="Ej: Cajero, Vendedor"
            disabled={(selectedRole?.isSystem ?? false) || !canManageRoles}
            sx={{ mb: 3 }}
          />

          <Box className={styles.permissionsHeader}>
            <Typography variant="subtitle2" className={styles.permissionsTitle}>
              Permisos
            </Typography>

            <Box className={styles.permissionsHeaderActions}>
              <Typography variant="caption" className={styles.permissionsCounter}>
                {roleForm.permissions.length} de {allPermissions.length}{" "}
                seleccionados
              </Typography>
              <Button
                type="button"
                size="small"
                variant="outlined"
                onClick={selectAllPermissions}
                disabled={rolePermissionsDisabled || allPermissions.length === 0}
              >
                Seleccionar todos
              </Button>
              <Button
                type="button"
                size="small"
                onClick={clearAllPermissions}
                disabled={rolePermissionsDisabled || roleForm.permissions.length === 0}
              >
                Limpiar selección
              </Button>
            </Box>
          </Box>

          <Box className={styles.permissionPresetsBox}>
            <Box>
              <Typography variant="subtitle2" className={styles.permissionPresetsTitle}>
                Asignación rápida
              </Typography>
              <Typography variant="caption" className={styles.permissionPresetsHint}>
                Elige una base y después ajusta permisos individuales. Caja / Ventas puede devolver ventas propias; Supervisor también puede devolver ventas de otros cajeros.
              </Typography>
            </Box>
            <Box className={styles.permissionPresetButtons}>
              {ROLE_PERMISSION_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="small"
                  variant="outlined"
                  onClick={() => applyPermissionPreset(preset)}
                  disabled={rolePermissionsDisabled}
                  title={preset.description}
                >
                  {preset.label}
                </Button>
              ))}
            </Box>
          </Box>

          <Box className={styles.permsBox}>
            {allPermissions.length === 0 ? (
              <Alert severity="info" className={styles.alert}>
                Sin catálogo de permisos.
              </Alert>
            ) : (
              (Object.entries(permissionsByCategory) as Array<[string, SecurityPermission[]]>).map(
                ([category, permissions]) => {
                  const selectedInCategory = permissions.filter((permission) =>
                    roleForm.permissions.includes(permission.id),
                  ).length;
                  const categoryChecked =
                    permissions.length > 0 &&
                    selectedInCategory === permissions.length;
                  const categoryIndeterminate =
                    selectedInCategory > 0 &&
                    selectedInCategory < permissions.length;

                  return (
                    <Box key={category} sx={{ mb: 2 }}>
                      <Box className={styles.permissionCategoryHeader}>
                        <FormControlLabel
                          className={styles.permissionCategoryToggle}
                          control={
                            <Checkbox
                              checked={categoryChecked}
                              indeterminate={categoryIndeterminate}
                              onChange={() => togglePermissionCategory(permissions)}
                              disabled={rolePermissionsDisabled}
                              size="small"
                            />
                          }
                          label={category}
                        />
                        <Typography variant="caption" className={styles.permissionCategoryCount}>
                          {selectedInCategory}/{permissions.length}
                        </Typography>
                      </Box>

                      <div className={styles.permissionsGrid}>
                        {permissions.map((permission) => {
                          const checked = roleForm.permissions.includes(
                            permission.id,
                          );

                          return (
                            <label
                              key={permission.id}
                              className={`${styles.permissionItem} ${
                                checked ? styles.permissionItemChecked : ""
                              } ${rolePermissionsDisabled ? styles.permissionItemDisabled : ""}`}
                            >
                              <Checkbox
                                checked={checked}
                                onChange={() => togglePermission(permission.id)}
                                disabled={rolePermissionsDisabled}
                                size="small"
                                className={styles.permissionCheckbox}
                              />

                              <span className={styles.permissionText}>
                                <span className={styles.permissionName}>
                                  {permission.name}
                                </span>

                                <span className={styles.permissionSlug}>
                                  {permission.id}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </Box>
                  );
                },
              )
            )}
          </Box>

          {selectedRole?.isSystem && (
            <Box className={styles.systemNote}>
              <Typography variant="body2">
                Este es un rol del sistema y no puede ser modificado.
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => {
              setOpenRoleModal(false);
              setSelectedRole(null);
            }}
            className={styles.btnGhost}
          >
            Cancelar
          </Button>
          {canManageRoles && (
            <Button
              onClick={submitRole}
              variant="contained"
              disabled={selectedRole?.isSystem ?? false}
              className={styles.primaryBtn}
            >
              {selectedRole ? "Actualizar" : "Crear"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
