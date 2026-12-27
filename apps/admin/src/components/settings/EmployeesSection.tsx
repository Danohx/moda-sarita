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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import { Add, Edit, Lock, LockOpen } from "@mui/icons-material";
import styles from "../../../styles/AdminSettings.module.css";
import {
  securityService,
  type SecurityEmployee,
  type SecurityRole,
} from "@admin/services/security.service";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";
import { formatDateTime } from "./formatDateTime";

type EmployeesSectionProps = {
  tabValue: number;
  employees: SecurityEmployee[];
  setEmployees: SetState<SecurityEmployee[]>;
  roles: SecurityRole[];
  currentUserId: string;
  canManageEmployees: boolean;
  loading: boolean;
  setLoading: SetState<boolean>;
  setError: SetState<string | null>;
  load: () => Promise<void>;
};

export function EmployeesSection({
  tabValue,
  employees,
  setEmployees,
  roles,
  currentUserId,
  canManageEmployees,
  loading,
  setLoading,
  setError,
  load,
}: EmployeesSectionProps) {
  const [openEmployeeModal, setOpenEmployeeModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<SecurityEmployee | null>(
    null,
  );
  const [employeeForm, setEmployeeForm] = useState({
    nombres: "",
    apellidoPaterno: "",
    apellidoMaterno: "",
    email: "",
    rolId: "",
    tempPassword: "",
  });

  const isCurrentEmployee = (employeeId: string | number) => {
    return String(employeeId) === currentUserId;
  };

  const activeRoles = useMemo(
    () => roles.filter((role) => role.activo),
    [roles],
  );

  const generateTempPassword = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const random = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `Moda#${random}1A`;
  };

  const openNewEmployee = () => {
    if (!canManageEmployees) {
      setError("No tienes permiso para crear empleados.");
      return;
    }

    setSelectedEmployee(null);
    setEmployeeForm({
      nombres: "",
      apellidoPaterno: "",
      apellidoMaterno: "",
      email: "",
      rolId: "",
      tempPassword: generateTempPassword(),
    });
    setOpenEmployeeModal(true);
  };

  const openEditEmployee = (emp: SecurityEmployee) => {
    if (!canManageEmployees) {
      setError("No tienes permiso para editar empleados.");
      return;
    }

    setSelectedEmployee(emp);
    setEmployeeForm({
      nombres: emp.nombres ?? "",
      apellidoPaterno: emp.apellidoPaterno ?? "",
      apellidoMaterno: emp.apellidoMaterno ?? "",
      email: emp.email ?? "",
      rolId: emp.rolId ?? "",
      tempPassword: "",
    });
    setOpenEmployeeModal(true);
  };

  const submitEmployee = async () => {
    if (!canManageEmployees) {
      setError("No tienes permiso para guardar empleados.");
      return;
    }

    const nombres = employeeForm.nombres.trim();
    const apellidoPaterno = employeeForm.apellidoPaterno.trim();
    const apellidoMaterno = employeeForm.apellidoMaterno.trim();
    const email = employeeForm.email.trim();
    const rolId = employeeForm.rolId;
    const tempPassword = employeeForm.tempPassword.trim();

    if (!nombres) {
      setError("El nombre del empleado es requerido.");
      return;
    }

    if (!apellidoPaterno) {
      setError("El apellido paterno del empleado es requerido.");
      return;
    }

    if (!email) {
      setError("El correo del empleado es requerido.");
      return;
    }

    if (!rolId) {
      setError("Selecciona un rol para el empleado.");
      return;
    }

    if (!selectedEmployee && !tempPassword) {
      setError("La contraseña temporal es requerida.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (selectedEmployee) {
        await securityService.updateEmployee(selectedEmployee.id, {
          nombres,
          apellidoPaterno,
          apellidoMaterno: apellidoMaterno || null,
          email,
          rolId,
        });
      } else {
        await securityService.createEmployee({
          nombres,
          apellidoPaterno,
          apellidoMaterno: apellidoMaterno || null,
          email,
          rolId,
          passwordTemporal: tempPassword,
        });
      }

      setOpenEmployeeModal(false);
      setSelectedEmployee(null);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el empleado.",
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleEmployeeStatus = async (employee: SecurityEmployee) => {
    if (!canManageEmployees) {
      setError("No tienes permiso para cambiar el estado de empleados.");
      return;
    }

    if (employee.activo && isCurrentEmployee(employee.id)) {
      setError("No puedes desactivar tu propia cuenta.");
      return;
    }

    const nextStatus = !employee.activo;

    const confirmMessage = nextStatus
      ? `¿Activar a ${employee.fullName}?`
      : `¿Desactivar a ${employee.fullName}? Se cerrarán sus sesiones activas.`;

    if (!window.confirm(confirmMessage)) return;

    const previousEmployees = employees;

    // Actualización optimista: refleja el cambio al instante en la tabla.
    setEmployees((prev) =>
      prev.map((item) =>
        item.id === employee.id ? { ...item, activo: nextStatus } : item,
      ),
    );

    setLoading(true);
    setError(null);

    try {
      const response = await securityService.updateEmployeeStatus(
        employee.id,
        nextStatus,
      );

      // Si el backend devuelve el empleado actualizado, sincronizamos esa fila.
      if (response?.data) {
        setEmployees((prev) =>
          prev.map((item) =>
            item.id === employee.id
              ? {
                  ...item,
                  activo: response.data.activo ?? nextStatus,
                }
              : item,
          ),
        );
      }

      // Recarga final para mantener la tabla consistente con BD.
      await load();
    } catch (err) {
      // Si falló, regresamos la tabla a como estaba antes del click.
      setEmployees(previousEmployees);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del empleado.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TabPanel value={tabValue} index={0}>
        <Box className={styles.sectionHeader}>
          <Typography variant="h6" className={styles.sectionTitle}>
            Gestión de Empleados
          </Typography>

          {canManageEmployees && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={openNewEmployee}
              className={styles.primaryBtn}
            >
              Nuevo Empleado
            </Button>
          )}
        </Box>

        {employees.length === 0 ? (
          <Alert severity="info" className={styles.alert}>
            Sin empleados registrados.
          </Alert>
        ) : (
          <Paper className={styles.paper}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow className={styles.tableHeadRow}>
                    <TableCell className={styles.th}>Empleado</TableCell>
                    <TableCell className={styles.th}>Rol</TableCell>
                    <TableCell className={styles.th}>Último Acceso</TableCell>
                    <TableCell className={styles.th} align="center">
                      Estado
                    </TableCell>
                    <TableCell className={styles.th} align="center">
                      Acciones
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {employees.map((employee) => (
                    <TableRow
                      key={employee.id}
                      hover
                      className={styles.tableRowHover}
                    >
                      <TableCell>
                        <Box>
                          <Typography fontWeight="bold">
                            {employee.fullName}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {employee.email}
                          </Typography>
                        </Box>
                      </TableCell>

                      <TableCell>{employee.rolName}</TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {formatDateTime(employee.lastSession)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {employee.tfaEnabled
                            ? "2FA activo"
                            : "2FA no activo"}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          label={employee.activo ? "Activo" : "Inactivo"}
                          size="small"
                          className={
                            employee.activo ? styles.chipOk : styles.chipBad
                          }
                        />
                      </TableCell>

                      <TableCell align="center">
                        {canManageEmployees ? (
                          <>
                            <IconButton
                              size="small"
                              onClick={() => openEditEmployee(employee)}
                              className={styles.iconPink}
                              title="Editar empleado"
                            >
                              <Edit />
                            </IconButton>

                            <IconButton
                              size="small"
                              className={
                                employee.activo
                                  ? styles.iconRed
                                  : styles.iconGreen
                              }
                              onClick={() => toggleEmployeeStatus(employee)}
                              disabled={
                                loading ||
                                (employee.activo &&
                                  isCurrentEmployee(employee.id))
                              }
                              title={
                                employee.activo &&
                                isCurrentEmployee(employee.id)
                                  ? "No puedes desactivar tu propia cuenta"
                                  : employee.activo
                                    ? "Desactivar empleado"
                                    : "Activar empleado"
                              }
                            >
                              {employee.activo ? <Lock /> : <LockOpen />}
                            </IconButton>
                          </>
                        ) : (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Solo lectura
                          </Typography>
                        )}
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
        open={openEmployeeModal}
        onClose={() => {
          setOpenEmployeeModal(false);
          setSelectedEmployee(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle className={styles.dialogTitle}>
          {selectedEmployee ? "Editar Empleado" : "Nuevo Empleado"}
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Nombre"
                value={employeeForm.nombres}
                onChange={(e) =>
                  setEmployeeForm((p) => ({ ...p, nombres: e.target.value }))
                }
                placeholder="Ana"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Apellido paterno"
                value={employeeForm.apellidoPaterno}
                onChange={(e) =>
                  setEmployeeForm((p) => ({
                    ...p,
                    apellidoPaterno: e.target.value,
                  }))
                }
                placeholder="García"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Apellido materno"
                value={employeeForm.apellidoMaterno}
                onChange={(e) =>
                  setEmployeeForm((p) => ({
                    ...p,
                    apellidoMaterno: e.target.value,
                  }))
                }
                placeholder="López"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Correo electrónico"
                type="email"
                value={employeeForm.email}
                onChange={(e) =>
                  setEmployeeForm((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="empleado@modasarita.com"
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Rol</InputLabel>
                <Select
                  value={employeeForm.rolId}
                  label="Rol"
                  onChange={(e) =>
                    setEmployeeForm((p) => ({
                      ...p,
                      rolId: String(e.target.value),
                    }))
                  }
                >
                  {activeRoles.map((r) => (
                    <MenuItem key={r.id} value={r.id}>
                      {r.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {!selectedEmployee && (
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Contraseña temporal"
                  value={employeeForm.tempPassword}
                  onChange={(e) =>
                    setEmployeeForm((p) => ({
                      ...p,
                      tempPassword: e.target.value,
                    }))
                  }
                  helperText="Debe cumplir la regla del backend: mayúscula, minúscula, número y carácter especial."
                />

                <Button
                  type="button"
                  size="small"
                  onClick={() =>
                    setEmployeeForm((p) => ({
                      ...p,
                      tempPassword: generateTempPassword(),
                    }))
                  }
                  sx={{ mt: 1 }}
                >
                  Generar contraseña
                </Button>
              </Grid>
            )}
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => {
              setOpenEmployeeModal(false);
              setSelectedEmployee(null);
            }}
            className={styles.btnGhost}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            onClick={submitEmployee}
            variant="contained"
            className={styles.primaryBtn}
            disabled={loading}
          >
            {selectedEmployee ? "Actualizar" : "Crear"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
