import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SiteSettings = {
  event_date: string;
  event_location: { name: string; detail: string };
  hero_title: string;
  hero_subtitle: string;
  hero_description: string;
  registration_open: boolean;
  registration_fee: number;
  bkash_number: string;
  nagad_number: string;
  timeline_locked: boolean;
  features: { emoji: string; title: string; desc: string }[];
  sponsor_video_url: string;
  sponsor_video_url_2: string;
  sponsor_video_url_3: string;
  sponsor_video_url_4: string;
  sponsor_video_url_5: string;
};

const DEFAULTS: SiteSettings = {
  event_date: "2027-02-15T10:00:00+06:00",
  event_location: { name: "Jahangirnagar Campus", detail: "Central Field" },
  hero_title: "JU-52",
  hero_subtitle: "Batch Day 2027",
  hero_description: "The biggest reunion yet. Register now, share memories, and celebrate together.",
  registration_open: true,
  registration_fee: 500,
  bkash_number: "01XXXXXXXXX",
  nagad_number: "01XXXXXXXXX",
  timeline_locked: false,
  features: [
    { emoji: "🎶", title: "Live Concert", desc: "Music & live performances" },
    { emoji: "💃", title: "Grand Flashmob", desc: "Dance, music, and campus-wide energy" },
    { emoji: "📸", title: "Photo Zone", desc: "Capture lasting memories" },
    { emoji: "🏆", title: "Competitions", desc: "Hall vs. Hall challenges" }
  ],
  sponsor_video_url: "https://youtu.be/e_5anFAQIps",
  sponsor_video_url_2: "https://youtu.be/e_5anFAQIps",
  sponsor_video_url_3: "https://youtu.be/e_5anFAQIps",
  sponsor_video_url_4: "https://youtu.be/e_5anFAQIps",
  sponsor_video_url_5: "https://youtu.be/e_5anFAQIps"
};

async function fetchSettings(): Promise<SiteSettings> {
  const { data: rawData, error } = await supabase
    .from("site_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error || !rawData) return DEFAULTS;
  const data = rawData as any;

  return {
    ...DEFAULTS,
    event_date: data.event_date ?? DEFAULTS.event_date,
    event_location: {
      name: data.event_location_name ?? DEFAULTS.event_location.name,
      detail: data.event_location_detail ?? DEFAULTS.event_location.detail,
    },
    hero_title: data.hero_title ?? DEFAULTS.hero_title,
    hero_subtitle: data.hero_subtitle ?? DEFAULTS.hero_subtitle,
    hero_description: data.hero_description ?? DEFAULTS.hero_description,
    registration_open: data.registration_open ?? DEFAULTS.registration_open,
    registration_fee: data.registration_fee ?? DEFAULTS.registration_fee,
    bkash_number: data.bkash_number ?? DEFAULTS.bkash_number,
    nagad_number: data.nagad_number ?? DEFAULTS.nagad_number,
    timeline_locked:
      data.timeline_locked !== undefined && data.timeline_locked !== null
        ? Boolean(data.timeline_locked)
        : localStorage.getItem("ju52_timeline_locked") === "true",
    sponsor_video_url: data.sponsor_video_url ?? DEFAULTS.sponsor_video_url,
    features: (Array.isArray(data.features) ? data.features : DEFAULTS.features).map((f: any) => {
      if (f.title === "ফুড ফেস্ট" || f.emoji === "🍽️") {
        return {
          emoji: "💃",
          title: "Grand Flashmob",
          desc: "Dance, music, and campus-wide energy",
        };
      }
      return f;
    }),
    sponsor_video_url_2: data.sponsor_video_url_2 ?? DEFAULTS.sponsor_video_url_2,
    sponsor_video_url_3: data.sponsor_video_url_3 ?? DEFAULTS.sponsor_video_url_3,
    sponsor_video_url_4: data.sponsor_video_url_4 ?? DEFAULTS.sponsor_video_url_4,
    sponsor_video_url_5: data.sponsor_video_url_5 ?? DEFAULTS.sponsor_video_url_5,
  };
}

export function useSiteSettings() {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSettings,
    staleTime: 30_000,
  });
}
