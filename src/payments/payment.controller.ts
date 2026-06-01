import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PaymentService } from './payment.service';

@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentController {
  constructor(private readonly service: PaymentService) {}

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

  /** Set isDone for many payments at once. */
  @Patch('done-bulk')
  bulkSetDone(@Body() dto: { ids: string[]; isDone: boolean }) {
    return this.service.bulkSetDone(dto.ids, dto.isDone);
  }

  /** Delete many payments at once. */
  @Post('bulk-delete')
  bulkRemove(@Body() dto: { ids: string[] }) {
    return this.service.bulkRemove(dto.ids);
  }

  /** Mark as done / paid (toggles). */
  @Patch(':id/done')
  toggleDone(@Param('id') id: string) {
    return this.service.toggleDone(id);
  }

  /** Add one installment to a payment (partial payment). */
  @Post(':id/partial')
  addPartial(
    @Param('id') id: string,
    @Body() dto: { amount: number; date?: string; account?: string; note?: string },
  ) {
    return this.service.addPartial(id, dto);
  }

  /** Remove an installment by its index. */
  @Delete(':id/partial/:index')
  removePartial(@Param('id') id: string, @Param('index') index: string) {
    return this.service.removePartial(id, Number(index));
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
