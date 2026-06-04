/**
 * Mock bridge for local Vite dev-server (no Forge runtime available).
 * Switch bridge.ts to import from this file during local development.
 *
 * Simulates realistic latency and returns plausible fixture data.
 */

import {
  ProjectSummary,
  Issue,
  ProjectStats,
  TeamMember,
  JiraUser,
  IssuePriority,
  AutoAssignResult,
} from '../types';

const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const PRIORITIES: IssuePriority[] = [
  { id: '1', name: 'Highest' },
  { id: '2', name: 'High' },
  { id: '3', name: 'Medium' },
  { id: '4', name: 'Low' },
  { id: '5', name: 'Lowest' },
];

const MEMBERS: JiraUser[] = [
  { accountId: 'u1', displayName: 'Alice Smith', active: true },
  { accountId: 'u2', displayName: 'Bob Jones', active: true },
  { accountId: 'u3', displayName: 'Carol Doe', active: true },
  { accountId: 'u4', displayName: 'Dave (inactive)', active: false },
];

const PROJECTS: ProjectSummary[] = [
  { id: '10000', key: 'DEMO', name: 'Demo Project' },
  { id: '10001', key: 'OPS', name: 'Operations' },
];

const today = new Date();
const inDays = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
};

const ISSUES: Issue[] = [
  {
    key: 'DEMO-1',
    summary: 'Setup CI/CD pipeline',
    status: { name: 'In Progress', category: 'In Progress' },
    assignee: MEMBERS[0],
    priority: PRIORITIES[1],
    dueDate: inDays(15),
    updated: new Date().toISOString(),
  },
  {
    key: 'DEMO-2',
    summary: 'Fix login page bug',
    status: { name: 'To Do', category: 'To Do' },
    assignee: null, // 🔴 unassigned
    priority: PRIORITIES[2],
    dueDate: null,
    updated: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
  {
    key: 'DEMO-3',
    summary: 'Update documentation for API v2',
    status: { name: 'To Do', category: 'To Do' },
    assignee: null, // 🔴 unassigned
    priority: PRIORITIES[3], // Low
    dueDate: inDays(4), // 🟡 due soon
    updated: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    key: 'DEMO-4',
    summary: 'Refactor auth module',
    status: { name: 'To Do', category: 'To Do' },
    assignee: MEMBERS[1],
    priority: PRIORITIES[4], // Lowest
    dueDate: inDays(3), // 🟡 due soon
    updated: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    key: 'DEMO-5',
    summary: 'Deploy v2.0 to production',
    status: { name: 'Done', category: 'Done' },
    assignee: MEMBERS[2],
    priority: PRIORITIES[0],
    dueDate: inDays(-2),
    updated: new Date().toISOString(),
  },
  {
    key: 'DEMO-6',
    summary: 'Investigate memory leak in worker service',
    status: { name: 'In Progress', category: 'In Progress' },
    assignee: null, // 🔴 unassigned
    priority: PRIORITIES[1],
    dueDate: inDays(10),
    updated: new Date().toISOString(),
  },
];

const STATS: ProjectStats = {
  total: ISSUES.length,
  unassigned: ISSUES.filter((i) => !i.assignee && i.status.category !== 'Done').length,
  done: ISSUES.filter((i) => i.status.category === 'Done').length,
  inProgress: ISSUES.filter((i) => i.status.category === 'In Progress').length,
  toDo: ISSUES.filter((i) => i.status.category === 'To Do').length,
  lowPriorityDueSoon: 2,
};

const TEAM: TeamMember[] = MEMBERS.map((m, i) => ({
  ...m,
  assignedCount: [2, 1, 1, 0][i],
  activeCount: [2, 1, 0, 0][i],
  doneCount: [0, 0, 1, 0][i],
}));

// Mutable state so Fix / Auto-assign visually work in the dev preview.
let issues = [...ISSUES];

export const bridge = {
  getProjects: async () => { await delay(); return PROJECTS; },

  getBoard: async (_projectKey: string) => {
    await delay();
    return { issues: [...issues], stats: STATS };
  },

  getTeam: async (_projectKey: string) => { await delay(); return TEAM; },

  getAssignableUsers: async (_projectKey: string) => { await delay(); return MEMBERS; },

  getPriorities: async () => { await delay(200); return PRIORITIES; },

  assignIssue: async (issueKey: string, accountId: string) => {
    await delay(400);
    const member = MEMBERS.find((m) => m.accountId === accountId);
    issues = issues.map((i) =>
      i.key === issueKey ? { ...i, assignee: member ?? null } : i,
    );
    return { issueKey };
  },

  updatePriority: async (issueKey: string, priorityId: string) => {
    await delay(400);
    const priority = PRIORITIES.find((p) => p.id === priorityId);
    issues = issues.map((i) =>
      i.key === issueKey ? { ...i, priority: priority ?? i.priority } : i,
    );
    return { issueKey };
  },

  autoAssignUnassigned: async (_projectKey: string): Promise<AutoAssignResult> => {
    await delay(800);
    const unassigned = issues.filter((i) => !i.assignee && i.status.category !== 'Done');
    const active = MEMBERS.filter((m) => m.active);
    const assigned = unassigned.map((issue, idx) => {
      const member = active[idx % active.length];
      issues = issues.map((i) =>
        i.key === issue.key ? { ...i, assignee: member } : i,
      );
      return { issueKey: issue.key, accountId: member.accountId, displayName: member.displayName };
    });
    return { assigned, failed: [] };
  },
};
