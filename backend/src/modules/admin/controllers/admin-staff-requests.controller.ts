import { Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ZodBody, ZodQuery } from '@nexus/contracts/nest';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../../core/security/jwt-auth.guard';
import { CurrentUser, Roles } from '../../../core/security/roles.decorator';
import { RolesGuard } from '../../../core/security/roles.guard';
import {
  QueryStaffRequestsInput,
  QueryStaffRequestsSchema,
  ReplyStaffRequestInput,
  ReplyStaffRequestSchema,
} from '../dtos/staff-request.dto';
import { StaffRequestService } from '../services/staff-request.service';

/** Administrator endpoints for reviewing and replying to support staff requests. */
@ApiTags('5. ADMIN')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/staff-requests')
export class AdminStaffRequestsController {
  constructor(private readonly staffRequestService: StaffRequestService) {}

  @Get()
  @ApiOperation({
    summary: 'List all staff requests',
    description:
      'Lists paginated staff requests with optional status, priority, and search filters.',
  })
  @ApiResponse({ status: 200, description: 'Staff requests retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Administrative role required' })
  async listAllRequests(@ZodQuery(QueryStaffRequestsSchema) query: QueryStaffRequestsInput) {
    return this.staffRequestService.listAllRequests(query);
  }

  @Patch(':id/reply')
  @ApiOperation({
    summary: 'Reply to a staff request and update its status',
    description:
      'Saves the administrator reply, updates the request status, and notifies the requesting staff member.',
  })
  @ApiResponse({ status: 200, description: 'Staff request updated and staff member notified' })
  @ApiResponse({ status: 404, description: 'Staff request not found' })
  async replyToRequest(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @ZodBody(ReplyStaffRequestSchema) dto: ReplyStaffRequestInput,
  ) {
    return this.staffRequestService.replyToRequest(adminId, id, dto);
  }
}
