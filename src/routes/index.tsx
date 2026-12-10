import { createFileRoute } from "@tanstack/react-router";
import { MainMenu } from "@/components/menu/MainMenu";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VERDANT — An open world. An endless canvas." },
      {
        name: "description",
        content: "A peaceful, stylised voxel sandbox in your browser. Explore procedurally grown worlds of hills, rivers, forests and peaks.",
      },
      { property: "og:title", content: "VERDANT — An open world. An endless canvas." },
      {
        property: "og:description",
        content: "A peaceful, stylised voxel sandbox in your browser. Explore procedurally grown worlds of hills, rivers, forests and peaks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MainMenu,
});
