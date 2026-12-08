import "dotenv/config";
import buyers from "../data/buyers.json";
import { db } from "../lib/db";

// 처음 데이터 — data/buyers.json의 바이어를 Buyer 표에 넣는다.
// skipDuplicates로 이미 있는 id는 건너뛰므로 두 번 실행해도 행 수는 같다.

async function main() {
  const data = buyers.map((b) => ({
    id: b.id,
    name: b.name,
    countryCode: b.countryCode,
    countryKo: b.countryKo,
    region: b.region,
    industry: b.industry,
    paymentMethod: b.paymentMethod,
    termsDays: b.termsDays,
    openArUsd: b.openArUsd,
    overdueUsd: b.overdueUsd,
    pctAr31p: b.pctAr31p,
    oldestOpenDays: b.oldestOpenDays,
    avgDaysLate12m: b.avgDaysLate12m,
    pd30d: b.pd30d,
    grade: b.grade,
    signals: b.signals,
  }));

  const inserted = await db().buyer.createMany({ data, skipDuplicates: true });

  // 넣은 뒤 DB에서 다시 센다
  const total = await db().buyer.count();
  const groups = await db().buyer.groupBy({ by: ["grade"], _count: { _all: true } });
  const reviewCount = await db().review.count();

  const byGrade = (g: string) => groups.find((x) => x.grade === g)?._count._all ?? 0;

  console.log(`새로 넣음 ${inserted.count}행 · 이미 있던 행 ${buyers.length - inserted.count}행`);
  console.log(`Buyer ${total}행 (S ${byGrade("S")} · A ${byGrade("A")} · B ${byGrade("B")} · C ${byGrade("C")})`);
  console.log(`Review ${reviewCount}행`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db().$disconnect();
  });
