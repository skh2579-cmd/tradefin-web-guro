"use server";

import { revalidatePath } from "next/cache";
import type { CheckResult, Pick, SaveState } from "@/components/RiskGame";
import { db } from "@/lib/db";

// 게임 판정 · 점수 저장 — 정답은 언제나 서버가 DB의 pd30d로 가린다.

const ROUNDS = 10;

/** 한 판: 두 바이어 중 고른 쪽이 더 위험한지 */
export async function checkPick(aId: string, bId: string, pick: "a" | "b"): Promise<CheckResult | null> {
  const rows = await db().buyer.findMany({
    where: { id: { in: [aId, bId] } },
    select: { id: true, pd30d: true, grade: true },
  });
  const a = rows.find((r) => r.id === aId);
  const b = rows.find((r) => r.id === bId);
  if (!a || !b || a.pd30d === b.pd30d) return null;
  const riskier = a.pd30d > b.pd30d ? "a" : "b";
  return {
    correct: pick === riskier,
    a: { pd30d: a.pd30d, grade: a.grade },
    b: { pd30d: b.pd30d, grade: b.grade },
  };
}

/** 10판의 고른 결과를 받아 서버가 다시 채점하고 저장한다 */
export async function saveScore(prev: SaveState, formData: FormData): Promise<SaveState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (nickname.length === 0) return { ok: false, message: "별명을 적어 주세요" };
  if (nickname.length > 20) return { ok: false, message: "별명은 20자 이내로 적어 주세요" };

  let picks: Pick[];
  try {
    picks = JSON.parse(String(formData.get("picks") ?? "[]"));
  } catch {
    return { ok: false, message: "게임 기록을 읽지 못했습니다 — 다시 해 주세요" };
  }
  if (!Array.isArray(picks) || picks.length !== ROUNDS) {
    return { ok: false, message: "10판을 모두 마친 뒤 남겨 주세요" };
  }

  try {
    const ids = [...new Set(picks.flatMap((p) => [String(p.aId), String(p.bId)]))];
    const rows = await db().buyer.findMany({ where: { id: { in: ids } }, select: { id: true, pd30d: true } });
    const pd = new Map(rows.map((r) => [r.id, r.pd30d]));

    let score = 0;
    for (const p of picks) {
      const a = pd.get(String(p.aId));
      const b = pd.get(String(p.bId));
      if (a === undefined || b === undefined || a === b || (p.pick !== "a" && p.pick !== "b")) {
        return { ok: false, message: "게임 기록이 맞지 않습니다 — 다시 해 주세요" };
      }
      if ((a > b ? "a" : "b") === p.pick) score += 1;
    }

    await db().gameScore.create({ data: { nickname, score } });
    revalidatePath("/game");
    return { ok: true, message: `${score}/${ROUNDS}점을 남겼습니다 — 순위표를 보세요` };
  } catch {
    return { ok: false, message: "저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요" };
  }
}
