import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  NotificationChannel,
  NotificationType,
  Prisma,
  StaffRequestPriority,
  StaffRequestStatus,
} from '@prisma/client';
import { AuditLogService } from '../../../core/audit/audit-log.service';
import { notifyAllAdmins } from '../../../core/notifications/admin-notification.util';
import {
  NotificationPublisher,
  publishNotification,
} from '../../../core/notifications/notification-publisher.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import type {
  CreateStaffRequestInput,
  QueryStaffRequestsInput,
  ReplyStaffRequestInput,
} from '../dtos/staff-request.dto';

const staffRequestInclude = {
  staff: {
    select: {
      id: true,
      fullName: true,
      email: true,
      avatarUrl: true,
    },
  },
  repliedBy: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
} satisfies Prisma.StaffRequestInclude;

/**
 * Manages internal requests submitted by support staff to administrators and
 * tracks administrator replies and status transitions.
 */
@Injectable()
export class StaffRequestService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly notifications?: NotificationPublisher,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  /**
   * Creates a new staff request, notifies all administrators, and records an audit entry.
   */
  async createRequest(staffId: string, dto: CreateStaffRequestInput) {
    const created = await this.prisma.staffRequest.create({
      data: {
        staffId,
        title: dto.title.trim(),
        category: dto.category.trim(),
        priority: dto.priority as StaffRequestPriority,
        content: dto.content.trim(),
        status: StaffRequestStatus.PENDING,
      },
      include: staffRequestInclude,
    });

    await notifyAllAdmins(
      this.prisma,
      {
        title: 'New Staff Request',
        content: `${created.staff.fullName} submitted "${created.title}" (${created.priority}).`,
        type: NotificationType.SYSTEM,
        targetUrl: '/admin/staff-requests',
        metadata: {
          staffRequestId: created.id,
          category: created.category,
          priority: created.priority,
        },
      },
      this.notifications,
    );

    await this.auditLog?.record({
      eventName: 'STAFF_REQUEST_CREATED',
      operatorId: staffId,
      payload: {
        staffRequestId: created.id,
        title: created.title,
        category: created.category,
        priority: created.priority,
      },
    });

    return created;
  }

  /**
   * Lists paginated requests submitted by the authenticated staff member.
   */
  async listMyRequests(staffId: string, query: QueryStaffRequestsInput) {
    const where: Prisma.StaffRequestWhereInput = { staffId };
    this.applyFilters(where, query, false);
    return this.paginateRequests(where, query);
  }

  /**
   * Lists all staff requests for administrator triage with status, priority, and search filters.
   */
  async listAllRequests(query: QueryStaffRequestsInput) {
    const where: Prisma.StaffRequestWhereInput = {};
    this.applyFilters(where, query, true);
    return this.paginateRequests(where, query);
  }

  /**
   * Records an administrator reply and status update, notifies the requesting staff member,
   * and writes an audit log entry.
   */
  async replyToRequest(adminId: string, id: string, dto: ReplyStaffRequestInput) {
    const existing = await this.prisma.staffRequest.findUnique({
      where: { id },
      select: { id: true, staffId: true, title: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Staff request not found');
    }

    const updated = await this.prisma.staffRequest.update({
      where: { id },
      data: {
        status: dto.status as StaffRequestStatus,
        adminReply: dto.adminReply.trim(),
        repliedById: adminId,
        repliedAt: new Date(),
      },
      include: staffRequestInclude,
    });

    await publishNotification(
      this.prisma,
      {
        userId: existing.staffId,
        title: 'Admin Replied to Your Request',
        content: `Your request "${existing.title}" is now ${updated.status}.`,
        type: NotificationType.SYSTEM,
        channel: NotificationChannel.IN_APP,
        targetUrl: '/staff/requests',
        metadata: {
          staffRequestId: updated.id,
          status: updated.status,
        },
      },
      this.notifications,
    );

    await this.auditLog?.record({
      eventName: 'STAFF_REQUEST_REPLIED',
      operatorId: adminId,
      payload: {
        staffRequestId: updated.id,
        previousStatus: existing.status,
        status: updated.status,
      },
    });

    return updated;
  }

  private applyFilters(
    where: Prisma.StaffRequestWhereInput,
    query: QueryStaffRequestsInput,
    includeAuthorSearch: boolean,
  ): void {
    if (query.status) {
      where.status = query.status as StaffRequestStatus;
    }
    if (query.priority) {
      where.priority = query.priority as StaffRequestPriority;
    }
    if (query.search?.trim()) {
      const search = query.search.trim();
      const orConditions: Prisma.StaffRequestWhereInput[] = [
        { title: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
      if (includeAuthorSearch) {
        orConditions.push(
          { staff: { fullName: { contains: search, mode: 'insensitive' } } },
          { staff: { email: { contains: search, mode: 'insensitive' } } },
        );
      }
      where.OR = orConditions;
    }
  }

  private async paginateRequests(
    where: Prisma.StaffRequestWhereInput,
    query: QueryStaffRequestsInput,
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.max(1, Math.min(100, query.limit || 10));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      this.prisma.staffRequest.count({ where }),
      this.prisma.staffRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        include: staffRequestInclude,
      }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
