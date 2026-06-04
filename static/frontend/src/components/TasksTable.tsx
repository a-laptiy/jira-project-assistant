import { useState } from 'react';
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Chip,
  Avatar,
  Box,
  Typography,
  Button,
  Tooltip,
  Stack,
  CircularProgress,
  Alert,
  Skeleton,
} from '@mui/material';
import BuildIcon from '@mui/icons-material/Build';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useStore } from '../store';
import { detectProblems, daysUntilDue } from '../domain';
import { HIGHLIGHT } from '../theme';
import { Issue, ProblemType } from '../types';
import { FixDialog } from './FixDialog';

const PRIORITY_COLOR: Record<string, string> = {
  highest: '#CD1317',
  high: '#DE350B',
  medium: '#FF8B00',
  low: '#0065FF',
  lowest: '#2684FF',
};

function StatusChip({ name, category }: { name: string; category: string }) {
  const c = category.toLowerCase();
  const color =
    c === 'done' ? 'success' : c === 'in progress' ? 'info' : 'default';
  return <Chip size="small" label={name} color={color} variant="outlined" />;
}

export function TasksTable() {
  const issues = useStore((s) => s.issues);
  const boardState = useStore((s) => s.boardState);
  const selectedProjectKey = useStore((s) => s.selectedProjectKey);
  const rowBusy = useStore((s) => s.rowBusy);
  const loadBoard = useStore((s) => s.loadBoard);

  const [fix, setFix] = useState<{ issue: Issue; problem: ProblemType } | null>(
    null,
  );

  if (!selectedProjectKey) {
    return <Alert severity="info">Select a project to view its issues.</Alert>;
  }

  if (boardState.error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => loadBoard()}>
            Retry
          </Button>
        }
      >
        {boardState.error}
      </Alert>
    );
  }

  if (boardState.loading && issues.length === 0) {
    return (
      <Stack spacing={1}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={40} />
        ))}
      </Stack>
    );
  }

  if (issues.length === 0) {
    return <Alert severity="info">This project has no issues.</Alert>;
  }

  return (
    <>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Key</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Summary</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Assignee</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Priority</TableCell>
              <TableCell sx={{ fontWeight: 600 }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {issues.map((issue) => {
              const problems = detectProblems(issue);
              const primary = problems[0];
              const bg = primary ? HIGHLIGHT[primary] : undefined;
              const days = daysUntilDue(issue);
              const busy = Boolean(rowBusy[issue.key]);
              return (
                <TableRow key={issue.key} hover sx={{ backgroundColor: bg }}>
                  <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {issue.key}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" sx={{ maxWidth: 420 }} noWrap>
                        {issue.summary}
                      </Typography>
                      {problems.includes('unassigned') && (
                        <Tooltip title="No assignee">
                          <PersonOffIcon color="error" fontSize="small" />
                        </Tooltip>
                      )}
                      {problems.includes('lowPriorityDueSoon') && (
                        <Tooltip
                          title={`Low priority, due in ${days} day(s)`}
                        >
                          <ScheduleIcon color="warning" fontSize="small" />
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <StatusChip
                      name={issue.status.name}
                      category={issue.status.category}
                    />
                  </TableCell>
                  <TableCell>
                    {issue.assignee ? (
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar
                          src={issue.assignee.avatarUrl}
                          sx={{ width: 24, height: 24 }}
                        >
                          {issue.assignee.displayName.charAt(0)}
                        </Avatar>
                        <Typography variant="body2" noWrap>
                          {issue.assignee.displayName}
                        </Typography>
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="error">
                        Unassigned
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {issue.priority ? (
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor:
                              PRIORITY_COLOR[
                                issue.priority.name.toLowerCase()
                              ] ?? 'grey.500',
                          }}
                        />
                        <Typography variant="body2">
                          {issue.priority.name}
                        </Typography>
                      </Stack>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {primary ? (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={
                          busy ? (
                            <CircularProgress size={14} />
                          ) : (
                            <BuildIcon />
                          )
                        }
                        disabled={busy}
                        onClick={() => setFix({ issue, problem: primary })}
                      >
                        Fix
                      </Button>
                    ) : (
                      <Typography variant="caption" color="text.disabled">
                        —
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <FixDialog
        open={Boolean(fix)}
        issue={fix?.issue ?? null}
        problem={fix?.problem ?? null}
        onClose={() => setFix(null)}
      />
    </>
  );
}
