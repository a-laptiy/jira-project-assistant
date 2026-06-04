import { useEffect, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Tabs,
  Tab,
  Container,
  Snackbar,
  Alert,
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import { useStore } from './store';
import { ControlPanel } from './components/ControlPanel';
import { TasksTable } from './components/TasksTable';
import { TeamTab } from './components/TeamTab';

export default function App() {
  const [tab, setTab] = useState(0);
  const loadProjects = useStore((s) => s.loadProjects);
  const toast = useStore((s) => s.toast);
  const clearToast = useStore((s) => s.clearToast);
  const selectedProjectKey = useStore((s) => s.selectedProjectKey);
  const loadTeam = useStore((s) => s.loadTeam);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Lazily load team data when the Team tab is first opened for a project.
  useEffect(() => {
    if (tab === 1 && selectedProjectKey) loadTeam();
  }, [tab, selectedProjectKey, loadTeam]);

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      <AppBar position="static" elevation={0} color="primary">
        <Toolbar variant="dense">
          <AssignmentTurnedInIcon sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Jira Project Assistant
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 2 }}>
        <ControlPanel />

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 2 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="Tasks" />
            <Tab label="Team" />
          </Tabs>
        </Box>

        <Box sx={{ pt: 2 }}>
          {tab === 0 && <TasksTable />}
          {tab === 1 && <TeamTab />}
        </Box>
      </Container>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={clearToast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {toast ? (
          <Alert
            severity={toast.severity}
            onClose={clearToast}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
