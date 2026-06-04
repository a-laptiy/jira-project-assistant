import { invoke } from '@forge/bridge';
import {
  ResolverResult,
  ProjectSummary,
  Issue,
  ProjectStats,
  TeamMember,
  JiraUser,
  IssuePriority,
  AutoAssignResult,
} from '../types';

/** Calls a Forge resolver and unwraps the {ok,...} envelope, throwing on failure. */
async function call<T>(name: string, payload?: unknown): Promise<T> {
  const res = (await invoke(name, payload as never)) as ResolverResult<T>;
  if (!res || typeof res !== 'object' || !('ok' in res)) {
    throw new Error(`Unexpected response from "${name}"`);
  }
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export const bridge = {
  getProjects: () => call<ProjectSummary[]>('getProjects'),

  getBoard: (projectKey: string) =>
    call<{ issues: Issue[]; stats: ProjectStats }>('getBoard', { projectKey }),

  getTeam: (projectKey: string) =>
    call<TeamMember[]>('getTeam', { projectKey }),

  getAssignableUsers: (projectKey: string) =>
    call<JiraUser[]>('getAssignableUsers', { projectKey }),

  getPriorities: () => call<IssuePriority[]>('getPriorities'),

  assignIssue: (issueKey: string, accountId: string) =>
    call<{ issueKey: string }>('assignIssue', { issueKey, accountId }),

  updatePriority: (issueKey: string, priorityId: string) =>
    call<{ issueKey: string }>('updatePriority', { issueKey, priorityId }),

  autoAssignUnassigned: (projectKey: string) =>
    call<AutoAssignResult>('autoAssignUnassigned', { projectKey }),
};
