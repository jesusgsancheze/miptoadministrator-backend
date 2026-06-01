import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PaymentDocument = HydratedDocument<Payment>;

/** A reduction applied to a single payment (the reason varies). */
@Schema({ _id: false })
export class Deduction {
  @Prop({ required: true, trim: true })
  reason: string;

  @Prop({ required: true })
  amount: number;
}
export const DeductionSchema = SchemaFactory.createForClass(Deduction);

/** A single installment paid against a payment (when paying in parts). */
@Schema({ _id: false })
export class PartialPayment {
  @Prop({ required: true, default: Date.now })
  date: Date;

  @Prop({ required: true })
  amount: number;

  /** Account the installment was paid from. Defaults to the payment's account. */
  @Prop({ type: Types.ObjectId, ref: 'Account' })
  account?: Types.ObjectId;

  @Prop()
  note?: string;
}
export const PartialPaymentSchema = SchemaFactory.createForClass(PartialPayment);

/** An outcome: payroll, company expense, personal expense or debt payment. */
@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'Period', required: true })
  period: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  account: Types.ObjectId;

  /** Category of scope "paymentType" (Nomina / Mipto / Personal / Deuda). */
  @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
  paymentType: Types.ObjectId;

  @Prop({ required: true, trim: true })
  concept: string;

  @Prop({ type: Types.ObjectId, ref: 'Person' })
  payee?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Project' })
  project?: Types.ObjectId;

  /** Category of scope "personalExpense", used when paymentType is Personal. */
  @Prop({ type: Types.ObjectId, ref: 'Category' })
  personalCategory?: Types.ObjectId;

  /** Gross/base amount owed, before deductions. */
  @Prop({ required: true })
  amount: number;

  /** Deductions applied to this payment. Never carried over to a recurrence. */
  @Prop({ type: [DeductionSchema], default: [] })
  deductions: Deduction[];

  /** amount minus the sum of deductions - the cash actually paid out.
   *  Recomputed by the service on every create/update. */
  @Prop({ default: 0 })
  netAmount: number;

  /** Installments paid against this payment (for partial payments).
   *  When the sum reaches netAmount, the payment is auto-marked done. */
  @Prop({ type: [PartialPaymentSchema], default: [] })
  partialPayments: PartialPayment[];

  /** Sum of partialPayments[].amount. Recomputed on every change. */
  @Prop({ default: 0 })
  paidAmount: number;

  @Prop()
  date?: Date;

  @Prop()
  description?: string;

  @Prop({ default: false })
  isDone: boolean;

  @Prop({ default: false })
  isRecurrent: boolean;

  /** Which half-month a recurrent payment belongs to: '1', '2' or 'both'. */
  @Prop({ enum: ['1', '2', 'both'], default: 'both' })
  recurrentHalf: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
