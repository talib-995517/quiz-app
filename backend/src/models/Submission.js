import mongoose from 'mongoose';

const SubmissionSchema = new mongoose.Schema(
  {
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
    studentName: { type: String, required: true, index: true },
    answers: { type: Object, required: true },
    score: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    submittedAt: { type: Number, required: true },
  },
  { timestamps: true }
);

SubmissionSchema.index({ quizId: 1, studentName: 1 }, { unique: true });

export const Submission = mongoose.models.Submission || mongoose.model('Submission', SubmissionSchema);
