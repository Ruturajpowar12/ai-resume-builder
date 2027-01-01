import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    externalId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    employmentType: {
      type: String,
      enum: ['full-time', 'internship', 'contract'],
      required: true,
    },
    category: {
      type: String,
      enum: ['technical', 'non-technical'],
      default: 'technical',
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    skills: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    applyUrl: {
      type: String,
      required: true,
      match: /^https:\/\//,
    },
    sourceUrl: {
      type: String,
      required: true,
      match: /^https:\/\//,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    verifiedAt: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

const Job = mongoose.model('Job', jobSchema);

export default Job;
