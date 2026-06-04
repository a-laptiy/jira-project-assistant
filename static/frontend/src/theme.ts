import { createTheme } from '@mui/material/styles';

// Atlassian-ish palette so the app blends into Jira.
export const theme = createTheme({
  palette: {
    primary: { main: '#0052CC' },
    secondary: { main: '#6554C0' },
    error: { main: '#DE350B' },
    warning: { main: '#FF8B00' },
    success: { main: '#00875A' },
    background: { default: '#FAFBFC' },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontSize: 13,
  },
  components: {
    MuiTableCell: { styleOverrides: { root: { paddingTop: 8, paddingBottom: 8 } } },
  },
});

// Row highlight colors keyed to problem type.
export const HIGHLIGHT = {
  unassigned: 'rgba(222, 53, 11, 0.08)',
  lowPriorityDueSoon: 'rgba(255, 139, 0, 0.10)',
} as const;
