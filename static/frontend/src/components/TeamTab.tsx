import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Avatar,
  Stack,
  Typography,
  Chip,
  LinearProgress,
  Box,
  Button,
  Alert,
  Skeleton,
  Tooltip,
} from '@mui/material';
import { useStore } from '../store';

/** Activity = share of a member's issues touched within the activity window. */
function activityRatio(active: number, assigned: number): number {
  if (assigned === 0) return 0;
  return Math.round((active / assigned) * 100);
}

export function TeamTab() {
  const team = useStore((s) => s.team);
  const teamState = useStore((s) => s.teamState);
  const selectedProjectKey = useStore((s) => s.selectedProjectKey);
  const loadTeam = useStore((s) => s.loadTeam);

  if (!selectedProjectKey) {
    return <Alert severity="info">Select a project to view its team.</Alert>;
  }

  if (teamState.error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => loadTeam()}>
            Retry
          </Button>
        }
      >
        {teamState.error}
      </Alert>
    );
  }

  if (teamState.loading && team.length === 0) {
    return (
      <Stack spacing={1}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={44} />
        ))}
      </Stack>
    );
  }

  if (team.length === 0) {
    return <Alert severity="info">No team members found for this project.</Alert>;
  }

  const maxAssigned = Math.max(...team.map((m) => m.assignedCount), 1);

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Member</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 600 }} align="right">
              Assigned
            </TableCell>
            <TableCell sx={{ fontWeight: 600 }} align="right">
              Done
            </TableCell>
            <TableCell sx={{ fontWeight: 600, width: 220 }}>
              <Tooltip title="Issues updated in the last 14 days vs. total assigned">
                <span>Activity</span>
              </Tooltip>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {team.map((m) => {
            const ratio = activityRatio(m.activeCount, m.assignedCount);
            return (
              <TableRow key={m.accountId} hover>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar src={m.avatarUrl} sx={{ width: 28, height: 28 }}>
                      {m.displayName.charAt(0)}
                    </Avatar>
                    <Typography variant="body2">{m.displayName}</Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={m.active ? 'Active' : 'Inactive'}
                    color={m.active ? 'success' : 'default'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end">
                    <Box sx={{ width: 60 }}>
                      <LinearProgress
                        variant="determinate"
                        value={(m.assignedCount / maxAssigned) * 100}
                      />
                    </Box>
                    <Typography variant="body2">{m.assignedCount}</Typography>
                  </Stack>
                </TableCell>
                <TableCell align="right">{m.doneCount}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Box sx={{ flexGrow: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        color={ratio >= 50 ? 'success' : ratio > 0 ? 'warning' : 'inherit'}
                        value={ratio}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {m.activeCount}/{m.assignedCount} recent
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
