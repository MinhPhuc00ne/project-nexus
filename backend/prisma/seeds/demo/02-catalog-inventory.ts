/**
 * Demo catalogue: 8 root categories, 16 child categories, 72 multi-category products,
 * Cloudinary images, product options, and warehouse stock ledgers.
 */
import { PrismaClient, ProductStatus } from '@prisma/client';
import { SEED_CATEGORIES, SEED_PRODUCTS, type SeedProductSpec } from './catalog-data';
import { getManifestAssetUrl } from './cloudinary-manifest-loader';
import { DemoClock, SeededRandom } from './random';
import type { DemoPeople } from './01-users-shops';

export interface DemoProduct {
  id: string;
  slug: string;
  sellerId: string;
  title: string;
  basePrice: number;
  salePrice: number | null;
  inventoryId: string;
}

export interface DemoCatalog {
  categories: Array<{ id: string; name: string; slug: string }>;
  products: DemoProduct[];
}

interface SaleSchedule {
  salePrice: number | null;
  saleStartsAt: Date | null;
  saleEndsAt: Date | null;
  createdAt: Date;
}

function buildRandomSaleWindow(
  basePrice: number,
  clock: DemoClock,
  random: SeededRandom,
): SaleSchedule {
  const onSaleNow = random.chance(0.28);
  const scheduled = !onSaleNow && random.chance(0.15);
  const rawSale =
    onSaleNow || scheduled
      ? Math.round((basePrice * (0.65 + random.next() * 0.2)) / 1000) * 1000
      : null;
  const validSale = rawSale && rawSale >= 1000 && rawSale < basePrice ? rawSale : null;

  let saleStartsAt: Date | null = null;
  let saleEndsAt: Date | null = null;
  if (validSale !== null) {
    saleStartsAt = onSaleNow
      ? clock.hoursAgo(random.int(2, 48))
      : clock.hoursFromNow(random.int(6, 72));
    saleEndsAt = onSaleNow
      ? clock.hoursFromNow(random.int(6, 96))
      : clock.daysFromNow(random.int(5, 14));
  }

  return {
    salePrice: validSale,
    saleStartsAt,
    saleEndsAt,
    createdAt: clock.daysAgo(random.int(2, 120)),
  };
}

function buildSaleSchedule(
  spec: SeedProductSpec,
  heroIndex: number,
  clock: DemoClock,
  random: SeededRandom,
): SaleSchedule {
  if (!spec.isFlashSaleHero) {
    return buildRandomSaleWindow(spec.basePrice, clock, random);
  }
  const rawSale = Math.round((spec.basePrice * (0.72 + random.next() * 0.1)) / 1000) * 1000;
  const validSale = rawSale >= 1000 && rawSale < spec.basePrice ? rawSale : null;
  return {
    salePrice: validSale,
    saleStartsAt: validSale ? clock.hoursAgo(6) : null,
    saleEndsAt: validSale ? clock.daysFromNow(3) : null,
    createdAt: clock.hoursAgo(2 + heroIndex * 3),
  };
}

function buildDescription(spec: SeedProductSpec): string {
  return [
    spec.title,
    spec.subtitle,
    `Tình trạng: ${spec.condition}`,
    `Xuất xứ: ${spec.origin}.`,
    'Cam kết kiểm định chất lượng và hoàn tiền nếu sản phẩm không đúng mô tả.',
  ].join('\n');
}

export async function seedCatalogAndInventory(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
): Promise<DemoCatalog> {
  const categories: DemoCatalog['categories'] = [];
  const leafIds = new Map<string, string>();

  for (const spec of SEED_CATEGORIES) {
    const parent = await prisma.category.create({
      data: { name: spec.name, slug: spec.slug, level: 1 },
      select: { id: true, name: true, slug: true },
    });
    categories.push(parent);

    for (const child of spec.children) {
      const leaf = await prisma.category.create({
        data: { name: child.name, slug: child.slug, level: 2, parentId: parent.id },
        select: { id: true, name: true, slug: true },
      });
      categories.push(leaf);
      leafIds.set(child.slug, leaf.id);
    }
  }

  const sellerByShopKey = new Map<string, string>();
  for (const seller of people.sellers) {
    if (seller.shopKey) {
      sellerByShopKey.set(seller.shopKey, seller.id);
    }
  }

  const products: DemoProduct[] = [];
  let heroCounter = 0;

  for (const [index, spec] of SEED_PRODUCTS.entries()) {
    const sellerId =
      sellerByShopKey.get(spec.sellerKey) ?? people.sellers[index % people.sellers.length].id;
    const categoryId = leafIds.get(spec.categorySlug);
    if (!categoryId) {
      throw new Error(`Unknown category slug "${spec.categorySlug}" for product "${spec.slug}".`);
    }

    const schedule = buildSaleSchedule(spec, heroCounter, clock, random);
    if (spec.isFlashSaleHero) {
      heroCounter += 1;
    }

    const imageCount = random.int(2, 3);
    const productImages = Array.from({ length: imageCount }, (_, imageIndex) => ({
      imageUrl: getManifestAssetUrl(`product:${spec.slug}:${imageIndex}`),
      isThumbnail: imageIndex === 0,
      sortOrder: imageIndex,
    }));

    const product = await prisma.product.create({
      data: {
        sellerId,
        categoryId,
        title: spec.title,
        description: buildDescription(spec),
        basePrice: spec.basePrice,
        salePrice: schedule.salePrice,
        saleStartsAt: schedule.saleStartsAt,
        saleEndsAt: schedule.saleEndsAt,
        weightGrams: spec.weightGrams,
        lengthCm: spec.lengthCm,
        widthCm: spec.widthCm,
        heightCm: spec.heightCm,
        threeModelKey: spec.threeModelKey,
        status: ProductStatus.ACTIVE,
        createdAt: schedule.createdAt,
        updatedAt: schedule.createdAt,
        images: { create: productImages },
        options:
          spec.optionName && spec.optionValues?.length
            ? { create: { name: spec.optionName, values: spec.optionValues } }
            : undefined,
      },
      select: { id: true, title: true },
    });

    const totalQty = random.int(2, 16);
    const inventory = await prisma.inventory.create({
      data: {
        warehouseId: people.warehouse.id,
        productId: product.id,
        totalQty,
        availableQty: totalQty,
        reservedQty: 0,
      },
      select: { id: true },
    });

    await prisma.inventoryLedger.create({
      data: {
        inventoryId: inventory.id,
        changeQty: totalQty,
        balanceAfter: totalQty,
        reason: 'Nhập kho ban đầu',
      },
    });

    products.push({
      id: product.id,
      slug: spec.slug,
      sellerId,
      title: product.title,
      basePrice: spec.basePrice,
      salePrice: schedule.salePrice,
      inventoryId: inventory.id,
    });
  }

  return { categories, products };
}
