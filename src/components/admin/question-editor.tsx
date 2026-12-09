"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteQuestion, quizHost, saveQuestion } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label, Textarea } from "@/components/ui/field";
import { OPTION_STYLES } from "@/components/quiz/use-quiz";
import type { QuizQuestion } from "@/types/database";

export function QuestionForm({
  question,
  defaults,
  onDone,
}: {
  question?: QuizQuestion;
  defaults?: { round: number; round_title: string; position: number };
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(async (prev: { error?: string; success?: string }, fd: FormData) => {
    const r = await saveQuestion(prev, fd);
    if (r.success && onDone) onDone();
    return r;
  }, {});
  const [correct, setCorrect] = useState(question?.correct_index ?? 0);

  return (
    <form action={action} className="space-y-3">
      {question ? <input type="hidden" name="id" value={question.id} /> : null}
      <input type="hidden" name="correct_index" value={correct} />
      <div className="grid grid-cols-[5rem_1fr] gap-2">
        <div>
          <Label htmlFor="round">Round</Label>
          <Input id="round" name="round" type="number" min={1} max={20} defaultValue={question?.round ?? defaults?.round ?? 1} />
        </div>
        <div>
          <Label htmlFor="round_title">Round name</Label>
          <Input
            id="round_title"
            name="round_title"
            maxLength={60}
            defaultValue={question?.round_title ?? defaults?.round_title ?? ""}
            placeholder="e.g. Coinstash Lore"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="prompt">Question</Label>
        <Textarea id="prompt" name="prompt" rows={2} maxLength={300} required defaultValue={question?.prompt} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-muted">Answers (tap the circle for the correct one)</legend>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Mark answer ${i + 1} correct`}
                onClick={() => setCorrect(i)}
                className={`grid size-11 shrink-0 place-items-center rounded-full text-white ${OPTION_STYLES[i]!.bg} ${
                  correct === i ? "ring-4 ring-primary ring-offset-2 ring-offset-surface" : "opacity-60"
                }`}
              >
                {correct === i ? "✓" : OPTION_STYLES[i]!.shape}
              </button>
              <Input
                name={`option_${i}`}
                maxLength={120}
                defaultValue={question?.options[i] ?? ""}
                placeholder={i < 2 ? `Answer ${i + 1}` : `Answer ${i + 1} (optional)`}
                required={i < 2}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="position">Order in round</Label>
          <Input id="position" name="position" type="number" defaultValue={question?.position ?? defaults?.position ?? 0} />
        </div>
        <div>
          <Label htmlFor="time_limit_s">Seconds</Label>
          <Input id="time_limit_s" name="time_limit_s" type="number" min={5} max={120} defaultValue={question?.time_limit_s ?? 20} />
        </div>
      </div>
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <div className="flex gap-2">
        {onDone ? (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" loading={pending} className="flex-1">
          {question ? "Save question" : "Add question"}
        </Button>
      </div>
    </form>
  );
}

export function QuestionRow({ question, index }: { question: QuizQuestion; index: number }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  if (editing) {
    return (
      <li className="rounded-2xl border border-primary/40 p-3">
        <QuestionForm question={question} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="rounded-2xl bg-surface-2 p-3">
      <div className="flex gap-3">
        <span className="font-mono text-sm font-bold text-muted">{index}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{question.prompt}</p>
          <p className="mt-1 text-sm text-muted">
            ✓ <span className="text-primary">{question.options[question.correct_index]}</span> · {question.options.length} options ·{" "}
            {question.time_limit_s}s
          </p>
        </div>
      </div>
      {confirmDelete ? (
        <div className="mt-2 flex items-center justify-end gap-2 text-sm">
          <span className="flex-1">Delete this question?</span>
          <button type="button" className="min-h-11 px-2 font-semibold text-muted" onClick={() => setConfirmDelete(false)}>
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            className="min-h-11 rounded-xl bg-accent px-3 font-semibold text-white"
            onClick={() => start(async () => setError((await deleteQuestion(question.id)).error))}
          >
            Delete
          </button>
        </div>
      ) : (
        <div className="mt-1 flex justify-end gap-1 text-sm font-semibold">
          <button
            type="button"
            disabled={pending}
            className="min-h-11 px-2 text-muted hover:text-primary"
            title="Jump straight to this question (skips the ones in between)"
            onClick={() => start(async () => setError((await quizHost("start", question.id)).error))}
          >
            ▶ Run now
          </button>
          <button type="button" className="min-h-11 px-2 text-muted hover:text-text" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="min-h-11 px-2 text-muted hover:text-accent" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        </div>
      )}
      {error ? <p className="text-sm text-accent">{error}</p> : null}
    </li>
  );
}

export function AddQuestion({ defaults }: { defaults: { round: number; round_title: string; position: number } }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  if (!open) {
    return (
      <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>
        ＋ Add a question
      </Button>
    );
  }
  return (
    <div className="rounded-2xl border border-primary/40 p-3">
      <QuestionForm
        key={formKey}
        defaults={defaults}
        onDone={() => {
          setFormKey((k) => k + 1);
          setOpen(false);
        }}
      />
    </div>
  );
}
