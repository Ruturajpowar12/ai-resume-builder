import mongoose from 'mongoose';

const roadmapStepSchema = new mongoose.Schema({
  timeframe: { type: String, required: true, maxlength: 80 },
  action: { type: String, required: true, maxlength: 500 },
  reason: { type: String, default: '', maxlength: 500 },
}, { _id: false });

const careerReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
  summary: { type: String, required: true, maxlength: 2000 },
  strengths: { type: [{ type: String, maxlength: 300 }], default: [] },
  focusAreas: { type: [{ type: String, maxlength: 300 }], default: [] },
  roadmap: { type: [roadmapStepSchema], validate: [(steps) => steps.length > 0, 'At least one roadmap step is required.'] },
  inputSummary: {
    skillCount: { type: Number, default: 0 },
    atsReportCount: { type: Number, default: 0 },
    practiceSessionCount: { type: Number, default: 0 },
  },
  generatedAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });

const CareerReport = mongoose.model('CareerReport', careerReportSchema);

export default CareerReport;
