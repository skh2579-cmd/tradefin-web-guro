import type { Buyer, Grade } from "@/lib/buyers";

// 계산만 하는 순수 함수. 화면 글자는 만들지 않는다(형식은 lib/format.ts).
// 등급은 데이터의 grade 칸 그대로 — pd30d로 다시 매기지 않는다.

export const GRADES: readonly Grade[] = ["S", "A", "B", "C"];

export function isGrade(v: unknown): v is Grade {
  return typeof v === "string" && (GRADES as readonly string[]).includes(v);
}

function sum(buyers: Buyer[], pick: (b: Buyer) => number): number {
  return buyers.reduce((acc, b) => acc + pick(b), 0);
}

/** pd30d 큰 순, 같으면 id 순 */
function byRisk(a: Buyer, b: Buyer): number {
  if (b.pd30d !== a.pd30d) return b.pd30d - a.pd30d;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export type Kpis = {
  cCount: number;
  cArUsd: number;
  /** C등급 채권 ÷ 전체 채권(0–1), 전체가 0이면 null */
  cShare: number | null;
  totalArUsd: number;
  totalCount: number;
  overdueUsd: number;
  overdueCount: number;
};

export function kpis(buyers: Buyer[]): Kpis {
  const c = buyers.filter((b) => b.grade === "C");
  const cArUsd = sum(c, (b) => b.openArUsd);
  const totalArUsd = sum(buyers, (b) => b.openArUsd);
  return {
    cCount: c.length,
    cArUsd,
    cShare: totalArUsd > 0 ? cArUsd / totalArUsd : null,
    totalArUsd,
    totalCount: buyers.length,
    overdueUsd: sum(buyers, (b) => b.overdueUsd),
    overdueCount: buyers.filter((b) => b.overdueUsd > 0).length,
  };
}

/** S · A · B · C 곳 수(이 순서) */
export function gradeCounts(buyers: Buyer[]): { grade: Grade; count: number }[] {
  return GRADES.map((grade) => ({ grade, count: buyers.filter((b) => b.grade === grade).length }));
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return [...buyers].sort(byRisk).slice(0, n);
}

export type RegionRow = {
  region: string;
  count: number;
  arUsd: number;
  cArUsd: number;
  /** 그 지역 C등급 합 ÷ 그 지역 합(0–1), 지역 합이 0이면 null */
  cShare: number | null;
};

/** 지역마다 곳 수 · 채권 합 · C등급 채권 합 · C 몫, 합이 큰 순 */
export function byRegion(buyers: Buyer[]): RegionRow[] {
  const map = new Map<string, Buyer[]>();
  for (const b of buyers) {
    const list = map.get(b.region);
    if (list) list.push(b);
    else map.set(b.region, [b]);
  }
  return [...map.entries()]
    .map(([region, list]) => {
      const arUsd = sum(list, (b) => b.openArUsd);
      const cArUsd = sum(
        list.filter((b) => b.grade === "C"),
        (b) => b.openArUsd,
      );
      return { region, count: list.length, arUsd, cArUsd, cShare: arUsd > 0 ? cArUsd / arUsd : null };
    })
    .sort((a, b) => b.arUsd - a.arUsd || (a.region < b.region ? -1 : 1));
}

/** grade가 S · A · B · C면 그 등급만, 아니면 전부. 순서는 topRisk와 같다. */
export function filterByGrade(buyers: Buyer[], grade: unknown): Buyer[] {
  const list = isGrade(grade) ? buyers.filter((b) => b.grade === grade) : buyers;
  return [...list].sort(byRisk);
}
