import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CategoryDocument = HydratedDocument<Category>;

/**
 * Editable category.
 *  - paymentType:     Nomina | Mipto | Personal | Deuda  (spreadsheet "Tipo")
 *  - personalExpense: Familia | Personal | Fun | Hogar | Mercado ...
 *  - incomeKind:      labels for non-project incomes (Debt, Other)
 */
@Schema({ timestamps: true })
export class Category {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    enum: ['paymentType', 'personalExpense', 'incomeKind'],
  })
  scope: string;

  @Prop({ default: '#64748b' })
  color: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
