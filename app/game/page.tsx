import PageHeader from "@/components/PageHeader";
import RiskGame, { type GameCard } from "@/components/RiskGame";
import { getBuyers, type Buyer } from "@/lib/buyers";
import { db } from "@/lib/db";
import { int, kst } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "누가 더 위험할까?" };

const ROUNDS = 10;

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function toCard(b: Buyer): GameCard {
  // 위험 점수 · 등급은 넘기지 않는다 — 고른 뒤 서버가 알려 준다
  return { id: b.id, name: b.name, countryKo: b.countryKo, industry: b.industry, paymentMethod: b.paymentMethod };
}

/** 위험 점수가 서로 다른 짝 10개(바이어는 한 번씩만) */
function makePairs(buyers: Buyer[]): [GameCard, GameCard][] {
  const pool = shuffle(buyers);
  const pairs: [GameCard, GameCard][] = [];
  const used = new Set<string>();
  for (let i = 0; i < pool.length && pairs.length < ROUNDS; i++) {
    const a = pool[i];
    if (used.has(a.id)) continue;
    const b = pool.find((x) => x.id !== a.id && !used.has(x.id) && x.pd30d !== a.pd30d);
    if (!b) continue;
    used.add(a.id);
    used.add(b.id);
    pairs.push([toCard(a), toCard(b)]);
  }
  return pairs;
}

export default async function Page() {
  const buyers = await getBuyers();
  const pairs = makePairs(buyers);
  const top = await db().gameScore.findMany({
    orderBy: [{ score: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    take: 10,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="누가 더 위험할까?"
        asof="2026-09-30 · (가상) 합성 데이터"
        line={`두 바이어 중 위험 점수가 더 높은 쪽을 고르세요. ${ROUNDS}판, 정답은 DB의 숫자로 가립니다.`}
      />

      <RiskGame pairs={pairs} />

      <section aria-labelledby="ranking" className="space-y-3">
        <h2 id="ranking" className="text-lg font-bold text-ink">
          순위표
        </h2>
        {top.length > 0 ? (
          <ol className="divide-y divide-line rounded-lg border border-line">
            {top.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 p-3">
                <span className="num w-6 text-right text-muted">{int(i + 1)}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{s.nickname}</span>
                <span className="num font-semibold text-ink">
                  {int(s.score)}/{ROUNDS}
                </span>
                <span className="num hidden text-sm text-muted sm:inline">{kst(s.createdAt)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-muted">아직 남긴 점수가 없습니다</p>
        )}
      </section>
    </div>
  );
}
