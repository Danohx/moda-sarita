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
import type { SetState } from "./types";

type InventorySectionProps = {
  tabValue: number;
  inventoryParams: ConfigParametro[];
  setInventoryParams: SetState<ConfigParametro[]>;
  canManageInventorySettings: boolean;
  loading: boolean;
  setError: SetState<string | null>;
};

export function InventorySection({
  tabValue,
  inventoryParams,
  setInventoryParams,
  canManageInventorySettings,
  loading,
  setError,
}: InventorySectionProps) {
  const [savingInventory, setSavingInventory] = useState(false);

  const updateInventoryLocal = (
    clave: Parameters<typeof configuracionService.updateLocalParam>[1],
    valor: unknown,
  ) => {
    setInventoryParams((prev) =>
      configuracionService.updateLocalParam(prev, clave, valor),
    );
  };

  const saveInventoryParams = async () => {
    if (!canManageInventorySettings) {
      setError("No tienes permiso para modificar los ajustes de inventario.");
      return;
    }

    setSavingInventory(true);
    setError(null);

    try {
      await configuracionService.saveInventoryParams(inventoryParams);
      const freshParams = await configuracionService.getInventoryParams();
      setInventoryParams(freshParams);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los ajustes de inventario.",
      );
    } finally {
      setSavingInventory(false);
    }
  };

  const getInventoryBool = (
    clave: Parameters<typeof configuracionService.getParamBool>[1],
    fallback = false,
  ) => configuracionService.getParamBool(inventoryParams, clave, fallback);

  const getInventoryNumber = (
    clave: Parameters<typeof configuracionService.getParamNumber>[1],
    fallback = 0,
  ) => configuracionService.getParamNumber(inventoryParams, clave, fallback);

  return (
    <TabPanel value={tabValue} index={4}>
      <Paper className={styles.paperPadded}>
        <Box className={styles.sectionHeader}>
          <Box>
            <Typography variant="h6" className={styles.paperTitlePink}>
              Inventario
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configura reglas generales para stock mínimo y alertas de
              inventario.
            </Typography>
          </Box>

          {canManageInventorySettings && (
            <Button
              variant="contained"
              className={styles.primaryBtn}
              onClick={saveInventoryParams}
              disabled={savingInventory || loading}
            >
              {savingInventory ? "Guardando..." : "Guardar cambios"}
            </Button>
          )}
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              type="number"
              label="Stock mínimo general"
              value={getInventoryNumber(
                "inventario.stock_minimo_general",
                5,
              )}
              disabled={!canManageInventorySettings}
              onChange={(e) =>
                updateInventoryLocal(
                  "inventario.stock_minimo_general",
                  Number(e.target.value || 0),
                )
              }
              inputProps={{ min: 0 }}
              helperText="Se usará como valor sugerido al crear nuevas variantes."
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1,
                mt: 1,
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={getInventoryBool("inventario.aplicar_stock_minimo_en_nuevos_productos", true)}
                    disabled={!canManageInventorySettings}
                    onChange={(e) => updateInventoryLocal("inventario.aplicar_stock_minimo_en_nuevos_productos", e.target.checked)}
                  />
                }
                label="Usar el stock mínimo general en productos nuevos"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getInventoryBool("inventario.motivo_obligatorio_ajuste", true)}
                    disabled={!canManageInventorySettings}
                    onChange={(e) => updateInventoryLocal("inventario.motivo_obligatorio_ajuste", e.target.checked)}
                  />
                }
                label="Pedir un motivo en cada ajuste de inventario"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getInventoryBool(
                      "inventario.mostrar_alertas_bajo_stock",
                      true,
                    )}
                    disabled={!canManageInventorySettings}
                    onChange={(e) =>
                      updateInventoryLocal(
                        "inventario.mostrar_alertas_bajo_stock",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Mostrar alertas de bajo stock"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getInventoryBool(
                      "inventario.alertar_productos_sin_imagen",
                      true,
                    )}
                    disabled={!canManageInventorySettings}
                    onChange={(e) =>
                      updateInventoryLocal(
                        "inventario.alertar_productos_sin_imagen",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Alertar productos sin imagen"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getInventoryBool(
                      "inventario.alertar_productos_sin_categoria",
                      true,
                    )}
                    disabled={!canManageInventorySettings}
                    onChange={(e) =>
                      updateInventoryLocal(
                        "inventario.alertar_productos_sin_categoria",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Alertar productos sin categoría"
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </TabPanel>
  );
}
