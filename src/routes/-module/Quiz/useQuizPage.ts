import * as Tone from 'tone';
import { useQuizData } from '@/hooks/useQuizData';
import { QuizStatus, QuizType } from '@/types/quiz';
import { readQuizLibrary, toQuizData } from '@/util/customQuiz';
import { ResponseStatus } from '@/types/common';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';

const emptyRound = { isFinished: false, currentQuestion: 0, score: 0, selectedAnswer: null as string | null, answers: [] as string[] };

function shuffle<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function readSoundPreference() {
  try {
    return window.localStorage.getItem('soundEnabled') === 'true';
  } catch {
    return false;
  }
}

export const useQuizPage = () => {
  const navigate = useNavigate();
  const params = useSearch({ from: '/quiz' });
  const custom = params?.custom === true;
  const customQuestions = useMemo(() => {
    if (!custom) return [];
    const library = readQuizLibrary();
    const quiz = params.quizId ? library.find(({ id }) => id === params.quizId) : library[0];
    return quiz ? toQuizData(quiz.questions, quiz.title) : [];
  }, [custom, params?.quizId]);
  const [practice, setPractice] = useState<number[] | null>(null);
  const { data: quizData, refetch: handleRefetchQuiz, isFetching, isError } = useQuizData({
    amount: params?.amount,
    category: params?.category,
    difficulty: params?.difficulty,
    type: params?.type as QuizType,
  }, !custom);
  const [isSoundEnabled, setIsSoundEnabled] = useState(readSoundPreference);
  const [quizStatus, setQuizStatus] = useState(emptyRound);
  const synth = useRef<Tone.Synth | null>(null);

  useEffect(() => () => {
    synth.current?.dispose?.();
    synth.current = null;
  }, []);

  const questions = custom ? customQuestions : quizData?.results;
  const fullRound = useMemo(() => questions?.map((question) => ({
    ...question,
    answer: question.type === QuizType.TrueFalse
      ? [question.correct_answer, ...question.incorrect_answers].sort()
      : shuffle([question.correct_answer, ...question.incorrect_answers]),
  })), [questions]);
  const normalizeQuiz = practice ? practice.map((index) => fullRound?.[index]).filter((question) => question !== undefined) : fullRound;
  const currentQuestion = normalizeQuiz?.[quizStatus.currentQuestion];

  const playSound = async (note: string, duration: string) => {
    if (!isSoundEnabled) return;
    try {
      await Tone.start();
      synth.current ??= new Tone.Synth().toDestination();
      synth.current.triggerAttackRelease(note, duration);
    } catch {
      // Gameplay remains available if audio cannot start.
    }
  };

  const handleToggleSound = () => {
    const enabled = !isSoundEnabled;
    setIsSoundEnabled(enabled);
    try {
      window.localStorage.setItem('soundEnabled', String(enabled));
    } catch {
      // Sound still toggles when storage is unavailable.
    }
  };

  const handleAnswerClick = (answer: string) => {
    if (quizStatus.selectedAnswer !== null || !currentQuestion) return;
    const correct = answer === currentQuestion.correct_answer;
    setQuizStatus((previous) => previous.selectedAnswer !== null ? previous : {
      ...previous, selectedAnswer: answer, answers: [...previous.answers, answer],
      score: previous.score + Number(correct),
    });
    void playSound(correct ? 'C5' : 'C4', '8n');
  };

  const handleNextQuestion = () => {
    if (quizStatus.selectedAnswer === null) return;
    const finished = quizStatus.currentQuestion + 1 >= (normalizeQuiz?.length ?? 0);
    if (finished) void playSound('C5', '4n');
    setQuizStatus((previous) => previous.selectedAnswer === null ? previous : {
      ...previous,
      currentQuestion: finished ? previous.currentQuestion : previous.currentQuestion + 1,
      isFinished: finished,
      selectedAnswer: null,
    });
  };

  const getAnswerStatus = (option: string) => {
    if (quizStatus.selectedAnswer === null) return '';
    if (option === currentQuestion?.correct_answer) return QuizStatus.Correct;
    return option === quizStatus.selectedAnswer ? QuizStatus.Incorrect : '';
  };

  return {
    custom,
    quizResponseStatus: custom ? (customQuestions.length ? ResponseStatus.Success : ResponseStatus.NotFound) : quizData?.response_code,
    normalizeQuiz,
    currentQuestion,
    isQuizLoading: !custom && isFetching,
    isQuizError: !custom && isError,
    isSoundEnabled,
    quizStatus,
    handleFinishQuiz: () => void navigate({ to: '/' }),
    handlePlayAgain: () => { setPractice(null); setQuizStatus(emptyRound); },
    handleRetryWrong: () => {
      const wrong = normalizeQuiz?.flatMap((question, index) =>
        quizStatus.answers[index] !== question.correct_answer ? [practice?.[index] ?? index] : []) ?? [];
      if (!wrong.length) return;
      setPractice(wrong);
      setQuizStatus(emptyRound);
    },
    handleToggleSound,
    handleAnswerClick,
    handleNextQuestion,
    getAnswerStatus,
    handleRefetchQuiz,
  };
};
