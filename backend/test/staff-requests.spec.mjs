import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from './helpers/vitest-node-compat.mjs';
import tsNode from 'ts-node';

tsNode.register({
  project: fileURLToPath(new URL('../tsconfig.json', import.meta.url)),
  transpileOnly: true,
});

const load = createRequire(import.meta.url);
const { StaffRequestService } = load('../src/modules/admin/services/staff-request.service.ts');
const { CreateStaffRequestSchema, QueryStaffRequestsSchema, ReplyStaffRequestSchema } = load(
  '../src/modules/admin/dtos/staff-request.dto.ts',
);
const { NotFoundException } = load('@nestjs/common');

test('createRequest persists staff request, notifies admins, and records audit log', async () => {
  let createdData;
  const adminNotifications = [];
  const auditEvents = [];

  const prisma = {
    staffRequest: {
      create: async (args) => {
        createdData = args.data;
        return {
          id: 'req-1',
          ...args.data,
          adminReply: null,
          repliedById: null,
          repliedAt: null,
          createdAt: new Date('2026-12-03T00:00:00Z'),
          updatedAt: new Date('2026-12-03T00:00:00Z'),
          staff: {
            id: 'staff-1',
            fullName: 'Alex Staff',
            email: 'alex@staff.com',
            avatarUrl: null,
          },
          repliedBy: null,
        };
      },
    },
    user: {
      findMany: async () => [{ id: 'admin-1' }, { id: 'admin-2' }],
    },
    notification: {
      createMany: async (args) => {
        adminNotifications.push(...args.data);
        return { count: args.data.length };
      },
    },
  };

  const notifications = {
    createMany: async (rows) => {
      adminNotifications.push(...rows);
      return rows.length;
    },
    create: async (row) => row,
  };

  const auditLog = {
    record: async (entry) => {
      auditEvents.push(entry);
    },
  };

  const service = new StaffRequestService(prisma, notifications, auditLog);
  const dto = CreateStaffRequestSchema.parse({
    title: '  Need refund override  ',
    category: 'Escalation',
    priority: 'HIGH',
    content: '  Buyer uploaded proof of damaged parcel.  ',
  });

  const created = await service.createRequest('staff-1', dto);

  assert.equal(created.id, 'req-1');
  assert.equal(createdData.staffId, 'staff-1');
  assert.equal(createdData.title, 'Need refund override');
  assert.equal(createdData.priority, 'HIGH');
  assert.equal(createdData.status, 'PENDING');
  assert.equal(adminNotifications.length, 2);
  assert.equal(adminNotifications[0].targetUrl, '/admin/staff-requests');
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].eventName, 'STAFF_REQUEST_CREATED');
  assert.equal(auditEvents[0].operatorId, 'staff-1');
});

test('listMyRequests scopes to staffId and applies filters and pagination', async () => {
  let countWhere;
  let findArgs;

  const prisma = {
    staffRequest: {
      count: async ({ where }) => {
        countWhere = where;
        return 12;
      },
      findMany: async (args) => {
        findArgs = args;
        return [{ id: 'req-11', title: 'Escalation' }];
      },
    },
  };

  const service = new StaffRequestService(prisma);
  const query = QueryStaffRequestsSchema.parse({
    status: 'PENDING',
    priority: 'URGENT',
    search: 'refund',
    page: 2,
    limit: 5,
  });

  const result = await service.listMyRequests('staff-42', query);

  assert.equal(countWhere.staffId, 'staff-42');
  assert.equal(countWhere.status, 'PENDING');
  assert.equal(countWhere.priority, 'URGENT');
  assert.equal(Array.isArray(countWhere.OR), true);
  assert.equal(countWhere.OR.length, 3);
  assert.equal(findArgs.skip, 5);
  assert.equal(findArgs.take, 5);
  assert.deepEqual(result, {
    items: [{ id: 'req-11', title: 'Escalation' }],
    pagination: {
      page: 2,
      limit: 5,
      total: 12,
      totalPages: 3,
    },
  });
});

test('listAllRequests includes staff author fields in search', async () => {
  let findWhere;

  const prisma = {
    staffRequest: {
      count: async ({ where }) => {
        findWhere = where;
        return 1;
      },
      findMany: async () => [{ id: 'req-99' }],
    },
  };

  const service = new StaffRequestService(prisma);
  const result = await service.listAllRequests(
    QueryStaffRequestsSchema.parse({ search: 'alex@staff.com' }),
  );

  assert.equal(findWhere.OR.length, 5);
  assert.equal(result.items.length, 1);
  assert.equal(result.pagination.total, 1);
});

test('replyToRequest updates status, notifies staff member, and records audit log', async () => {
  let updatedData;
  const sentNotifications = [];
  const auditEvents = [];

  const prisma = {
    staffRequest: {
      findUnique: async ({ where }) =>
        where.id === 'req-1'
          ? {
              id: 'req-1',
              staffId: 'staff-1',
              title: 'Need refund override',
              status: 'PENDING',
            }
          : null,
      update: async ({ data }) => {
        updatedData = data;
        return {
          id: 'req-1',
          staffId: 'staff-1',
          title: 'Need refund override',
          ...data,
        };
      },
    },
  };

  const notifications = {
    create: async (row) => {
      sentNotifications.push(row);
      return row;
    },
  };

  const auditLog = {
    record: async (entry) => {
      auditEvents.push(entry);
    },
  };

  const service = new StaffRequestService(prisma, notifications, auditLog);
  const dto = ReplyStaffRequestSchema.parse({
    status: 'RESOLVED',
    adminReply: '  Approved and processed.  ',
  });

  const updated = await service.replyToRequest('admin-1', 'req-1', dto);

  assert.equal(updated.status, 'RESOLVED');
  assert.equal(updatedData.adminReply, 'Approved and processed.');
  assert.equal(updatedData.repliedById, 'admin-1');
  assert.equal(updatedData.repliedAt instanceof Date, true);
  assert.equal(sentNotifications.length, 1);
  assert.equal(sentNotifications[0].userId, 'staff-1');
  assert.equal(sentNotifications[0].targetUrl, '/staff/requests');
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].eventName, 'STAFF_REQUEST_REPLIED');

  await assert.rejects(
    () => service.replyToRequest('admin-1', 'missing-id', dto),
    NotFoundException,
  );
});
