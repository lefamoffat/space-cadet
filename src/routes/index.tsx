import { StarCadetApp } from "@/components/star-cadet-app";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <StarCadetApp />;
}
