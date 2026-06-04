import { Issue, ProblemType, ProjectStats } from './types';

/** Mirrors NEAR_DEADLINE_DAYS on the backend. */
export const NEAR_DEADLINE_DAYS = 7;

const LOW_PRIORITY_NAMES = new Set(['low', 'lowest']);

export function isDone(issue: Issue): boolean {
  return issue.status.category.toLowerCase() === 'done';
}

export function daysUntilDue(issue: Issue): number | null {
  if (!issue.dueDate) return null;
  const due = new Date(issue.dueDate).getTime();
  if (Number.isNaN(due)) return null;
  return Math.ceil((due - Date.now()) / (1000 * 60 * 60 * 24));
}

export function isUnassigned(issue: Issue): boolean {
  return issue.assignee === null && !isDone(issue);
}

export function isLowPriorityDueSoon(issue: Issue): boolean {
  if (isDone(issue)) return false;
  const name = issue.priority?.name.toLowerCase();
  if (!name || !LOW_PRIORITY_NAMES.has(name)) return false;
  const days = daysUntilDue(issue);
  return days !== null && days <= NEAR_DEADLINE_DAYS;
}

/** Returns the detected problems for an issue (may be more than one). */
export function detectProblems(issue: Issue): ProblemType[] {
  const problems: ProblemType[] = [];
  if (isUnassigned(issue)) problems.push('unassigned');
  if (isLowPriorityDueSoon(issue)) problems.push('lowPriorityDueSoon');
  return problems;
}

/** Recomputes project stats client-side after optimistic updates. */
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
