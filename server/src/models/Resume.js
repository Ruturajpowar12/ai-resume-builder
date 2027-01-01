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
  personalInfo: {
    fullName: String,
    email: String,
    phone: String,
    location: String,
    profession: String,
    linkedin: String,
    website: String,
  },
  skills: [String],
  education: [educationSchema],
  projects: [projectSchema],
  experience: [experienceSchema],
}, { _id: false });

const personalInfoSchema = new mongoose.Schema({
  fullName: { type: String, default: '', maxlength: 100 },
  email: { type: String, default: '', maxlength: 254 },
  phone: { type: String, default: '', maxlength: 40 },
  location: { type: String, default: '', maxlength: 120 },
  profession: { type: String, default: '', maxlength: 160 },
  linkedin: { type: String, default: '', maxlength: 500 },
  website: { type: String, default: '', maxlength: 500 },
  photoDataUrl: { type: String, default: '', maxlength: 1_500_000 },
}, { _id: false });

const builderExperienceSchema = new mongoose.Schema({
  company: { type: String, default: '', maxlength: 160 },
  title: { type: String, default: '', maxlength: 160 },
  startDate: { type: String, default: '', maxlength: 30 },
  endDate: { type: String, default: '', maxlength: 30 },
  isCurrent: { type: Boolean, default: false },
  description: { type: String, default: '', maxlength: 5000 },
}, { _id: true });

const builderEducationSchema = new mongoose.Schema({
  institution: { type: String, default: '', maxlength: 200 },
  degree: { type: String, default: '', maxlength: 160 },
  fieldOfStudy: { type: String, default: '', maxlength: 160 },
  startDate: { type: String, default: '', maxlength: 30 },
  endDate: { type: String, default: '', maxlength: 30 },
  details: { type: String, default: '', maxlength: 2000 },
}, { _id: true });

const builderProjectSchema = new mongoose.Schema({
  name: { type: String, default: '', maxlength: 160 },
  type: { type: String, default: '', maxlength: 120 },
  description: { type: String, default: '', maxlength: 5000 },
  technologies: { type: [{ type: String, maxlength: 80 }], default: [] },
  url: { type: String, default: '', maxlength: 500 },
}, { _id: true });

const builderDataSchema = new mongoose.Schema({
  personalInfo: { type: personalInfoSchema, default: () => ({}) },
  summary: { type: String, default: '', maxlength: 5000 },
  experience: { type: [builderExperienceSchema], default: [] },
  education: { type: [builderEducationSchema], default: [] },
  projects: { type: [builderProjectSchema], default: [] },
  skills: { type: [{ type: String, maxlength: 80 }], default: [] },
  template: { type: String, enum: ['classic', 'modern', 'minimal'], default: 'modern' },
  accentColor: { type: String, default: '#059669', match: /^#[0-9a-fA-F]{6}$/ },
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
  type: { type: String, enum: ['keyword', 'formatting', 'impact'] },
  code: String,
  message: String,
}, { _id: false });

const atsReportSchema = new mongoose.Schema({
  jobDescription: { type: String, required: true, maxlength: 30_000 },
  targetRole: { type: String, default: '', maxlength: 160 },
  score: { type: Number, required: true, min: 0, max: 100 },
  scoreLabel: { type: String, enum: ['estimated'], required: true },
  keywordScore: { type: Number, min: 0, max: 100, default: 0 },
  formattingScore: { type: Number, min: 0, max: 100, default: 0 },
  impactScore: { type: Number, min: 0, max: 100, default: 0 },
  keywordsFound: [String],
  missingKeywords: [String],
  formattingIssues: [atsFormattingIssueSchema],
  impactTips: [String],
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
      default: '',
      required() { return !this.isBuilderOnly; },
      maxlength: 255,
    },
    storedName: {
      type: String,
      required() { return !this.isBuilderOnly; },
      unique: true,
    },
    mimeType: {
      type: String,
      required() { return !this.isBuilderOnly; },
      enum: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'image/webp'],
    },
    fileSize: {
      type: Number,
      required() { return !this.isBuilderOnly; },
      default: 0,
      min: 0,
      max: 5 * 1024 * 1024,
    },
    isBuilderOnly: { type: Boolean, default: false },
    builderData: { type: builderDataSchema, default: () => ({}) },
    visibility: { type: String, enum: ['private', 'public'], default: 'private', index: true },
    publicShareId: { type: String, default: undefined, unique: true, sparse: true },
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
