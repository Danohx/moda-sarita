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
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  Alert,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import styles from "../../../styles/AdminSettings.module.css";
import { QRCodeSVG } from "qrcode.react";
import { Disable2FADialog } from "../security/Disable2FADialog";
import {
  securityService,
  type SecuritySession,
  type SecurityStatus,
} from "@admin/services/security.service";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";
import { formatDateTime } from "./formatDateTime";

type SecuritySectionProps = {
  tabValue: number;
  securitySessions: SecuritySession[];
  setSecuritySessions: SetState<SecuritySession[]>;
  securityStatus: SecurityStatus | null;
  setSecurityStatus: SetState<SecurityStatus | null>;
  canViewSecurity: boolean;
  canManageSecurity: boolean;
  loading: boolean;
  setError: SetState<string | null>;
};

export function SecuritySection({
  tabValue,
  securitySessions,
  setSecuritySessions,
  securityStatus,
  setSecurityStatus,
  canViewSecurity,
  canManageSecurity,
  loading,
  setError,
}: SecuritySectionProps) {
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [twoFaModalOpen, setTwoFaModalOpen] = useState(false);
  const [twoFaUrl, setTwoFaUrl] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [settingUp2FA, setSettingUp2FA] = useState(false);
  const [enabling2FA, setEnabling2FA] = useState(false);
  const [disable2FAOpen, setDisable2FAOpen] = useState(false);

  const activeSessionsCount = useMemo(
    () =>
      securitySessions.filter((session) => session.status === "ACTIVA").length,
    [securitySessions],
  );

  const reloadSecuritySessions = async () => {
    if (!canViewSecurity) {
      setError("No tienes permiso para consultar sesiones.");
      return;
    }

    setSavingSecurity(true);
    setError(null);

    try {
      const [sessions, status] = await Promise.all([
        securityService.getSessions(),
        securityService.getSecurityStatus(),
      ]);

      setSecuritySessions(sessions);
      setSecurityStatus(status);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la información de seguridad.",
      );
    } finally {
      setSavingSecurity(false);
    }
  };

  const revokeSession = async (session: SecuritySession) => {
    if (!canManageSecurity) {
      setError("No tienes permiso para revocar sesiones.");
      return;
    }

    if (session.isCurrent) {
      setError("No puedes revocar tu sesión actual desde esta acción.");
      return;
    }

    if (!window.confirm("¿Revocar esta sesión?")) return;

    setSavingSecurity(true);
    setError(null);

    try {
      await securityService.revokeSession(session.id);
      await reloadSecuritySessions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo revocar la sesión.",
      );
    } finally {
      setSavingSecurity(false);
    }
  };

  const revokeOtherSessions = async () => {
    if (!canManageSecurity) {
      setError("No tienes permiso para revocar sesiones.");
      return;
    }

    if (
      !window.confirm(
        "¿Cerrar todas las demás sesiones activas? Tu sesión actual permanecerá abierta.",
      )
    ) {
      return;
    }

    setSavingSecurity(true);
    setError(null);

    try {
      await securityService.revokeOtherSessions();
      await reloadSecuritySessions();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron revocar las sesiones.",
      );
    } finally {
      setSavingSecurity(false);
    }
  };

  const start2FASetup = async () => {
    setSettingUp2FA(true);
    setError(null);

    try {
      const response = await securityService.setup2FA();

      if (!response.otpauth_url) {
        throw new Error("No se recibió la URL de configuración 2FA.");
      }

      setTwoFaUrl(response.otpauth_url);
      setTwoFaCode("");
      setTwoFaModalOpen(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar la configuración 2FA.",
      );
    } finally {
      setSettingUp2FA(false);
    }
  };

  const confirmEnable2FA = async () => {
    const code = twoFaCode.trim();

    if (!code) {
      setError("Ingresa el código de 6 dígitos de tu app autenticadora.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError("El código 2FA debe tener 6 dígitos.");
      return;
    }

    setEnabling2FA(true);
    setError(null);

    try {
      await securityService.enable2FA(code);

      setTwoFaModalOpen(false);
      setTwoFaUrl(null);
      setTwoFaCode("");

      await reloadSecuritySessions();

      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo activar el 2FA.",
      );
    } finally {
      setEnabling2FA(false);
    }
  };

  return (
    <>
      <TabPanel value={tabValue} index={5}>
        <Paper className={styles.paperPadded}>
          <Box className={styles.sectionHeader}>
            <Box>
              <Typography variant="h6" className={styles.paperTitlePink}>
                Seguridad
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Revisa sesiones activas y cierra accesos que ya no deben
                seguir vigentes.
              </Typography>
            </Box>

            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Button
                variant="outlined"
                className={styles.outlinedPinkBtn}
                onClick={reloadSecuritySessions}
                disabled={savingSecurity || loading}
              >
                Recargar
              </Button>

              <Button
                variant="contained"
                className={styles.primaryBtn}
                onClick={revokeOtherSessions}
                disabled={
                  !canManageSecurity ||
                  savingSecurity ||
                  loading ||
                  activeSessionsCount <= 1
                }
              >
                Cerrar otras sesiones
              </Button>
            </Box>
          </Box>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card className={styles.card} sx={{ height: "100%" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Sesiones activas
                  </Typography>
                  <Typography variant="h4" fontWeight="bold">
                    {activeSessionsCount}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Sesiones abiertas actualmente en tu cuenta.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <Card className={styles.card} sx={{ height: "100%" }}>
                <CardContent>
                  <Box
                    className={styles.cardHeader}
                    sx={{ alignItems: "center", gap: 2 }}
                  >
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        2FA
                      </Typography>

                      <Typography variant="h6" fontWeight="bold">
                        {securityStatus?.tfaEnabled ? "Activo" : "Disponible"}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {securityStatus?.tfaEnabled
                          ? "Tu cuenta ya solicita código de autenticación al iniciar sesión."
                          : "Protege tu cuenta usando una app como Google Authenticator, Microsoft Authenticator o Authy."}
                      </Typography>
                    </Box>

                    {securityStatus?.tfaEnabled ? (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Chip label="Protegido" color="success" size="small" />
                        <Button
                          className={styles.btnGhost}
                          onClick={() => setDisable2FAOpen(true)}
                        >
                          Desactivar
                        </Button>
                      </Box>
                    ) : (
                      <Button
                        variant="outlined"
                        className={styles.outlinedPinkBtn}
                        onClick={start2FASetup}
                        disabled={settingUp2FA}
                      >
                        {settingUp2FA ? "Generando..." : "Activar 2FA"}
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {securitySessions.length === 0 ? (
            <Alert severity="info" className={styles.alert}>
              No hay sesiones registradas para este usuario.
            </Alert>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow className={styles.tableHeadRow}>
                    <TableCell className={styles.th}>Dispositivo</TableCell>
                    <TableCell className={styles.th}>IP</TableCell>
                    <TableCell className={styles.th}>Creada</TableCell>
                    <TableCell className={styles.th}>Expira</TableCell>
                    <TableCell className={styles.th} align="center">
                      Estado
                    </TableCell>
                    <TableCell className={styles.th} align="center">
                      Acciones
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {securitySessions.map((session) => (
                    <TableRow
                      key={session.id}
                      hover
                      className={styles.tableRowHover}
                    >
                      <TableCell>
                        <Typography fontWeight="bold">
                          {session.isCurrent
                            ? "Sesión actual"
                            : "Otra sesión"}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", maxWidth: 420 }}
                        >
                          {session.userAgent || "Sin user agent"}
                        </Typography>
                      </TableCell>

                      <TableCell>{session.ipAddress || "—"}</TableCell>
                      <TableCell>
                        {formatDateTime(session.createdAt)}
                      </TableCell>
                      <TableCell>
                        {formatDateTime(session.expiresAt)}
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          label={
                            session.isCurrent
                              ? "Actual"
                              : session.status === "ACTIVA"
                                ? "Activa"
                                : session.status === "REVOCADA"
                                  ? "Revocada"
                                  : "Expirada"
                          }
                          size="small"
                          className={
                            session.status === "ACTIVA"
                              ? styles.chipOk
                              : styles.chipBad
                          }
                        />
                      </TableCell>

                      <TableCell align="center">
                        <Button
                          size="small"
                          variant="outlined"
                          className={styles.outlinedPinkBtn}
                          disabled={
                            !canManageSecurity ||
                            savingSecurity ||
                            session.isCurrent ||
                            session.status !== "ACTIVA"
                          }
                          onClick={() => revokeSession(session)}
                        >
                          Revocar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </TabPanel>

      {disable2FAOpen && (
        <Disable2FADialog
          onClose={() => setDisable2FAOpen(false)}
          onDisabled={async () => {
            setDisable2FAOpen(false);
            await reloadSecuritySessions();
          }}
        />
      )}

      <Dialog
        open={twoFaModalOpen}
        onClose={() => {
          if (enabling2FA) return;
          setTwoFaModalOpen(false);
          setTwoFaUrl(null);
          setTwoFaCode("");
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle className={styles.dialogTitle}>
          Activar autenticación 2FA
        </DialogTitle>

        <DialogContent sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Escanea el código QR con Google Authenticator, Microsoft
            Authenticator o Authy. Después ingresa el código de 6 dígitos para
            confirmar.
          </Typography>

          {twoFaUrl && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                mb: 3,
              }}
            >
              <Box
                sx={{
                  p: 2,
                  bgcolor: "#fff",
                  border: "1px solid #eee",
                  borderRadius: 2,
                }}
              >
                <QRCodeSVG value={twoFaUrl} size={190} />
              </Box>
            </Box>
          )}

          <TextField
            fullWidth
            label="Código 2FA"
            value={twoFaCode}
            onChange={(event) =>
              setTwoFaCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="123456"
            inputProps={{
              inputMode: "numeric",
              maxLength: 6,
            }}
          />
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => {
              setTwoFaModalOpen(false);
              setTwoFaUrl(null);
              setTwoFaCode("");
            }}
            className={styles.btnGhost}
            disabled={enabling2FA}
          >
            Cancelar
          </Button>

          <Button
            variant="contained"
            className={styles.primaryBtn}
            onClick={confirmEnable2FA}
            disabled={enabling2FA || twoFaCode.length !== 6}
          >
            {enabling2FA ? "Validando..." : "Confirmar y activar"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
