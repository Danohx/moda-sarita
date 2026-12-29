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
import { ParametrosForm } from "./ParametrosForm";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";

type StoreSectionProps = {
  tabValue: number;
  parametros: ConfigParametro[];
  onParametros: (guardados: ConfigParametro[]) => void;
  ticketParams: ConfigParametro[];
  setTicketParams: SetState<ConfigParametro[]>;
  canManageStoreSettings: boolean;
  loading: boolean;
  setError: SetState<string | null>;
};

const DATOS_PUBLICOS = [
  "tienda.telefono",
  "tienda.whatsapp",
  "tienda.email_contacto",
  "tienda.redes_sociales",
  "tienda.direccion",
  "tienda.horario_atencion",
];

export function StoreSection({
  tabValue,
  parametros,
  onParametros,
  ticketParams,
  setTicketParams,
  canManageStoreSettings,
  loading,
  setError,
}: StoreSectionProps) {
  const [savingTicket, setSavingTicket] = useState(false);

  const updateTicketLocal = (
    clave: Parameters<typeof configuracionService.updateLocalParam>[1],
    valor: unknown,
  ) => {
    setTicketParams((prev) =>
      configuracionService.updateLocalParam(prev, clave, valor),
    );
  };

  const saveTicketParams = async () => {
    if (!canManageStoreSettings) {
      setError("No tienes permiso para modificar los datos de la tienda.");
      return;
    }

    setSavingTicket(true);
    setError(null);

    try {
      await configuracionService.saveTicketParams(ticketParams);
      const freshParams = await configuracionService.getTicketParams();
      setTicketParams(freshParams);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los datos de la tienda.",
      );
    } finally {
      setSavingTicket(false);
    }
  };

  const getTicketValue = (
    clave: Parameters<typeof configuracionService.getParamText>[1],
    fallback = "",
  ) => configuracionService.getParamText(ticketParams, clave, fallback);

  const getTicketBool = (
    clave: Parameters<typeof configuracionService.getParamBool>[1],
    fallback = false,
  ) => configuracionService.getParamBool(ticketParams, clave, fallback);

  const getTicketNumber = (
    clave: Parameters<typeof configuracionService.getParamNumber>[1],
    fallback = 0,
  ) => configuracionService.getParamNumber(ticketParams, clave, fallback);

  return (
    <TabPanel value={tabValue} index={3}>
      <ParametrosForm
        titulo="Datos de contacto en la tienda en línea"
        descripcion="Se muestran en el pie de página, en Contacto y en los avisos de pago."
        claves={DATOS_PUBLICOS}
        parametros={parametros}
        puedeEditar={canManageStoreSettings}
        onGuardado={onParametros}
      />
      <Paper className={styles.paperPadded}>
        <Box className={styles.sectionHeader}>
          <Box>
            <Typography variant="h6" className={styles.paperTitlePink}>
              Ticket de venta
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Datos y textos que se imprimen en los tickets.
            </Typography>
          </Box>

          {canManageStoreSettings && (
            <Button
              variant="contained"
              className={styles.primaryBtn}
              onClick={saveTicketParams}
              disabled={savingTicket || loading}
            >
              {savingTicket ? "Guardando..." : "Guardar cambios"}
            </Button>
          )}
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Nombre de la tienda"
              value={getTicketValue("ticket.nombre_tienda", "Moda Sarita")}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal("ticket.nombre_tienda", e.target.value)
              }
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Teléfono"
              value={getTicketValue("ticket.telefono", "")}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal("ticket.telefono", e.target.value)
              }
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Dirección"
              value={getTicketValue("ticket.direccion", "")}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal("ticket.direccion", e.target.value)
              }
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Mensaje final del ticket"
              value={getTicketValue(
                "ticket.mensaje_final",
                "Gracias por su compra",
              )}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal("ticket.mensaje_final", e.target.value)
              }
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Política de cambios"
              value={getTicketValue("ticket.politica_cambios", "")}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal("ticket.politica_cambios", e.target.value)
              }
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Política de apartado"
              value={getTicketValue("ticket.politica_apartado", "")}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal(
                  "ticket.politica_apartado",
                  e.target.value,
                )
              }
            />
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              type="number"
              label="Ancho del ticket (mm)"
              value={getTicketNumber("ticket.ancho_mm", 80)}
              disabled={!canManageStoreSettings}
              onChange={(e) =>
                updateTicketLocal(
                  "ticket.ancho_mm",
                  Number(e.target.value || 80),
                )
              }
              inputProps={{ min: 58, max: 80 }}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                height: "100%",
                alignItems: "center",
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={getTicketBool("ticket.mostrar_cliente", true)}
                    disabled={!canManageStoreSettings}
                    onChange={(e) =>
                      updateTicketLocal(
                        "ticket.mostrar_cliente",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Mostrar cliente"
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={getTicketBool("ticket.mostrar_vendedor", true)}
                    disabled={!canManageStoreSettings}
                    onChange={(e) =>
                      updateTicketLocal(
                        "ticket.mostrar_vendedor",
                        e.target.checked,
                      )
                    }
                  />
                }
                label="Mostrar vendedor"
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </TabPanel>
  );
}
