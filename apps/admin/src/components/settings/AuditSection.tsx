import { useCallback, useEffect, useRef, useState } from "react";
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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  FormControlLabel,
  Switch,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import styles from "../../../styles/AdminSettings.module.css";
import {
  auditLogsService,
  nombreArea,
  type AuditLog,
} from "@admin/services/auditLogs.service";
import { TabPanel } from "./TabPanel";
import { formatDateTime } from "./formatDateTime";

type AuditSectionProps = { tabValue: number };

const SIN_FILTROS = { q: "", modulo: "", desde: "", hasta: "", tecnicos: false };

export function AuditSection({ tabValue }: AuditSectionProps) {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [modulos, setModulos] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openAuditLogModal, setOpenAuditLogModal] = useState(false);
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(
    null,
  );
  const peticion = useRef(0);
  const activa = tabValue === 6;

  const cargar = useCallback(
    async (offset = 0) => {
      const actual = ++peticion.current;
      setCargando(true);
      setError(null);
      try {
        const pagina = await auditLogsService.buscar({ ...filtros, q: filtros.q.trim(), offset });
        if (actual !== peticion.current) return;
        setAuditLogs((prev) => (offset ? [...prev, ...pagina.items] : pagina.items));
        setTotal(pagina.total);
      } catch (err) {
        if (actual !== peticion.current) return;
        setError(err instanceof Error ? err.message : "No se pudo cargar la bitácora.");
      } finally {
        if (actual === peticion.current) setCargando(false);
      }
    },
    [filtros],
  );

  useEffect(() => {
    if (!activa) return;
    const espera = setTimeout(() => void cargar(), 300);
    return () => clearTimeout(espera);
  }, [activa, cargar]);

  useEffect(() => {
    if (!activa) return;
    auditLogsService.getModulos().then(setModulos).catch(() => setModulos([]));
  }, [activa]);

  const filtrar = (cambio: Partial<typeof SIN_FILTROS>) => setFiltros((prev) => ({ ...prev, ...cambio }));

  const openAuditDetail = (log: AuditLog) => {
    setSelectedAuditLog(log);
    setOpenAuditLogModal(true);
  };

  return (
    <>
      <TabPanel value={tabValue} index={6}>
        <Paper className={styles.paperPadded}>
          <Box className={styles.sectionHeader}>
            <Box>
              <Typography variant="h6" className={styles.paperTitlePink}>
                Bitácora de actividades
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Revisa qué cambios importantes se han realizado en la tienda,
                quién los hizo y cuándo ocurrieron.
              </Typography>
            </Box>

            <Button
              variant="outlined"
              className={styles.outlinedPinkBtn}
              onClick={() => void cargar()}
              disabled={cargando}
            >
              {cargando ? "Cargando..." : "Recargar"}
            </Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Buscar actividad"
                value={filtros.q}
                onChange={(event) => filtrar({ q: event.target.value })}
                placeholder="Correo o actividad"
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <FormControl fullWidth>
                <InputLabel id="bitacora-area">Área</InputLabel>
                <Select
                  labelId="bitacora-area"
                  value={filtros.modulo}
                  label="Área"
                  onChange={(event) => filtrar({ modulo: event.target.value })}
                >
                  <MenuItem value="">Todas las áreas</MenuItem>
                  {modulos.map((modulo) => (
                    <MenuItem key={modulo} value={modulo}>
                      {nombreArea(modulo)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {(["desde", "hasta"] as const).map((campo) => (
              <Grid key={campo} size={{ xs: 6, md: 2 }}>
                <TextField
                  fullWidth
                  type="date"
                  label={campo === "desde" ? "Desde" : "Hasta"}
                  value={filtros[campo]}
                  onChange={(event) => filtrar({ [campo]: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
            ))}

            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={
                  <Switch checked={filtros.tecnicos} onChange={(event) => filtrar({ tecnicos: event.target.checked })} />
                }
                label="Incluir registros técnicos de la base de datos"
              />
            </Grid>
          </Grid>

          {error ? (
            <Alert severity="error" className={styles.alert}>
              {error}
            </Alert>
          ) : auditLogs.length === 0 ? (
            <Alert severity="info" className={styles.alert}>
              {cargando ? "Cargando actividades…" : "No hay actividades con estos filtros."}
            </Alert>
          ) : (
            <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} aria-live="polite">
              {auditLogs.length} de {total} actividades
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow className={styles.tableHeadRow}>
                    <TableCell className={styles.th}>Fecha</TableCell>
                    <TableCell className={styles.th}>Responsable</TableCell>
                    <TableCell className={styles.th}>Actividad</TableCell>
                    <TableCell className={styles.th}>Área</TableCell>
                    <TableCell className={styles.th}>Resumen</TableCell>
                    <TableCell className={styles.th} align="center">
                      Detalle
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow
                      key={log.id}
                      hover
                      className={styles.tableRowHover}
                    >
                      <TableCell>
                        <Typography variant="body2">
                          {formatDateTime(log.createdAt)}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {log.responsible}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {log.title.charAt(0).toUpperCase() +
                            log.title.slice(1)}
                        </Typography>
                        {log.technical && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Registro técnico
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={log.area}
                          size="small"
                          className={styles.chipSystem}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">{log.summary}</Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Button
                          size="small"
                          variant="outlined"
                          className={styles.outlinedPinkBtn}
                          onClick={() => openAuditDetail(log)}
                        >
                          Ver detalle
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {auditLogs.length < total && (
              <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
                <Button
                  variant="outlined"
                  className={styles.outlinedPinkBtn}
                  disabled={cargando}
                  onClick={() => void cargar(auditLogs.length)}
                >
                  Ver anteriores
                </Button>
              </Box>
            )}
            </>
          )}
        </Paper>
      </TabPanel>

      <Dialog
        open={openAuditLogModal}
        onClose={() => {
          setOpenAuditLogModal(false);
          setSelectedAuditLog(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle className={styles.dialogTitle}>
          Detalle de actividad
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          {selectedAuditLog && (
            <Box>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Actividad
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {selectedAuditLog.title.charAt(0).toUpperCase() +
                      selectedAuditLog.title.slice(1)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Responsable
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {selectedAuditLog.responsible}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Fecha
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {formatDateTime(selectedAuditLog.createdAt)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Área afectada
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {selectedAuditLog.area}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary">
                    Qué pasó
                  </Typography>
                  <Typography variant="body2">
                    {selectedAuditLog.summary}
                  </Typography>
                </Grid>
              </Grid>

              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Información adicional
              </Typography>

              {selectedAuditLog.metadata ? (
                <Box
                  component="pre"
                  sx={{
                    p: 2,
                    bgcolor: "#fafafa",
                    border: "1px solid #eee",
                    borderRadius: 2,
                    overflow: "auto",
                    maxHeight: 320,
                    fontSize: 13,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {JSON.stringify(selectedAuditLog.metadata, null, 2)}
                </Box>
              ) : (
                <Alert severity="info" className={styles.alert}>
                  Esta actividad no tiene información adicional para mostrar.
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button
            className={styles.btnGhost}
            onClick={() => {
              setOpenAuditLogModal(false);
              setSelectedAuditLog(null);
            }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
