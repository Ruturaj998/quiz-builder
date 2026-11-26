import type { TFetchQuizParams } from '@/client/fetchQuiz/types';
import { ResponseStatus } from '@/types/common';
import { createFileRoute } from '@tanstack/react-router';
import { Loader, Volume2, VolumeX } from 'lucide-react';
import FinishedView from './-module/Quiz/components/FinishedView';
import { QuestionView } from './-module/Quiz/components/QuestionView';
import QuizError from './-module/Quiz/components/QuizError';
import QuizNotFound from './-module/Quiz/components/QuizNotFound';
import { useQuizPage } from './-module/Quiz/useQuizPage';

export const Route = createFileRoute('/quiz')({
  component: QuizPage,
  validateSearch: (search: TFetchQuizParams & { custom?: boolean; quizId?: string }) => search,
});

export function QuizPage() {
  const hooks = useQuizPage();
  const {
    quizStatus,
    quizResponseStatus,
    normalizeQuiz,
    isSoundEnabled,
    isQuizLoading,
    isQuizError,
    handleFinishQuiz,
    handlePlayAgain,
    handleRetryWrong,
    handleToggleSound,
    handleRefetchQuiz,
  } = hooks;


  const noQuestions = quizResponseStatus === ResponseStatus.NotFound ||
    (quizResponseStatus === ResponseStatus.Success && !normalizeQuiz?.length);
  const failed = isQuizError || (!noQuestions && quizResponseStatus !== ResponseStatus.Success);

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl p-6 text-center relative">
      <div className="absolute top-4 right-4">
        <button
          onClick={handleToggleSound}
          aria-label="Quiz sound"
          aria-pressed={isSoundEnabled}
          className="p-2 rounded-full hover:bg-indigo-100 transition"
          data-testid="button-toggle-sound"
        >
          {isSoundEnabled ? (
            <Volume2 className="text-indigo-600" data-testid="icon-sound-enabled" />
          ) : (
            <VolumeX className="text-gray-400" data-testid="icon-sound-disabled" />
          )}
        </button>
      </div>
      {isQuizLoading ? (
        <div className="flex items-center gap-2">
          <Loader className="animate-spin text-indigo-600" size={18} data-testid="icon-loader-spinner" />
          <p>Loading Quiz...</p>
        </div>
      ) : (
        <>
          {noQuestions && <QuizNotFound custom={hooks.custom} />}
          {failed && (
            <QuizError handleRefetchQuiz={handleRefetchQuiz} />
          )}
          {quizResponseStatus === ResponseStatus.Success && !!normalizeQuiz?.length && (
            <>
              {quizStatus.isFinished ? (
                <FinishedView
                  score={quizStatus?.score}
                  questions={normalizeQuiz}
                  answers={quizStatus.answers}
                  handlePlayAgain={handlePlayAgain}
                  handleRetryWrong={handleRetryWrong}
                  handleFinishQuiz={handleFinishQuiz}
                />
              ) : (
                <QuestionView {...hooks} />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
