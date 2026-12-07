import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema({
  institution: String,
  degree: String,
  fieldOfStudy: String,
  startDate: String,
  endDate: String,
  details: String,
}, { _id: false });

const projectSchema = new mongoose.Schema({
  name: String,
  description: String,
  technologies: [String],
  link: String,
}, { _id: false });

const experienceSchema = new mongoose.Schema({
  company: String,
  title: String,
  startDate: String,
  endDate: String,
  description: String,
  achievements: [String],
}, { _id: false });

const extractedDataSchema = new mongoose.Schema({
  skills: [String],
  education: [educationSchema],
  projects: [projectSchema],
  experience: [experienceSchema],
}, { _id: false });

const improvedSectionSchema = new mongoose.Schema({
  improvedContent: { type: String, required: true },
  suggestions: [String],
  notes: String,
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const improvedSectionsSchema = new mongoose.Schema({
  summary: improvedSectionSchema,
  skills: improvedSectionSchema,
  education: improvedSectionSchema,
  projects: improvedSectionSchema,
  experience: improvedSectionSchema,
}, { _id: false });

const atsFormattingIssueSchema = new mongoose.Schema({
  code: String,
  title: String,
  fix: String,
}, { _id: false });

const atsFixSchema = new mongoose.Schema({
  type: { type: String, enum: ['keyword', 'formatting'] },
  code: String,
  message: String,
}, { _id: false });

const atsReportSchema = new mongoose.Schema({
  jobDescription: { type: String, required: true, maxlength: 30_000 },
  score: { type: Number, required: true, min: 0, max: 100 },
  scoreLabel: { type: String, enum: ['estimated'], required: true },
  keywordsFound: [String],
  missingKeywords: [String],
  formattingIssues: [atsFormattingIssueSchema],
  fixes: [atsFixSchema],
  note: String,
  analyzedAt: { type: Date, default: Date.now },
}, { _id: true });

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      maxlength: 255,
    },
    storedName: {
      type: String,
      required: true,
      unique: true,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
      max: 5 * 1024 * 1024,
    },
    rawText: {
      type: String,
      default: '',
    },
    extractedData: {
      type: extractedDataSchema,
      default: null,
    },
    improvedSections: {
      type: improvedSectionsSchema,
      default: () => ({}),
    },
    atsReports: {
      type: [atsReportSchema],
      default: [],
    },
  },
  { timestamps: true },
);

const Resume = mongoose.model('Resume', resumeSchema);

export default Resume;
