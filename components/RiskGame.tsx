"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import GradeBadge from "@/components/GradeBadge";
import Notice from "@/components/Notice";
import { checkPick, saveScore } from "@/app/game/actions";
import { pct } from "@/lib/format";

// '누가 더 위험할까?' — 화면 움직임만. 정답 판정 · 채점 · 저장은 서버 액션이 한다.
// 위험 점수는 고른 뒤에 서버가 알려 준다(처음 props에는 없다).

export type GameCard = { id: string; name: string; countryKo: string; industry: string; paymentMethod: string };
export type Pick = { aId: string; bId: string; pick: "a" | "b" };
export type CheckResult = {
  correct: boolean;
  a: { pd30d: number; grade: string };
  b: { pd30d: number; grade: string };
};
export type SaveState = { ok: boolean; message: string };

export default function RiskGame({ pairs }: { pairs: [GameCard, GameCard][] }) {
  const [round, setRound] = useState(0);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [chosen, setChosen] = useState<"a" | "b" | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [state, formAction, pending] = useActionState(saveScore, { ok: false, message: "" });

  const total = pairs.length;
  const done = picks.length === total && result === null;
  const [score, setScore] = useState(0);

  async function onPick(side: "a" | "b") {
    if (checking || result) return;
    const [a, b] = pairs[round];
    setChecking(true);
    setError("");
    setChosen(side);
    const r = await checkPick(a.id, b.id, side);
    setChecking(false);
    if (!r) {
      setError("판정하지 못했습니다 — 다시 눌러 주세요");
      setChosen(null);
      return;
    }
    setResult(r);
    if (r.correct) setScore((s) => s + 1);
    setPicks((p) => [...p, { aId: a.id, bId: b.id, pick: side }]);
  }

  function next() {
    setResult(null);
    setChosen(null);
    setRound((n) => n + 1);
  }

  function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("picks", JSON.stringify(picks));
    startTransition(() => formAction(fd));
  }

  if (total === 0) return <p className="text-muted">바이어를 읽지 못했습니다 — 확인 필요</p>;

  if (done) {
    return (
      <section aria-label="게임 결과" className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <p className="text-ink">
          맞힌 수 <span className="num text-2xl font-bold">{score}/{total}</span>
        </p>
        {state.ok ? null : (
          <form onSubmit={onSave} className="space-y-3">
            <div>
              <label htmlFor="game-nickname" className="text-sm font-semibold text-ink">
                별명
              </label>
              <input
                id="game-nickname"
                name="nickname"
                type="text"
                placeholder="실명 대신 별명"
                className="mt-2 block min-h-11 w-full rounded-md border border-line bg-bg px-3 text-ink"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 rounded-md bg-accent px-5 font-semibold text-white disabled:opacity-60"
            >
              {pending ? "저장 중…" : "점수 남기기"}
            </button>
          </form>
        )}
        {state.message ? <Notice tone={state.ok ? "ok" : "warn"} title={state.message} /> : null}
        <a
          href="/game"
          className="inline-flex min-h-11 items-center rounded-md border border-line bg-bg px-4 text-accent"
        >
          새 판 시작
        </a>
      </section>
    );
  }

  const [a, b] = pairs[round];
  const cards: { side: "a" | "b"; card: GameCard }[] = [
    { side: "a", card: a },
    { side: "b", card: b },
  ];

  return (
    <section aria-label="게임" className="space-y-4">
      <p className="text-sm text-muted">
        <span className="num">
          {round + 1}/{total}판
        </span>{" "}
        · 맞힌 수 <span className="num">{score}</span> · 더 위험해 보이는 바이어를 누르세요
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cards.map(({ side, card }) => {
          const reveal = result ? result[side] : null;
          const isChosen = chosen === side;
          return (
            <button
              key={side}
              type="button"
              onClick={() => onPick(side)}
              disabled={checking || result !== null}
              className={`min-h-11 rounded-lg border p-4 text-left ${
                isChosen ? "border-accent bg-surface" : "border-line bg-bg hover:bg-surface"
              }`}
            >
              <span className="block font-semibold text-ink">{card.name}</span>
              <span className="num block text-xs text-muted">{card.id}</span>
              <span className="mt-2 block text-sm text-ink">
                {card.countryKo} · {card.industry}
              </span>
              <span className="block text-sm text-muted">결제방식 {card.paymentMethod}</span>
              {reveal ? (
                <span className="mt-3 flex items-center gap-2 text-sm text-ink">
                  위험 점수 <span className="num font-semibold">{pct(reveal.pd30d)}</span>
                  <GradeBadge grade={reveal.grade} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {error ? <Notice tone="warn" title={error} /> : null}

      {result ? (
        <div className="space-y-3">
          <Notice
            tone={result.correct ? "ok" : "warn"}
            title={result.correct ? "맞혔습니다" : "아쉽습니다 — 다른 쪽이 더 위험했습니다"}
          />
          <button
            type="button"
            onClick={next}
            className="min-h-11 rounded-md bg-accent px-5 font-semibold text-white"
          >
            {round + 1 < total ? "다음 판" : "결과 보기"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
