import mongoose from 'mongoose';

const QuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    correctAnswer: { type: String, required: true },
    textHindi: { type: String },
    correctAnswerHindi: { type: String },
  },
  { _id: false }
);

const QuizSchema = new mongoose.Schema(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    titleHindi: { type: String },
    descriptionHindi: { type: String },
    questions: { type: [QuestionSchema], default: [] },
    createdAt: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Quiz = mongoose.models.Quiz || mongoose.model('Quiz', QuizSchema);
