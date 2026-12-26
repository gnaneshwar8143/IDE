import mongoose, { Document, Schema } from 'mongoose';

export interface IFormFieldEntry {
  label: string;
  name: string;
  type: string;
  value: string;
}

export interface IFormSubmission extends Document {
  projectId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  projectName: string;
  formName: string;
  fields: IFormFieldEntry[];
  pageUrl?: string;
  createdAt: Date;
}

const FormFieldSchema = new Schema<IFormFieldEntry>(
  {
    label: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, default: 'text' },
    value: { type: String, default: '' },
  },
  { _id: false }
);

const FormSubmissionSchema = new Schema<IFormSubmission>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectName: { type: String, required: true },
    formName: { type: String, default: 'Contact Form' },
    fields: { type: [FormFieldSchema], default: [] },
    pageUrl: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const FormSubmission = mongoose.model<IFormSubmission>('FormSubmission', FormSubmissionSchema);
