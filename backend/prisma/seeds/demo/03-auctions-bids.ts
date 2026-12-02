/**
 * Demo multi-category auctions across all lifecycle stages, with 3D preset keys,
 * Cloudinary gallery photos, appraisal certificates, bid history, and awards.
 */
import {
  AuctionAwardStatus,
  AuctionAwardTier,
  AuctionItemStatus,
  AuctionStatus,
  BidStatus,
  PrismaClient,
  Role,
} from '@prisma/client';
import {
  COMPLAINT_EVIDENCE_SCENES,
  SEED_AUCTION_LOTS,
  SEED_AUCTION_SESSIONS,
  type SeedAuctionLotSpec,
  type SeedAuctionSessionSpec,
} from './catalog-data';
import { getManifestAssetUrl } from './cloudinary-manifest-loader';
import { DemoClock, SeededRandom } from './random';
import type { DemoPeople } from './01-users-shops';

export interface DemoAuction {
  id: string;
  title: string;
  status: AuctionStatus;
  lotIds: string[];
}

export interface DemoAuctions {
  live: DemoAuction[];
  upcoming: DemoAuction[];
  awaitingPayment: DemoAuction[];
  settled: DemoAuction[];
}

interface LotBidSummary {
  amount: number;
  bidderId: string;
  bidCount: number;
}

function resolveBidTimestamp(
  status: AuctionStatus,
  bidIndex: number,
  bidCount: number,
  previousPlacedAt: Date | null,
  startTime: Date,
  endTime: Date,
  clock: DemoClock,
  random: SeededRandom,
): Date {
  const minMs = startTime.getTime();
  const maxMs = Math.max(minMs, Math.min(clock.now.getTime(), endTime.getTime()));
  const lookbackMs = (status === AuctionStatus.ACTIVE ? 18 : 90) * 60_000;
  const windowStartMs = Math.max(minMs, maxMs - lookbackMs);
  const spanMs = Math.max(0, maxMs - windowStartMs);
  const reserveTailMs = Math.min(120_000, Math.floor(spanMs / 3));
  const previousMs = previousPlacedAt ? previousPlacedAt.getTime() : windowStartMs;
  const lowerMs = Math.min(maxMs, Math.max(minMs, previousMs));
  const isLast = bidIndex === bidCount - 1;

  if (isLast) {
    const targetMs =
      status === AuctionStatus.ACTIVE
        ? clock.minutesAgo(random.int(0, 2)).getTime()
        : endTime.getTime() - 45_000;
    return new Date(Math.min(maxMs, Math.max(lowerMs, targetMs)));
  }

  const earlierCeilingMs = Math.max(windowStartMs, maxMs - reserveTailMs);
  const segmentEndMs =
    windowStartMs + Math.floor(((bidIndex + 1) / bidCount) * (earlierCeilingMs - windowStartMs));
  const upperMs = Math.min(maxMs, Math.max(lowerMs, segmentEndMs));
  const chosenMs = lowerMs >= upperMs ? lowerMs : random.int(lowerMs, upperMs);
  return new Date(chosenMs);
}

async function seedLotBidsAndAward(
  prisma: PrismaClient,
  auctionId: string,
  lotId: string,
  spec: SeedAuctionSessionSpec,
  lotSpec: SeedAuctionLotSpec,
  startTime: Date,
  endTime: Date,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
): Promise<LotBidSummary | null> {
  if (!spec.bids) return null;

  const eligibleBidders = people.buyers.filter((buyer) => buyer.userKey !== 'buyer-phat');
  const pool = eligibleBidders.length >= 2 ? eligibleBidders : people.buyers;
  const bidders = random.sample(pool, Math.min(3, pool.length));
  const bidCount = random.int(3, 7);
  let amount = lotSpec.startingPrice;
  let lastBid: { id: string; bidderId: string; amount: number } | null = null;
  let previousPlacedAt: Date | null = null;

  for (let bidIndex = 0; bidIndex < bidCount; bidIndex += 1) {
    amount += lotSpec.bidIncrement * random.int(1, 3);
    const bidder = bidders[bidIndex % bidders.length];
    const isLast = bidIndex === bidCount - 1;
    const placedAt = resolveBidTimestamp(
      spec.status,
      bidIndex,
      bidCount,
      previousPlacedAt,
      startTime,
      endTime,
      clock,
      random,
    );
    previousPlacedAt = placedAt;

    const bid = await prisma.bid.create({
      data: {
        auctionId,
        auctionItemId: lotId,
        bidderId: bidder.id,
        bidAmount: amount,
        status: isLast ? BidStatus.WINNING : BidStatus.SUPERSEDED,
        placedAt,
      },
      select: { id: true },
    });
    lastBid = { id: bid.id, bidderId: bidder.id, amount };
  }

  if (!lastBid) return null;

  await prisma.auctionItem.update({
    where: { id: lotId },
    data: {
      currentHighestBid: lastBid.amount,
      currentHighestBidderId: lastBid.bidderId,
      totalBidsCount: bidCount,
    },
  });

  if (spec.award === 'none') {
    return { amount: lastBid.amount, bidderId: lastBid.bidderId, bidCount };
  }

  const deposit = Math.round((lastBid.amount * 0.1) / 1000) * 1000;
  const isAwaiting = spec.award === 'awaiting';
  await prisma.auctionAward.create({
    data: {
      auctionId,
      auctionItemId: lotId,
      bidId: lastBid.id,
      buyerId: lastBid.bidderId,
      tier: AuctionAwardTier.PRIMARY_WINNER,
      offerAmount: lastBid.amount,
      depositAmount: deposit,
      status: isAwaiting ? AuctionAwardStatus.AWAITING_CHECKOUT : AuctionAwardStatus.PAID,
      expiresAt: isAwaiting
        ? clock.hoursFromNow(random.int(6, 40))
        : new Date(endTime.getTime() + 48 * 3_600_000),
      confirmedAt: isAwaiting ? null : new Date(endTime.getTime() + 3_600_000),
      completedAt: isAwaiting ? null : new Date(endTime.getTime() + 7_200_000),
    },
  });

  return { amount: lastBid.amount, bidderId: lastBid.bidderId, bidCount };
}

function appendAuctionGroup(grouped: DemoAuctions, entry: DemoAuction): void {
  if (entry.status === AuctionStatus.ACTIVE) {
    grouped.live.push(entry);
    return;
  }
  if (entry.status === AuctionStatus.SCHEDULED) {
    grouped.upcoming.push(entry);
    return;
  }
  if (entry.status === AuctionStatus.ENDED) {
    grouped.awaitingPayment.push(entry);
    return;
  }
  grouped.settled.push(entry);
}

async function seedSessionLots(
  prisma: PrismaClient,
  auctionId: string,
  spec: SeedAuctionSessionSpec,
  sessionLots: SeedAuctionLotSpec[],
  sessionSellerId: string,
  sellerByShopKey: Map<string, string>,
  startTime: Date,
  endTime: Date,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
): Promise<string[]> {
  const lotIds: string[] = [];
  let sessionHighestBid: { amount: number; bidderId: string } | null = null;
  let sessionTotalBidsCount = 0;

  for (const [lotIndex, lotSpec] of sessionLots.entries()) {
    const lotSellerId = sellerByShopKey.get(lotSpec.sellerKey) ?? sessionSellerId;
    const lotImages = [0, 1, 2].map((imageIndex) =>
      getManifestAssetUrl(`lot:${lotSpec.lotKey}:${imageIndex}`),
    );
    const lot = await prisma.auctionItem.create({
      data: {
        auctionId,
        sellerId: lotSellerId,
        title: lotSpec.title,
        description: `${lotSpec.subtitle} Kèm ảnh chi tiết và giấy thẩm định.`,
        images: lotImages,
        threeModelKey: lotSpec.threeModelKey,
        proposedStartingPrice: lotSpec.startingPrice,
        proposedBidIncrement: lotSpec.bidIncrement,
        proposedReservePrice: Math.round((lotSpec.startingPrice * 1.35) / 100_000) * 100_000,
        startingPrice: lotSpec.startingPrice,
        bidIncrement: lotSpec.bidIncrement,
        reservePrice: Math.round((lotSpec.startingPrice * 1.35) / 100_000) * 100_000,
        lotNumber: lotIndex + 1,
        status: AuctionItemStatus.APPROVED,
        lotStatus: spec.status,
        startTime,
        endTime,
        originalEndTime: endTime,
        reviewedByAdminId: people.admin.id,
        reviewedAt: clock.minutesFromNow(spec.startMinutes - random.int(60, 2880)),
        appraisalCertificateNumber: lotSpec.certificateCode,
        appraisalAgency: lotSpec.appraisalAgency,
        certificateImages: [getManifestAssetUrl(`cert:${lotSpec.lotKey}`)],
        certificateIssueDate: clock.daysAgo(random.int(30, 360)),
        weightGrams: lotSpec.weightGrams,
      },
      select: { id: true },
    });
    lotIds.push(lot.id);

    const lotResult = await seedLotBidsAndAward(
      prisma,
      auctionId,
      lot.id,
      spec,
      lotSpec,
      startTime,
      endTime,
      clock,
      random,
      people,
    );
    if (lotResult) {
      sessionTotalBidsCount += lotResult.bidCount;
      if (!sessionHighestBid || lotResult.amount > sessionHighestBid.amount) {
        sessionHighestBid = { amount: lotResult.amount, bidderId: lotResult.bidderId };
      }
    }
  }

  if (sessionHighestBid && sessionTotalBidsCount > 0) {
    await prisma.auction.update({
      where: { id: auctionId },
      data: {
        currentHighestBid: sessionHighestBid.amount,
        currentHighestBidderId: sessionHighestBid.bidderId,
        totalBidsCount: sessionTotalBidsCount,
      },
    });
  }

  return lotIds;
}

export async function seedAuctionsAndBids(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
): Promise<DemoAuctions> {
  const grouped: DemoAuctions = { live: [], upcoming: [], awaitingPayment: [], settled: [] };
  const sellerByShopKey = new Map<string, string>();
  for (const seller of people.sellers) {
    if (seller.shopKey) {
      sellerByShopKey.set(seller.shopKey, seller.id);
    }
  }

  let complaintIndex = 0;

  for (const spec of SEED_AUCTION_SESSIONS) {
    const startTime = clock.minutesFromNow(spec.startMinutes);
    const endTime = clock.minutesFromNow(spec.endMinutes);
    const sessionSellerId = sellerByShopKey.get(spec.sellerKey) ?? people.sellers[0].id;
    const sessionLots = SEED_AUCTION_LOTS.filter((lot) => lot.sessionKey === spec.sessionKey);
    const firstLot = sessionLots[0];
    const startingPrice = firstLot ? firstLot.startingPrice : 10_000_000;
    const bidIncrement = firstLot ? firstLot.bidIncrement : 500_000;

    const auction = await prisma.auction.create({
      data: {
        title: spec.title,
        description: `${spec.description} Hiện vật đã qua thẩm định, có giấy chứng nhận kèm theo.`,
        imageUrl: getManifestAssetUrl(`auction:${spec.sessionKey}`),
        sellerId: sessionSellerId,
        createdByAdminId: people.admin.id,
        startingPrice,
        bidIncrement,
        reservePrice: Math.round((startingPrice * 1.35) / 100_000) * 100_000,
        status: spec.status,
        startTime,
        endTime,
        originalEndTime: endTime,
        minBuyerReputation: 50,
        minSellerReputation: 80,
        createdAt: clock.minutesFromNow(spec.startMinutes - random.int(2880, 10080)),
      },
      select: { id: true },
    });

    const lotIds = await seedSessionLots(
      prisma,
      auction.id,
      spec,
      sessionLots,
      sessionSellerId,
      sellerByShopKey,
      startTime,
      endTime,
      clock,
      random,
      people,
    );

    if (spec.status === AuctionStatus.SETTLED && lotIds.length > 0 && complaintIndex < 2) {
      const scene = COMPLAINT_EVIDENCE_SCENES[complaintIndex % COMPLAINT_EVIDENCE_SCENES.length];
      complaintIndex += 1;
      await prisma.auctionComplaint.create({
        data: {
          auctionId: auction.id,
          auctionItemId: lotIds[0],
          reporterId: random.pick(people.buyers).id,
          reporterRole: Role.BUYER,
          reason: 'Hiện vật nhận được có vết xước nhẹ ở viền chưa thể hiện rõ trong ảnh.',
          evidenceUrls: [getManifestAssetUrl(`complaint:${scene.complaintKey}`)],
          createdAt: new Date(endTime.getTime() + 2 * 86_400_000),
        },
      });
    }

    appendAuctionGroup(grouped, { id: auction.id, title: spec.title, status: spec.status, lotIds });
  }

  return grouped;
}
