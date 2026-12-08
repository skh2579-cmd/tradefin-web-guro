import { db } from "@/lib/db";

// 확인 기록 읽기 — 서버 코드(서버 컴포넌트)에서만 부른다. 최신이 위.

export async function getReviews(buyerId: string, take = 20) {
  return db().review.findMany({
    where: { buyerId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
  });
}

export async function getRecentReviews(take = 5) {
  return db().review.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    include: { buyer: { select: { name: true } } },
  });
}
