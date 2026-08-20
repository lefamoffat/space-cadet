import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";

export type LeaderboardRow = {
  id: number;
  displayName: string;
  score: number;
  mode: string;
  rankId: number;
  createdAt: string;
};

export type CloudProgress = {
  stars: Record<string, number>;
  best: Record<string, number>;
  totalCorrect: number;
  totalPlayed: number;
};

export const getLeaderboard = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await getSql();
  const rows = await sql<{
    id: number;
    display_name: string;
    score: number;
    mode: string;
    rank_id: number;
    created_at: string;
  }>`
    select id, display_name, score, mode, rank_id, created_at
    from cadet_scores
    order by score desc, created_at asc
    limit 20
  `;
  return rows.map(
    (r): LeaderboardRow => ({
      id: r.id,
      displayName: r.display_name,
      score: r.score,
      mode: r.mode,
      rankId: r.rank_id,
      createdAt: r.created_at,
    }),
  );
});

export const loadCloudProgress = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const rows = await sql<{
      stars_json: string;
      best_json: string;
      total_correct: number;
      total_played: number;
    }>`
      select stars_json, best_json, total_correct, total_played
      from cadet_progress
      where user_id = ${context.userId}
      limit 1
    `;
    const row = rows[0];
    if (!row) {
      return { stars: {}, best: {}, totalCorrect: 0, totalPlayed: 0 } satisfies CloudProgress;
    }
    return {
      stars: parseJson(row.stars_json),
      best: parseJson(row.best_json),
      totalCorrect: row.total_correct,
      totalPlayed: row.total_played,
    } satisfies CloudProgress;
  });

export const saveRun = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (data: {
      displayName: string;
      mode: string;
      rankId: number;
      score: number;
      accuracy: number;
      stars: Record<string, number>;
      best: Record<string, number>;
      totalCorrect: number;
      totalPlayed: number;
    }) => data,
  )
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const name = (data.displayName || "Cadet").slice(0, 40);
    await sql`
      insert into cadet_progress (user_id, display_name, stars_json, best_json, total_correct, total_played, updated_at)
      values (
        ${context.userId},
        ${name},
        ${JSON.stringify(data.stars)},
        ${JSON.stringify(data.best)},
        ${data.totalCorrect},
        ${data.totalPlayed},
        now()
      )
      on conflict (user_id) do update set
        display_name = excluded.display_name,
        stars_json = excluded.stars_json,
        best_json = excluded.best_json,
        total_correct = excluded.total_correct,
        total_played = excluded.total_played,
        updated_at = now()
    `;
    await sql`
      insert into cadet_scores (user_id, display_name, mode, rank_id, score, accuracy)
      values (
        ${context.userId},
        ${name},
        ${data.mode},
        ${data.rankId},
        ${data.score},
        ${data.accuracy}
      )
    `;
    return { ok: true as const };
  });

function parseJson(raw: string): Record<string, number> {
  try {
    const v = JSON.parse(raw) as Record<string, number>;
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
