# Quiz Builder

Create named quizzes with multiple-choice and true/false questions, then play them in your browser.

## Use the app

1. Select a saved quiz or enter a name and choose **Create quiz**.
2. Add questions and mark the correct answers. Edit, reorder, or remove questions from the saved list.
3. Choose **Start Quiz**. Advance after each answer and review the results when you finish.
4. Play the full quiz again or retry only the questions you missed.

Quizzes and sound preferences are stored in the current browser. Each quiz supports up to 50 questions.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm start
```

Open the local URL printed by Vite. Use `pnpm lint`, `pnpm test`, or `pnpm build` to verify changes.

## Credits

The project builds on FelixFern’s [Open Trivia DB App](https://github.com/FelixFern/opentdb-trivia). Existing API-backed quiz links use the [Open Trivia Database](https://opentdb.com/).
