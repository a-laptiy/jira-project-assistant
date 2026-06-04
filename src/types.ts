// Shared types used by the Forge backend resolvers.
// The frontend mirrors these in static/frontend/src/types.ts.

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
  /** "To Do" | "In Progress" | "Done" */
  category: string;
}

export interface IssuePriority {
  id: string;
  name: string;
}

/** Normalized issue shape returned to the frontend. */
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
  /** Issues that are low priority but have a near deadline. */
  lowPriorityDueSoon: number;
}

export interface TeamMember extends JiraUser {
  assignedCount: number;
  /** Issues assigned to this member updated within the activity window. */
  activeCount: number;
  /** Done issues assigned to this member. */
  doneCount: number;
}

/** Uniform result wrapper so the frontend can handle errors predictably. */
export type ResolverResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

// ---- Resolver payloads ----

export interface AssignPayload {
  issueKey: string;
  accountId: string;
}

export interface UpdatePriorityPayload {
  issueKey: string;
  priorityId: string;
}

export interface AutoAssignResult {
  assigned: { issueKey: string; accountId: string; displayName: string }[];
  failed: { issueKey: string; reason: string }[];
}
