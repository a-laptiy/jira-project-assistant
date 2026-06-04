import { create } from 'zustand';
import { bridge } from './api/bridge';
import { computeStats } from './domain';
import {
  ProjectSummary,
  Issue,
  ProjectStats,
  TeamMember,
  JiraUser,
  IssuePriority,
  AutoAssignResult,
} from './types';

/** Generic async flag bundle reused across slices. */
interface AsyncState {
  loading: boolean;
  error: string | null;
}

interface StoreState {
  // Projects
  projects: ProjectSummary[];
  selectedProjectKey: string | null;
  projectsState: AsyncState;

  // Board (issues + stats)
  issues: Issue[];
  stats: ProjectStats | null;
  boardState: AsyncState;

  // Team
  team: TeamMember[];
  teamState: AsyncState;

  // Reference data
  members: JiraUser[];
  priorities: IssuePriority[];

  // Per-issue action flags (issueKey -> loading)
  rowBusy: Record<string, boolean>;
  autoAssignState: AsyncState;

  // Toast / snackbar
  toast: { message: string; severity: 'success' | 'error' | 'info' } | null;

  // Actions
  loadProjects: () => Promise<void>;
  selectProject: (key: string) => Promise<void>;
  loadBoard: (key?: string) => Promise<void>;
  loadTeam: (key?: string) => Promise<void>;
  ensureReferenceData: () => Promise<void>;
  assignIssue: (issueKey: string, member: JiraUser) => Promise<void>;
  raisePriority: (issueKey: string, priority: IssuePriority) => Promise<void>;
  autoAssignUnassigned: () => Promise<AutoAssignResult | null>;
  showToast: (
    message: string,
    severity?: 'success' | 'error' | 'info',
  ) => void;
  clearToast: () => void;
}

const idle: AsyncState = { loading: false, error: null };

export const useStore = create<StoreState>((set, get) => ({
  projects: [],
  selectedProjectKey: null,
  projectsState: { ...idle },

  issues: [],
  stats: null,
  boardState: { ...idle },

  team: [],
  teamState: { ...idle },

  members: [],
  priorities: [],

  rowBusy: {},
  autoAssignState: { ...idle },

  toast: null,

  showToast: (message, severity = 'info') => set({ toast: { message, severity } }),
  clearToast: () => set({ toast: null }),

  loadProjects: async () => {
    set({ projectsState: { loading: true, error: null } });
    try {
      const projects = await bridge.getProjects();
      set({ projects, projectsState: { ...idle } });
      const current = get().selectedProjectKey;
      if (!current && projects.length > 0) {
        await get().selectProject(projects[0].key);
      }
    } catch (e) {
      set({
        projectsState: { loading: false, error: errMsg(e) },
      });
    }
  },

  selectProject: async (key) => {
    set({
      selectedProjectKey: key,
      issues: [],
      stats: null,
      team: [],
      members: [],
    });
    await Promise.all([
      get().loadBoard(key),
      get().ensureReferenceData(),
    ]);
  },

  loadBoard: async (key) => {
    const projectKey = key ?? get().selectedProjectKey;
    if (!projectKey) return;
    set({ boardState: { loading: true, error: null } });
    try {
      const { issues, stats } = await bridge.getBoard(projectKey);
      set({ issues, stats, boardState: { ...idle } });
    } catch (e) {
      set({ boardState: { loading: false, error: errMsg(e) } });
    }
  },

  loadTeam: async (key) => {
    const projectKey = key ?? get().selectedProjectKey;
    if (!projectKey) return;
    set({ teamState: { loading: true, error: null } });
    try {
      const team = await bridge.getTeam(projectKey);
      set({ team, teamState: { ...idle } });
    } catch (e) {
      set({ teamState: { loading: false, error: errMsg(e) } });
    }
  },

  ensureReferenceData: async () => {
    const projectKey = get().selectedProjectKey;
    if (!projectKey) return;
    try {
      const [members, priorities] = await Promise.all([
        get().members.length ? get().members : bridge.getAssignableUsers(projectKey),
        get().priorities.length ? get().priorities : bridge.getPriorities(),
      ]);
      set({ members, priorities });
    } catch (e) {
      get().showToast(`Failed to load reference data: ${errMsg(e)}`, 'error');
    }
  },

  assignIssue: async (issueKey, member) => {
    const prev = get().issues;
    // Optimistic update.
    const next = prev.map((i) =>
      i.key === issueKey ? { ...i, assignee: member } : i,
    );
    set({
      issues: next,
      stats: computeStats(next),
      rowBusy: { ...get().rowBusy, [issueKey]: true },
    });
    try {
      await bridge.assignIssue(issueKey, member.accountId);
      get().showToast(`${issueKey} assigned to ${member.displayName}`, 'success');
    } catch (e) {
      // Revert.
      set({ issues: prev, stats: computeStats(prev) });
      get().showToast(`Failed to assign ${issueKey}: ${errMsg(e)}`, 'error');
    } finally {
      clearRowBusy(set, get, issueKey);
    }
  },

  raisePriority: async (issueKey, priority) => {
    const prev = get().issues;
    const next = prev.map((i) =>
      i.key === issueKey ? { ...i, priority } : i,
    );
    set({
      issues: next,
      stats: computeStats(next),
      rowBusy: { ...get().rowBusy, [issueKey]: true },
    });
    try {
      await bridge.updatePriority(issueKey, priority.id);
      get().showToast(`${issueKey} priority set to ${priority.name}`, 'success');
    } catch (e) {
      set({ issues: prev, stats: computeStats(prev) });
      get().showToast(`Failed to update ${issueKey}: ${errMsg(e)}`, 'error');
    } finally {
      clearRowBusy(set, get, issueKey);
    }
  },

  autoAssignUnassigned: async () => {
    const projectKey = get().selectedProjectKey;
    if (!projectKey) return null;
    set({ autoAssignState: { loading: true, error: null } });
    try {
      const result = await bridge.autoAssignUnassigned(projectKey);
      set({ autoAssignState: { ...idle } });
      await get().loadBoard(projectKey);
      const n = result.assigned.length;
      const f = result.failed.length;
      get().showToast(
        f === 0
          ? `Auto-assigned ${n} issue(s)`
          : `Assigned ${n}, ${f} failed`,
        f === 0 ? 'success' : 'info',
      );
      return result;
    } catch (e) {
      set({ autoAssignState: { loading: false, error: errMsg(e) } });
      get().showToast(`Auto-assign failed: ${errMsg(e)}`, 'error');
      return null;
    }
  },
}));

function clearRowBusy(
  set: (partial: Partial<StoreState>) => void,
  get: () => StoreState,
  issueKey: string,
) {
  const busy = { ...get().rowBusy };
  delete busy[issueKey];
  set({ rowBusy: busy });
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
