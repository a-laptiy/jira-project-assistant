import { useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItemButton,
  ListItemAvatar,
  Avatar,
  ListItemText,
  Radio,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useStore } from '../store';
import { Issue, ProblemType, JiraUser, IssuePriority } from '../types';
import { daysUntilDue } from '../domain';

interface Props {
  open: boolean;
  issue: Issue | null;
  problem: ProblemType | null;
  onClose: () => void;
}

// Target priorities offered when raising a low-priority issue.
const RAISE_TARGETS = ['Medium', 'High'];

export function FixDialog({ open, issue, problem, onClose }: Props) {
  const members = useStore((s) => s.members);
  const priorities = useStore((s) => s.priorities);
  const assignIssue = useStore((s) => s.assignIssue);
  const raisePriority = useStore((s) => s.raisePriority);
  const rowBusy = useStore((s) => (issue ? s.rowBusy[issue.key] : false));

  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<string>('Medium');

  const activeMembers = useMemo(
    () => members.filter((m) => m.active),
    [members],
  );

  const availablePriorities = useMemo<IssuePriority[]>(
    () =>
      RAISE_TARGETS.map((name) =>
        priorities.find((p) => p.name.toLowerCase() === name.toLowerCase()),
      ).filter((p): p is IssuePriority => Boolean(p)),
    [priorities],
  );

  if (!issue || !problem) return null;

  const handleAssign = async () => {
    const member = members.find((m) => m.accountId === selectedAccount);
    if (!member) return;
    onClose();
    await assignIssue(issue.key, member);
  };

  const handleRaise = async () => {
    const priority =
      availablePriorities.find((p) => p.name === selectedPriority) ??
      availablePriorities[0];
    if (!priority) return;
    onClose();
    await raisePriority(issue.key, priority);
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {problem === 'unassigned' ? (
        <UnassignedFix
          issue={issue}
          members={activeMembers}
          selected={selectedAccount}
          onSelect={setSelectedAccount}
        />
      ) : (
        <PriorityFix
          issue={issue}
          targets={availablePriorities}
          selected={selectedPriority}
          onSelect={setSelectedPriority}
        />
      )}

      <DialogActions>
        <Button onClick={onClose} disabled={rowBusy}>
          Cancel
        </Button>
        {problem === 'unassigned' ? (
          <Button
            variant="contained"
            disabled={!selectedAccount || rowBusy}
            onClick={handleAssign}
            startIcon={rowBusy ? <CircularProgress size={16} /> : undefined}
          >
            Assign
          </Button>
        ) : (
          <Button
            variant="contained"
            disabled={availablePriorities.length === 0 || rowBusy}
            onClick={handleRaise}
            startIcon={rowBusy ? <CircularProgress size={16} /> : undefined}
          >
            Raise priority
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

function UnassignedFix({
  issue,
  members,
  selected,
  onSelect,
}: {
  issue: Issue;
  members: JiraUser[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <>
      <DialogTitle>Assign {issue.key}</DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {members.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <Alert severity="info">No active assignable members found.</Alert>
          </Box>
        ) : (
          <List dense disablePadding>
            {members.map((m) => (
              <ListItemButton
                key={m.accountId}
                selected={selected === m.accountId}
                onClick={() => onSelect(m.accountId)}
              >
                <Radio edge="start" checked={selected === m.accountId} tabIndex={-1} />
                <ListItemAvatar>
                  <Avatar src={m.avatarUrl} sx={{ width: 28, height: 28 }}>
                    {m.displayName.charAt(0)}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={m.displayName} />
              </ListItemButton>
            ))}
          </List>
        )}
      </DialogContent>
    </>
  );
}

function PriorityFix({
  issue,
  targets,
  selected,
  onSelect,
}: {
  issue: Issue;
  targets: IssuePriority[];
  selected: string;
  onSelect: (name: string) => void;
}) {
  const days = daysUntilDue(issue);
  return (
    <>
      <DialogTitle>Raise priority of {issue.key}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Current priority <strong>{issue.priority?.name ?? '—'}</strong>
          {days !== null && (
            <>
              {' '}· due in <strong>{days}</strong> day(s)
            </>
          )}
          . Raise it to keep the deadline on track.
        </Typography>
        {targets.length === 0 ? (
          <Alert severity="warning" sx={{ mt: 1 }}>
            Could not find Medium/High priorities in this Jira instance.
          </Alert>
        ) : (
          <ToggleButtonGroup
            exclusive
            value={selected}
            onChange={(_, v) => v && onSelect(v)}
            sx={{ mt: 1 }}
          >
            {targets.map((p) => (
              <ToggleButton key={p.id} value={p.name}>
                {p.name}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        )}
      </DialogContent>
    </>
  );
}
