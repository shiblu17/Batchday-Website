import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const BASE_TITLE = "JU-52 Batch Day";

const ROUTE_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "JU 52nd Batch Day — Jahangirnagar University",
    description:
      "Celebrate the 52nd Batch Day of Jahangirnagar University — registration, digital pass, memories, games, and reels in one place.",
  },
  "/register": {
    title: `Register — ${BASE_TITLE}`,
    description: "Register for the Jahangirnagar University 52nd Batch Day celebration.",
  },
  "/status": {
    title: `Status & Entry Pass — ${BASE_TITLE}`,
    description: "Verify your registration status, download your digital entry pass, and share your story card.",
  },
  "/leaderboard": {
    title: `Leaderboard — ${BASE_TITLE}`,
    description: "Live department and hall registration rankings for JU 52nd Batch Day.",
  },
  "/gallery": {
    title: `Memory Gallery — ${BASE_TITLE}`,
    description: "Photos and favorite campus moments from the 52nd Batch.",
  },
  "/stream": {
    title: `Live Reels — ${BASE_TITLE}`,
    description: "Watch and share short campus reels from JU 52nd Batch Day.",
  },
  "/memories": {
    title: `Memories Hub — ${BASE_TITLE}`,
    description: "Bottola classics, bucket list, yearbook awards, campus map, and soundscapes.",
  },
  "/jersey": {
    title: `Digital Jersey — ${BASE_TITLE}`,
    description: "Sign the virtual JU-52 jersey and leave a lasting message for the batch.",
  },
  "/confessions": {
    title: `Confessions — ${BASE_TITLE}`,
    description: "Anonymous notes, dedications, and songs shared by JU 52nd Batch.",
  },
  "/time-capsule": {
    title: `Time Capsule — ${BASE_TITLE}`,
    description: "Seal a message for your future self to unlock years from now.",
  },
  "/stage-pulse": {
    title: `Stage Pulse — ${BASE_TITLE}`,
    description: "Live reactions and hype meter during the Batch Day stage show.",
  },
  "/game": {
    title: `Game Zone — ${BASE_TITLE}`,
    description: "Play arcade classics, Ludo, 29 Card Game, and Flappy JU with batchmates.",
  },
  "/admin/login": {
    title: `Admin Login — ${BASE_TITLE}`,
    description: "Admin portal sign-in for JU 52nd Batch Day organizers.",
  },
};

export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const exact = ROUTE_META[pathname];
    let title = exact?.title;
    let description = exact?.description;

    if (!title) {
      if (pathname.startsWith("/game/")) {
        const slug = pathname.replace("/game/", "").replace(/-/g, " ");
        const formatted = slug.replace(/\b\w/g, (c) => c.toUpperCase());
        title = `${formatted} — Game Zone | ${BASE_TITLE}`;
        description = "Play in the JU-52 Batch Day Game Zone and climb the leaderboard.";
      } else if (pathname.startsWith("/admin")) {
        title = `Admin Panel — ${BASE_TITLE}`;
      } else {
        title = "JU 52nd Batch Day — Jahangirnagar University";
      }
    }

    document.title = title;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (meta) {
        meta.setAttribute("content", description);
      }
    }
  }, [pathname]);

  return null;
}
