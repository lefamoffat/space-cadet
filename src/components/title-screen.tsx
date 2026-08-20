import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthChip, Shell } from "@/components/chrome";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { gameAudio } from "@/game/audio";
import { useApp } from "@/store/app";

export function TitleScreen() {
  const go = useApp((s) => s.go);
  const muted = useApp((s) => s.save.settings.muted);
  const setSave = useApp((s) => s.setSave);
  const [live, setLive] = useState(false);
  const [hubReady, setHubReady] = useState(false);

  useEffect(() => {
    setLive(true);
    let on = true;
    void import("@/components/screens").then(() => {
      if (on) setHubReady(true);
    });
    return () => {
      on = false;
    };
  }, []);

  return (
    <Shell>
      <header className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-muted">
          Academy
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.Icon}
            disabled={!live}
            aria-label={muted ? "Turn sound on" : gameAudio.playing() ? "Mute music" : "Play music"}
            className="size-10 border-0 text-muted hover:text-fg"
            onClick={() => {
              gameAudio.unlock();
              if (muted) {
                setSave((s) => ({ ...s, settings: { ...s.settings, muted: false } }));
                return;
              }
              if (!gameAudio.playing()) {
                gameAudio.startMusic();
                return;
              }
              setSave((s) => ({ ...s, settings: { ...s.settings, muted: true } }));
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </Button>
          <AuthChip active={live} />
        </div>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
        <img
          src="/sprites/cadet.gif"
          alt=""
          width={128}
          height={128}
          className="h-32 w-32 object-contain drop-shadow-lg"
          fetchPriority="high"
        />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-accent">
            Math Missions
          </p>
          <h1 className="mt-2 font-display text-5xl leading-none tracking-wide text-fg sm:text-6xl">
            Star Cadet
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted sm:text-base">
            Three arcade games. Waves keep coming, maps shift, and the math steps up the longer you
            last.
          </p>
        </div>
        <div className="flex w-full max-w-sm flex-col gap-2">
          <Button
            size={ButtonSize.Lg}
            disabled={!hubReady}
            aria-busy={!hubReady}
            onClick={() => go("hub")}
          >
            Enter Academy
          </Button>
          <Button variant={ButtonVariant.Ghost} disabled={!live} onClick={() => go("how")}>
            How to play
          </Button>
        </div>
      </div>
    </Shell>
  );
}
