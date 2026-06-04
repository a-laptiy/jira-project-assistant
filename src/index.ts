import Resolver from '@forge/resolver';
import {
  fetchProjects,
  fetchIssues,
  fetchAssignableUsers,
  fetchPriorities,
  assignIssue,
  updateIssuePriority,
} from './jiraClient';
import { computeStats, computeTeam, planAutoAssign } from './domain';
import {
  ResolverResult,
  ProjectSummary,
  Issue,
  JiraUser,
  IssuePriority,
  ProjectStats,
  TeamMember,
  AssignPayload,
  UpdatePriorityPayload,
  AutoAssignResult,
} from './types';

const resolver = new Resolver();

/** Wraps a handler so every resolver returns a uniform {ok, ...} result. */
function safe<T>(
  fn: (payload: any) => Promise<T>,
): (req: { payload: any }) => Promise<ResolverResult<T>> {
  return async (req) => {
    try {
      const data = await fn(req.payload ?? {});
      return { ok: true, data };
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      console.error('resolver error:', error);
      return { ok: false, error };
    }
  };
}

resolver.define(
  'getProjects',
  safe<ProjectSummary[]>(() => fetchProjects()),
);

resolver.define(
  'getBoard',
  safe<{ issues: Issue[]; stats: ProjectStats }>(async ({ projectKey }) => {
    if (!projectKey) throw new Error('projectKey is required');
    const issues = await fetchIssues(projectKey);
    return { issues, stats: computeStats(issues) };
  }),
);

resolver.define(
  'getTeam',
  safe<TeamMember[]>(async ({ projectKey }) => {
    if (!projectKey) throw new Error('projectKey is required');
    const [members, issues] = await Promise.all([
      fetchAssignableUsers(projectKey),
      fetchIssues(projectKey),
    ]);
    return computeTeam(members, issues);
  }),
);

resolver.define(
  'getAssignableUsers',
  safe<JiraUser[]>(({ projectKey }) => {
    if (!projectKey) throw new Error('projectKey is required');
    return fetchAssignableUsers(projectKey);
  }),
);

resolver.define(
  'getPriorities',
  safe<IssuePriority[]>(() => fetchPriorities()),
);

resolver.define(
  'assignIssue',
  safe<{ issueKey: string }>(async (p: AssignPayload) => {
    if (!p.issueKey || !p.accountId) {
      throw new Error('issueKey and accountId are required');
    }
    await assignIssue(p.issueKey, p.accountId);
    return { issueKey: p.issueKey };
  }),
);

resolver.define(
  'updatePriority',
  safe<{ issueKey: string }>(async (p: UpdatePriorityPayload) => {
    if (!p.issueKey || !p.priorityId) {
      throw new Error('issueKey and priorityId are required');
    }
    await updateIssuePriority(p.issueKey, p.priorityId);
    return { issueKey: p.issueKey };
  }),
);

resolver.define(
  'autoAssignUnassigned',
  safe<AutoAssignResult>(async ({ projectKey }) => {
    if (!projectKey) throw new Error('projectKey is required');
    const [members, issues] = await Promise.all([
      fetchAssignableUsers(projectKey),
      fetchIssues(projectKey),
    ]);
    const plan = planAutoAssign(issues, members);
    const result: AutoAssignResult = { assigned: [], failed: [] };

    // Sequential to stay well within Jira rate limits.
    for (const item of plan) {
      try {
        await assignIssue(item.issueKey, item.accountId);
        result.assigned.push(item);
      } catch (e) {
        result.failed.push({
          issueKey: item.issueKey,
          reason: e instanceof Error ? e.message : String(e),
        });
      }
    }
    return result;
  }),
);

export const handler = resolver.getDefinitions();
