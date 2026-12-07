import mongoose from 'mongoose';

const prepQuestionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, maxlength: 4000 },
  choices: { type: [{ type: String, maxlength: 500 }], default: [] },
  answerKey: { type: String, required: true, maxlength: 4000 },
  explanation: { type: String, default: '', maxlength: 2000 },
  topic: { type: String, default: 'General', maxlength: 120 },
  userAnswer: { type: String, default: '', maxlength: 10000 },
  score: { type: Number, min: 0, max: 100, default: null },
  correct: { type: Boolean, default: null },
  feedback: { type: String, default: '', maxlength: 2000 },
  weakAreas: { type: [{ type: String, maxlength: 120 }], default: [] },
});

const prepSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
  category: { type: String, enum: ['aptitude', 'technical', 'coding'], required: true },
  status: { type: String, enum: ['generated', 'evaluated'], default: 'generated' },
  questions: { type: [prepQuestionSchema], validate: [(items) => items.length > 0, 'At least one question is required.'] },
  finalScore: { type: Number, min: 0, max: 100, default: null },
  evaluatedAt: { type: Date, default: null },
}, { timestamps: true });

const PrepSession = mongoose.model('PrepSession', prepSessionSchema);

export default PrepSession;
