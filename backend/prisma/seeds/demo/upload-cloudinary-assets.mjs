import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { chromium } from 'playwright';
import {
  RENDERER_VERSION,
  renderAuctionSessionHtml,
  renderAvatarHtml,
  renderBannerHtml,
  renderCategoryHtml,
  renderCertificateHtml,
  renderProductOrLotHtml,
  renderReviewOrComplaintHtml,
} from './media-templates.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../../../..');
const SPECS_PATH = path.join(HERE, 'catalog-specs.json');
const MANIFEST_PATH = path.join(HERE, 'cloudinary-manifest.json');

dotenv.config({ path: path.join(REPO_ROOT, '.env') });

function addCategoryAndPeopleTasks(specs, tasks) {
  tasks.push({
    key: 'category:default',
    folder: 'nexus/demo/categories',
    publicId: 'cat-default',
    width: 600,
    height: 600,
    specPayload: { slug: 'default', visualKind: 'watch', palette: 'indigo' },
    renderHtml: () =>
      renderCategoryHtml({ slug: 'default', visualKind: 'watch', palette: 'indigo' }),
  });

  for (const root of specs.categories) {
    tasks.push({
      key: `category:${root.slug}`,
      folder: 'nexus/demo/categories',
      publicId: `cat-${root.slug}`,
      width: 600,
      height: 600,
      specPayload: root,
      renderHtml: () => renderCategoryHtml(root),
    });
    for (const child of root.children) {
      tasks.push({
        key: `category:${child.slug}`,
        folder: 'nexus/demo/categories',
        publicId: `cat-${child.slug}`,
        width: 600,
        height: 600,
        specPayload: child,
        renderHtml: () => renderCategoryHtml(child),
      });
    }
  }

  for (const person of specs.people) {
    const userPayload = {
      userKey: person.userKey,
      label: person.fullName,
      palette: person.palette,
    };
    tasks.push({
      key: `user-avatar:${person.userKey}`,
      folder: 'nexus/demo/avatars',
      publicId: `user-${person.userKey}`,
      width: 400,
      height: 400,
      specPayload: userPayload,
      renderHtml: () => renderAvatarHtml(userPayload, false),
    });
    if (person.role === 'SELLER' && person.shopKey) {
      const shopPayload = {
        shopKey: person.shopKey,
        label: person.shopName || person.fullName,
        palette: person.palette,
      };
      tasks.push({
        key: `shop-avatar:${person.shopKey}`,
        folder: 'nexus/demo/shops',
        publicId: person.shopKey,
        width: 400,
        height: 400,
        specPayload: shopPayload,
        renderHtml: () => renderAvatarHtml(shopPayload, true),
      });
    }
  }
}

function addCatalogAndAuctionTasks(specs, tasks) {
  for (const prod of specs.products) {
    for (let viewIndex = 0; viewIndex < 3; viewIndex += 1) {
      const payload = {
        key: prod.slug,
        title: prod.title,
        visualKind: prod.visualKind,
        palette: prod.palette,
        viewIndex,
      };
      tasks.push({
        key: `product:${prod.slug}:${viewIndex}`,
        folder: 'nexus/demo/products',
        publicId: `prod-${prod.slug}-${viewIndex}`,
        width: 1000,
        height: 750,
        specPayload: payload,
        renderHtml: () => renderProductOrLotHtml(payload, viewIndex),
      });
    }
  }

  for (const session of specs.auctionSessions) {
    tasks.push({
      key: `auction:${session.sessionKey}`,
      folder: 'nexus/demo/auctions',
      publicId: session.sessionKey,
      width: 1200,
      height: 675,
      specPayload: session,
      renderHtml: () => renderAuctionSessionHtml(session),
    });
  }

  for (const lot of specs.auctionLots) {
    for (let viewIndex = 0; viewIndex < 3; viewIndex += 1) {
      const payload = {
        key: lot.lotKey,
        title: lot.title,
        visualKind: lot.visualKind,
        palette: lot.palette,
        viewIndex,
      };
      tasks.push({
        key: `lot:${lot.lotKey}:${viewIndex}`,
        folder: 'nexus/demo/lots',
        publicId: `${lot.lotKey}-${viewIndex}`,
        width: 1000,
        height: 750,
        specPayload: payload,
        renderHtml: () => renderProductOrLotHtml(payload, viewIndex),
      });
    }
    tasks.push({
      key: `cert:${lot.lotKey}`,
      folder: 'nexus/demo/certificates',
      publicId: `cert-${lot.lotKey}`,
      width: 900,
      height: 1200,
      specPayload: lot,
      renderHtml: () => renderCertificateHtml(lot),
    });
  }
}

function buildAssetTasks(specs) {
  const tasks = [];
  addCategoryAndPeopleTasks(specs, tasks);
  addCatalogAndAuctionTasks(specs, tasks);

  for (const banner of specs.banners) {
    tasks.push({
      key: `banner:${banner.bannerKey}`,
      folder: 'nexus/demo/banners',
      publicId: banner.bannerKey,
      width: 1600,
      height: 600,
      specPayload: banner,
      renderHtml: () => renderBannerHtml(banner),
    });
  }

  for (const rev of specs.reviewMediaScenes) {
    const payload = { key: rev.reviewKey, ...rev };
    tasks.push({
      key: `review:${rev.reviewKey}`,
      folder: 'nexus/demo/reviews',
      publicId: rev.reviewKey,
      width: 800,
      height: 600,
      specPayload: payload,
      renderHtml: () => renderReviewOrComplaintHtml(payload, 800, 600, false),
    });
  }

  for (const comp of specs.complaintEvidenceScenes) {
    const payload = { key: comp.complaintKey, ...comp };
    tasks.push({
      key: `complaint:${comp.complaintKey}`,
      folder: 'nexus/demo/complaints',
      publicId: comp.complaintKey,
      width: 900,
      height: 675,
      specPayload: payload,
      renderHtml: () => renderReviewOrComplaintHtml(payload, 900, 675, true),
    });
  }

  return tasks;
}

function computeContentHash(task) {
  return crypto
    .createHash('sha256')
    .update(`${RENDERER_VERSION}:${JSON.stringify(task.specPayload)}`)
    .digest('hex');
}

function loadManifest(cloudName) {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { version: 1, cloudName, assets: {} };
  }
  const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  return {
    version: 1,
    cloudName: parsed.cloudName || cloudName,
    assets: parsed.assets || {},
  };
}

function saveManifest(manifest) {
  const sortedAssets = {};
  for (const key of Object.keys(manifest.assets).sort()) {
    sortedAssets[key] = manifest.assets[key];
  }
  const output = { version: 1, cloudName: manifest.cloudName, assets: sortedAssets };
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
}

function signUploadParams(params, apiSecret) {
  const payload = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  // eslint-disable-next-line sonarjs/hashing -- Cloudinary Upload API requires SHA-1 request signatures
  return crypto.createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
}

async function uploadPngToCloudinary(pngBuffer, task, creds) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = {
    access_mode: 'public',
    folder: task.folder,
    format: 'webp',
    overwrite: 'true',
    public_id: task.publicId,
    timestamp: String(timestamp),
  };
  const signature = signUploadParams(signedParams, creds.apiSecret);
  const form = new FormData();
  for (const [key, value] of Object.entries(signedParams)) {
    form.append(key, value);
  }
  form.append('api_key', creds.apiKey);
  form.append('signature', signature);
  form.append('file', new Blob([pngBuffer], { type: 'image/png' }), `${task.publicId}.png`);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${creds.cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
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
    bytes: parsed.bytes || pngBuffer.length,
  };
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch(channel ? { channel, headless: true } : { headless: true });
    } catch {
      continue;
    }
  }
  throw new Error('Unable to launch Chromium, Chrome, or Edge via Playwright.');
}

async function runPool(items, concurrency, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
}

async function verifyManifestUrls(manifest, expectedKeys) {
  const missing = expectedKeys.filter((k) => !manifest.assets[k]);
  if (missing.length > 0) {
    throw new Error(`Manifest missing ${missing.length} keys (first: ${missing[0]})`);
  }
  const entries = Object.entries(manifest.assets);
  let checked = 0;
  await runPool(entries, 8, async ([key, entry]) => {
    if (!entry.url?.startsWith(`https://res.cloudinary.com/${manifest.cloudName}/`)) {
      throw new Error(`Invalid URL prefix for ${key}: ${entry.url}`);
    }
    const res = await fetch(entry.url, { method: 'HEAD' });
    const ct = res.headers.get('content-type') || '';
    if (res.status !== 200 || !ct.startsWith('image/webp')) {
      throw new Error(`HTTP verification failed for ${key}: status=${res.status}, type=${ct}`);
    }
    checked += 1;
  });
  console.info(`Verified ${checked}/${entries.length} Cloudinary WebP assets (HTTP 200 OK).`);
}

async function main() {
  const verifyOnly = process.argv.includes('--verify-only');
  const force = process.argv.includes('--force');
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName) {
    throw new Error('CLOUDINARY_CLOUD_NAME is required in .env');
  }

  const specs = JSON.parse(fs.readFileSync(SPECS_PATH, 'utf8'));
  const tasks = buildAssetTasks(specs);
  const manifest = loadManifest(cloudName);

  if (verifyOnly) {
    await verifyManifestUrls(
      manifest,
      tasks.map((t) => t.key),
    );
    return;
  }

  if (!apiKey || !apiSecret) {
    throw new Error('CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required for upload');
  }

  const pending = tasks.filter((task) => {
    const hash = computeContentHash(task);
    const existing = manifest.assets[task.key];
    return (
      force ||
      !existing ||
      existing.contentHash !== hash ||
      !existing.url?.startsWith(`https://res.cloudinary.com/${cloudName}/`)
    );
  });

  console.info(`Asset tasks: ${tasks.length} total, ${pending.length} pending upload.`);

  if (pending.length > 0) {
    const tmpDir = path.join(os.tmpdir(), `nexus-cloudinary-gen-${process.pid}`);
    fs.mkdirSync(tmpDir, { recursive: true });
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage({ deviceScaleFactor: 1 });
      const rendered = [];
      for (const task of pending) {
        await page.setViewportSize({ width: task.width, height: task.height });
        await page.setContent(task.renderHtml(), { waitUntil: 'load' });
        const outPath = path.join(tmpDir, `${task.publicId}.png`);
        await page.screenshot({ path: outPath, type: 'png' });
        rendered.push({ task, outPath, contentHash: computeContentHash(task) });
      }
      await page.close();

      let uploaded = 0;
      await runPool(rendered, 6, async ({ task, outPath, contentHash }) => {
        const buf = fs.readFileSync(outPath);
        const result = await uploadPngToCloudinary(buf, task, { cloudName, apiKey, apiSecret });
        manifest.assets[task.key] = {
          ...result,
          contentHash,
          uploadedAt: new Date().toISOString(),
        };
        uploaded += 1;
        if (uploaded % 25 === 0 || uploaded === rendered.length) {
          saveManifest(manifest);
          console.info(`Uploaded ${uploaded}/${rendered.length} assets...`);
        }
      });
    } finally {
      await browser.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  saveManifest(manifest);
  await verifyManifestUrls(
    manifest,
    tasks.map((t) => t.key),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
