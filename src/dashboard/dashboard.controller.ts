import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('balances')
  balances() {
    return this.service.balances();
  }

  @Get('period-summary')
  periodSummary(@Query('period') period?: string) {
    return this.service.periodSummary(period);
  }

  @Get('project-earnings')
  projectEarnings(@Query('period') period?: string) {
    return this.service.projectEarnings(period);
  }

  @Get('personal-spending')
  personalSpending(@Query('period') period?: string) {
    return this.service.personalSpending(period);
  }

  @Get('timeline')
  timeline() {
    return this.service.timeline();
  }
}
