import { db } from "@/lib/db";

// 바이어 데이터 읽기 — Supabase DB(Buyer 표)에서 읽는다.
// 함수 이름 · 인자 · 돌려주는 모양은 4일차(JSON) 때와 같다.

export type Grade = "S" | "A" | "B" | "C";

export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  /** 31일 넘긴 채권 비중(0–1), 없으면 null */
  pctAr31p: number | null;
  oldestOpenDays: number;
  /** 최근 1년 평균 지연(일), 없으면 null */
  avgDaysLate12m: number | null;
  /** 위험 점수(0–1) */
  pd30d: number;
  grade: Grade;
  signals: string[];
};

export async function getBuyers(): Promise<Buyer[]> {
  // DB의 grade 칸은 String — 값은 seed로 넣은 S · A · B · C 그대로라 Grade로 맞춘다
  return (await db().buyer.findMany({ orderBy: { id: "asc" } })) as Buyer[];
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  return (await db().buyer.findUnique({ where: { id: id.toUpperCase() } })) as Buyer | null;
}
