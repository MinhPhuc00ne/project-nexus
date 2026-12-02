import * as fs from 'node:fs';
import * as path from 'node:path';

export interface CloudinaryAssetEntry {
  url: string;
  publicId: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  contentHash: string;
  uploadedAt: string;
}

export interface CloudinaryManifest {
  version: number;
  cloudName: string;
  assets: Record<string, CloudinaryAssetEntry>;
}

const MANIFEST_PATH = path.join(__dirname, 'cloudinary-manifest.json');
let cachedManifest: CloudinaryManifest | null = null;

export function loadCloudinaryManifest(): CloudinaryManifest {
  if (cachedManifest) {
    return cachedManifest;
  }
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(
      `Cloudinary manifest not found at ${MANIFEST_PATH}. Run node backend/prisma/seeds/demo/upload-cloudinary-assets.mjs first.`,
    );
  }
  const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as CloudinaryManifest;
  cachedManifest = parsed;
  return parsed;
}

export function getManifestAssetUrl(key: string): string {
  const manifest = loadCloudinaryManifest();
  const entry = manifest.assets[key];
  if (!entry?.url) {
    throw new Error(`Missing Cloudinary manifest asset for key "${key}".`);
  }
  return entry.url;
}

export function assertManifestComplete(requiredKeys: readonly string[]): void {
  const manifest = loadCloudinaryManifest();
  const missing = requiredKeys.filter((key) => !manifest.assets[key]?.url);
  if (missing.length > 0) {
    throw new Error(
      `Cloudinary manifest is missing ${missing.length} required asset(s), starting with "${missing[0]}".`,
    );
  }
}
