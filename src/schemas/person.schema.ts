import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PersonDocument = HydratedDocument<Person>;

/** A payee and/or borrower: employee, friend, or external party. */
@Schema({ timestamps: true })
export class Person {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ enum: ['employee', 'friend', 'external'], default: 'employee' })
  type: string;

  @Prop()
  notes?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const PersonSchema = SchemaFactory.createForClass(Person);
