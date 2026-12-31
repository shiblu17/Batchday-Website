import { useEffect, useState } from "react";
import { Radio, Clock, MapPin, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";

interface TimelineSlot {
  id: string;
  time: string;
  title: string;
  location: string;
  sort_order: number;
}

/**
 * Compact "Happening Now / Next Up" banner shown on the homepage
 * only when the Event Timeline is unlocked and has scheduled items.
 */
export default function LiveEventBanner() {
  const { data: settings } = useSiteSettings();
  const [slots, setSlots] = useState<TimelineSlot[]>([]);
  const isLocked = settings?.timeline_locked ?? true;

  useEffect(() => {
    if (isLocked) return;
    let active = true;
    const load = async () => {
      const { data, error } = await supabase
        .from("event_timeline")
        .select("id, time, title, location, sort_order")
        .order("sort_order", { ascending: true })
        .order("time", { ascending: true })
        .limit(6);
      if (active && data && !error) {
        setSlots(data);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [isLocked]);

  if (isLocked || slots.length === 0) return null;

  const current = slots[0];
  const next = slots[1];

  return (
    <div className="container max-w-5xl mx-auto px-4 -mt-5 relative z-20">
      <a
        href="#event-timeline"
        className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-card/95 backdrop-blur-md border border-primary/20 shadow-lg shadow-primary/10 hover:border-primary/40 transition-all"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider shrink-0">
            <Radio className="w-3 h-3 animate-pulse" />
            Next Up
          </span>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-foreground truncate">
              {current.title}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3" /> {current.time}
              </span>
              {current.location && (
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3" /> {current.location}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground shrink-0 self-end sm:self-center">
          {next && (
            <span className="hidden md:inline text-muted-foreground/80">
              Then: <span className="text-foreground">{next.title}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-primary font-bold group-hover:translate-x-0.5 transition-transform">
            Schedule <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </a>
    </div>
  );
}
