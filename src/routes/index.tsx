import { createFileRoute } from "@tanstack/react-router";
import { StarCadetApp } from "@/components/star-cadet-app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <StarCadetApp />;
}
