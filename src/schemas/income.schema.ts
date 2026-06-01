import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type IncomeDocument = HydratedDocument<Income>;

@Schema({ timestamps: true })
export class Income {
  @Prop({ type: Types.ObjectId, ref: 'Period', required: true })
  period: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  account: Types.ObjectId;

  /** project = tied to a project; debt/other = standalone income. */
  @Prop({ enum: ['project', 'debt', 'other'], default: 'project' })
  kind: string;

  @Prop({ type: Types.ObjectId, ref: 'Project' })
  project?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Client' })
  client?: Types.ObjectId;

  @Prop({ required: true })
  amount: number;

  /** Company margin on this income (spreadsheet "Profit"). */
  @Prop({ default: 0 })
  profit: number;

  @Prop()
  date?: Date;

  @Prop()
  description?: string;

  @Prop({ default: false })
  isDone: boolean;

  @Prop({ default: false })
  isRecurrent: boolean;
}

export const IncomeSchema = SchemaFactory.createForClass(Income);
