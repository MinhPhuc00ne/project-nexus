import * as fs from 'node:fs';
import * as path from 'node:path';
import type { AuctionStatus, BannerCreatorRole, ReputationTrustLevel, Role } from '@prisma/client';

export type VisualKind =
  | 'laptop'
  | 'phone'
  | 'watch'
  | 'jewelry'
  | 'diamond'
  | 'camera'
  | 'audio'
  | 'keyboard'
  | 'deskgear'
  | 'sneaker'
  | 'bag'
  | 'ceramic'
  | 'decor'
  | 'painting'
  | 'sculpture'
  | 'vehicle'
  | 'heritage';

export type Preset3DModelKey =
  | 'preset_watch'
  | 'preset_painting'
  | 'preset_car'
  | 'preset_diamond_ring'
  | 'preset_villa'
  | 'preset_laptop'
  | 'preset_royal_ring'
  | 'preset_keyboard'
  | 'preset_phone'
  | 'preset_headphone'
  | 'preset_diamond';

export interface ChildCategorySpec {
  name: string;
  slug: string;
  visualKind: VisualKind;
  palette: string;
}

export interface RootCategorySpec {
  name: string;
  slug: string;
  visualKind: VisualKind;
  palette: string;
  children: ChildCategorySpec[];
}

export interface SeedPersonSpec {
  userKey: string;
  shopKey?: string;
  email: string;
  fullName: string;
  role: Role;
  isSellerActive?: boolean;
  shopName?: string;
  storeDescription?: string;
  reputation: number;
  trustLevel: ReputationTrustLevel;
  walletBalance: number;
  palette: string;
  addressIndex: number;
}

export interface SeedProductSpec {
  slug: string;
  categorySlug: string;
  sellerKey: string;
  title: string;
  subtitle: string;
  visualKind: VisualKind;
  palette: string;
  threeModelKey: Preset3DModelKey | null;
  basePrice: number;
  weightGrams: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  condition: string;
  origin: string;
  optionName?: string;
  optionValues?: string[];
  isFlashSaleHero?: boolean;
}

export interface SeedAuctionSessionSpec {
  sessionKey: string;
  title: string;
  description: string;
  sellerKey: string;
  status: AuctionStatus;
  startMinutes: number;
  endMinutes: number;
  bids: boolean;
  award: 'none' | 'awaiting' | 'paid';
  visualKind: VisualKind;
  palette: string;
}

export interface SeedAuctionLotSpec {
  lotKey: string;
  sessionKey: string;
  sellerKey: string;
  title: string;
  subtitle: string;
  visualKind: VisualKind;
  palette: string;
  threeModelKey: Preset3DModelKey | null;
  startingPrice: number;
  bidIncrement: number;
  weightGrams: number;
  appraisalAgency: string;
  certificateCode: string;
}

export interface SeedBannerSpec {
  bannerKey: string;
  title: string;
  subtitle: string;
  badge: string;
  targetUrl: string;
  creatorRole: BannerCreatorRole;
  priority: number;
  visualKind: VisualKind;
  palette: string;
}

export interface ReviewMediaSceneSpec {
  reviewKey: string;
  visualKind: VisualKind;
  palette: string;
  caption: string;
}

export interface ComplaintEvidenceSceneSpec {
  complaintKey: string;
  visualKind: VisualKind;
  palette: string;
  markerLabel: string;
}

export interface CatalogSpecsFile {
  categories: RootCategorySpec[];
  people: SeedPersonSpec[];
  products: SeedProductSpec[];
  auctionSessions: SeedAuctionSessionSpec[];
  auctionLots: SeedAuctionLotSpec[];
  banners: SeedBannerSpec[];
  reviewMediaScenes: ReviewMediaSceneSpec[];
  complaintEvidenceScenes: ComplaintEvidenceSceneSpec[];
}

export const VALID_THREE_MODEL_KEYS: readonly Preset3DModelKey[] = [
  'preset_watch',
  'preset_painting',
  'preset_car',
  'preset_diamond_ring',
  'preset_villa',
  'preset_laptop',
  'preset_royal_ring',
  'preset_keyboard',
  'preset_phone',
  'preset_headphone',
  'preset_diamond',
];

const SPECS_PATH = path.join(__dirname, 'catalog-specs.json');
const RAW_SPECS = JSON.parse(fs.readFileSync(SPECS_PATH, 'utf8')) as CatalogSpecsFile;

export const SEED_CATEGORIES = RAW_SPECS.categories;
export const SEED_PEOPLE = RAW_SPECS.people;
export const SEED_PRODUCTS = RAW_SPECS.products;
export const SEED_AUCTION_SESSIONS = RAW_SPECS.auctionSessions;
export const SEED_AUCTION_LOTS = RAW_SPECS.auctionLots;
export const SEED_BANNERS = RAW_SPECS.banners;
export const REVIEW_MEDIA_SCENES = RAW_SPECS.reviewMediaScenes;
export const COMPLAINT_EVIDENCE_SCENES = RAW_SPECS.complaintEvidenceScenes;

export const LEGACY_CATEGORY_ALIASES: Record<string, string> = {
  'dong-ho-trang-suc': 'dong-ho-va-trang-suc',
  'dong-ho-cao-cap': 'dong-ho-co-cao-cap',
  'thiet-bi-dien-tu': 'cong-nghe-va-dien-tu',
  'cong-nghe-dien-tu': 'cong-nghe-va-dien-tu',
  'dien-thoai-phu-kien': 'dien-thoai-thong-minh',
  'thoi-trang': 'thoi-trang-va-giay-dep',
  'ban-phim-gear': 'phu-kien-va-ban-phim-co',
  'co-vat-tac-pham': 'nghe-thuat-va-suu-tam',
  'xe-co-phu-kien': 'xe-co-va-co-vat',
};
