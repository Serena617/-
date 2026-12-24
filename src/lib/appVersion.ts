export const APP_VERSION = '1.3.0';

export interface ReleaseUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  downloadUrl: string;
  releasePageUrl: string;
  publishedAt: string;
}

function normalizeVersion(v: string): number[] {
  return v
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((part) => {
      const num = parseInt(part.replace(/[^\d]/g, ''), 10);
      return Number.isNaN(num) ? 0 : num;
    });
}

/**
 * 语义化版本号比较：latest > current 返回正数
 */
export function compareVersions(latest: string, current: string): number {
  const a = normalizeVersion(latest);
  const b = normalizeVersion(current);
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i += 1) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

function sanitizeRepoSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  return cleaned;
}

/**
 * 请求 GitHub Releases 最新版本信息，支持国内加速镜像前缀
 */
export async function checkGithubReleaseUpdate(
  rawRepo: string,
  useMirror: boolean
): Promise<ReleaseUpdateInfo> {
  const repo = sanitizeRepoSlug(rawRepo);
  if (!repo || !repo.includes('/')) {
    throw new Error('请填写正确的 GitHub 仓库名，格式如：你的用户名/tutor-archive');
  }

  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
  const res = await fetch(apiUrl, {
    method: 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (res.status === 404) {
    throw new Error('未找到该仓库的 Release 发行版，请确认仓库为公开且已发布过 v* 版本标签');
  }
  if (!res.ok) {
    throw new Error(`检查更新失败（HTTP ${res.status}），请稍后重试`);
  }

  const data = (await res.json()) as {
    tag_name?: string;
    body?: string;
    html_url?: string;
    published_at?: string;
    assets?: Array<{ name?: string; browser_download_url?: string }>;
  };

  const latestTag = (data.tag_name || '').trim();
  if (!latestTag) {
    throw new Error('云端 Release 缺少版本号标签');
  }

  const apkAsset = (data.assets || []).find((a) =>
    (a.name || '').toLowerCase().endsWith('.apk')
  );
  const rawDownloadUrl = apkAsset?.browser_download_url || data.html_url || '';
  const downloadUrl =
    useMirror && rawDownloadUrl.startsWith('https://github.com/')
      ? `https://ghfast.top/${rawDownloadUrl}`
      : rawDownloadUrl;

  return {
    hasUpdate: compareVersions(latestTag, APP_VERSION) > 0,
    currentVersion: APP_VERSION,
    latestVersion: latestTag.replace(/^v/i, ''),
    releaseNotes: (data.body || '优化性能与使用体验').trim(),
    downloadUrl,
    releasePageUrl: data.html_url || `https://github.com/${repo}/releases`,
    publishedAt: data.published_at ? data.published_at.slice(0, 10) : '',
  };
}
