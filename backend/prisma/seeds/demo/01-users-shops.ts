/**
 * Demo people: one of every role, with wallets, addresses, avatars, and approved shop profiles.
 */
import * as bcrypt from 'bcrypt';
import { PrismaClient, Role, SellerRequestStatus, WalletType, type Prisma } from '@prisma/client';
import { SEED_PEOPLE } from './catalog-data';
import { getManifestAssetUrl } from './cloudinary-manifest-loader';
import { DemoClock, SeededRandom } from './random';

/**
 * The password every demo account shares, printed at the end of the run.
 *
 * @returns The password to use for this run.
 */
export function resolveDemoPassword(): string {
  const pinned = process.env.DEMO_SEED_PASSWORD?.trim();
  if (pinned) return pinned;
  return 'Demo@123456';
}

export interface DemoPerson {
  id: string;
  userKey: string;
  shopKey?: string;
  email: string;
  fullName: string;
  role: Role;
  isSellerActive: boolean;
}

export interface DemoPeople {
  password: string;
  adminPassword: string;
  admin: DemoPerson;
  staff: DemoPerson[];
  sellers: DemoPerson[];
  buyers: DemoPerson[];
  warehouse: { id: string };
}

const CITIES: Array<{ city: string; district: string; ward: string; street: string }> = [
  { city: 'Hà Nội', district: 'Hoàn Kiếm', ward: 'Hàng Bạc', street: '48 Hàng Bạc' },
  { city: 'Hồ Chí Minh', district: 'Quận 1', ward: 'Bến Nghé', street: '91 Đồng Khởi' },
  { city: 'Hà Nội', district: 'Ba Đình', ward: 'Điện Biên', street: '12 Lê Hồng Phong' },
  { city: 'Hồ Chí Minh', district: 'Quận 3', ward: 'Võ Thị Sáu', street: '7 Nam Kỳ Khởi Nghĩa' },
  { city: 'Đà Nẵng', district: 'Hải Châu', ward: 'Thạch Thang', street: '25 Bạch Đằng' },
  { city: 'Huế', district: 'Phú Hội', ward: 'Vĩnh Ninh', street: '3 Lê Lợi' },
];

const BANKS = ['Vietcombank', 'Techcombank', 'VPBank', 'ACB'];

function buildPhone(random: SeededRandom): string {
  return `09${String(10_000_000 + random.int(0, 89_999_999)).slice(0, 8)}`;
}

/**
 * Creates the demo people, their wallets, addresses, avatars, and approved shop profiles,
 * plus the warehouse the catalogue stocks into.
 */
export async function seedUsersAndShops(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
): Promise<DemoPeople> {
  const password = resolveDemoPassword();
  const adminPassword = process.env.DEMO_SEED_PASSWORD?.trim() || 'Admin@123456';
  const defaultHash = await bcrypt.hash(password, 10);
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const created: DemoPerson[] = [];
  const sellerProfiles: Array<{
    personId: string;
    phone: string;
    email: string;
    storeName: string;
    storeDescription: string;
    place: (typeof CITIES)[number];
    createdAt: Date;
  }> = [];

  for (const spec of SEED_PEOPLE) {
    const place = CITIES[spec.addressIndex % CITIES.length];
    const isSeller = spec.role === Role.SELLER;
    const isAdmin = spec.role === Role.ADMIN;
    const passwordHash = isAdmin ? adminHash : defaultHash;
    const phone = buildPhone(random);
    const createdAt = clock.daysAgo(random.int(40, 180));

    const data: Prisma.UserCreateInput = {
      email: spec.email,
      passwordHash,
      fullName: spec.fullName,
      phoneNumber: phone,
      avatarUrl: getManifestAssetUrl(`user-avatar:${spec.userKey}`),
      role: spec.role,
      isSellerActive: spec.isSellerActive ?? false,
      isVerified: true,
      reputationScore: spec.reputation,
      trustLevel: spec.trustLevel,
      createdAt,
      wallet: {
        create: {
          type: WalletType.USER_WALLET,
          balance: spec.walletBalance,
          lockedBalance: 0,
        },
      },
      addresses: {
        create: {
          recipientName: spec.fullName,
          phone: buildPhone(random),
          street: place.street,
          ward: place.ward,
          district: place.district,
          city: place.city,
          isDefault: true,
        },
      },
    };

    if (isSeller && spec.shopKey) {
      data.shopAvatarUrl = getManifestAssetUrl(`shop-avatar:${spec.shopKey}`);
      data.bankName = random.pick(BANKS);
      data.accountNumber = String(random.int(100_000_000, 999_999_999));
      data.accountHolderName = spec.fullName.toUpperCase();
    }

    const user = await prisma.user.create({
      data,
      select: { id: true, email: true, fullName: true, role: true, isSellerActive: true },
    });

    created.push({
      ...user,
      userKey: spec.userKey,
      shopKey: spec.shopKey,
    });

    if (isSeller) {
      sellerProfiles.push({
        personId: user.id,
        phone,
        email: spec.email,
        storeName: spec.shopName ?? spec.fullName,
        storeDescription: spec.storeDescription ?? 'Cửa hàng uy tín trên sàn Nexus.',
        place,
        createdAt,
      });
    }
  }

  const admin = created.find((person) => person.role === Role.ADMIN);
  if (!admin) throw new Error('Demo seed produced no administrator');

  for (const profile of sellerProfiles) {
    const formattedAddress = `${profile.place.street}, ${profile.place.ward}, ${profile.place.district}, ${profile.place.city}`;
    await prisma.sellerUpgradeRequest.create({
      data: {
        userId: profile.personId,
        storeName: profile.storeName,
        storeDescription: profile.storeDescription,
        phone: profile.phone,
        businessEmail: profile.email,
        street: profile.place.street,
        ward: profile.place.ward,
        district: profile.place.district,
        city: profile.place.city,
        formattedAddress,
        status: SellerRequestStatus.APPROVED,
        reviewedByAdminId: admin.id,
        reviewedAt: new Date(profile.createdAt.getTime() + 86_400_000),
        createdAt: profile.createdAt,
      },
    });
  }

  const warehouse = await prisma.warehouse.create({
    data: {
      code: 'WH_NEXUS_HN',
      name: 'Kho trung tâm NEXUS Hà Nội',
      address: '1 Đại lộ Thăng Long, Hà Nội',
    },
    select: { id: true },
  });

  return {
    password,
    adminPassword,
    admin,
    staff: created.filter((person) => person.role === Role.SUPPORT_STAFF),
    sellers: created.filter((person) => person.role === Role.SELLER),
    buyers: created.filter((person) => person.role === Role.BUYER),
    warehouse,
  };
}
