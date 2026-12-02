import * as fs from 'node:fs';
import * as path from 'node:path';
import { Role, type PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import type { DemoPeople, DemoPerson } from '../prisma/seeds/demo/01-users-shops';
import { seedAuctionsAndBids } from '../prisma/seeds/demo/03-auctions-bids';
import {
  COMPLAINT_EVIDENCE_SCENES,
  LEGACY_CATEGORY_ALIASES,
  REVIEW_MEDIA_SCENES,
  SEED_AUCTION_LOTS,
  SEED_AUCTION_SESSIONS,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_PEOPLE,
  SEED_PRODUCTS,
  VALID_THREE_MODEL_KEYS,
} from '../prisma/seeds/demo/catalog-data';
import {
  assertManifestComplete,
  loadCloudinaryManifest,
} from '../prisma/seeds/demo/cloudinary-manifest-loader';
import { DemoClock, SeededRandom } from '../prisma/seeds/demo/random';
import { checkSensitiveContent } from '../src/core/moderation/content-moderation.util';

const DEMO_SEED_DIR = path.resolve(__dirname, '../prisma/seeds/demo');
const CATEGORY_IMAGES_FILE = path.resolve(
  __dirname,
  '../../frontend/src/constants/categoryImages.ts',
);
const FRONTEND_ROUTES_FILE = path.resolve(__dirname, '../../frontend/src/routes/paths.ts');

interface MockAuctionRecord {
  id: string;
  startTime: Date;
  endTime: Date;
  currentHighestBid: number | null;
  currentHighestBidderId: string | null;
  totalBidsCount: number;
}

interface MockAuctionItemRecord {
  id: string;
  auctionId: string;
  currentHighestBid: number | null;
  currentHighestBidderId: string | null;
  totalBidsCount: number;
}

interface MockBidRecord {
  id: string;
  auctionId: string;
  auctionItemId: string;
  bidderId: string;
  bidAmount: number;
  placedAt: Date;
}

interface AuctionMockState {
  auctions: MockAuctionRecord[];
  auctionItems: MockAuctionItemRecord[];
  bids: MockBidRecord[];
}

function extractStaticFrontendRoutes(): Set<string> {
  const source = fs.readFileSync(FRONTEND_ROUTES_FILE, 'utf8');
  const matches = source.matchAll(/:\s*'(\/[^']*)'/g);
  const routes = new Set<string>();
  for (const match of matches) {
    const route = match[1];
    if (!route.includes('/:')) {
      routes.add(route);
    }
  }
  return routes;
}

function buildMockPeople(): DemoPeople {
  const people: DemoPerson[] = SEED_PEOPLE.map((spec, index) => ({
    id: `user-${index + 1}`,
    userKey: spec.userKey,
    shopKey: spec.shopKey,
    email: spec.email,
    fullName: spec.fullName,
    role: spec.role,
    isSellerActive: spec.isSellerActive ?? false,
  }));
  const admin = people.find((person) => person.role === Role.ADMIN);
  if (!admin) throw new Error('SEED_PEOPLE must contain an ADMIN');

  return {
    password: 'Demo@Password',
    adminPassword: 'Admin@Password',
    admin,
    staff: people.filter((person) => person.role === Role.SUPPORT_STAFF),
    sellers: people.filter((person) => person.role === Role.SELLER),
    buyers: people.filter((person) => person.role === Role.BUYER),
    warehouse: { id: 'warehouse-1' },
  };
}

function createAuctionMockPrisma(): { prisma: PrismaClient; state: AuctionMockState } {
  const state: AuctionMockState = { auctions: [], auctionItems: [], bids: [] };
  let idCounter = 0;
  const nextId = (prefix: string): string => {
    idCounter += 1;
    return `${prefix}-${idCounter}`;
  };

  const client = {
    auction: {
      create: async (args: { data: { startTime: Date; endTime: Date } }) => {
        const record: MockAuctionRecord = {
          id: nextId('auction'),
          startTime: args.data.startTime,
          endTime: args.data.endTime,
          currentHighestBid: null,
          currentHighestBidderId: null,
          totalBidsCount: 0,
        };
        state.auctions.push(record);
        return { id: record.id };
      },
      update: async (args: {
        where: { id: string };
        data: {
          currentHighestBid?: number;
          currentHighestBidderId?: string;
          totalBidsCount?: number | { increment: number };
        };
      }) => {
        const target = state.auctions.find((entry) => entry.id === args.where.id);
        if (!target) throw new Error(`Missing auction ${args.where.id}`);
        if (args.data.currentHighestBid !== undefined) {
          target.currentHighestBid = args.data.currentHighestBid;
        }
        if (args.data.currentHighestBidderId !== undefined) {
          target.currentHighestBidderId = args.data.currentHighestBidderId;
        }
        if (typeof args.data.totalBidsCount === 'number') {
          target.totalBidsCount = args.data.totalBidsCount;
        } else if (args.data.totalBidsCount?.increment !== undefined) {
          target.totalBidsCount += args.data.totalBidsCount.increment;
        }
        return target;
      },
    },
    auctionItem: {
      create: async (args: { data: { auctionId: string } }) => {
        const record: MockAuctionItemRecord = {
          id: nextId('lot'),
          auctionId: args.data.auctionId,
          currentHighestBid: null,
          currentHighestBidderId: null,
          totalBidsCount: 0,
        };
        state.auctionItems.push(record);
        return { id: record.id };
      },
      update: async (args: {
        where: { id: string };
        data: {
          currentHighestBid?: number;
          currentHighestBidderId?: string;
          totalBidsCount?: number;
        };
      }) => {
        const target = state.auctionItems.find((entry) => entry.id === args.where.id);
        if (!target) throw new Error(`Missing auction item ${args.where.id}`);
        if (args.data.currentHighestBid !== undefined) {
          target.currentHighestBid = args.data.currentHighestBid;
        }
        if (args.data.currentHighestBidderId !== undefined) {
          target.currentHighestBidderId = args.data.currentHighestBidderId;
        }
        if (args.data.totalBidsCount !== undefined) {
          target.totalBidsCount = args.data.totalBidsCount;
        }
        return target;
      },
    },
    bid: {
      create: async (args: {
        data: {
          auctionId: string;
          auctionItemId: string;
          bidderId: string;
          bidAmount: number;
          placedAt: Date;
        };
      }) => {
        const record: MockBidRecord = {
          id: nextId('bid'),
          auctionId: args.data.auctionId,
          auctionItemId: args.data.auctionItemId,
          bidderId: args.data.bidderId,
          bidAmount: args.data.bidAmount,
          placedAt: args.data.placedAt,
        };
        state.bids.push(record);
        return { id: record.id };
      },
    },
    auctionAward: {
      create: async () => ({ id: nextId('award') }),
    },
    auctionComplaint: {
      create: async () => ({ id: nextId('complaint') }),
    },
  };

  return { prisma: client as unknown as PrismaClient, state };
}

function collectProductCopyStrings(): Array<{ label: string; value: string }> {
  const entries: Array<{ label: string; value: string }> = [];
  for (const product of SEED_PRODUCTS) {
    entries.push({ label: `productTitle:${product.slug}`, value: product.title });
    entries.push({ label: `productSubtitle:${product.slug}`, value: product.subtitle });
    entries.push({ label: `productCondition:${product.slug}`, value: product.condition });
    entries.push({ label: `productOrigin:${product.slug}`, value: product.origin });
    if (product.optionName) {
      entries.push({ label: `productOptionName:${product.slug}`, value: product.optionName });
    }
    for (const optVal of product.optionValues ?? []) {
      entries.push({ label: `productOptionValue:${product.slug}`, value: optVal });
    }
  }
  return entries;
}

function collectAuctionAndEngagementCopy(): Array<{ label: string; value: string }> {
  const entries: Array<{ label: string; value: string }> = [];
  for (const session of SEED_AUCTION_SESSIONS) {
    entries.push({ label: `auctionTitle:${session.sessionKey}`, value: session.title });
    entries.push({ label: `auctionDesc:${session.sessionKey}`, value: session.description });
  }
  for (const lot of SEED_AUCTION_LOTS) {
    entries.push({ label: `lotTitle:${lot.lotKey}`, value: lot.title });
    entries.push({ label: `lotSubtitle:${lot.lotKey}`, value: lot.subtitle });
    entries.push({ label: `lotAgency:${lot.lotKey}`, value: lot.appraisalAgency });
  }
  for (const banner of SEED_BANNERS) {
    entries.push({ label: `bannerTitle:${banner.bannerKey}`, value: banner.title });
    entries.push({ label: `bannerSubtitle:${banner.bannerKey}`, value: banner.subtitle });
    entries.push({ label: `bannerBadge:${banner.bannerKey}`, value: banner.badge });
  }
  for (const scene of REVIEW_MEDIA_SCENES) {
    entries.push({ label: `reviewCaption:${scene.reviewKey}`, value: scene.caption });
  }
  for (const scene of COMPLAINT_EVIDENCE_SCENES) {
    entries.push({ label: `complaintMarker:${scene.complaintKey}`, value: scene.markerLabel });
  }
  return entries;
}

function collectAllCopyStrings(): Array<{ label: string; value: string }> {
  const entries: Array<{ label: string; value: string }> = [];
  for (const root of SEED_CATEGORIES) {
    entries.push({ label: `rootCategory:${root.slug}`, value: root.name });
    for (const child of root.children) {
      entries.push({ label: `childCategory:${child.slug}`, value: child.name });
    }
  }
  for (const person of SEED_PEOPLE) {
    if (person.shopName) {
      entries.push({ label: `shopName:${person.userKey}`, value: person.shopName });
    }
    if (person.storeDescription) {
      entries.push({ label: `storeDescription:${person.userKey}`, value: person.storeDescription });
    }
  }
  return [...entries, ...collectProductCopyStrings(), ...collectAuctionAndEngagementCopy()];
}

describe('Milestone 3 Demo Seed Catalog & Cloudinary Media Pipeline', () => {
  it('defines 24 categories (8 root + 16 child) and 60–80 unique products', () => {
    expect(SEED_CATEGORIES).toHaveLength(8);
    const childCategories = SEED_CATEGORIES.flatMap((root) => root.children);
    expect(childCategories).toHaveLength(16);

    const allCategorySlugs = new Set([
      ...SEED_CATEGORIES.map((c) => c.slug),
      ...childCategories.map((c) => c.slug),
    ]);
    expect(allCategorySlugs.size).toBe(24);

    expect(SEED_PRODUCTS.length).toBeGreaterThanOrEqual(60);
    expect(SEED_PRODUCTS.length).toBeLessThanOrEqual(80);
    expect(SEED_PRODUCTS).toHaveLength(72);

    const productSlugs = new Set(SEED_PRODUCTS.map((p) => p.slug));
    expect(productSlugs.size).toBe(SEED_PRODUCTS.length);

    const childSlugs = new Set(childCategories.map((c) => c.slug));
    for (const product of SEED_PRODUCTS) {
      expect(childSlugs.has(product.categorySlug)).toBe(true);
      expect(product.basePrice).toBeGreaterThanOrEqual(1000);
    }

    const flashSaleHeroes = SEED_PRODUCTS.filter((p) => p.isFlashSaleHero);
    expect(flashSaleHeroes.length).toBeGreaterThanOrEqual(4);
  });

  it('defines multi-role people with >= 80 reputation on all sellers and unique shopKeys', () => {
    const admins = SEED_PEOPLE.filter((p) => p.role === 'ADMIN');
    const staff = SEED_PEOPLE.filter((p) => p.role === 'SUPPORT_STAFF');
    const sellers = SEED_PEOPLE.filter((p) => p.role === 'SELLER');
    const buyers = SEED_PEOPLE.filter((p) => p.role === 'BUYER');

    expect(admins).toHaveLength(1);
    expect(staff.length).toBeGreaterThanOrEqual(2);
    expect(sellers.length).toBeGreaterThanOrEqual(5);
    expect(buyers.length).toBeGreaterThanOrEqual(4);

    const emails = new Set(SEED_PEOPLE.map((p) => p.email));
    expect(emails.size).toBe(SEED_PEOPLE.length);

    const sellerKeys = new Set<string>();
    for (const seller of sellers) {
      expect(seller.reputation).toBeGreaterThanOrEqual(80);
      expect(seller.shopKey).toBeTruthy();
      expect(seller.shopName).toBeTruthy();
      expect(seller.storeDescription).toBeTruthy();
      if (seller.shopKey) sellerKeys.add(seller.shopKey);
    }

    for (const product of SEED_PRODUCTS) {
      expect(sellerKeys.has(product.sellerKey)).toBe(true);
    }
  });

  it('assigns only valid PRESET_3D_MODELS keys to products and auction lots', () => {
    const validSet = new Set<string>(VALID_THREE_MODEL_KEYS);

    for (const product of SEED_PRODUCTS) {
      if (product.threeModelKey !== null) {
        expect(validSet.has(product.threeModelKey)).toBe(true);
      }
    }

    const lotKeysUsed = new Set<string>();
    for (const lot of SEED_AUCTION_LOTS) {
      if (lot.threeModelKey !== null) {
        expect(validSet.has(lot.threeModelKey)).toBe(true);
        lotKeysUsed.add(lot.threeModelKey);
      }
    }
    expect(lotKeysUsed.size).toBe(VALID_THREE_MODEL_KEYS.length);
  });

  it('passes strict anti-slop punctuation and content moderation across all seeded copy', () => {
    const copyEntries = collectAllCopyStrings();
    const forbiddenChars = /[&/()]/;

    for (const { label, value } of copyEntries) {
      expect(value, `${label} must not contain &, /, or ()`).not.toMatch(forbiddenChars);
      expect(value.toLowerCase(), `${label} must not contain demo markers`).not.toContain('(demo)');
      expect(value, `${label} must not contain DEMO-`).not.toContain('DEMO-');
      expect(value.toLowerCase(), `${label} must not contain anh/chị`).not.toContain('anh/chị');

      const moderation = checkSensitiveContent(value);
      expect(
        moderation.hasSensitive,
        `${label} triggered moderation keyword "${moderation.matchedWord}"`,
      ).toBe(false);
    }
  });

  it('contains zero picsum.photos or unsplash.com references in demo seeds and categoryImages', () => {
    const files = fs
      .readdirSync(DEMO_SEED_DIR)
      .filter((name) => name.endsWith('.ts') || name.endsWith('.mjs') || name.endsWith('.json'))
      .map((name) => path.join(DEMO_SEED_DIR, name));
    files.push(CATEGORY_IMAGES_FILE);

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content, `${filePath} must not reference picsum.photos`).not.toContain(
        'picsum.photos',
      );
      expect(content, `${filePath} must not reference unsplash.com`).not.toContain('unsplash.com');
    }

    const seederFiles = [
      '01-users-shops.ts',
      '02-catalog-inventory.ts',
      '03-auctions-bids.ts',
      '04-orders-escrow-disputes.ts',
      '05-reviews-chat-engagement.ts',
    ];
    for (const file of seederFiles) {
      const content = fs.readFileSync(path.join(DEMO_SEED_DIR, file), 'utf8');
      expect(content).not.toContain('(demo)');
      expect(content).not.toContain('DEMO-');
      expect(content).not.toContain('anh/chị');
    }
  });

  it('has 100% Cloudinary WebP manifest coverage for every catalog, user, auction, banner, and review asset', () => {
    const requiredKeys: string[] = ['category:default'];

    for (const root of SEED_CATEGORIES) {
      requiredKeys.push(`category:${root.slug}`);
      for (const child of root.children) {
        requiredKeys.push(`category:${child.slug}`);
      }
    }
    for (const person of SEED_PEOPLE) {
      requiredKeys.push(`user-avatar:${person.userKey}`);
      if (person.role === 'SELLER' && person.shopKey) {
        requiredKeys.push(`shop-avatar:${person.shopKey}`);
      }
    }
    for (const product of SEED_PRODUCTS) {
      requiredKeys.push(
        `product:${product.slug}:0`,
        `product:${product.slug}:1`,
        `product:${product.slug}:2`,
      );
    }
    for (const session of SEED_AUCTION_SESSIONS) {
      requiredKeys.push(`auction:${session.sessionKey}`);
    }
    for (const lot of SEED_AUCTION_LOTS) {
      requiredKeys.push(
        `lot:${lot.lotKey}:0`,
        `lot:${lot.lotKey}:1`,
        `lot:${lot.lotKey}:2`,
        `cert:${lot.lotKey}`,
      );
    }
    for (const banner of SEED_BANNERS) {
      requiredKeys.push(`banner:${banner.bannerKey}`);
    }
    for (const scene of REVIEW_MEDIA_SCENES) {
      requiredKeys.push(`review:${scene.reviewKey}`);
    }
    for (const scene of COMPLAINT_EVIDENCE_SCENES) {
      requiredKeys.push(`complaint:${scene.complaintKey}`);
    }

    assertManifestComplete(requiredKeys);

    const manifest = loadCloudinaryManifest();
    for (const key of requiredKeys) {
      const entry = manifest.assets[key];
      expect(entry.url).toMatch(/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+\.webp$/);
      expect(entry.format).toBe('webp');
      expect(entry.bytes).toBeGreaterThan(500);
    }
  });

  it('covers every root, child, and legacy category slug in frontend/src/constants/categoryImages.ts with Cloudinary URLs', () => {
    const source = fs.readFileSync(CATEGORY_IMAGES_FILE, 'utf8');
    expect(source).toContain('export const DEFAULT_CATEGORY_IMAGE');
    expect(source).toContain('https://res.cloudinary.com/');

    for (const root of SEED_CATEGORIES) {
      expect(source).toContain(`'${root.slug}':`);
      for (const child of root.children) {
        expect(source).toContain(`'${child.slug}':`);
      }
    }
    for (const legacySlug of Object.keys(LEGACY_CATEGORY_ALIASES)) {
      expect(source).toContain(`'${legacySlug}':`);
    }
  });

  it('validates every seeded banner and notification targetUrl against explicit frontend routes', () => {
    const validRoutes = extractStaticFrontendRoutes();
    expect(validRoutes.has('/')).toBe(true);
    expect(validRoutes.has('/search')).toBe(true);
    expect(validRoutes.has('/categories')).toBe(true);
    expect(validRoutes.has('/auction')).toBe(true);

    for (const banner of SEED_BANNERS) {
      expect(banner.targetUrl.startsWith('/')).toBe(true);
      expect(banner.targetUrl.startsWith('//')).toBe(false);
      const parsed = new URL(banner.targetUrl, 'https://nexus.local');
      expect(
        validRoutes.has(parsed.pathname),
        `banner:${banner.bannerKey} targetUrl "${banner.targetUrl}" is not an explicit route in paths.ts`,
      ).toBe(true);
    }

    const engagementSource = fs.readFileSync(
      path.join(DEMO_SEED_DIR, '05-reviews-chat-engagement.ts'),
      'utf8',
    );
    for (const match of engagementSource.matchAll(/targetUrl:\s*'([^']+)'/g)) {
      const targetUrl = match[1];
      const parsed = new URL(targetUrl, 'https://nexus.local');
      expect(
        validRoutes.has(parsed.pathname),
        `notification targetUrl "${targetUrl}" is not an explicit route in paths.ts`,
      ).toBe(true);
    }
  });

  it('clamps seeded bid timestamps within [startTime, min(now, endTime)] and tracks highest session bid', async () => {
    const { prisma, state } = createAuctionMockPrisma();
    const clock = new DemoClock(new Date('2026-12-01T14:00:00Z'));
    const random = new SeededRandom(20261125);
    const people = buildMockPeople();

    await seedAuctionsAndBids(prisma, clock, random, people);

    expect(state.auctions).toHaveLength(SEED_AUCTION_SESSIONS.length);
    expect(state.auctionItems).toHaveLength(SEED_AUCTION_LOTS.length);
    expect(state.bids.length).toBeGreaterThan(0);

    const auctionById = new Map(state.auctions.map((auction) => [auction.id, auction]));
    for (const bid of state.bids) {
      const parent = auctionById.get(bid.auctionId);
      expect(parent).toBeDefined();
      if (!parent) continue;
      const upperBoundMs = Math.min(clock.now.getTime(), parent.endTime.getTime());
      expect(bid.placedAt.getTime()).toBeGreaterThanOrEqual(parent.startTime.getTime());
      expect(bid.placedAt.getTime()).toBeLessThanOrEqual(upperBoundMs);
    }

    for (const lot of state.auctionItems) {
      const lotBids = state.bids.filter((bid) => bid.auctionItemId === lot.id);
      for (let idx = 1; idx < lotBids.length; idx += 1) {
        expect(lotBids[idx].placedAt.getTime()).toBeGreaterThanOrEqual(
          lotBids[idx - 1].placedAt.getTime(),
        );
        expect(lotBids[idx].bidAmount).toBeGreaterThan(lotBids[idx - 1].bidAmount);
      }
    }

    for (const auction of state.auctions) {
      const lots = state.auctionItems.filter((item) => item.auctionId === auction.id);
      const biddedLots = lots.filter((item) => item.totalBidsCount > 0);
      if (biddedLots.length === 0) continue;
      const topLot = biddedLots.reduce((best, item) =>
        (item.currentHighestBid ?? 0) > (best.currentHighestBid ?? 0) ? item : best,
      );
      expect(auction.currentHighestBid).toBe(topLot.currentHighestBid);
      expect(auction.currentHighestBidderId).toBe(topLot.currentHighestBidderId);
      expect(auction.totalBidsCount).toBe(lots.reduce((sum, item) => sum + item.totalBidsCount, 0));
    }
  });
});
