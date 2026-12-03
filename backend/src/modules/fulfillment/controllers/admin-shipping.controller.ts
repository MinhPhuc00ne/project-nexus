import {
  BadRequestException,
  Controller,
  NotFoundException,
  Optional,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role, UuidParamSchema } from '@nexus/contracts';
import { ZodBody, ZodParam } from '@nexus/contracts/nest';
import { z } from 'zod';
import { AuditLogService } from '../../../core/audit/audit-log.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { JwtAuthGuard } from '../../../core/security/jwt-auth.guard';
import { CurrentUser, Roles } from '../../../core/security/roles.decorator';
import { RolesGuard } from '../../../core/security/roles.guard';
import { ghnEnvironment, shipmentGhnContext } from '../services/ghn-context';
import { ShipmentTrackingService, TrackingResult } from '../services/shipment-tracking.service';

const SimulateShippingSchema = z.object({
  status: z.enum([
    'ready_to_pick',
    'picking',
    'picked',
    'storing',
    'transporting',
    'delivering',
    'delivered',
    'delivery_fail',
    'waiting_to_return',
    'returning',
    'returned',
    'cancel',
  ]),
  kind: z.enum(['FORWARD', 'RETURN']).default('FORWARD'),
});

type SimulateShippingInput = z.infer<typeof SimulateShippingSchema>;

@ApiTags('10. FULFILLMENT & SHIPPING')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/orders')
export class AdminShippingController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tracking: ShipmentTrackingService,
    private readonly config: ConfigService,
    @Optional() private readonly auditLog?: AuditLogService,
  ) {}

  @Post(':id/simulate-shipping')
  @ApiOperation({
    summary: '[ADMIN] Simulate GHN shipping status for an order in SANDBOX environment',
  })
  async simulateShipping(
    @ZodParam('id', UuidParamSchema) id: string,
    @ZodBody(SimulateShippingSchema) dto: SimulateShippingInput,
    @CurrentUser('id') adminId: string,
  ): Promise<TrackingResult> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { shipment: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    const carrierEnv = order.shipment
      ? shipmentGhnContext(order.shipment.metadata).environment
      : ghnEnvironment(this.config);

    if (carrierEnv === 'PRODUCTION') {
      throw new BadRequestException(
        'Shipping status simulation is disabled in PRODUCTION carrier environment.',
      );
    }

    await this.auditLog?.record({
      eventName: 'admin.order.simulate-shipping',
      operatorId: adminId,
      payload: {
        orderId: id,
        status: dto.status,
        kind: dto.kind,
      },
    });

    if (dto.kind === 'RETURN') {
      return this.tracking.simulateReturnStatus(id, dto.status, adminId);
    }

    return this.tracking.refresh(id, { id: adminId, role: Role.ADMIN }, dto.status, true);
  }
}
