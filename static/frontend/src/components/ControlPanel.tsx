import { useMemo, useState } from 'react';
import {
  Paper,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Stack,
  Typography,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import { useStore } from '../store';
import { ConfirmDialog } from './ConfirmDialog';

function StatChip({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: 'default' | 'error' | 'warning' | 'success' | 'info';
}) {
  return (
    <Chip
      label={
        <span>
          <strong>{value}</strong> {label}
        </span>
      }
      color={color}
      variant={color && color !== 'default' ? 'filled' : 'outlined'}
      size="small"
    />
  );
}

export function ControlPanel() {
  const projects = useStore((s) => s.projects);
  const selectedProjectKey = useStore((s) => s.selectedProjectKey);
  const selectProject = useStore((s) => s.selectProject);
  const projectsState = useStore((s) => s.projectsState);
  const stats = useStore((s) => s.stats);
  const boardState = useStore((s) => s.boardState);
  const autoAssign = useStore((s) => s.autoAssignUnassigned);
  const autoAssignState = useStore((s) => s.autoAssignState);

  const [confirmOpen, setConfirmOpen] = useState(false);

  const unassigned = stats?.unassigned ?? 0;

  const confirmMessage = useMemo(
    () =>
      `This will assign ${unassigned} unassigned issue(s) to random active project members. Continue?`,
    [unassigned],
  );

  const handleConfirm = async () => {
    await autoAssign();
    setConfirmOpen(false);
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ md: 'center' }}
        justifyContent="space-between"
      >
        <FormControl size="small" sx={{ minWidth: 240 }}>
          <InputLabel id="project-select-label">Project</InputLabel>
          <Select
            labelId="project-select-label"
            label="Project"
            value={selectedProjectKey ?? ''}
            disabled={projectsState.loading || projects.length === 0}
            onChange={(e) => selectProject(e.target.value)}
          >
            {projects.map((p) => (
              <MenuItem key={p.key} value={p.key}>
                {p.name} ({p.key})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box sx={{ flexGrow: 1 }}>
          {boardState.loading ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={16} />
              <Typography variant="body2" color="text.secondary">
                Loading statistics…
              </Typography>
            </Stack>
          ) : stats ? (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <StatChip label="total" value={stats.total} />
              <StatChip label="to do" value={stats.toDo} />
              <StatChip label="in progress" value={stats.inProgress} color="info" />
              <StatChip label="done" value={stats.done} color="success" />
              <StatChip label="unassigned" value={stats.unassigned} color="error" />
              <StatChip
                label="low prio · due soon"
                value={stats.lowPriorityDueSoon}
                color="warning"
              />
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {projectsState.error ?? 'Select a project to begin.'}
            </Typography>
          )}
        </Box>

        <Tooltip
          title={
            unassigned === 0 ? 'No unassigned issues to assign' : ''
          }
        >
          <span>
            <Button
              variant="contained"
              startIcon={
                autoAssignState.loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <AutoFixHighIcon />
                )
              }
              disabled={
                unassigned === 0 ||
                autoAssignState.loading ||
                boardState.loading
              }
              onClick={() => setConfirmOpen(true)}
            >
              Auto-assign unassigned
            </Button>
          </span>
        </Tooltip>
      </Stack>

      <ConfirmDialog
        open={confirmOpen}
        title="Auto-assign unassigned issues"
        message={confirmMessage}
        confirmLabel="Assign"
        loading={autoAssignState.loading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </Paper>
  );
}
