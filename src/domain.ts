import { Issue, ProjectStats, TeamMember, JiraUser } from './types';
import { NEAR_DEADLINE_DAYS, ACTIVITY_WINDOW_DAYS } from './jiraClient';

const LOW_PRIORITY_NAMES = new Set(['low', 'lowest']);

function daysFromNow(iso: string | null): number | null {
  if (!iso) return null;
  const due = new Date(iso).getTime();
  if (Number.isNaN(due)) return null;
  return (due - Date.now()) / (1000 * 60 * 60 * 24);
}

export function isDone(issue: Issue): boolean {
  return issue.status.category.toLowerCase() === 'done';
}

export function isUnassigned(issue: Issue): boolean {
  return issue.assignee === null && !isDone(issue);
}

/** Low/Lowest priority with a due date inside the near-deadline window. */
export function isLowPriorityDueSoon(issue: Issue): boolean {
  if (isDone(issue)) return false;
  const name = issue.priority?.name.toLowerCase();
  if (!name || !LOW_PRIORITY_NAMES.has(name)) return false;
  const days = daysFromNow(issue.dueDate);
  return days !== null && days <= NEAR_DEADLINE_DAYS;
}

export function computeStats(issues: Issue[]): ProjectStats {
  const stats: ProjectStats = {
    total: issues.length,
    unassigned: 0,
    done: 0,
    inProgress: 0,
    toDo: 0,
    lowPriorityDueSoon: 0,
  };
  for (const issue of issues) {
    if (isUnassigned(issue)) stats.unassigned += 1;
    if (isLowPriorityDueSoon(issue)) stats.lowPriorityDueSoon += 1;
    const category = issue.status.category.toLowerCase();
    if (category === 'done') stats.done += 1;
    else if (category === 'in progress') stats.inProgress += 1;
    else stats.toDo += 1;
  }
  return stats;
}

export function computeTeam(
  members: JiraUser[],
  issues: Issue[],
): TeamMember[] {
  const activityCutoff =
    Date.now() - ACTIVITY_WINDOW_DAYS * 24 * 60 * 60 * 1000;

  const byAccount = new Map<string, TeamMember>();
  for (const m of members) {
    byAccount.set(m.accountId, {
      ...m,
      assignedCount: 0,
      activeCount: 0,
      doneCount: 0,
    });
  }

  for (const issue of issues) {
    const a = issue.assignee;
    if (!a) continue;
    let member = byAccount.get(a.accountId);
    if (!member) {
      // Assignee not in the assignable list (e.g. inactive) — still count them.
      member = { ...a, assignedCount: 0, activeCount: 0, doneCount: 0 };
      byAccount.set(a.accountId, member);
    }
    member.assignedCount += 1;
    if (isDone(issue)) member.doneCount += 1;
    const updated = issue.updated ? new Date(issue.updated).getTime() : 0;
    if (updated >= activityCutoff) member.activeCount += 1;
  }

  return Array.from(byAccount.values()).sort(
    (a, b) => b.assignedCount - a.assignedCount,
  );
}

/** Round-robin assignment of unassigned issues to active members. */
export function planAutoAssign(
  issues: Issue[],
  members: JiraUser[],
): { issueKey: string; accountId: string; displayName: string }[] {
  const active = members.filter((m) => m.active);
  if (active.length === 0) return [];
  const unassigned = issues.filter(isUnassigned);

  // Shuffle members so "random active member" holds, then round-robin for balance.
  const pool = [...active].sort(() => Math.random() - 0.5);
  return unassigned.map((issue, i) => {
    const member = pool[i % pool.length];
    return {
      issueKey: issue.key,
      accountId: member.accountId,
      displayName: member.displayName,
    };
  });
}
