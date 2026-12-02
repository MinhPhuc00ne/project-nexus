/**
 * Demo orders covering every state of the order machine, with the escrow,
 * payment, shipment, after-sales and dispute rows that belong to each.
 */
import {
  AfterSalesKind,
  AfterSalesStatus,
  CarrierName,
  DisputeStatus,
  EscrowStatus,
  OrderCancellationActor,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  PrismaClient,
  ShipmentStatus,
  WalletTransactionType,
  WalletType,
} from '@prisma/client';
import { DemoClock, SeededRandom } from './random';
import type { DemoPeople } from './01-users-shops';
import type { DemoCatalog, DemoProduct } from './02-catalog-inventory';

export interface DemoOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: Date;
  productIds: string[];
}

const PLAN: Array<{ status: OrderStatus; count: number; minDaysAgo: number; maxDaysAgo: number }> =
  [
    { status: OrderStatus.PENDING_PAYMENT, count: 4, minDaysAgo: 0, maxDaysAgo: 1 },
    { status: OrderStatus.PAID, count: 6, minDaysAgo: 0, maxDaysAgo: 3 },
    { status: OrderStatus.PREPARING, count: 5, minDaysAgo: 1, maxDaysAgo: 5 },
    { status: OrderStatus.SHIPPING, count: 6, minDaysAgo: 2, maxDaysAgo: 8 },
    { status: OrderStatus.DELIVERED, count: 8, minDaysAgo: 4, maxDaysAgo: 14 },
    { status: OrderStatus.CONFIRMED, count: 16, minDaysAgo: 5, maxDaysAgo: 30 },
    { status: OrderStatus.CANCELLED, count: 4, minDaysAgo: 2, maxDaysAgo: 20 },
    { status: OrderStatus.REFUNDED, count: 3, minDaysAgo: 6, maxDaysAgo: 25 },
  ];

const ESCROW_HELD: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PREPARING,
  OrderStatus.SHIPPING,
  OrderStatus.DELIVERED,
];

const SHIPMENT_STATE: Partial<Record<OrderStatus, ShipmentStatus>> = {
  [OrderStatus.PREPARING]: ShipmentStatus.CREATED,
  [OrderStatus.SHIPPING]: ShipmentStatus.IN_TRANSIT,
  [OrderStatus.DELIVERED]: ShipmentStatus.DELIVERED,
  [OrderStatus.CONFIRMED]: ShipmentStatus.DELIVERED,
  [OrderStatus.REFUNDED]: ShipmentStatus.RETURNED,
};

function addressSnapshot(fullName: string, random: SeededRandom): Prisma.InputJsonObject {
  const place = random.pick([
    { city: 'Hà Nội', district: 'Hoàn Kiếm', ward: 'Hàng Bạc', street: '48 Hàng Bạc' },
    { city: 'Hồ Chí Minh', district: 'Quận 1', ward: 'Bến Nghé', street: '91 Đồng Khởi' },
    { city: 'Đà Nẵng', district: 'Hải Châu', ward: 'Thạch Thang', street: '25 Bạch Đằng' },
  ]);
  return {
    recipientName: fullName,
    phone: `09${String(10_000_000 + random.int(0, 89_999_999)).slice(0, 8)}`,
    ...place,
    country: 'VN',
  };
}

async function seedOrderAttachments(
  prisma: PrismaClient,
  orderId: string,
  status: OrderStatus,
  totalAmount: number,
  subtotal: number,
  shippingFee: number,
  createdAt: Date,
  buyerId: string,
  people: DemoPeople,
  escrowWalletId: string,
  revenueWalletId: string,
  random: SeededRandom,
): Promise<void> {
  const platformFeePercentage = 7;
  const isPaidOrder = status !== OrderStatus.PENDING_PAYMENT;
  await prisma.payment.create({
    data: {
      orderId,
      provider: isPaidOrder
        ? random.pick([PaymentProvider.PAYOS, PaymentProvider.WALLET, PaymentProvider.COD])
        : PaymentProvider.PAYOS,
      amount: totalAmount,
      status: isPaidOrder ? PaymentStatus.SUCCESS : PaymentStatus.PENDING,
      transactionCode: `PAY-${random.int(100_000, 999_999)}`,
      createdAt,
      updatedAt: createdAt,
    },
  });

  const platformFee = Math.round((subtotal * platformFeePercentage) / 100);
  const sellerPayout = subtotal - platformFee;
  if (status !== OrderStatus.PENDING_PAYMENT && status !== OrderStatus.CANCELLED) {
    let escrowStatus: EscrowStatus = EscrowStatus.DISBURSED;
    if (ESCROW_HELD.includes(status)) {
      escrowStatus = EscrowStatus.HELD;
    } else if (status === OrderStatus.REFUNDED) {
      escrowStatus = EscrowStatus.REFUNDED;
    }

    await prisma.escrowRecord.create({
      data: {
        orderId,
        totalAmount,
        platformFee,
        sellerPayout,
        status: escrowStatus,
        heldAt: createdAt,
        disbursedAt:
          escrowStatus === EscrowStatus.DISBURSED
            ? new Date(createdAt.getTime() + 5 * 86_400_000)
            : null,
        refundedAt:
          escrowStatus === EscrowStatus.REFUNDED
            ? new Date(createdAt.getTime() + 3 * 86_400_000)
            : null,
      },
    });

    if (escrowStatus === EscrowStatus.HELD) {
      await prisma.walletTransaction.create({
        data: {
          walletId: escrowWalletId,
          amount: totalAmount,
          type: WalletTransactionType.ESCROW_LOCK,
          referenceId: orderId,
          description: `Tạm giữ thanh toán đơn hàng ${orderId}`,
          createdAt,
        },
      });
    } else if (escrowStatus === EscrowStatus.DISBURSED) {
      await prisma.walletTransaction.create({
        data: {
          walletId: revenueWalletId,
          amount: platformFee,
          type: WalletTransactionType.PLATFORM_FEE,
          referenceId: orderId,
          description: `Phí dịch vụ đơn hàng ${orderId}`,
          createdAt: new Date(createdAt.getTime() + 5 * 86_400_000),
        },
      });
    }
  }

  const shipmentStatus = SHIPMENT_STATE[status];
  if (shipmentStatus) {
    await prisma.shipment.create({
      data: {
        orderId,
        carrier: CarrierName.GHN,
        shippingFee,
        chargeableWeight: random.int(500, 9000) / 100,
        status: shipmentStatus,
        waybillCode: `GHN${random.int(10_000_000, 99_999_999)}`,
        trackingNumber: `GHN${random.int(10_000_000, 99_999_999)}`,
        createdAt: new Date(createdAt.getTime() + 3_600_000),
        updatedAt: new Date(createdAt.getTime() + 7_200_000),
      },
    });
  }

  await seedOrderAfterSalesAndDisputes(prisma, orderId, status, createdAt, buyerId, people, random);
}

async function seedOrderAfterSalesAndDisputes(
  prisma: PrismaClient,
  orderId: string,
  status: OrderStatus,
  createdAt: Date,
  buyerId: string,
  people: DemoPeople,
  random: SeededRandom,
): Promise<void> {
  if (status === OrderStatus.REFUNDED) {
    await prisma.afterSalesRequest.create({
      data: {
        orderId,
        kind: AfterSalesKind.RETURN,
        status: AfterSalesStatus.COMPLETED,
        requestedBy: buyerId,
        reason: 'Sản phẩm thực tế không khớp mô tả, đề nghị hoàn tiền.',
        refundToWallet: true,
        reviewedBy: random.pick(people.staff).id,
        decisionReason: 'Chấp nhận hoàn tiền sau khi đối chiếu ảnh kiểm tra.',
        receivedAt: new Date(createdAt.getTime() + 2 * 86_400_000),
        createdAt: new Date(createdAt.getTime() + 86_400_000),
        updatedAt: new Date(createdAt.getTime() + 3 * 86_400_000),
      },
    });
    return;
  }

  if (status === OrderStatus.DELIVERED && random.chance(0.35)) {
    await prisma.afterSalesRequest.create({
      data: {
        orderId,
        kind: AfterSalesKind.RETURN,
        status: random.pick([AfterSalesStatus.REQUESTED, AfterSalesStatus.APPROVING]),
        requestedBy: buyerId,
        reason: 'Bề mặt sản phẩm có vết xước chưa thể hiện trong ảnh.',
        refundToWallet: true,
        createdAt: new Date(createdAt.getTime() + 43_200_000),
        updatedAt: new Date(createdAt.getTime() + 43_200_000),
      },
    });
    return;
  }

  if (status === OrderStatus.SHIPPING && random.chance(0.3)) {
    await prisma.dispute.create({
      data: {
        orderId,
        openedByUserId: buyerId,
        reason: 'Đơn hàng quá thời hạn giao mà chưa có cập nhật từ đơn vị vận chuyển.',
        status: random.pick([DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW]),
        createdAt: new Date(createdAt.getTime() + 86_400_000),
        updatedAt: new Date(createdAt.getTime() + 86_400_000),
      },
    });
    return;
  }

  if (status === OrderStatus.CONFIRMED && random.chance(0.15)) {
    const resolvedAt = new Date(createdAt.getTime() + 4 * 86_400_000);
    await prisma.dispute.create({
      data: {
        orderId,
        openedByUserId: buyerId,
        reason: 'Thiếu phụ kiện đi kèm trong kiện hàng.',
        status: random.pick([
          DisputeStatus.RESOLVED_BUYER_FAVOR,
          DisputeStatus.RESOLVED_SELLER_FAVOR,
        ]),
        resolutionNotes: 'Đã đối chiếu ảnh đóng gói và biên nhận của đơn vị vận chuyển.',
        resolvedByUserId: random.pick(people.staff).id,
        resolvedAt,
        createdAt: new Date(createdAt.getTime() + 2 * 86_400_000),
        updatedAt: resolvedAt,
      },
    });
  }
}

export async function seedOrdersEscrowAndDisputes(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
  catalog: DemoCatalog,
): Promise<DemoOrder[]> {
  const escrowWallet = await prisma.wallet.findFirst({
    where: { type: WalletType.ESCROW_LIABILITY, userId: null },
    select: { id: true },
  });
  const revenueWallet = await prisma.wallet.findFirst({
    where: { type: WalletType.PLATFORM_REVENUE, userId: null },
    select: { id: true },
  });
  if (!escrowWallet || !revenueWallet) {
    throw new Error('Platform wallets are missing; run npm run db:bootstrap first');
  }

  const orders: DemoOrder[] = [];
  let sellerCursor = 0;

  for (const step of PLAN) {
    for (let index = 0; index < step.count; index += 1) {
      const buyer = random.pick(people.buyers);
      const seller = people.sellers[sellerCursor % people.sellers.length];
      sellerCursor += 1;
      const sellerProducts = catalog.products.filter(
        (product: DemoProduct) => product.sellerId === seller.id,
      );
      if (sellerProducts.length === 0) continue;

      const lines = random.sample(
        sellerProducts,
        random.int(1, Math.min(3, sellerProducts.length)),
      );
      const createdAt = clock.daysAgo(random.int(step.minDaysAgo, step.maxDaysAgo));

      const items = lines.map((product) => {
        const quantity = random.int(1, 2);
        const unitPrice = product.salePrice ?? product.basePrice;
        return {
          productId: product.id,
          titleSnapshot: product.title,
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
        };
      });

      const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
      const shippingFee = random.money(20_000, 60_000, 5_000);
      const totalAmount = subtotal + shippingFee;

      const order = await prisma.order.create({
        data: {
          buyerId: buyer.id,
          sellerId: seller.id,
          subtotal,
          shippingFee,
          totalAmount,
          status: step.status,
          shippingAddressSnapshot: addressSnapshot(buyer.fullName, random),
          cancellationActor:
            step.status === OrderStatus.CANCELLED
              ? random.pick([
                  OrderCancellationActor.BUYER,
                  OrderCancellationActor.SELLER,
                  OrderCancellationActor.SYSTEM,
                ])
              : null,
          createdAt,
          updatedAt: createdAt,
          items: { create: items },
        },
        select: { id: true },
      });

      await seedOrderAttachments(
        prisma,
        order.id,
        step.status,
        totalAmount,
        subtotal,
        shippingFee,
        createdAt,
        buyer.id,
        people,
        escrowWallet.id,
        revenueWallet.id,
        random,
      );

      orders.push({
        id: order.id,
        buyerId: buyer.id,
        sellerId: seller.id,
        status: step.status,
        totalAmount,
        createdAt,
        productIds: items.map((item) => item.productId),
      });
    }
  }

  return orders;
}
