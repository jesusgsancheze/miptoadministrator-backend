import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type LoanDocument = HydratedDocument<Loan>;

@Schema({ _id: false })
export class Repayment {
  @Prop({ required: true })
  date: Date;

  @Prop({ required: true })
  amount: number;

  @Prop({ type: Types.ObjectId, ref: 'Account' })
  account?: Types.ObjectId;

  @Prop()
  note?: string;
}
export const RepaymentSchema = SchemaFactory.createForClass(Repayment);

/** A loan made to a person, repayable in multiple installments. */
@Schema({ timestamps: true })
export class Loan {
  @Prop({ type: Types.ObjectId, ref: 'Person', required: true })
  borrower: Types.ObjectId;

  @Prop({ required: true })
  principal: number;

  @Prop({ required: true, default: Date.now })
  dateIssued: Date;

  @Prop({ type: Types.ObjectId, ref: 'Account' })
  account?: Types.ObjectId;

  @Prop()
  description?: string;

  @Prop({ enum: ['open', 'paid'], default: 'open' })
  status: string;

  @Prop({ type: [RepaymentSchema], default: [] })
  repayments: Repayment[];
}

export const LoanSchema = SchemaFactory.createForClass(Loan);
