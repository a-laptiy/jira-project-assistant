import api, { route } from '@forge/api';
import {
  Issue,
  JiraUser,
  ProjectSummary,
  IssuePriority,
} from './types';

/** Number of days within which a due date counts as "near". */
export const NEAR_DEADLINE_DAYS = 7;
/** Activity window (days) used for the Team tab "active" metric. */
export const ACTIVITY_WINDOW_DAYS = 14;

const ISSUE_FIELDS = [
  'summary',
  'status',
  'assignee',
  'priority',
  'duedate',
  'updated',
];

// ---- Raw Jira response shapes (only the fields we read) ----

interface RawAvatarUrls {
  '48x48'?: string;
  '32x32'?: string;
  '24x24'?: string;
  '16x16'?: string;
}

interface RawUser {
  accountId: string;
  displayName: string;
  active: boolean;
  avatarUrls?: RawAvatarUrls;
}

interface RawIssue {
  key: string;
  fields: {
    summary: string;
    status?: { name: string; statusCategory?: { name: string } };
    assignee?: RawUser | null;
    priority?: { id: string; name: string } | null;
    duedate?: string | null;
    updated?: string | null;
  };
}

function pickAvatar(urls?: RawAvatarUrls): string | undefined {
  return urls?.['32x32'] ?? urls?.['24x24'] ?? urls?.['48x48'];
}

function mapUser(raw: RawUser | null | undefined): JiraUser | null {
  if (!raw) return null;
  return {
    accountId: raw.accountId,
    displayName: raw.displayName,
    active: raw.active,
    avatarUrl: pickAvatar(raw.avatarUrls),
  };
}

function mapIssue(raw: RawIssue): Issue {
  return {
    key: raw.key,
    summary: raw.fields.summary,
    status: {
      name: raw.fields.status?.name ?? 'Unknown',
      category: raw.fields.status?.statusCategory?.name ?? 'To Do',
    },
    assignee: mapUser(raw.fields.assignee),
    priority: raw.fields.priority
      ? { id: raw.fields.priority.id, name: raw.fields.priority.name }
      : null,
    dueDate: raw.fields.duedate ?? null,
    updated: raw.fields.updated ?? null,
  };
}

/** Minimal shape shared by @forge/api's APIResponse and fetch's Response. */
interface ApiResponseLike {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

/** Throws with the Jira response body when a request fails. */
async function ensureOk(res: ApiResponseLike, context: string): Promise<void> {
  if (res.ok) return;
  const body = await res.text();
  throw new Error(`${context} failed (${res.status}): ${body}`);
}

export async function fetchProjects(): Promise<ProjectSummary[]> {
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/project/search?maxResults=50&orderBy=name`, {
      headers: { Accept: 'application/json' },
    });
  await ensureOk(res, 'fetchProjects');
  const json = (await res.json()) as { values: any[] };
  return (json.values ?? []).map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    avatarUrl: pickAvatar(p.avatarUrls),
  }));
}

export async function fetchIssues(projectKey: string): Promise<Issue[]> {
  const issues: Issue[] = [];
  let nextPageToken: string | undefined;

  // Enhanced JQL search is paginated by token; loop until the last page.
  do {
    const body: Record<string, unknown> = {
      jql: `project = "${projectKey}" ORDER BY created DESC`,
      fields: ISSUE_FIELDS,
      maxResults: 100,
    };
    if (nextPageToken) body.nextPageToken = nextPageToken;

    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    await ensureOk(res, 'fetchIssues');
    const json = (await res.json()) as {
      issues: RawIssue[];
      nextPageToken?: string;
      isLast?: boolean;
    };
    issues.push(...(json.issues ?? []).map(mapIssue));
    nextPageToken = json.isLast ? undefined : json.nextPageToken;
  } while (nextPageToken);

  return issues;
}

export async function fetchAssignableUsers(
  projectKey: string,
): Promise<JiraUser[]> {
  const res = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/user/assignable/search?project=${projectKey}&maxResults=100`,
      { headers: { Accept: 'application/json' } },
    );
  await ensureOk(res, 'fetchAssignableUsers');
  const json = (await res.json()) as RawUser[];
  return json.map((u) => mapUser(u)!).filter(Boolean);
}

export async function fetchPriorities(): Promise<IssuePriority[]> {
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/priority`, {
      headers: { Accept: 'application/json' },
    });
  await ensureOk(res, 'fetchPriorities');
  const json = (await res.json()) as { id: string; name: string }[];
  return json.map((p) => ({ id: p.id, name: p.name }));
}

export async function assignIssue(
  issueKey: string,
  accountId: string,
): Promise<void> {
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/assignee`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ accountId }),
    });
  await ensureOk(res, `assignIssue ${issueKey}`);
}

export async function updateIssuePriority(
  issueKey: string,
  priorityId: string,
): Promise<void> {
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ fields: { priority: { id: priorityId } } }),
    });
  await ensureOk(res, `updateIssuePriority ${issueKey}`);
}
