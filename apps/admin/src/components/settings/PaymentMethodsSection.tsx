import { useState } from "react";
import {
  Box,
  Typography,
  Button,
  TextField,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  Alert,
  FormControlLabel,
  Switch,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import { Settings } from "@mui/icons-material";
import styles from "../../../styles/AdminSettings.module.css";
import {
  configuracionService,
  type MetodoPagoConfig,
} from "@admin/services/configuracion.service";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";

type PaymentMethodsSectionProps = {
  tabValue: number;
  paymentMethods: MetodoPagoConfig[];
  setPaymentMethods: SetState<MetodoPagoConfig[]>;
  canManagePaymentMethods: boolean;
  setError: SetState<string | null>;
};

export function PaymentMethodsSection({
  tabValue,
  paymentMethods,
  setPaymentMethods,
  canManagePaymentMethods,
  setError,
}: PaymentMethodsSectionProps) {
  const [savingPayment, setSavingPayment] = useState(false);
  const [openPaymentModal, setOpenPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] =
    useState<MetodoPagoConfig | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    nombre: "",
    descripcion: "",
    activo_pos: false,
    activo_web: false,
    activo_admin: true,
    requiere_referencia: false,
    permite_cambio: false,
    requiere_confirmacion_manual: false,
    es_credito: false,
    orden: 0,
    instrucciones_pos: "",
    instrucciones_web: "",
  });

  const openConfigurePayment = (m: MetodoPagoConfig) => {
    setSelectedPayment(m);

    setPaymentForm({
      nombre: m.nombre ?? "",
      descripcion: m.descripcion ?? "",
      activo_pos: !!m.activo_pos,
      activo_web: !!m.activo_web,
      activo_admin: !!m.activo_admin,
      requiere_referencia: !!m.requiere_referencia,
      permite_cambio: !!m.permite_cambio,
      requiere_confirmacion_manual: !!m.requiere_confirmacion_manual,
      es_credito: !!m.es_credito,
      orden: Number(m.orden ?? 0),
      instrucciones_pos: m.instrucciones_pos ?? "",
      instrucciones_web: m.instrucciones_web ?? "",
    });

    setOpenPaymentModal(true);
  };

  const submitPayment = async () => {
    if (!canManagePaymentMethods) {
      setError("No tienes permiso para modificar métodos de pago.");
      return;
    }

    if (!selectedPayment) return;

    setSavingPayment(true);
    setError(null);

    try {
      await configuracionService.updateMetodoPago(selectedPayment.codigo, {
        nombre: paymentForm.nombre.trim(),
        descripcion: paymentForm.descripcion.trim() || null,
        activo_pos: paymentForm.activo_pos,
        activo_web: paymentForm.activo_web,
        activo_admin: paymentForm.activo_admin,
        requiere_referencia: paymentForm.requiere_referencia,
        permite_cambio: paymentForm.permite_cambio,
        requiere_confirmacion_manual: paymentForm.requiere_confirmacion_manual,
        es_credito: paymentForm.es_credito,
        orden: Number(paymentForm.orden || 0),
        instrucciones_pos: paymentForm.instrucciones_pos.trim() || null,
        instrucciones_web: paymentForm.instrucciones_web.trim() || null,
      });

      setOpenPaymentModal(false);
      setSelectedPayment(null);

      const freshMethods = await configuracionService.getMetodosPago();
      setPaymentMethods(freshMethods);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el método de pago.",
      );
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <>
      <TabPanel value={tabValue} index={2}>
        <Box className={styles.sectionHeader}>
          <Box>
            <Typography variant="h6" className={styles.sectionTitle}>
              Métodos de Pago
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Controla qué métodos aparecen en POS, tienda web y
              administración.
            </Typography>
          </Box>
        </Box>

        {paymentMethods.length === 0 ? (
          <Alert severity="info" className={styles.alert}>
            Sin métodos de pago registrados.
          </Alert>
        ) : (
          <Grid container spacing={2}>
            {paymentMethods.map((method) => (
              <Grid key={method.codigo} size={{ xs: 12, md: 6 }}>
                <Card className={styles.card}>
                  <CardContent>
                    <Box className={styles.cardHeader}>
                      <Box>
                        <Typography variant="h6" fontWeight="bold">
                          {method.nombre}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {method.codigo}
                        </Typography>

                        {method.descripcion && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", mt: 0.5 }}
                          >
                            {method.descripcion}
                          </Typography>
                        )}
                      </Box>

                      <Box className={styles.cardActions}>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Settings />}
                          onClick={() => openConfigurePayment(method)}
                          className={styles.outlinedPinkBtn}
                        >
                          {canManagePaymentMethods ? "Configurar" : "Ver"}
                        </Button>
                      </Box>
                    </Box>

                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 1,
                        mt: 2,
                      }}
                    >
                      <Chip
                        label={
                          method.activo_pos ? "POS activo" : "POS inactivo"
                        }
                        className={
                          method.activo_pos ? styles.chipOk : styles.chipBad
                        }
                        size="small"
                      />
                      <Chip
                        label={
                          method.activo_web ? "Web activo" : "Web inactivo"
                        }
                        className={
                          method.activo_web ? styles.chipOk : styles.chipBad
                        }
                        size="small"
                      />
                      <Chip
                        label={
                          method.activo_admin
                            ? "Admin activo"
                            : "Admin inactivo"
                        }
                        className={
                          method.activo_admin ? styles.chipOk : styles.chipBad
                        }
                        size="small"
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </TabPanel>

      <Dialog
        open={openPaymentModal}
        onClose={() => {
          setOpenPaymentModal(false);
          setSelectedPayment(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle className={styles.dialogTitle}>
          Configurar Método de Pago
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Nombre"
                value={paymentForm.nombre}
                disabled={!canManagePaymentMethods}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, nombre: e.target.value }))
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Descripción"
                value={paymentForm.descripcion}
                disabled={!canManagePaymentMethods}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, descripcion: e.target.value }))
                }
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.activo_pos}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        activo_pos: e.target.checked,
                      }))
                    }
                  />
                }
                label="POS"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.activo_web}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        activo_web: e.target.checked,
                      }))
                    }
                  />
                }
                label="Web"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.activo_admin}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        activo_admin: e.target.checked,
                      }))
                    }
                  />
                }
                label="Admin"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.requiere_referencia}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        requiere_referencia: e.target.checked,
                      }))
                    }
                  />
                }
                label="Requiere referencia"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.permite_cambio}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        permite_cambio: e.target.checked,
                      }))
                    }
                  />
                }
                label="Permite cambio"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.requiere_confirmacion_manual}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        requiere_confirmacion_manual: e.target.checked,
                      }))
                    }
                  />
                }
                label="Confirmación manual"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={paymentForm.es_credito}
                    disabled={!canManagePaymentMethods}
                    onChange={(e) =>
                      setPaymentForm((p) => ({
                        ...p,
                        es_credito: e.target.checked,
                      }))
                    }
                  />
                }
                label="Es crédito"
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                type="number"
                label="Orden"
                value={paymentForm.orden}
                disabled={!canManagePaymentMethods}
                onChange={(e) =>
                  setPaymentForm((p) => ({
                    ...p,
                    orden: Number(e.target.value),
                  }))
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                label="Instrucciones POS"
                value={paymentForm.instrucciones_pos}
                disabled={!canManagePaymentMethods}
                onChange={(e) =>
                  setPaymentForm((p) => ({
                    ...p,
                    instrucciones_pos: e.target.value,
                  }))
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                label="Instrucciones Web"
                value={paymentForm.instrucciones_web}
                disabled={!canManagePaymentMethods}
                onChange={(e) =>
                  setPaymentForm((p) => ({
                    ...p,
                    instrucciones_web: e.target.value,
                  }))
                }
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => {
              setOpenPaymentModal(false);
              setSelectedPayment(null);
            }}
            className={styles.btnGhost}
          >
            Cancelar
          </Button>

          {canManagePaymentMethods && (
            <Button
              onClick={submitPayment}
              variant="contained"
              className={styles.primaryBtn}
              disabled={savingPayment}
            >
              {savingPayment ? "Guardando..." : "Guardar"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
