import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  FormControlLabel,
  Switch,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import styles from "../../../styles/AdminSettings.module.css";
import {
  configuracionService,
  type ConfigParametro,
} from "@admin/services/configuracion.service";
import { TabPanel } from "./TabPanel";
import { ZonasEntrega } from "./ZonasEntrega";
import type { SetState } from "./types";

type CheckoutSectionProps = {
  tabValue: number;
  checkoutParams: ConfigParametro[];
  setCheckoutParams: SetState<ConfigParametro[]>;
  canManageCheckoutSettings: boolean;
  loading: boolean;
  setError: SetState<string | null>;
};

export function CheckoutSection({
  tabValue,
  checkoutParams,
  setCheckoutParams,
  canManageCheckoutSettings,
  loading,
  setError,
}: CheckoutSectionProps) {
  const [savingCheckout, setSavingCheckout] = useState(false);

  const updateCheckoutLocal = (
    clave: Parameters<typeof configuracionService.updateLocalParam>[1],
    valor: unknown,
  ) => {
    setCheckoutParams((prev) =>
      configuracionService.updateLocalParam(prev, clave, valor),
    );
  };

  const getCheckoutBool = (
    clave: Parameters<typeof configuracionService.getParamBool>[1],
    fallback = false,
  ) => configuracionService.getParamBool(checkoutParams, clave, fallback);

  const getCheckoutNumber = (
    clave: Parameters<typeof configuracionService.getParamNumber>[1],
    fallback = 0,
  ) => configuracionService.getParamNumber(checkoutParams, clave, fallback);

  const saveCheckoutParams = async () => {
    if (!canManageCheckoutSettings) {
      setError("No tienes permiso para modificar los ajustes del checkout.");
      return;
    }

    setSavingCheckout(true);
    setError(null);

    try {
      await configuracionService.saveCheckoutParams(checkoutParams);

      const freshParams = await configuracionService.getCheckoutParams();

      setCheckoutParams(freshParams);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los ajustes del checkout.",
      );
    } finally {
      setSavingCheckout(false);
    }
  };

  return (
    <TabPanel value={tabValue} index={7}>
      <Paper className={styles.paperPadded}>
        <Box className={styles.sectionHeader}>
          <Box>
            <Typography variant="h6" className={styles.paperTitlePink}>
              Checkout
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Configura la disponibilidad del checkout y las reglas de
              entrega de la tienda en línea.
            </Typography>
          </Box>

          {canManageCheckoutSettings && (
            <Button
              variant="contained"
              className={styles.primaryBtn}
              onClick={saveCheckoutParams}
              disabled={savingCheckout || loading}
            >
              {savingCheckout ? "Guardando..." : "Guardar cambios"}
            </Button>
          )}
        </Box>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1 }}>
              Disponibilidad
            </Typography>

            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1,
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={getCheckoutBool("checkout.habilitado", false)}
                    disabled={!canManageCheckoutSettings}
                    onChange={(e) =>
                      updateCheckoutLocal(
                        "checkout.habilitado",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Checkout web habilitado"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getCheckoutBool(
                      "checkout.permitir_recoleccion_tienda",
                      true,
                    )}
                    disabled={!canManageCheckoutSettings}
                    onChange={(e) =>
                      updateCheckoutLocal(
                        "checkout.permitir_recoleccion_tienda",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Permitir recoger en tienda"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getCheckoutBool(
                      "checkout.permitir_envio_domicilio",
                      false,
                    )}
                    disabled={!canManageCheckoutSettings}
                    onChange={(e) =>
                      updateCheckoutLocal(
                        "checkout.permitir_envio_domicilio",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Permitir envío a domicilio"
              />
            </Box>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle1" fontWeight={800}>
              Costos de envío
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              type="number"
              label="Costo general de envío"
              value={getCheckoutNumber("checkout.costo_envio_domicilio", 0)}
              disabled={
                !canManageCheckoutSettings ||
                !getCheckoutBool("checkout.permitir_envio_domicilio", false)
              }
              onChange={(e) =>
                updateCheckoutLocal(
                  "checkout.costo_envio_domicilio",
                  Number(e.target.value || 0),
                )
              }
              inputProps={{
                min: 0,
                step: 0.01,
              }}
              helperText="Se cobra solo si no hay zonas de entrega activas."
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={getCheckoutBool(
                    "checkout.envio_gratis_habilitado",
                    false,
                  )}
                  disabled={
                    !canManageCheckoutSettings ||
                    !getCheckoutBool(
                      "checkout.permitir_envio_domicilio",
                      false,
                    )
                  }
                  onChange={(e) =>
                    updateCheckoutLocal(
                      "checkout.envio_gratis_habilitado",
                      e.target.checked,
                    )
                  }
                />
              }
              label="Ofrecer envío gratis"
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              type="number"
              label="Envío gratis desde"
              value={getCheckoutNumber("checkout.envio_gratis_desde", 0)}
              disabled={
                !canManageCheckoutSettings ||
                !getCheckoutBool(
                  "checkout.permitir_envio_domicilio",
                  false,
                ) ||
                !getCheckoutBool("checkout.envio_gratis_habilitado", false)
              }
              onChange={(e) =>
                updateCheckoutLocal(
                  "checkout.envio_gratis_desde",
                  Number(e.target.value || 0),
                )
              }
              inputProps={{
                min: 0,
                step: 0.01,
              }}
              helperText="Se calcula después de aplicar descuentos."
            />
          </Grid>
        </Grid>

        {tabValue === 7 && (
          <ZonasEntrega puedeEditar={canManageCheckoutSettings} />
        )}
      </Paper>
    </TabPanel>
  );
}
