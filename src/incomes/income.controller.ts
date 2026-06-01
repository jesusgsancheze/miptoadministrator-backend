import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { IncomeService } from './income.service';

@UseGuards(JwtAuthGuard)
@Controller('incomes')
export class IncomeController {
  constructor(private readonly service: IncomeService) {}

  /** Supports ?period=<id> and other field filters. */
  @Get()
  findAll(@Query() query: Record<string, any>) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.update(id, dto);
  }

  /** Set isDone for many incomes at once. */
  @Patch('done-bulk')
  bulkSetDone(@Body() dto: { ids: string[]; isDone: boolean }) {
    return this.service.bulkSetDone(dto.ids, dto.isDone);
  }

  /** Delete many incomes at once. */
  @Post('bulk-delete')
  bulkRemove(@Body() dto: { ids: string[] }) {
    return this.service.bulkRemove(dto.ids);
  }

  /** Mark as done / paid (toggles). */
  @Patch(':id/done')
  toggleDone(@Param('id') id: string) {
    return this.service.toggleDone(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
