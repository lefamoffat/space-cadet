import { loadCloudProgress, saveRun } from "@/lib/progress";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useApp } from "@/store/app";
import { useEffect, useRef } from "react";

export default function CloudSync() {
  const result = useApp((s) => s.result);
  const setSave = useApp((s) => s.setSave);
  const { user } = useCurrentUserState();
  const synced = useRef(false);

  useEffect(() => {
    if (!user || synced.current) return;
    synced.current = true;
    loadCloudProgress()
      .then((cloud) => {
        setSave((s) => {
          const stars = { ...cloud.stars };
          for (const [k, v] of Object.entries(s.stars)) {
            stars[k] = Math.max(stars[k] ?? 0, v);
          }
          const best = { ...cloud.best };
          for (const [k, v] of Object.entries(s.best)) {
            best[k] = Math.max(best[k] ?? 0, v);
          }
          return {
            ...s,
            stars,
            best,
            totalCorrect: Math.max(s.totalCorrect, cloud.totalCorrect),
            totalPlayed: Math.max(s.totalPlayed, cloud.totalPlayed),
          };
        });
      })
      .catch(() => {
        synced.current = false;
      });
  }, [user, setSave]);

  useEffect(() => {
    if (!user || !result) return;
    const total = result.correct + result.wrong;
    const accuracy = total === 0 ? 0 : result.correct / total;
    void saveRun({
      data: {
        displayName: user.displayName ?? user.primaryEmail ?? "Cadet",
        mode: result.config.mode,
        rankId: result.config.rank,
        score: result.score,
        accuracy,
        stars: useApp.getState().save.stars,
        best: useApp.getState().save.best,
        totalCorrect: useApp.getState().save.totalCorrect,
        totalPlayed: useApp.getState().save.totalPlayed,
      },
    }).catch(() => undefined);
  }, [result, user]);

  return null;
}
