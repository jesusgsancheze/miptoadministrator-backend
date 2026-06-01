import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PeriodDocument = HydratedDocument<Period>;

/** Half-month batch. half 1 = start of month, half 2 = mid month. */
@Schema({ timestamps: true })
export class Period {
  @Prop({ required: true })
  year: number;

  @Prop({ required: true, min: 1, max: 12 })
  month: number;

  @Prop({ required: true, enum: [1, 2] })
  half: number;

  @Prop({ required: true })
  label: string;

  @Prop({ default: false })
  isClosed: boolean;
}

export const PeriodSchema = SchemaFactory.createForClass(Period);
PeriodSchema.index({ year: 1, month: 1, half: 1 }, { unique: true });
