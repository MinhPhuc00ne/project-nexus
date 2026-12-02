/**
 * Demo reviews, review media, conversations, notifications, wishlists, and multi-category banners.
 */
import {
  BannerCreatorRole,
  ChatContextType,
  ChatConversationStatus,
  ChatConversationType,
  NotificationChannel,
  NotificationType,
  OrderStatus,
  PrismaClient,
  ReviewMediaType,
  Role,
} from '@prisma/client';
import { REVIEW_MEDIA_SCENES, SEED_BANNERS } from './catalog-data';
import { getManifestAssetUrl } from './cloudinary-manifest-loader';
import { DemoClock, SeededRandom } from './random';
import type { DemoPeople } from './01-users-shops';
import type { DemoCatalog } from './02-catalog-inventory';
import type { DemoOrder } from './04-orders-escrow-disputes';

const SHOP_COMMENTS = [
  'Cửa hàng đóng gói rất kỹ, sản phẩm đúng như mô tả.',
  'Phản hồi nhanh, tư vấn rõ ràng về nguồn gốc và bảo hành.',
  'Giao hàng đúng hẹn, hộp bảo quản chắc chắn.',
  'Chủ cửa hàng am hiểu sản phẩm, có hồ sơ kiểm định đầy đủ.',
];

const PRODUCT_COMMENTS = [
  'Hoàn thiện sắc nét, phụ kiện đi kèm nguyên vẹn. Rất hài lòng.',
  'Sản phẩm thực tế đẹp hơn ảnh, chi tiết tinh xảo.',
  'Đúng mô tả và tình trạng như cửa hàng đã tư vấn trước.',
  'Đóng gói chống sốc cẩn thận, nhận hàng nguyên vẹn.',
  'Mức giá hợp lý so với chất lượng và dịch vụ bảo hành.',
];

const BUYER_MESSAGES = [
  'Chào cửa hàng, sản phẩm này có kèm giấy kiểm định không ạ?',
  'Nhờ cửa hàng gửi thêm ảnh góc chi tiết mặt sau giúp mình nhé.',
  'Nếu đặt hai sản phẩm cùng lúc thì thời gian giao hàng thế nào ạ?',
  'Sản phẩm này hiện vẫn còn sẵn hàng tại kho chứ ạ?',
];

const SELLER_REPLIES = [
  'Dạ có đầy đủ giấy kiểm định và phiếu bảo hành kèm theo ạ.',
  'Mình gửi thêm ảnh chi tiết thực tế để quý khách tham khảo ngay ạ.',
  'Đặt từ hai sản phẩm cửa hàng sẽ hỗ trợ đóng gói gộp và giao nhanh ạ.',
  'Dạ sản phẩm hiện vẫn còn sẵn hàng tại kho để giao ngay ạ.',
];

async function maybeCreateShopReview(
  prisma: PrismaClient,
  order: DemoOrder,
  reviewedAt: Date,
  reviewScenes: string[],
  random: SeededRandom,
): Promise<number> {
  if (!random.chance(0.75)) return 0;

  const rating = random.chance(0.7) ? 5 : random.int(3, 4);
  const sceneKey = random.pick(reviewScenes);
  await prisma.review.create({
    data: {
      orderId: order.id,
      reviewerId: order.buyerId,
      targetUserId: order.sellerId,
      rating,
      comment: random.pick(SHOP_COMMENTS),
      isShopReview: true,
      createdAt: reviewedAt,
      media: random.chance(0.35)
        ? {
            create: {
              mediaType: ReviewMediaType.IMAGE,
              url: getManifestAssetUrl(`review:${sceneKey}`),
              mimeType: 'image/webp',
              sortOrder: 0,
            },
          }
        : undefined,
      replies: random.chance(0.45)
        ? {
            create: {
              authorId: order.sellerId,
              authorRole: Role.SELLER,
              content: 'Cảm ơn quý khách đã tin tưởng cửa hàng, hẹn gặp lại quý khách!',
              createdAt: new Date(reviewedAt.getTime() + 3_600_000),
            },
          }
        : undefined,
    },
  });
  return 1;
}

async function createProductReviewsForOrder(
  prisma: PrismaClient,
  order: DemoOrder,
  reviewedAt: Date,
  reviewScenes: string[],
  random: SeededRandom,
): Promise<number> {
  let count = 0;
  for (const productId of order.productIds) {
    if (!random.chance(0.65)) continue;
    const rating = random.chance(0.65) ? 5 : random.int(3, 4);
    const prodSceneKey = random.pick(reviewScenes);
    const mediaUrl = random.chance(0.35) ? getManifestAssetUrl(`review:${prodSceneKey}`) : null;

    await prisma.productReview.create({
      data: {
        orderId: order.id,
        productId,
        reviewerId: order.buyerId,
        rating,
        comment: random.pick(PRODUCT_COMMENTS),
        mediaUrls: mediaUrl ? [mediaUrl] : [],
        helpfulCount: random.int(0, 12),
        createdAt: reviewedAt,
        media: mediaUrl
          ? {
              create: {
                mediaType: ReviewMediaType.IMAGE,
                url: mediaUrl,
                mimeType: 'image/webp',
                sortOrder: 0,
              },
            }
          : undefined,
      },
    });
    count += 1;

    await prisma.product.update({
      where: { id: productId },
      data: {
        reviewCount: { increment: 1 },
        ratingSum: { increment: rating },
      },
    });
  }
  return count;
}

async function seedReviewsForOrders(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  orders: DemoOrder[],
): Promise<{ shopReviews: number; productReviews: number }> {
  const reviewable = orders.filter(
    (order) => order.status === OrderStatus.CONFIRMED || order.status === OrderStatus.DELIVERED,
  );

  let shopReviews = 0;
  let productReviews = 0;
  const reviewScenes = REVIEW_MEDIA_SCENES.map((scene) => scene.reviewKey);

  for (const order of reviewable) {
    const reviewedAt = new Date(order.createdAt.getTime() + random.int(2, 9) * 86_400_000);
    if (reviewedAt > clock.now) continue;

    shopReviews += await maybeCreateShopReview(prisma, order, reviewedAt, reviewScenes, random);
    productReviews += await createProductReviewsForOrder(
      prisma,
      order,
      reviewedAt,
      reviewScenes,
      random,
    );
  }

  const reviewed = await prisma.product.findMany({
    where: { reviewCount: { gt: 0 } },
    select: { id: true, reviewCount: true, ratingSum: true },
  });
  for (const product of reviewed) {
    const average = Math.min(5, Number((product.ratingSum / product.reviewCount).toFixed(2)));
    await prisma.product.update({
      where: { id: product.id },
      data: { averageRating: average },
    });
  }

  return { shopReviews, productReviews };
}

async function seedConversations(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
): Promise<number> {
  let conversations = 0;
  for (const buyer of people.buyers) {
    const seller = random.pick(people.sellers);
    const startedAt = clock.hoursAgo(random.int(1, 72));
    const buyerMessage = random.pick(BUYER_MESSAGES);
    const sellerReply = random.pick(SELLER_REPLIES);
    const replyAt = new Date(startedAt.getTime() + random.int(3, 90) * 60_000);

    await prisma.chatConversation.create({
      data: {
        type: ChatConversationType.BUYER_SELLER,
        participant1Id: buyer.id,
        participant2Id: seller.id,
        contextType: ChatContextType.PRODUCT,
        status: ChatConversationStatus.IN_PROGRESS,
        lastMessage: sellerReply,
        lastMessageAt: replyAt,
        unreadCountUser1: 1,
        createdAt: startedAt,
        updatedAt: replyAt,
        messages: {
          create: [
            { senderId: buyer.id, body: buyerMessage, isRead: true, createdAt: startedAt },
            { senderId: seller.id, body: sellerReply, isRead: false, createdAt: replyAt },
          ],
        },
      },
    });
    conversations += 1;
  }

  const ticketBuyer = random.pick(people.buyers);
  const ticketStaff = random.pick(people.staff);
  const ticketOpenedAt = clock.minutesAgo(random.int(5, 90));
  const staffMsg = 'Nhân viên đang kiểm tra với đơn vị vận chuyển, quý khách vui lòng chờ ít phút.';
  await prisma.chatConversation.create({
    data: {
      type: ChatConversationType.STAFF_BUYER,
      participant1Id: ticketBuyer.id,
      participant2Id: ticketStaff.id,
      assignedStaffId: ticketStaff.id,
      title: 'Yêu cầu hỗ trợ đơn hàng chưa cập nhật vận chuyển',
      contextType: ChatContextType.ORDER,
      status: ChatConversationStatus.IN_PROGRESS,
      lastMessage: staffMsg,
      lastMessageAt: ticketOpenedAt,
      createdAt: ticketOpenedAt,
      updatedAt: ticketOpenedAt,
      messages: {
        create: [
          {
            senderId: ticketBuyer.id,
            body: 'Đơn của mình 3 ngày chưa thấy cập nhật vận chuyển, nhờ hỗ trợ kiểm tra.',
            isRead: true,
            createdAt: ticketOpenedAt,
          },
          {
            senderId: ticketStaff.id,
            body: staffMsg,
            isRead: false,
            createdAt: new Date(ticketOpenedAt.getTime() + 120_000),
          },
        ],
      },
    },
  });
  conversations += 1;

  const queuedBuyer = random.pick(people.buyers);
  const queuedMsg = 'Mình muốn xác minh giấy thẩm định của một lô hàng đang đấu giá.';
  await prisma.chatConversation.create({
    data: {
      type: ChatConversationType.STAFF_BUYER,
      participant1Id: queuedBuyer.id,
      title: 'Yêu cầu hỗ trợ xác minh giấy thẩm định hiện vật',
      contextType: ChatContextType.GENERAL,
      status: ChatConversationStatus.OPEN,
      lastMessage: queuedMsg,
      lastMessageAt: clock.minutesAgo(random.int(1, 20)),
      createdAt: clock.minutesAgo(random.int(1, 20)),
      messages: {
        create: {
          senderId: queuedBuyer.id,
          body: queuedMsg,
          createdAt: clock.minutesAgo(random.int(1, 20)),
        },
      },
    },
  });
  return conversations + 1;
}

export async function seedReviewsChatAndEngagement(
  prisma: PrismaClient,
  clock: DemoClock,
  random: SeededRandom,
  people: DemoPeople,
  catalog: DemoCatalog,
  orders: DemoOrder[],
): Promise<{
  shopReviews: number;
  productReviews: number;
  conversations: number;
  notifications: number;
  wishlistItems: number;
  banners: number;
}> {
  const { shopReviews, productReviews } = await seedReviewsForOrders(prisma, clock, random, orders);
  const conversations = await seedConversations(prisma, clock, random, people);

  let wishlistItems = 0;
  for (const buyer of people.buyers) {
    for (const product of random.sample(catalog.products, random.int(3, 8))) {
      await prisma.wishlistItem.create({
        data: {
          userId: buyer.id,
          productId: product.id,
          createdAt: clock.daysAgo(random.int(0, 20)),
        },
      });
      wishlistItems += 1;
    }
  }

  let notifications = 0;
  const notificationTemplates: Array<{
    title: string;
    content: string;
    type: NotificationType;
    targetUrl: string;
  }> = [
    {
      title: 'Đơn hàng của bạn đã được giao',
      content: 'Đơn hàng đã tới nơi. Vui lòng xác nhận để hoàn tất giao dịch.',
      type: NotificationType.ORDER,
      targetUrl: '/buyer/orders',
    },
    {
      title: 'Bạn đang là người giữ giá cao nhất',
      content: 'Một lô trong phiên đấu giá trực tiếp vừa được bạn giữ giá cao nhất.',
      type: NotificationType.AUCTION,
      targetUrl: '/auction',
    },
    {
      title: 'Nạp tiền vào ví thành công',
      content: 'Số dư ví thanh toán Nexus của bạn vừa được cập nhật.',
      type: NotificationType.PAYMENT,
      targetUrl: '/buyer/wallet',
    },
  ];

  for (const person of [...people.buyers, ...people.sellers]) {
    for (const template of random.sample(notificationTemplates, random.int(1, 3))) {
      const createdAt = clock.hoursAgo(random.int(1, 120));
      await prisma.notification.create({
        data: {
          userId: person.id,
          title: template.title,
          content: template.content,
          type: template.type,
          channel: NotificationChannel.IN_APP,
          targetUrl: template.targetUrl,
          isRead: random.chance(0.4),
          createdAt,
        },
      });
      notifications += 1;
    }
  }

  for (const banner of SEED_BANNERS) {
    const isStaffBanner = banner.creatorRole === BannerCreatorRole.STAFF && people.staff.length > 0;
    const creatorId = isStaffBanner ? people.staff[0].id : people.admin.id;
    const creatorRole = isStaffBanner ? BannerCreatorRole.STAFF : BannerCreatorRole.ADMIN;

    await prisma.eventBanner.create({
      data: {
        title: banner.title,
        imageUrl: getManifestAssetUrl(`banner:${banner.bannerKey}`),
        targetUrl: banner.targetUrl,
        startsAt: clock.daysAgo(2),
        endsAt: clock.daysFromNow(14),
        isActive: true,
        priority: banner.priority,
        creatorId,
        creatorRole,
      },
    });
  }

  return {
    shopReviews,
    productReviews,
    conversations,
    notifications,
    wishlistItems,
    banners: SEED_BANNERS.length,
  };
}
