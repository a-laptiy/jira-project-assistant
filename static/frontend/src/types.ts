// Mirrors src/types.ts on the Forge backend. Kept in sync manually because
// Forge backend and Custom UI are separate build roots.

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  avatarUrl?: string;
}

export interface JiraUser {
  accountId: string;
  displayName: string;
  active: boolean;
  avatarUrl?: string;
}

export interface IssueStatus {
  name: string;
  category: string;
}

export interface IssuePriority {
  id: string;
  name: string;
}

export interface Issue {
  key: string;
  summary: string;
  status: IssueStatus;
  assignee: JiraUser | null;
  priority: IssuePriority | null;
  dueDate: string | null;
  updated: string | null;
}

export interface ProjectStats {
  total: number;
  unassigned: number;
  done: number;
  inProgress: number;
  toDo: number;
  lowPriorityDueSoon: number;
}

export interface TeamMember extends JiraUser {
  assignedCount: number;
  activeCount: number;
  doneCount: number;
}

export interface AutoAssignResult {
  assigned: { issueKey: string; accountId: string; displayName: string }[];
  failed: { issueKey: string; reason: string }[];
}

export type ResolverResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** The kind of problem detected on an issue, drives the Fix action. */
export type ProblemType = 'unassigned' | 'lowPriorityDueSoon';
