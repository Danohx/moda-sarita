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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import styles from "../../../styles/AdminSettings.module.css";
import {
  auditLogsService,
  type AuditLog,
} from "@admin/services/auditLogs.service";
import { TabPanel } from "./TabPanel";
import type { SetState } from "./types";
import { formatDateTime } from "./formatDateTime";

type AuditSectionProps = {
  tabValue: number;
  auditLogs: AuditLog[];
  setAuditLogs: SetState<AuditLog[]>;
  canViewAudit: boolean;
  loading: boolean;
  setError: SetState<string | null>;
};

export function AuditSection({
  tabValue,
  auditLogs,
  setAuditLogs,
  canViewAudit,
  loading,
  setError,
}: AuditSectionProps) {
  const [savingAuditLogs, setSavingAuditLogs] = useState(false);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditAreaFilter, setAuditAreaFilter] = useState("TODAS");
  const [openAuditLogModal, setOpenAuditLogModal] = useState(false);
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(
    null,
  );

  const auditAreas = useMemo(() => {
    return Array.from(new Set(auditLogs.map((log) => log.area))).sort();
  }, [auditLogs]);

  const filteredAuditLogs = useMemo(() => {
    const search = auditSearch.trim().toLowerCase();

    return auditLogs.filter((log) => {
      const matchesArea =
        auditAreaFilter === "TODAS" || log.area === auditAreaFilter;

      const searchText = [log.responsible, log.title, log.area, log.summary]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !search || searchText.includes(search);

      return matchesArea && matchesSearch;
    });
  }, [auditAreaFilter, auditLogs, auditSearch]);

  const reloadAuditLogs = async () => {
    if (!canViewAudit) {
      setError("No tienes permiso para consultar la bitácora.");
      return;
    }

    setSavingAuditLogs(true);
    setError(null);

    try {
      const data = await auditLogsService.getAll();
      setAuditLogs(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo cargar la bitácora.",
      );
    } finally {
      setSavingAuditLogs(false);
    }
  };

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
              onClick={() => reloadAuditLogs()}
              disabled={savingAuditLogs || loading}
            >
              {savingAuditLogs ? "Recargando..." : "Recargar"}
            </Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <TextField
                fullWidth
                label="Buscar actividad"
                value={auditSearch}
                onChange={(event) => setAuditSearch(event.target.value)}
                placeholder="Buscar por responsable, actividad, área o detalle"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Área</InputLabel>
                <Select
                  value={auditAreaFilter}
                  label="Área"
                  onChange={(event) =>
                    setAuditAreaFilter(String(event.target.value))
                  }
                >
                  <MenuItem value="TODAS">Todas las áreas</MenuItem>
                  {auditAreas.map((area) => (
                    <MenuItem key={area} value={area}>
                      {area}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {filteredAuditLogs.length === 0 ? (
            <Alert severity="info" className={styles.alert}>
              No hay actividades para mostrar con los filtros actuales.
            </Alert>
          ) : (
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
                  {filteredAuditLogs.map((log) => (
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
