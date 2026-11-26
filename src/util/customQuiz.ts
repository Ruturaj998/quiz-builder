import { QuizType, type TQuizData } from '@/types/quiz';

export type CustomQuestion = { question: string; options: string[]; correct: number };
export type SavedQuiz = { id: string; title: string; questions: CustomQuestion[] };
const libraryKey = 'quiz-builder.library';
const legacyKey = 'ruturaj-trivia.customQuestions';

function isQuestion(value: unknown): value is CustomQuestion {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CustomQuestion>;
  if (typeof item.question !== 'string' || !item.question.trim() || item.question.length > 240 ||
      !Array.isArray(item.options) || !Number.isInteger(item.correct) || item.correct === undefined ||
      item.correct < 0 || item.correct >= item.options.length) return false;
  const options = item.options;
  return (options.length === 4 || (options.length === 2 && options[0] === 'True' && options[1] === 'False')) &&
    options.every((option) => typeof option === 'string' && !!option.trim() && option.length <= 120) &&
    new Set(options.map((option) => option.trim().toLowerCase())).size === options.length;
}

function isQuizContent(value: unknown): value is Omit<SavedQuiz, 'id'> {
  if (!value || typeof value !== 'object') return false;
  const quiz = value as Partial<SavedQuiz>;
  return typeof quiz.title === 'string' && !!quiz.title.trim() && quiz.title.length <= 80 &&
    Array.isArray(quiz.questions) && quiz.questions.length <= 50 && quiz.questions.every(isQuestion);
}

export function readQuizLibrary(): SavedQuiz[] {
  try {
    const raw = window.localStorage.getItem(libraryKey);
    if (raw !== null) {
      const quizzes: unknown = JSON.parse(raw);
      if (Array.isArray(quizzes)) {
        const valid = quizzes.filter((quiz): quiz is SavedQuiz => isQuizContent(quiz) && typeof (quiz as SavedQuiz).id === 'string');
        if (valid.length) return valid;
      }
    }
    const legacy: unknown = JSON.parse(window.localStorage.getItem(legacyKey) ?? '[]');
    const questions = Array.isArray(legacy) ? legacy.filter(isQuestion).slice(0, 50) : [];
    return [{ id: 'default', title: 'My quiz', questions }];
  } catch {
    return [{ id: 'default', title: 'My quiz', questions: [] }];
  }
}

export function saveQuizLibrary(quizzes: SavedQuiz[]) {
  window.localStorage.setItem(libraryKey, JSON.stringify(quizzes));
}

export function toQuizData(items: CustomQuestion[], title = 'Custom quiz'): TQuizData[] {
  const encode = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return items.map((item) => ({
    category: encode(title),
    difficulty: '',
    type: item.options.length === 2 ? QuizType.TrueFalse : QuizType.Multiple,
    question: encode(item.question),
    correct_answer: encode(item.options[item.correct]),
    incorrect_answers: item.options.filter((_, index) => index !== item.correct).map(encode),
  }));
}
