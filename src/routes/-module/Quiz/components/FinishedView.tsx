import { RotateCcw, Trophy } from 'lucide-react';
import { decodeHtmlEntities } from '@/util/decodeHtmlEntities';
import type { TQuizData } from '@/types/quiz';

type Props = {
  score: number;
  questions: TQuizData[];
  answers: string[];
  handleFinishQuiz: () => void;
  handlePlayAgain: () => void;
  handleRetryWrong: () => void;
};

export default function FinishedView({ score, questions, answers, handleFinishQuiz, handlePlayAgain, handleRetryWrong }: Props) {
  return (
    <div className="space-y-5">
      <Trophy aria-hidden="true" className="mx-auto text-amber-500" size={44} />
      <h2 className="text-3xl font-bold text-indigo-800">Quiz Completed!</h2>
      <p className="text-xl">Your score <span className="font-bold text-emerald-700">{score} / {questions.length}</span></p>
      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={handlePlayAgain} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white">
          <RotateCcw aria-hidden="true" size={18} /> Play again
        </button>
        {score < questions.length && <button onClick={handleRetryWrong} className="rounded-lg border border-indigo-300 px-4 py-2 font-semibold text-indigo-800">Retry wrong answers</button>}
        <button onClick={handleFinishQuiz} data-testid="button-finish-quiz" className="rounded-lg border border-indigo-300 px-4 py-2 font-semibold text-indigo-800">Back to builder</button>
      </div>
      <section aria-label="Answer review" className="space-y-3 text-left">
        <h3 className="text-lg font-semibold text-indigo-900">Answer review</h3>
        <ol className="space-y-3">
          {questions.map((question, index) => {
            const correct = answers[index] === question.correct_answer;
            return (
              <li key={index} className="break-words rounded-lg border border-indigo-100 bg-indigo-50 p-4">
                <p className="font-semibold">{index + 1}. {decodeHtmlEntities(question.question)}</p>
                <p className={correct ? 'text-emerald-800' : 'text-red-800'}>Your answer: {decodeHtmlEntities(answers[index])}</p>
                {!correct && <p className="text-emerald-800">Correct answer: {decodeHtmlEntities(question.correct_answer)}</p>}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
