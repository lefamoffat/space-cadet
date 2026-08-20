import { lazy, Suspense, useEffect } from "react";
import { TitleScreen } from "@/components/title-screen";
import { gameAudio } from "@/game/audio";
import { useApp } from "@/store/app";

const PlayScreen = lazy(() =>
  import("@/components/play-screen").then((m) => ({ default: m.PlayScreen })),
);
const FlashScreen = lazy(() =>
  import("@/components/flash-screen").then((m) => ({ default: m.FlashScreen })),
);
const HubScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.HubScreen })),
);
const CampaignScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.CampaignScreen })),
);
const SetupScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.SetupScreen })),
);
const HowScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.HowScreen })),
);
const ResultScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.ResultScreen })),
);
const BoardScreen = lazy(() =>
  import("@/components/screens").then((m) => ({ default: m.BoardScreen })),
);
const CloudSync = lazy(() => import("@/components/cloud-sync"));

function ScreenFallback() {
  return <div className="grid min-h-dvh place-items-center bg-bg text-sm text-muted">Loading…</div>;
}

export function StarCadetApp() {
  const screen = useApp((s) => s.screen);
  const save = useApp((s) => s.save);
  const hydrate = useApp((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    gameAudio.setMuted(save.settings.muted);
    gameAudio.setVolumes(save.settings.music, save.settings.sfx);
  }, [save.settings.muted, save.settings.music, save.settings.sfx]);

  useEffect(() => {
    const unlock = () => {
      gameAudio.unlock();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  let body = <TitleScreen />;
  if (screen === "play") body = <PlayScreen />;
  else if (screen === "flash") body = <FlashScreen />;
  else if (screen === "hub") body = <HubScreen />;
  else if (screen === "campaign") body = <CampaignScreen />;
  else if (screen === "setup") body = <SetupScreen />;
  else if (screen === "how") body = <HowScreen />;
  else if (screen === "result") body = <ResultScreen />;
  else if (screen === "board") body = <BoardScreen />;

  return (
    <>
      <Suspense fallback={<ScreenFallback />}>{body}</Suspense>
      <Suspense fallback={null}>
        <CloudSync />
      </Suspense>
    </>
  );
}
