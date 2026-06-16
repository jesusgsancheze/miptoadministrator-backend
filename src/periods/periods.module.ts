import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Period, PeriodSchema } from '../schemas/period.schema';
import { Payment, PaymentSchema } from '../schemas/payment.schema';
import { Income, IncomeSchema } from '../schemas/income.schema';
import { PeriodsController } from './periods.controller';
import { PeriodsService } from './periods.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Period.name, schema: PeriodSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Income.name, schema: IncomeSchema },
    ]),
  ],
  controllers: [PeriodsController],
  providers: [PeriodsService],
  exports: [PeriodsService],
})
export class PeriodsModule {}
