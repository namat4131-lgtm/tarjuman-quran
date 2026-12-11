import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';

/**
 * External GitHub Raw Data Store for production deployments where `data/` is excluded
 * from the deployed bundle to stay well below the 250 MB deployment limit.
 *
 * Lookup order (fast, strictly allowlisted, zero SSRF):
 * 1. Local `data/<relPath>` if present (dev environment)
 * 2. Local runtime disk cache `/tmp/tarjuman-remote-data/<relPath>` (warm Cloud Run instance)
 * 3. On-demand HTTPS fetch from `https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-quran/main/<relPath>`
 *    with automatic in-flight deduplication and atomic disk caching in `/tmp`.
 */

const DEFAULT_GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/namat4131-lgtm/tarjuman-quran/main';

const ALLOWED_REMOTE_DATA_HOSTS = new Set([
  'raw.githubusercontent.com',
  'cdn.jsdelivr.net'
]);

function resolveRemoteDataBaseUrl(): string {
  const custom = (process.env.REMOTE_DATA_BASE_URL || '').trim().replace(/\/+$/, '');
  if (custom) {
    try {
      const u = new URL(custom);
      if (u.protocol === 'https:' && ALLOWED_REMOTE_DATA_HOSTS.has(u.hostname.toLowerCase())) {
        return custom;
      }
    } catch {
      // ignore invalid custom base URL
    }
  }
  return DEFAULT_GITHUB_RAW_BASE;
}

export const REMOTE_DATA_BASE_URL = resolveRemoteDataBaseUrl();

const LOCAL_DATA_ROOT = path.resolve(process.cwd(), 'data');
const REMOTE_CACHE_ROOT = path.resolve(os.tmpdir(), 'tarjuman-remote-data');

const SAFE_REL_PATH_RE = /^[a-zA-Z0-9._/-]+$/;
const inFlightDownloads = new Map<string, Promise<string | null>>();

function assertSafeRelPath(relPath: string): string {
  const normalized = relPath.replace(/^\/+/, '').replace(/\\/g, '/');
  if (!normalized || normalized.includes('..') || !SAFE_REL_PATH_RE.test(normalized)) {
    throw new Error(`INVALID_REMOTE_DATA_PATH: ${relPath}`);
  }
  return normalized;
}

function ensureDirSafe(dirPath: string): void {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  } catch {
    // ignore read-only error
  }
}

export function getRemoteCacheFilePath(repoRelPath: string): string {
  const safeRel = assertSafeRelPath(repoRelPath);
  const target = path.resolve(REMOTE_CACHE_ROOT, safeRel);
  if (!target.startsWith(REMOTE_CACHE_ROOT + path.sep)) {
    throw new Error('PATH_TRAVERSAL_BLOCKED');
  }
  return target;
}

/**
 * Resolve an existing file path synchronously (checks local workspace first, then /tmp remote cache).
 * Returns `null` if neither exists yet.
 */
export function resolveExistingDataFileSync(repoRelPath: string): string | null {
  const safeRel = assertSafeRelPath(repoRelPath);
  if (process.env.FORCE_REMOTE_DATA !== '1') {
    const localPath = path.resolve(process.cwd(), safeRel);
    if (localPath.startsWith(process.cwd() + path.sep) && fs.existsSync(localPath)) {
      return localPath;
    }
  }
  const cachePath = getRemoteCacheFilePath(safeRel);
  if (fs.existsSync(cachePath)) {
    return cachePath;
  }
  return null;
}

/**
 * Ensures a repo-relative data file (e.g. `data/hadith-isnad/book-bukhari.json.gz`,
 * `data/islamicLibrary.json`, `library-additions.json`) is available locally on disk
 * (either in workspace `data/` or fetched on-demand from GitHub into `/tmp/tarjuman-remote-data/`).
 */
export async function ensureRepoFileOnDisk(
  repoRelPath: string,
  timeoutMs = 25_000
): Promise<string | null> {
  const safeRel = assertSafeRelPath(repoRelPath);
  const existing = resolveExistingDataFileSync(safeRel);
  if (existing) return existing;

  const inflight = inFlightDownloads.get(safeRel);
  if (inflight) return inflight;

  const work = (async (): Promise<string | null> => {
    const cachePath = getRemoteCacheFilePath(safeRel);
    const cacheDir = path.dirname(cachePath);
    ensureDirSafe(cacheDir);

    const url = `${REMOTE_DATA_BASE_URL}/${safeRel}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'TarjumanAlQuran-RemoteDataStore/1.0',
          Accept: 'application/octet-stream, application/json, */*'
        }
      });
      if (!resp.ok) {
        return null;
      }
      const arrayBuf = await resp.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      if (buf.length === 0) return null;

      const tmpPath = `${cachePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, buf);
      fs.renameSync(tmpPath, cachePath);
      return cachePath;
    } catch (err) {
      console.warn(`[RemoteDataStore] Failed to fetch ${safeRel} from GitHub:`, err instanceof Error ? err.message : err);
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();

  inFlightDownloads.set(safeRel, work);
  try {
    return await work;
  } finally {
    inFlightDownloads.delete(safeRel);
  }
}

/**
 * Convenience helper to ensure an Isnad data file (`data/hadith-isnad/<filename>` or `.gz`)
 * is available locally, preferring `.json.gz` for compressed files to minimize bandwidth.
 */
export async function ensureHadithIsnadFile(
  filename: string,
  preferGzip = true,
  timeoutMs = 30_000
): Promise<string | null> {
  const cleanName = filename.replace(/^\/+/, '');
  const gzName = cleanName.endsWith('.gz') ? cleanName : `${cleanName}.gz`;
  const plainName = cleanName.endsWith('.gz') ? cleanName.slice(0, -3) : cleanName;

  // 1. Check already-available local or /tmp cached file first (instant 0ms)
  const existingPlain = resolveExistingDataFileSync(`data/hadith-isnad/${plainName}`);
  const existingGz = resolveExistingDataFileSync(`data/hadith-isnad/${gzName}`);
  if (preferGzip) {
    if (existingGz) return existingGz;
    if (existingPlain) return existingPlain;
  } else {
    if (existingPlain) return existingPlain;
    if (existingGz) return existingGz;
  }

  // 2. Fetch on-demand from GitHub (preferring .gz when applicable)
  if (preferGzip) {
    const fetchedGz = await ensureRepoFileOnDisk(`data/hadith-isnad/${gzName}`, timeoutMs);
    if (fetchedGz) return fetchedGz;
    return ensureRepoFileOnDisk(`data/hadith-isnad/${plainName}`, timeoutMs);
  }
  const fetchedPlain = await ensureRepoFileOnDisk(`data/hadith-isnad/${plainName}`, timeoutMs);
  if (fetchedPlain) return fetchedPlain;
  return ensureRepoFileOnDisk(`data/hadith-isnad/${gzName}`, timeoutMs);
}

/**
 * Read and parse a JSON or JSON.GZ file directly from local disk or GitHub on demand.
 */
export async function fetchRepoJson<T>(
  repoRelPath: string,
  timeoutMs = 25_000
): Promise<T | null> {
  const filePath = await ensureRepoFileOnDisk(repoRelPath, timeoutMs);
  if (!filePath) return null;
  try {
    const rawBuf = fs.readFileSync(filePath);
    const text = filePath.endsWith('.gz')
      ? zlib.gunzipSync(rawBuf).toString('utf8')
      : rawBuf.toString('utf8');
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function getWritableDataDir(subDir?: string): string {
  const localDir = subDir ? path.join(LOCAL_DATA_ROOT, subDir) : LOCAL_DATA_ROOT;
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localDir;
  } catch {
    const fallbackDir = subDir ? path.join(REMOTE_CACHE_ROOT, 'data', subDir) : path.join(REMOTE_CACHE_ROOT, 'data');
    ensureDirSafe(fallbackDir);
    return fallbackDir;
  }
}
