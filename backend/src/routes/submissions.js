import express from 'express';

import { Quiz } from '../models/Quiz.js';
import { Submission } from '../models/Submission.js';
import { requireAuth } from '../auth.js';
import { httpError } from '../utils/httpError.js';
import { toClientId } from '../utils/serialize.js';

export const submissionsRouter = express.Router();

submissionsRouter.get('/submissions', requireAuth, async (req, res, next) => {
  try {
    const submissions = await Submission.find({ teacherId: req.auth.teacherId }).sort({ submittedAt: -1 });
    res.json({ submissions: submissions.map(toClientId) });
  } catch (e) {
    next(e);
  }
});

submissionsRouter.post('/quizzes/:quizId/submissions', async (req, res, next) => {
  try {
    const { studentName, answers } = req.body || {};

    if (!studentName || typeof studentName !== 'string' || !studentName.trim()) {
      throw httpError(400, 'studentName is required');
    }

    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      throw httpError(404, 'Quiz not found');
    }

    const safeAnswers = answers && typeof answers === 'object' ? answers : {};

    let score = 0;
    for (const q of quiz.questions) {
      const studentAns = String(safeAnswers[q.id] || '').trim().toLowerCase();
      const correctAns = String(q.correctAnswer || '').trim().toLowerCase();
      if (studentAns && studentAns === correctAns) {
        score += 1;
      }
    }

    const submissionDoc = await Submission.create({
      quizId: quiz._id,
      teacherId: quiz.teacherId,
      studentName: studentName.trim(),
      answers: safeAnswers,
      score,
      totalQuestions: quiz.questions.length,
      submittedAt: Date.now(),
    });

    res.status(201).json({ submission: toClientId(submissionDoc) });
  } catch (e) {
    if (e && e.code === 11000) {
      return next(httpError(409, 'You have already submitted this quiz'));
    }

    next(e);
  }
});

submissionsRouter.get('/quizzes/:quizId/submissions', requireAuth, async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      throw httpError(404, 'Quiz not found');
    }

    if (String(quiz.teacherId) !== String(req.auth.teacherId)) {
      throw httpError(403, 'Forbidden');
    }

    const submissions = await Submission.find({ quizId: quiz._id }).sort({ submittedAt: -1 });
    res.json({ submissions: submissions.map(toClientId) });
  } catch (e) {
    next(e);
  }
});
