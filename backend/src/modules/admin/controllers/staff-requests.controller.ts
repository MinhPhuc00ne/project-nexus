import { Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ZodBody, ZodQuery } from '@nexus/contracts/nest';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../../core/security/jwt-auth.guard';
import { CurrentUser, Roles } from '../../../core/security/roles.decorator';
import { RolesGuard } from '../../../core/security/roles.guard';
import {
  CreateStaffRequestInput,
  CreateStaffRequestSchema,
  QueryStaffRequestsInput,
  QueryStaffRequestsSchema,
} from '../dtos/staff-request.dto';
import { StaffRequestService } from '../services/staff-request.service';

/** Endpoints for support staff to submit requests to administrators and track replies. */
@ApiTags('5. ADMIN')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPPORT_STAFF, Role.ADMIN)
@Controller('staff/requests')
export class StaffRequestsController {
  constructor(private readonly staffRequestService: StaffRequestService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit a new request to administrators',
    description: 'Creates a staff-to-admin request and notifies all administrators.',
  })
  @ApiResponse({ status: 201, description: 'Staff request submitted successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request payload' })
  @ApiResponse({ status: 403, description: 'Support staff or administrator role required' })
  async createRequest(
    @CurrentUser('id') staffId: string,
    @ZodBody(CreateStaffRequestSchema) dto: CreateStaffRequestInput,
  ) {
    return this.staffRequestService.createRequest(staffId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List my submitted staff requests',
    description:
      'Returns paginated requests submitted by the currently authenticated staff member.',
  })
  @ApiResponse({ status: 200, description: 'Staff requests retrieved successfully' })
  async listMyRequests(
    @CurrentUser('id') staffId: string,
    @ZodQuery(QueryStaffRequestsSchema) query: QueryStaffRequestsInput,
  ) {
    return this.staffRequestService.listMyRequests(staffId, query);
  }
}
