import { useRef, useState, type FormEvent } from 'react';
import { Check, ListChecks, Play, Plus } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { readQuizLibrary, saveQuizLibrary, type CustomQuestion, type SavedQuiz } from '@/util/customQuiz';

const empty = { question: '', options: ['', '', '', ''], correct: 0 };
const field = 'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-2 focus:outline-indigo-600';

export default function CustomQuiz() {
  const questionField = useRef<HTMLTextAreaElement>(null);
  const navigate = useNavigate();
  const [library, setLibrary] = useState(readQuizLibrary);
  const [selectedId, setSelectedId] = useState(library[0].id);
  const [newTitle, setNewTitle] = useState('');
  const current = library.find((quiz) => quiz.id === selectedId) ?? library[0];
  const { questions } = current;
  const [draft, setDraft] = useState<CustomQuestion>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  const persist = (next: SavedQuiz[]) => {
    try {
      saveQuizLibrary(next);
      setLibrary(next);
      setMessage('');
      return true;
    } catch {
      setMessage('Your browser couldn’t save the quiz. Check that local storage is enabled.');
      return false;
    }
  };

  const store = (questions: CustomQuestion[]) =>
    persist(library.map((quiz) => quiz.id === current.id ? { ...quiz, questions } : quiz));

  const selectQuiz = (id: string) => {
    setSelectedId(id);
    setEditing(null);
    setDraft(empty);
    setMessage('');
  };

  const addQuiz = (title: string) => {
    const quiz = { id: crypto.randomUUID(), title, questions: [] };
    if (persist([...readQuizLibrary(), quiz])) {
      selectQuiz(quiz.id);
      setNewTitle('');
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    if (!store(next)) return;
    if (editing === index) setEditing(target);
    else if (editing === target) setEditing(index);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const question = draft.question.trim();
    const options = draft.options.map((option) => option.trim());
    if (!question || options.some((option) => !option)) {
      setMessage('Enter a question and fill in the answer options.');
      return;
    }
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
      setMessage('Each answer option must be different.');
      return;
    }
    if (editing === null && questions.length >= 50) {
      setMessage('A custom quiz can have up to 50 questions.');
      return;
    }
    const item = { question, options, correct: draft.correct };
    const next = editing === null ? [...questions, item] : questions.map((existing, index) => index === editing ? item : existing);
    if (store(next)) {
      setDraft(empty);
      setEditing(null);
      questionField.current?.focus();
    }
  };

  return (
    <div className="p-5 sm:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Build your quiz</h2>
        <p className="mt-1 text-sm text-slate-600">Add your questions, mark the correct answers, then start a round.</p>
      </div>
      <section className="mb-5 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6" aria-label="Saved quizzes">
          <label className="block text-sm font-medium">Saved quizzes
            <select className={field + ' mt-1 block'} value={current.id} onChange={(event) => selectQuiz(event.target.value)}>
              {library.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}
            </select>
          </label>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const title = newTitle.trim();
          if (title) addQuiz(title);
        }}>
          <label className="min-w-44 flex-1 text-sm font-medium">New quiz name
            <input className={field + ' mt-1 block'} required maxLength={80} value={newTitle} onChange={(event) => setNewTitle(event.target.value)} />
          </label>
          <button type="submit" disabled={!newTitle.trim()} className="rounded-lg bg-indigo-700 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Create quiz</button>
        </form>
        {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      </section>
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <h3 className="font-semibold text-slate-900">{editing === null ? 'New question' : 'Edit question ' + (editing + 1)}</h3>
          <label className="block space-y-2 text-sm font-medium">Question
            <textarea ref={questionField} className={field + ' mt-2 block resize-y'} rows={3} required maxLength={240}
              placeholder="Type your question" value={draft.question}
              onChange={(event) => setDraft({ ...draft, question: event.target.value })} />
          </label>
          <label className="block text-sm font-medium">Question type
            <select className={field + ' mt-2 block'} value={draft.options.length === 2 ? 'boolean' : 'multiple'}
              onChange={(event) => setDraft({ ...draft, correct: 0, options: event.target.value === 'boolean' ? ['True', 'False'] : [...empty.options] })}>
              <option value="multiple">Multiple choice</option>
              <option value="boolean">True / False</option>
            </select>
          </label>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Answer options</legend>
            <p className="mb-3 text-sm text-slate-600">Select the circle beside the correct option.</p>
            {draft.options.map((option, index) => (
              <div key={index} className={`flex items-center gap-2 rounded-xl p-2 sm:gap-3 ${draft.correct === index ? 'bg-emerald-50' : 'bg-slate-50'}`}>
                <input type="radio" name="correct-answer" className="size-4 shrink-0 accent-emerald-700" aria-label={draft.options.length === 2 ? 'Mark ' + option + ' correct' : `Mark answer ${index + 1} correct`}
                  checked={draft.correct === index} onChange={() => setDraft({ ...draft, correct: index })} />
                {draft.options.length === 2 ? <span>{option}</span> : <>
                <span aria-hidden="true" className="text-sm font-semibold text-slate-600">{'ABCD'[index]}</span>
                <input className={field} aria-label={`Answer ${index + 1}`} placeholder={`Answer ${index + 1}`} required maxLength={120} value={option}
                  onChange={(event) => setDraft({ ...draft, options: draft.options.map((value, position) => position === index ? event.target.value : value) })} />
                </>}
              </div>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <button className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 font-semibold text-white hover:bg-indigo-800" type="submit">
              {editing === null ? <><Plus aria-hidden="true" size={18} /> Add question</> : 'Save changes'}
            </button>
            {editing !== null && <button type="button" className="text-sm text-slate-700 underline" onClick={() => { setEditing(null); setDraft(empty); setMessage(''); }}>Cancel edit</button>}
          </div>
        </form>
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6" aria-labelledby="saved-questions">
          <div className="flex items-center justify-between gap-2">
            <h3 id="saved-questions" className="flex items-center gap-2 font-semibold text-slate-900"><ListChecks aria-hidden="true" size={20} className="text-indigo-600" /> Saved questions</h3>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">{questions.length} / 50</span>
          </div>
          {questions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">Add your first question to start a quiz.</p>
          ) : (
            <ol className="max-h-96 space-y-2 overflow-y-auto">
              {questions.map((item, index) => (
                <li key={index} className="rounded-xl border border-slate-200 p-3">
                  <p className="break-words font-medium text-slate-900">{index + 1}. {item.question}</p>
                  <p className="mt-1 flex items-start gap-1 text-sm text-emerald-800"><Check aria-hidden="true" size={16} className="mt-0.5 shrink-0" /><span className="min-w-0 break-words">{item.options[item.correct]}</span></p>
                  <div className="mt-2 flex flex-wrap gap-3 text-sm">
                    <button type="button" className="text-slate-700 underline disabled:opacity-40" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
                    <button type="button" className="text-slate-700 underline disabled:opacity-40" disabled={index === questions.length - 1} onClick={() => move(index, 1)}>Move down</button>
                    <button type="button" className="text-indigo-700 underline" onClick={() => { setEditing(index); setDraft(item); setMessage(''); questionField.current?.focus(); }}>Edit</button>
                    <button type="button" className="text-red-700 underline" onClick={() => {
                      if (!store(questions.filter((_, position) => position !== index))) return;
                      if (editing === index) { setEditing(null); setDraft(empty); }
                      else if (editing !== null && index < editing) setEditing(editing - 1);
                    }}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <button type="button" className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 py-3 font-semibold text-white enabled:hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!questions.length || editing !== null} onClick={() => void navigate({ to: '/quiz', search: { custom: true, quizId: current.id } })}>
            <Play aria-hidden="true" size={18} /> Start Quiz
          </button>
          <p className="text-xs text-slate-600">Questions are saved in this browser.</p>
        </section>
      </div>
    </div>
  );
}
