import express from 'express';

import { Quiz } from '../models/Quiz.js';
import { Submission } from '../models/Submission.js';
import { requireAuth } from '../auth.js';
import { httpError } from '../utils/httpError.js';
import { toClientId } from '../utils/serialize.js';

export const quizzesRouter = express.Router();

quizzesRouter.get('/public', async (_req, res, next) => {
  try {
    const quizzes = await Quiz.find({}).sort({ createdAt: -1 });

    const payload = quizzes.map((q) => {
      const quizObj = toClientId(q);
      quizObj.questions = (quizObj.questions || []).map((question) => {
        const { correctAnswer, correctAnswerHindi, ...rest } = question;
        return {
          ...rest,
          correctAnswer: '',
          correctAnswerHindi: '',
        };
      });
      return quizObj;
    });

    res.json({ quizzes: payload });
  } catch (e) {
    next(e);
  }
});

quizzesRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ teacherId: req.auth.teacherId }).sort({ createdAt: -1 });
    res.json({ quizzes: quizzes.map(toClientId) });
  } catch (e) {
    next(e);
  }
});

quizzesRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, description, questions, titleHindi, descriptionHindi, createdAt } = req.body || {};

    if (!title || !description) {
      throw httpError(400, 'title and description are required');
    }

    const quiz = await Quiz.create({
      teacherId: req.auth.teacherId,
      title,
      description,
      titleHindi,
      descriptionHindi,
      questions: Array.isArray(questions) ? questions : [],
      createdAt: typeof createdAt === 'number' ? createdAt : Date.now(),
    });

    res.status(201).json({ quiz: toClientId(quiz) });
  } catch (e) {
    next(e);
  }
});

quizzesRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      throw httpError(404, 'Quiz not found');
    }

    if (String(quiz.teacherId) !== String(req.auth.teacherId)) {
      throw httpError(403, 'Forbidden');
    }

    await Submission.deleteMany({ quizId: quiz._id });
    await quiz.deleteOne();

    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});
