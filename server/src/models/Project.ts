import mongoose, { Document, Schema } from 'mongoose';

export interface IProject extends Document {
  name: string;
  description: string;
  userId: mongoose.Types.ObjectId;
  pages: any[];
  settings: {
    fonts: string[];
    globalStyles: string;
    primaryColor: string;
  };
  theme?: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    textColor: string;
    backgroundColor: string;
    headingFont: string;
    bodyFont: string;
    borderRadius: string;
  };
  isPublished?: boolean;
  publishedHtml?: string;
  publishedAt?: Date;
  publishedSlug?: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>({
  name:        { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '' },
  userId:      { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  pages:       { type: Schema.Types.Mixed, default: [] },
  settings: {
    fonts:        { type: [String], default: ['Inter'] },
    globalStyles: { type: String, default: '' },
    primaryColor: { type: String, default: '#6370f1' },
  },
  theme: {
    primaryColor:    { type: String, default: '#4f46e5' },
    secondaryColor:  { type: String, default: '#f8fafc' },
    accentColor:     { type: String, default: '#7c3aed' },
    textColor:       { type: String, default: '#0f172a' },
    backgroundColor: { type: String, default: '#ffffff' },
    headingFont:     { type: String, default: 'Inter' },
    bodyFont:        { type: String, default: 'Inter' },
    borderRadius:    { type: String, default: 'md' },
  },
  isPublished:   { type: Boolean, default: false },
  publishedHtml: { type: String, default: '' },
  publishedAt:   { type: Date, default: null },
  publishedSlug: { type: String, default: null },
  version: { type: Number, default: 1 },
}, { timestamps: true });

// Partial unique index ensures no two projects can hold the same published slug
ProjectSchema.index(
  { publishedSlug: 1 },
  { unique: true, partialFilterExpression: { publishedSlug: { $type: 'string' } } }
);

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
