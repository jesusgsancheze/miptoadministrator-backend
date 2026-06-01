import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AccountDocument = HydratedDocument<Account>;

/** A money source: Facebank, Bank of America, Binance. All amounts in USD. */
@Schema({ timestamps: true })
export class Account {
  @Prop({ required: true, trim: true })
  name: string;

  /** Starting balance so computed balances reconcile with reality. */
  @Prop({ default: 0 })
  openingBalance: number;

  @Prop()
  notes?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const AccountSchema = SchemaFactory.createForClass(Account);
