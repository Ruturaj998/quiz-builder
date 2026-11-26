import {
  mockFetchQuiz,
  setupMockFailedFetchQuiz,
  setupMockFetchEmptyQuiz,
  setupMockFetchQuiz,
} from '@/mock/client/fetchQuiz';
import { QuizPage } from '@/routes/quiz';
import { QuizDifficulty, QuizType } from '@/types/quiz';
import { decodeHtmlEntities } from '@/util/decodeHtmlEntities';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

const mockNavigate = vi.fn();
const mockLocalStorageSetItem = vi.fn();
const mockTriggerAttackRelease = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  ...vi.importActual('@tanstack/react-router'),
  Link: vi.fn(),
  useNavigate: vi.fn(),
  useRouter: vi.fn(),
  useSearch: vi.fn(),
  createFileRoute: vi.fn().mockReturnValue(vi.fn()),
}));

vi.mock('tone', () => {
  return {
    ...vi.importActual('tone'), // Retain other Tone.js functionalities (optional)
    start: vi.fn().mockResolvedValue(undefined),
    Synth: vi.fn().mockImplementation(() => ({
      toDestination: vi.fn().mockReturnValue({
        triggerAttackRelease: mockTriggerAttackRelease,
      }),
    })),
  };
});

const queryClient = new QueryClient({});
const QueryClientWrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('QuizPage test', () => {
  beforeEach(() => {
    queryClient.clear();
    vi.clearAllMocks();
    (useNavigate as Mock).mockReturnValue(mockNavigate);

    (useSearch as Mock).mockReturnValue({
      amount: 5,
      category: '',
      difficulty: QuizDifficulty.Easy,
      type: QuizType.Multiple,
    });
    Object.defineProperty(window, 'localStorage', {
      value: {
        setItem: mockLocalStorageSetItem,
        getItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      },
    });
  });

  it('runs saved custom questions without fetching and replays the round', () => {
    (useSearch as Mock).mockReturnValue({ custom: true });
    (window.localStorage.getItem as Mock).mockImplementation((key) =>
      key === 'soundEnabled' ? 'false' : JSON.stringify([
        { question: 'Which symbol is < ?', options: ['&', '<', '>', '='], correct: 1 },
      ])
    );
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    try {
      render(<QuizPage />, { wrapper: QueryClientWrapper });
      expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();
      expect(screen.getByRole('heading', { name: 'Which symbol is < ?' })).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: '<' }));
      expect(screen.getByText('Correct!')).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: 'See results' }));
      expect(screen.getByText('1 / 1')).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
      expect(screen.getByText('Question 1 of 1')).toBeDefined();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders pages correctly if fetchQuiz success with quiz not empty', async () => {
    setupMockFetchQuiz();
    render(<QuizPage />, { wrapper: QueryClientWrapper });

    const firstQuestion = mockFetchQuiz.results[0];

    expect(screen.getByText('Loading Quiz...')).toBeDefined();
    expect(screen.getByTestId('icon-loader-spinner')).toBeDefined();
    expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();

    await waitFor(() => {
      expect(screen.getByText('Question 1 of 5')).toBeDefined();
    });

    expect(screen.getByText(decodeHtmlEntities(firstQuestion.question))).toBeDefined();
    expect(screen.getByText(`(${decodeHtmlEntities(firstQuestion.category)})`)).toBeDefined();

    [...firstQuestion.incorrect_answers, firstQuestion.correct_answer].map((answer) => {
      expect(screen.getByText(decodeHtmlEntities(answer))).toBeDefined();
    });
  });

  it('renders pages correctly if fetchQuiz success with quiz empty', async () => {
    setupMockFetchEmptyQuiz();
    render(<QuizPage />, { wrapper: QueryClientWrapper });

    expect(screen.getByText('Loading Quiz...')).toBeDefined();
    expect(screen.getByTestId('icon-loader-spinner')).toBeDefined();
    expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();

    await waitFor(() => {
      expect(screen.getByText(`Not Found!`)).toBeDefined();
      expect(
        screen.getByText(
          `No questions match these settings. Try a different difficulty, question type, or number of questions.`
        )
      ).toBeDefined();
    });
  });

  it('renders pages correctly if fetchQuiz error', async () => {
    setupMockFailedFetchQuiz();
    render(<QuizPage />, { wrapper: QueryClientWrapper });

    expect(screen.getByText('Loading Quiz...')).toBeDefined();
    expect(screen.getByTestId('icon-loader-spinner')).toBeDefined();
    expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();

    await waitFor(() => {
      expect(screen.getByText(`Error!`)).toBeDefined();
      expect(
        screen.getByText(
          `Could not load questions. Check your connection or wait a few seconds before retrying.`
        )
      ).toBeDefined();
    });
  });

  it('clicking the audio button should toggle the sound', () => {
    setupMockFetchQuiz();
    render(<QuizPage />, { wrapper: QueryClientWrapper });

    expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();

    const toggleSoundButton = screen.getByTestId('button-toggle-sound');

    fireEvent.click(toggleSoundButton);

    expect(screen.getByTestId('icon-sound-enabled')).toBeDefined();
    expect(mockLocalStorageSetItem).toBeCalledWith('soundEnabled', 'true');
  });

  it('should trigger the right action on select option', async () => {
    const question = mockFetchQuiz.results;

    const selectAndContinue = async (index: number, key: 'correct_answer' | 'incorrect_answers', playSound: boolean) => {
      const correctSound = ['C5', '8n'];
      const incorrectSound = ['C4', '8n'];

      const answer = screen.getByText(
        key === 'correct_answer' ? question[index].correct_answer : question[index].incorrect_answers[0]
      );
      fireEvent.click(answer);

      expect(
        within(answer).getByTestId(key === 'correct_answer' ? 'icon-correct-answer' : 'icon-wrong-answer')
      ).toBeDefined();

      if (playSound)
        await waitFor(() => expect(mockTriggerAttackRelease).toHaveBeenCalledWith(
          ...[...(key === 'correct_answer' ? correctSound : incorrectSound)]
        ));

      fireEvent.click(screen.getByRole('button', { name: index === 4 ? 'See results' : 'Next question' }));
    };

    setupMockFetchQuiz();
    render(<QuizPage />, { wrapper: QueryClientWrapper });

    expect(screen.getByText('Loading Quiz...')).toBeDefined();
    expect(screen.getByTestId('icon-loader-spinner')).toBeDefined();
    expect(screen.getByTestId('icon-sound-disabled')).toBeDefined();

    const toggleSoundButton = screen.getByTestId('button-toggle-sound');

    await waitFor(() => expect(screen.getByText('Question 1 of 5')).toBeDefined());
    fireEvent.click(toggleSoundButton);
    await selectAndContinue(0, 'correct_answer', true);

    await waitFor(() => expect(screen.getByText('Question 2 of 5')).toBeDefined());
    await selectAndContinue(1, 'incorrect_answers', true);

    await waitFor(() => expect(screen.getByText('Question 3 of 5')).toBeDefined());
    fireEvent.click(toggleSoundButton);
    await selectAndContinue(2, 'correct_answer', false);

    await waitFor(() => expect(screen.getByText('Question 4 of 5')).toBeDefined());
    await selectAndContinue(3, 'incorrect_answers', true);

    // Answer fourth question
    await waitFor(() => expect(screen.getByText('Question 5 of 5')).toBeDefined());
    fireEvent.click(toggleSoundButton);
    await selectAndContinue(4, 'correct_answer', false);

    await waitFor(() => expect(screen.queryByTestId('icon-correct-answer')).toBeNull());
    expect(screen.getByText('Quiz Completed!')).toBeDefined();

    expect(screen.getByRole('heading', { name: 'Answer review' })).toBeDefined();
    expect(screen.getByText('Correct answer: MAN')).toBeDefined();
    expect(screen.getByText('3 / 5')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Retry wrong answers' }));
    expect(screen.getByText('Question 1 of 2')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'MAN' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    fireEvent.click(screen.getByRole('button', { name: 'Plato' }));
    fireEvent.click(screen.getByRole('button', { name: 'See results' }));
    expect(screen.getByText('1 / 2')).toBeDefined();

    const finishButton = screen.getByTestId('button-finish-quiz');
    fireEvent.click(finishButton);

    expect(mockNavigate).toBeCalledWith({
      to: '/',
    });
  });
});
