import { Portfolio } from '../../shared/models/portfolio.model';

/**
 * SHA-256 hash of the Studio Save PIN (default PIN: "2501").
 * To change the PIN, replace this hash with the SHA-256 hex digest of your new PIN.
 */
const STUDIO_PIN_SHA256 =
  'dafff407d7450f62b0dd0c413f9f0745d70071b8ba4d731d093804be0502184e';

const GITHUB_SYNC_KEY = 'htc-gh-sync-v1';

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  token: string;
}

const DEFAULT_GITHUB_SYNC: GitHubSyncConfig = {
  owner: 'htcuong27',
  repo: 'portfolio',
  branch: 'main',
  path: 'public/data.json',
  token: '',
};

const LOCAL_API_DIRECT_BASE = 'http://127.0.0.1:4310';

export function isLocalhostRuntime(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function getLocalApiEndpoints(path: string): string[] {
  const endpoints = [path];
  if (isLocalhostRuntime()) {
    endpoints.push(`${LOCAL_API_DIRECT_BASE}${path}`);
  }
  return endpoints;
}

export async function checkLocalServerAvailable(): Promise<boolean> {
  if (!isLocalhostRuntime()) {
    return false;
  }

  for (const endpoint of getLocalApiEndpoints('/api/health')) {
    try {
      const res = await fetch(endpoint, { method: 'GET', cache: 'no-store' });
      const contentType = res.headers.get('content-type') ?? '';
      if (res.ok && contentType.includes('application/json')) {
        const body = (await res.json()) as { ok?: boolean };
        if (body?.ok === true) {
          return true;
        }
      }
    } catch {
      // Try next endpoint.
    }
  }
  return false;
}

export function readGitHubSyncConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(GITHUB_SYNC_KEY);
    if (!raw) {
      return { ...DEFAULT_GITHUB_SYNC };
    }
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      owner: parsed.owner?.trim() || DEFAULT_GITHUB_SYNC.owner,
      repo: parsed.repo?.trim() || DEFAULT_GITHUB_SYNC.repo,
      branch: parsed.branch?.trim() || DEFAULT_GITHUB_SYNC.branch,
      path: parsed.path?.trim() || DEFAULT_GITHUB_SYNC.path,
      token: parsed.token?.trim() || '',
    };
  } catch {
    return { ...DEFAULT_GITHUB_SYNC };
  }
}

export function writeGitHubSyncConfig(config: GitHubSyncConfig): void {
  try {
    localStorage.setItem(GITHUB_SYNC_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors.
  }
}

export async function verifyStudioPin(pin: string): Promise<boolean> {
  const normalized = pin.trim();
  if (!normalized) {
    return false;
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return hex === STUDIO_PIN_SHA256;
}

export type SaveDataJsonResult =
  | { status: 'local-server' }
  | { status: 'github-server'; commitUrl?: string }
  | { status: 'error'; error: string };

export async function savePortfolioToDataJson(
  portfolio: Portfolio,
  pin: string,
): Promise<SaveDataJsonResult> {
  // Tier 1: Local dev server endpoint (/api/save-data-json -> public/data.json)
  // On localhost, try Angular proxy first and fall back to direct local API port (4310).
  if (isLocalhostRuntime()) {
    for (const endpoint of getLocalApiEndpoints('/api/save-data-json')) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin, portfolio }),
        });

        const contentType = res.headers.get('content-type') ?? '';
        const isJson = contentType.includes('application/json');
        const payload = isJson
          ? ((await res.json().catch(() => null)) as {
              ok?: boolean;
              error?: string;
            } | null)
          : null;

        if (res.ok && payload?.ok === true) {
          return { status: 'local-server' };
        }
        if (res.status === 401) {
          return { status: 'error', error: 'Server rejected PIN.' };
        }
        if (isJson && payload?.error && res.status >= 400 && res.status < 500) {
          return { status: 'error', error: payload.error };
        }
        if (isJson && payload?.error && res.status >= 500) {
          return { status: 'error', error: payload.error };
        }
      } catch {
        // Try next local endpoint or Tier 2.
      }
    }
  }

  // Tier 2: Direct GitHub Contents API push (auto-deploys GitHub Pages)
  const gh = readGitHubSyncConfig();
  if (gh.token) {
    return pushToGitHubServer(portfolio, gh);
  }

  if (isLocalhostRuntime()) {
    return {
      status: 'error',
      error:
        'Local save server is not running. Start with "npm start" (or run "npm run start:api"), or add a GitHub token in Document → Production Server Sync.',
    };
  }

  return {
    status: 'error',
    error:
      'No server sync configured. Add a GitHub Personal Access Token (Contents: Read & Write) in Document → Production Server Sync to push public/data.json.',
  };
}

async function pushToGitHubServer(
  portfolio: Portfolio,
  gh: GitHubSyncConfig,
): Promise<SaveDataJsonResult> {
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${gh.path}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${gh.token}`,
    'Content-Type': 'application/json',
  };

  try {
    let sha: string | undefined;
    const getRes = await fetch(
      `${endpoint}?ref=${encodeURIComponent(gh.branch)}`,
      { headers },
    );
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      sha = existing.sha;
    } else if (getRes.status === 401 || getRes.status === 403) {
      return {
        status: 'error',
        error: 'GitHub token unauthorized. Check Server Sync token.',
      };
    }

    const formatted = `${JSON.stringify(portfolio, null, 2)}\n`;
    const putRes = await fetch(endpoint, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: 'chore(portfolio): update public/data.json via PDF Studio',
        content: encodeUtf8Base64(formatted),
        branch: gh.branch,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errBody = (await putRes.json().catch(() => null)) as {
        message?: string;
      } | null;
      return {
        status: 'error',
        error: errBody?.message || `GitHub push failed (${putRes.status}).`,
      };
    }

    const result = (await putRes.json()) as { commit?: { html_url?: string } };
    return {
      status: 'github-server',
      commitUrl: result.commit?.html_url,
    };
  } catch {
    return {
      status: 'error',
      error: 'Network error while pushing data.json to GitHub.',
    };
  }
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function createStudioId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}
