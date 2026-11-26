import { HomePage } from "@/routes";
import { useNavigate } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

const mockNavigate = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  ...vi.importActual('@tanstack/react-router'),
  useNavigate: vi.fn(),
  createFileRoute: vi.fn().mockReturnValue(vi.fn()),
}))

describe("QuizPage test", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    (useNavigate as Mock).mockReturnValue(mockNavigate)
  });

  it("saves custom questions and opens a custom round", async () => {
    const storage = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    });
    render(<HomePage />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), { target: { value: 'What is 2 + 2?' } });
    ['3', '4', '5', '6'].forEach((value, index) => {
      fireEvent.change(screen.getByRole('textbox', { name: 'Answer ' + (index + 1) }), { target: { value } });
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Mark answer 2 correct' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }));
    expect(JSON.parse(window.localStorage.getItem('quiz-builder.library') ?? '[]')[0].questions).toEqual([
      { question: 'What is 2 + 2?', options: ['3', '4', '5', '6'], correct: 1 },
    ]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), { target: { value: 'The Moon is a planet.' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Question type' }), { target: { value: 'boolean' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Mark False correct' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Move up' })[1]);
    expect(JSON.parse(window.localStorage.getItem('quiz-builder.library') ?? '[]')[0].questions[0]).toEqual({
      question: 'The Moon is a planet.', options: ['True', 'False'], correct: 1,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start Quiz' }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/quiz', search: { custom: true, quizId: 'default' } });
    window.localStorage.removeItem('quiz-builder.library');
    await act(async () => {});
  });

  it("opens directly in the builder and requires a saved question to start", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { name: "Quiz Builder" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Standard Quiz" })).toBeNull();
    expect(screen.getByRole("button", { name: "Start Quiz" }).hasAttribute("disabled")).toBe(true);
  });
});
