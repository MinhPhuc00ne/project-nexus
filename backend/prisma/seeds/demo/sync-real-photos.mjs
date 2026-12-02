import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  AUCTION_SESSION_QUERIES,
  BANNER_QUERIES,
  CATEGORY_QUERIES,
  COMPLAINT_QUERIES,
  LOT_QUERIES,
  PRODUCT_QUERIES,
  REVIEW_QUERIES,
  SHOP_AVATAR_QUERIES,
  USER_AVATAR_QUERIES,
} from './real-photo-queries.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../../../..');
const SPECS_PATH = path.join(HERE, 'catalog-specs.json');
const MANIFEST_PATH = path.join(HERE, 'cloudinary-manifest.json');
const CACHE_PATH = path.join(os.tmpdir(), 'nexus-real-photo-search-cache-v1.json');

dotenv.config({ path: path.join(REPO_ROOT, '.env') });

const USER_AGENT = 'ProjectNexusDemoSeeder/1.0 (https://github.com/MinhPhuc00ne/project-nexus)';
const REJECT_TITLE_RE =
  /\b(logo|icon|flag|map|diagram|chart|screenshot|signature|coat.?of.?arms|blank|placeholder|drawing|sketch|blueprint|watermark|poster|flyer|book.?cover|newspaper|grave|tomb|memorial|museum.?sign|plaque|qr.?code|barcode)\b/i;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadSearchCache() {
  if (!fs.existsSync(CACHE_PATH)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function saveSearchCache(cache) {
  try {
    fs.writeFileSync(CACHE_PATH, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
  } catch {
    // Ignore non-fatal tmp cache write errors
  }
}

function loadManifest(cloudName) {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { version: 1, cloudName, assets: {} };
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

function saveManifest(manifest) {
  const sortedAssets = {};
  for (const key of Object.keys(manifest.assets).sort()) {
    sortedAssets[key] = manifest.assets[key];
  }
  const output = {
    version: manifest.version || 1,
    cloudName: manifest.cloudName,
    assets: sortedAssets,
  };
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
}

function isValidPhotoTitle(title, query) {
  if (REJECT_TITLE_RE.test(title)) {
    return false;
  }
  if (!/\bpostage|stamp\b/i.test(query) && /\bstamp\b/i.test(title)) {
    return false;
  }
  return true;
}

async function fetchJsonWithRetry(url, attempt = 0) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: controller.signal,
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await sleep(900 * (attempt + 1));
      return fetchJsonWithRetry(url, attempt + 1);
    }
    if (!res.ok) {
      return null;
    }
    return await res.json();
  } catch {
    if (attempt < 2) {
      await sleep(700 * (attempt + 1));
      return fetchJsonWithRetry(url, attempt + 1);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchWikimedia(query) {
  const endpoint =
    'https://commons.wikimedia.org/w/api.php' +
    `?action=query&generator=search&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}` +
    '&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1400&format=json';
  const data = await fetchJsonWithRetry(endpoint);
  const pages = Object.values(data?.query?.pages || {});
  const results = [];
  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime)) continue;
    if ((info.width || 0) < 600 || (info.height || 0) < 400) continue;
    const title = `${page.title || ''} ${info.url || ''}`;
    if (!isValidPhotoTitle(title, query)) continue;
    const downloadUrl = info.thumburl || info.url;
    if (!downloadUrl) continue;
    results.push({
      source: 'wikimedia',
      title: page.title || query,
      url: downloadUrl,
      width: info.width,
      height: info.height,
    });
  }
  return results;
}

const ALLOWED_OPENVERSE_HOSTS = new Set([
  'upload.wikimedia.org',
  'live.staticflickr.com',
  'images.pexels.com',
  'cdn.stocksnap.io',
  'images.rawpixel.com',
]);

async function searchOpenverse(query) {
  const endpoint =
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}` +
    '&page_size=15&mature=false';
  const data = await fetchJsonWithRetry(endpoint);
  const items = data?.results || [];
  const results = [];
  for (const item of items) {
    if (!item?.url) continue;
    let hostname = '';
    try {
      hostname = new URL(item.url).hostname.toLowerCase();
    } catch {
      continue;
    }
    if (!ALLOWED_OPENVERSE_HOSTS.has(hostname)) continue;
    if ((item.width || 0) < 600 || (item.height || 0) < 400) continue;
    const title = `${item.title || ''} ${item.url}`;
    if (!isValidPhotoTitle(title, query)) continue;
    results.push({
      source: 'openverse',
      title: item.title || query,
      url: item.url,
      width: item.width,
      height: item.height,
    });
  }
  return results;
}

const inflightQueries = new Map();

async function queryCandidates(query, cache, preferOpenverse = false) {
  const cacheKey = `${preferOpenverse ? 'ov' : 'wm'}:${query}`;
  if (Array.isArray(cache[cacheKey]) && cache[cacheKey].length > 0) {
    return cache[cacheKey];
  }
  if (inflightQueries.has(cacheKey)) {
    return inflightQueries.get(cacheKey);
  }
  const promise = (async () => {
    let hits = preferOpenverse ? await searchOpenverse(query) : await searchWikimedia(query);
    if (hits.length < 3) {
      const secondary = preferOpenverse
        ? await searchWikimedia(query)
        : await searchOpenverse(query);
      hits = [...hits, ...secondary];
    }
    if (hits.length > 0) {
      cache[cacheKey] = hits;
    }
    return hits;
  })();
  inflightQueries.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inflightQueries.delete(cacheKey);
  }
}

function buildPhotoTasks(specs) {
  const tasks = [];

  tasks.push({
    key: 'category:default',
    folder: 'nexus/demo/categories',
    publicId: 'cat-default',
    width: 600,
    height: 600,
    queries: CATEGORY_QUERIES['category:default'],
    preferOpenverse: false,
    preferLandscape: false,
    gravity: 'auto',
  });

  for (const root of specs.categories) {
    const key = `category:${root.slug}`;
    tasks.push({
      key,
      folder: 'nexus/demo/categories',
      publicId: `cat-${root.slug}`,
      width: 600,
      height: 600,
      queries: CATEGORY_QUERIES[key] || ['luxury collectible product'],
      preferOpenverse: false,
      preferLandscape: false,
      gravity: 'auto',
    });
    for (const child of root.children) {
      const childKey = `category:${child.slug}`;
      tasks.push({
        key: childKey,
        folder: 'nexus/demo/categories',
        publicId: `cat-${child.slug}`,
        width: 600,
        height: 600,
        queries: CATEGORY_QUERIES[childKey] || ['luxury collectible product'],
        preferOpenverse: false,
        preferLandscape: false,
        gravity: 'auto',
      });
    }
  }

  for (const person of specs.people) {
    const userKey = `user-avatar:${person.userKey}`;
    tasks.push({
      key: userKey,
      folder: 'nexus/demo/avatars',
      publicId: `user-${person.userKey}`,
      width: 400,
      height: 400,
      queries: USER_AVATAR_QUERIES[userKey] || ['person smiling headshot portrait'],
      preferOpenverse: true,
      preferLandscape: false,
      gravity: 'face',
    });
    if (person.role === 'SELLER' && person.shopKey) {
      const shopKey = `shop-avatar:${person.shopKey}`;
      tasks.push({
        key: shopKey,
        folder: 'nexus/demo/shops',
        publicId: person.shopKey,
        width: 400,
        height: 400,
        queries: SHOP_AVATAR_QUERIES[shopKey] || ['boutique workshop interior'],
        preferOpenverse: true,
        preferLandscape: false,
        gravity: 'auto',
      });
    }
  }

  for (const prod of specs.products) {
    const queries = PRODUCT_QUERIES[prod.slug] || [prod.title];
    for (let viewIndex = 0; viewIndex < 3; viewIndex += 1) {
      tasks.push({
        key: `product:${prod.slug}:${viewIndex}`,
        folder: 'nexus/demo/products',
        publicId: `prod-${prod.slug}-${viewIndex}`,
        width: 1000,
        height: 750,
        queries,
        preferOpenverse: false,
        preferLandscape: false,
        gravity: 'auto',
        viewIndex,
      });
    }
  }

  for (const session of specs.auctionSessions) {
    const key = `auction:${session.sessionKey}`;
    tasks.push({
      key,
      folder: 'nexus/demo/auctions',
      publicId: session.sessionKey,
      width: 1200,
      height: 675,
      queries: AUCTION_SESSION_QUERIES[key] || ['luxury auction collectible'],
      preferOpenverse: false,
      preferLandscape: true,
      gravity: 'auto',
    });
  }

  for (const lot of specs.auctionLots) {
    const queries = LOT_QUERIES[lot.lotKey] || [lot.title];
    for (let viewIndex = 0; viewIndex < 3; viewIndex += 1) {
      tasks.push({
        key: `lot:${lot.lotKey}:${viewIndex}`,
        folder: 'nexus/demo/lots',
        publicId: `${lot.lotKey}-${viewIndex}`,
        width: 1000,
        height: 750,
        queries,
        preferOpenverse: false,
        preferLandscape: false,
        gravity: 'auto',
        viewIndex,
      });
    }
  }

  for (const banner of specs.banners) {
    const key = `banner:${banner.bannerKey}`;
    tasks.push({
      key,
      folder: 'nexus/demo/banners',
      publicId: banner.bannerKey,
      width: 1600,
      height: 640,
      queries: BANNER_QUERIES[key] || ['minimalist product showcase'],
      preferOpenverse: true,
      preferLandscape: true,
      gravity: 'auto',
    });
  }

  for (const scene of specs.reviewMediaScenes) {
    const key = `review:${scene.reviewKey}`;
    tasks.push({
      key,
      folder: 'nexus/demo/reviews',
      publicId: scene.reviewKey,
      width: 1000,
      height: 750,
      queries: REVIEW_QUERIES[key] || ['product unboxing table'],
      preferOpenverse: true,
      preferLandscape: true,
      gravity: 'auto',
    });
  }

  for (const scene of specs.complaintEvidenceScenes) {
    const key = `complaint:${scene.complaintKey}`;
    tasks.push({
      key,
      folder: 'nexus/demo/complaints',
      publicId: scene.complaintKey,
      width: 1000,
      height: 750,
      queries: COMPLAINT_QUERIES[key] || ['surface scratch macro close up'],
      preferOpenverse: true,
      preferLandscape: false,
      gravity: 'auto',
    });
  }

  return tasks;
}

function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 4000) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
  return isJpeg || isPng || isWebp;
}

async function downloadImageBuffer(url, attempt = 0) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' },
      signal: controller.signal,
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 2) {
      await sleep(1000 * (attempt + 1));
      return downloadImageBuffer(url, attempt + 1);
    }
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return isValidImageBuffer(buffer) ? buffer : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function signUploadParams(params, apiSecret) {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
}

async function uploadBufferToCloudinary(task, imageBuffer, creds, attempt = 0) {
  const timestamp = Math.floor(Date.now() / 1000);
  const transformation = `c_fill,g_${task.gravity},w_${task.width},h_${task.height},q_auto:good`;
  const signedParams = {
    folder: task.folder,
    format: 'webp',
    invalidate: 'true',
    overwrite: 'true',
    public_id: task.publicId,
    timestamp: String(timestamp),
    transformation,
  };
  const signature = signUploadParams(signedParams, creds.apiSecret);
  const form = new FormData();
  for (const [key, value] of Object.entries(signedParams)) {
    form.append(key, value);
  }
  form.append('api_key', creds.apiKey);
  form.append('signature', signature);
  form.append('file', new Blob([imageBuffer], { type: 'image/jpeg' }), `${task.publicId}.jpg`);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${creds.cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  if ((response.status === 429 || response.status >= 500) && attempt < 3) {
    await sleep(1500 * (attempt + 1));
    return uploadBufferToCloudinary(task, imageBuffer, creds, attempt + 1);
  }
  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Cloudinary upload failed (${response.status}) for ${task.key}: ${errBody}`);
  }
  const parsed = await response.json();
  if (!parsed.secure_url?.startsWith(`https://res.cloudinary.com/${creds.cloudName}/`)) {
    throw new Error(`Unexpected Cloudinary URL for ${task.key}: ${parsed.secure_url}`);
  }
  return {
    url: parsed.secure_url,
    publicId: parsed.public_id,
    format: parsed.format || 'webp',
    width: parsed.width || task.width,
    height: parsed.height || task.height,
    bytes: parsed.bytes || imageBuffer.length,
  };
}

async function collectCandidatesForTask(task, cache) {
  const pool = [];
  const seen = new Set();
  for (const q of task.queries) {
    const hits = await queryCandidates(q, cache, task.preferOpenverse);
    for (const hit of hits) {
      if (seen.has(hit.url)) continue;
      seen.add(hit.url);
      pool.push(hit);
    }
    if (pool.length >= 10) break;
  }
  if (task.preferLandscape) {
    pool.sort((a, b) => Number(b.width >= b.height) - Number(a.width >= a.height));
  }
  return pool;
}

function buildContentHash(key, sourceUrl) {
  return crypto.createHash('sha256').update(`real-photo:v1:${key}:${sourceUrl}`).digest('hex');
}

async function main() {
  const force = process.argv.includes('--force');
  const onlyArg = process.argv.find((arg) => arg.startsWith('--only='))?.slice('--only='.length);
  const limitArg = Number(
    process.argv.find((arg) => arg.startsWith('--limit='))?.slice('--limit='.length) || 0,
  );

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required',
    );
  }

  const specs = JSON.parse(fs.readFileSync(SPECS_PATH, 'utf8'));
  const allTasks = buildPhotoTasks(specs);
  const manifest = loadManifest(cloudName);
  const searchCache = loadSearchCache();

  const usedUrls = new Set();
  for (const [key, entry] of Object.entries(manifest.assets)) {
    if (entry?.source === 'real-photo' && entry?.sourceUrl) {
      usedUrls.add(entry.sourceUrl);
    }
    if (key.startsWith('cert:')) {
      // Keep structured appraisal certificates unchanged.
      continue;
    }
  }

  let pending = allTasks.filter((task) => {
    if (onlyArg && !task.key.startsWith(onlyArg)) return false;
    const existing = manifest.assets[task.key];
    return force || existing?.source !== 'real-photo';
  });

  if (limitArg > 0) {
    pending = pending.slice(0, limitArg);
  }

  console.info(`Real-photo sync: ${allTasks.length} photo tasks total, ${pending.length} pending.`);

  let completed = 0;
  let failed = 0;
  let cursor = 0;
  const concurrency = 5;

  async function processTask(task) {
    const candidates = await collectCandidatesForTask(task, searchCache);
    if (candidates.length === 0) {
      console.warn(
        `No photo candidates found for ${task.key} (queries: ${task.queries.join(' | ')})`,
      );
      failed += 1;
      return;
    }

    const unused = candidates.filter((c) => !usedUrls.has(c.url));
    const ordered = [...unused, ...candidates.filter((c) => usedUrls.has(c.url))];

    let uploaded = false;
    for (const candidate of ordered.slice(0, 6)) {
      usedUrls.add(candidate.url);
      const buffer = await downloadImageBuffer(candidate.url);
      if (!buffer) continue;
      try {
        const result = await uploadBufferToCloudinary(task, buffer, {
          cloudName,
          apiKey,
          apiSecret,
        });
        manifest.assets[task.key] = {
          ...result,
          source: 'real-photo',
          sourceProvider: candidate.source,
          sourceUrl: candidate.url,
          contentHash: buildContentHash(task.key, candidate.url),
          uploadedAt: new Date().toISOString(),
        };
        uploaded = true;
        completed += 1;
        break;
      } catch (err) {
        console.warn(
          `Upload retry error for ${task.key}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    if (!uploaded) {
      console.warn(`Failed to download/upload real photo for ${task.key}`);
      failed += 1;
    }

    if ((completed + failed) % 10 === 0) {
      saveManifest(manifest);
      saveSearchCache(searchCache);
      console.info(
        `Progress: ${completed} uploaded, ${failed} failed / ${pending.length} pending.`,
      );
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, pending.length) }, async () => {
    while (cursor < pending.length) {
      const idx = cursor;
      cursor += 1;
      await processTask(pending[idx]);
    }
  });
  await Promise.all(workers);

  saveManifest(manifest);
  saveSearchCache(searchCache);
  console.info(`Sync finished: ${completed} uploaded, ${failed} failed.`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Real-photo sync failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
