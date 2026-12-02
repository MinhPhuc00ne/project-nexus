import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../src/core/prisma/prisma.service';
import { AuctionConsignmentHelper } from '../src/modules/auction/services/auction-consignment.helper';

describe('AuctionConsignmentHelper.getSellerConsignments', () => {
  it('computes totalBidsCount using the maximum of stored totalBidsCount and _count.bids', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'lot-from-count',
        title: 'Vintage Chronograph',
        totalBidsCount: 2,
        _count: { bids: 7 },
        auction: { id: 'auc-1', title: 'Watch Gala', status: 'ACTIVE' },
        awards: [],
      },
      {
        id: 'lot-from-column',
        title: 'Porcelain Vase',
        totalBidsCount: 11,
        _count: { bids: 4 },
        auction: { id: 'auc-1', title: 'Watch Gala', status: 'ACTIVE' },
        awards: [],
      },
      {
        id: 'lot-no-bids',
        title: 'Jade Seal',
        totalBidsCount: null,
        _count: { bids: 0 },
        auction: { id: 'auc-2', title: 'Collectibles Night', status: 'SCHEDULED' },
        awards: [],
      },
    ]);

    const prisma = {
      auctionItem: { findMany },
    } as unknown as PrismaService;

    const helper = new AuctionConsignmentHelper(prisma);
    const result = await helper.getSellerConsignments('seller-123');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sellerId: 'seller-123' },
        include: expect.objectContaining({
          _count: { select: { bids: true } },
        }),
      }),
    );

    expect(result).toHaveLength(3);
    expect(result[0]?.totalBidsCount).toBe(7);
    expect(result[1]?.totalBidsCount).toBe(11);
    expect(result[2]?.totalBidsCount).toBe(0);
    expect('_count' in (result[0] as Record<string, unknown>)).toBe(false);
  });

  it('returns an empty array when the seller has no consigned items', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      auctionItem: { findMany },
    } as unknown as PrismaService;

    const helper = new AuctionConsignmentHelper(prisma);
    const result = await helper.getSellerConsignments('seller-empty');

    expect(result).toEqual([]);
  });
});
