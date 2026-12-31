import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Users, CalendarDays, MapPin, ShieldCheck,
  Settings, Clock, ChevronRight, Music, Laptop, ArrowRight, Sparkles, Share2, Loader2,
  Heart, Phone
} from "lucide-react";
import EventTimeline from "@/components/EventTimeline";
import LeaderboardCard from "@/components/LeaderboardCard";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { useQuery } from "@tanstack/react-query";
import { CountdownTimer } from "@/components/CountdownTimer";
import { getCanonicalHall, getCanonicalDepartment } from "@/utils/academicDataNormalizer";
import {
  AlponaMandala,
  AlponaCorner,
  AlponaBorderRibbon,
  FestiveSparkles,
  FestoonLights,
  JUCampusSilhouette,
  SilkTextureOverlay,
  SectionAlponaWatermark,
} from "@/components/AlponaBackdrop";

interface LeaderboardStat {
  name: string;
  registered: number;
  total: number;
}

function calcTimeLeft(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

function useCountdown(target: Date) {
  const targetMs = target.getTime();
  const [time, setTime] = useState(() => calcTimeLeft(targetMs));
  useEffect(() => {
    setTime(calcTimeLeft(targetMs));
    const id = setInterval(() => setTime(calcTimeLeft(targetMs)), 1000);
    return () => clearInterval(id);
  }, [targetMs]);
  return time;
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } }
};
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export default function Index() {
  const { data: settings, isLoading: settingsLoading } = useSiteSettings();
  const [deptData, setDeptData] = useState<LeaderboardStat[]>([]);
  const [hallData, setHallData] = useState<LeaderboardStat[]>([]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      const { data: regs } = await supabase.rpc("get_public_leaderboard_stats");
      const { data: depts } = await supabase.from("departments").select("*");
      const { data: hl } = await supabase.from("halls").select("*");

      if (depts && hl) {
        const deptCounts: Record<string, number> = {};
        const hallCounts: Record<string, number> = {};
        regs?.forEach(r => {
          if (r.status === 'verified') {
            const cDept = getCanonicalDepartment(r.department);
            const cHall = getCanonicalHall(r.hall);
            if (cDept) {
              deptCounts[cDept] = (deptCounts[cDept] || 0) + 1;
            }
            if (cHall) {
              hallCounts[cHall] = (hallCounts[cHall] || 0) + 1;
            }
          }
        });

        setDeptData(depts.map(d => {
          const cDept = getCanonicalDepartment(d.name);
          return {
            name: d.name,
            registered: deptCounts[cDept] ?? deptCounts[d.name] ?? 0,
            total: d.capacity || 60
          };
        }).sort((a,b) => b.registered - a.registered));

        setHallData(hl.map(h => {
          const cHall = getCanonicalHall(h.name);
          return {
            name: h.name,
            registered: hallCounts[cHall] ?? hallCounts[h.name] ?? 0,
            total: h.capacity || 200
          };
        }).sort((a,b) => b.registered - a.registered));
      }
    };
    fetchLeaderboard();

    // Live sync when payment is verified or registrations updated
    const channel = supabase
      .channel("home-leaderboard-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "registrations" }, () => {
        fetchLeaderboard();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const { data: verifiedCount = 0 } = useQuery({
    queryKey: ["verified-registrations-count"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_leaderboard_stats");
      if (error) throw error;
      return data?.length || 0;
    },
    staleTime: 30_000,
  });

  const eventDate = new Date(settings?.event_date || "2027-02-15T10:00:00+06:00");
  const countdown = useCountdown(eventDate);

  if (settingsLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>);

  }

  const s = settings!;

  // Format date for display
  const dateObj = new Date(s.event_date);
  const dateStr = dateObj.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
  const timeStr = dateObj.toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="pb-28 md:pb-0 bg-[#FFF9F2] dark:bg-background text-foreground">
      {/* Hero — Royal JU Maroon & Gold Festive Alpona Edition */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#7F1130] via-[#540A20] to-[#2C0510]">
        {/* Warm festive marigold & crimson ambient glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[620px] rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-orange-500/18 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-rose-500/22 blur-3xl pointer-events-none" />

        {/* Subtle handloom silk weave texture & deep royal vignette */}
        <SilkTextureOverlay />

        {/* Warm festive fairy / festoon lights draped across top */}
        <FestoonLights />

        {/* Center rotating Bengali Alpona Mandala */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <AlponaMandala className="w-[540px] h-[540px] sm:w-[680px] sm:h-[680px] md:w-[800px] md:h-[800px] opacity-42" />
        </div>

        {/* Symmetrical Alpona Corner Flourishes */}
        <AlponaCorner className="absolute top-0 left-0 w-36 h-36 sm:w-52 sm:h-52 md:w-64 md:h-64 pointer-events-none opacity-80" />
        <AlponaCorner className="absolute top-0 right-0 w-36 h-36 sm:w-52 sm:h-52 md:w-64 md:h-64 pointer-events-none opacity-80 -scale-x-100" />
        <AlponaCorner className="absolute bottom-6 left-0 w-28 h-28 sm:w-44 sm:h-44 pointer-events-none opacity-55 -scale-y-100 hidden sm:block" />
        <AlponaCorner className="absolute bottom-6 right-0 w-28 h-28 sm:w-44 sm:h-44 pointer-events-none opacity-55 -scale-x-100 -scale-y-100 hidden sm:block" />

        {/* Floating warm marigold & gold festive sparkles */}
        <FestiveSparkles />

        {/* Iconic JU Campus & Shaheed Minar Horizon Silhouette */}
        <JUCampusSilhouette />

        <div className="container relative z-10 pt-16 pb-14 md:pt-28 md:pb-20 text-center">
          <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5 max-w-3xl mx-auto">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 backdrop-blur-md border border-amber-300/45 text-amber-100 text-xs sm:text-sm font-semibold tracking-wide shadow-md shadow-black/15">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>জাহাঙ্গীরনগর বিশ্ববিদ্যালয় · ৫২তম ব্যাচ</span>
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            </motion.div>

            <motion.h1 variants={fadeUp} className="font-display text-6xl sm:text-7xl md:text-8xl font-extrabold text-white tracking-tight leading-none drop-shadow-[0_4px_24px_rgba(251,191,36,0.28)]">
              {s.hero_title.includes("-") ?
              <>{s.hero_title.split("-")[0]}<span className="text-amber-300">-</span>{s.hero_title.split("-")[1]}</> :
              s.hero_title}
            </motion.h1>

            <motion.p variants={fadeUp} className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-amber-200 whitespace-pre-line leading-snug sm:leading-snug drop-shadow-sm">
              {s.hero_subtitle.includes("এই নগরীর ভিড়ে") 
                ? s.hero_subtitle.replace("বায়ান্নর", "\nবায়ান্নর") 
                : s.hero_subtitle}
            </motion.p>

            <motion.p variants={fadeUp} className="text-amber-50/90 max-w-lg mx-auto text-sm md:text-base leading-relaxed">
              {s.hero_description}
            </motion.p>

            {/* Countdown */}
            <motion.div variants={fadeUp} className="pt-1">
               <CountdownTimer days={countdown.days} hours={countdown.hours} minutes={countdown.minutes} seconds={countdown.seconds} />
            </motion.div>

            {/* CTA */}
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center items-center pt-3">
              {s.registration_open ? (
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-stone-950 font-display font-bold text-base transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-amber-400/35 active:scale-[0.98] shadow-lg ring-1 ring-amber-100/60"
                >
                  <span>এখনই রেজিস্ট্রেশন করুন</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
              ) : (
                <span className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-8 py-3.5 rounded-2xl bg-white/15 border border-white/25 text-white/90 font-display font-bold text-base cursor-not-allowed">
                  রেজিস্ট্রেশন বন্ধ
                </span>
              )}

              <Link
                to="/status"
                className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-8 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-amber-200/35 text-amber-50 font-display font-semibold text-base hover:bg-white/20 active:scale-[0.98] transition-all"
              >
                স্ট্যাটাস চেক করুন
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Continuous Festive Alpona Border Ribbon */}
        <div className="relative z-10 pb-8 md:pb-10">
          <AlponaBorderRibbon />
        </div>
      </section>

      {/* Event Info Cards */}
      <section className="relative z-10 -mt-8 pb-8 md:pb-12">
        <div className="container">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto gap-3 md:gap-4">
            
            {[
            { icon: CalendarDays, label: "তারিখ ও সময়", value: dateStr, sub: timeStr },
            { icon: MapPin, label: "অনুষ্ঠানের স্থান", value: s.event_location.name, sub: s.event_location.detail }].
            map((item) =>
            <motion.div
              key={item.label}
              variants={fadeUp}
              className="flex items-center gap-4 rounded-2xl bg-card border border-border/80 p-4 md:p-5 shadow-lg shadow-black/5 hover:border-primary/40 hover:shadow-xl transition-all">
              
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                  <item.icon className="h-5 w-5 md:h-6 md:w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-primary/80 tracking-wide">{item.label}</p>
                  <p className="font-display font-bold text-sm md:text-base text-foreground truncate">{item.value}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.sub}</p>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Highlights — Modern Bento Grid with Subtle Alpona Continuity */}
      <section className="relative overflow-hidden py-10 md:py-16 bg-[#FBF1E4]/80 dark:bg-surface/60">
        <SectionAlponaWatermark className="absolute -top-24 -left-24 w-72 h-72 text-[#7F1130]/[0.07] dark:text-amber-300/[0.06] pointer-events-none" />
        <SectionAlponaWatermark className="absolute -bottom-24 -right-24 w-80 h-80 text-[#7F1130]/[0.07] dark:text-amber-300/[0.06] pointer-events-none" />
        <div className="container relative z-10">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8 md:mb-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" /> ইভেন্ট হাইলাইটস
            </span>
            <h2 className="font-display text-2xl md:text-4xl font-extrabold text-foreground tracking-tight">
              কেন যোগ দেবে?
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              ৫২তম ব্যাচের স্মরণীয় দিনটিকে একসাথে উদযাপনের সব আয়োজন এক জায়গায়
            </p>
          </motion.div>
          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-50px" }} className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-5 max-w-5xl mx-auto">
            {s.features.map((item, idx) =>
              <motion.div
                key={idx}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="group relative overflow-hidden rounded-2xl bg-card border border-border/80 p-5 md:p-6 shadow-sm hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 transition-all"
              >
                <div className="absolute -top-8 -right-8 h-20 w-20 rounded-full bg-primary/5 group-hover:bg-amber-400/15 transition-colors pointer-events-none" />
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/80 group-hover:bg-primary/10 text-2xl md:text-3xl mb-3.5 transition-colors ring-1 ring-border/60">
                  {item.emoji}
                </div>
                <p className="font-display font-bold text-sm md:text-base text-foreground leading-snug">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{item.desc}</p>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Event Timeline Section */}
      <EventTimeline />

      {/* Leaderboard Preview */}
      <section className="py-10 md:py-14 bg-surface">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl md:text-2xl font-bold">🏆 লিডারবোর্ড</h2>
            <Link to="/leaderboard" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
              সব দেখুন <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
          <div className="grid md:grid-cols-2 gap-6 md:gap-8">
            {[
            { label: "ডিপার্টমেন্ট", data: deptData },
            { label: "হল", data: hallData }].
            map((section) =>
            <motion.div key={section.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                <h3 className="font-display font-semibold text-xs text-muted-foreground mb-3 uppercase tracking-widest">{section.label}</h3>
                <div className="space-y-2.5">
                  {section.data.slice(0, 3).map((d, i) =>
                <LeaderboardCard key={d.name} rank={i + 1} {...d} />
                )}
                </div>
              </motion.div>
            )}
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mt-8 rounded-2xl bg-card p-5 md:p-6 shadow-card text-center">
            <p className="font-display font-bold text-sm md:text-base mb-1">তোমার হল কি এগিয়ে আছে? 🤔</p>
            <p className="text-xs text-muted-foreground mb-4">শেয়ার করো, বন্ধুদের রেজিস্ট্রেশন করতে বলো!</p>
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: "JU-52 ব্যাচ ডে", text: "আমাদের ব্যাচ ডে-তে যোগ দাও! রেজিস্ট্রেশন চলছে।", url: window.location.origin });
                }
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-display font-bold text-sm transition-all hover:scale-105 active:scale-[0.98]">
              
              <Share2 className="h-4 w-4" />
              শেয়ার করো
            </button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/60 backdrop-blur-md py-12 px-4">
        <div className="container max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="space-y-1.5">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="font-display font-black text-xl text-primary">JU-52</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                ব্যাচ ডে ২০২৭
              </span>
            </div>
            <p className="text-xs text-muted-foreground max-w-sm">
              জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ৫২তম ব্যাচ পুনর্মিলনী উৎসব। স্মৃতি, বন্ধুত্ব ও উদযাপনের চিরন্তন মিলনমেলা।
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">হোম</Link>
            <Link to="/register" className="hover:text-foreground transition-colors">রেজিস্ট্রেশন</Link>
            <Link to="/status" className="hover:text-foreground transition-colors">স্ট্যাটাস ও পাস</Link>
            <Link to="/gallery" className="hover:text-foreground transition-colors">গ্যালারি</Link>
            <Link to="/stream" className="hover:text-foreground transition-colors">রিলস</Link>
            <Link to="/jersey" className="hover:text-foreground transition-colors">ডিজিটাল জার্সি</Link>
            <Link to="/memories" className="hover:text-foreground transition-colors">স্মৃতি চত্বর</Link>
            <Link to="/game" className="hover:text-foreground transition-colors">গেম জোন</Link>
            <Link to="/admin/login" className="hover:text-primary transition-colors font-semibold">অ্যাডমিন লগইন</Link>
          </div>
        </div>
        <div className="container max-w-6xl mx-auto mt-8 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <p>© ২০২৭ জাহাঙ্গীরনগর বিশ্ববিদ্যালয় ৫২তম ব্যাচ। সর্বস্বত্ব সংরক্ষিত।</p>
          <p className="flex items-center justify-center gap-1">
            Made with <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" /> for JU 52nd Batch
          </p>
        </div>
      </footer>
    </div>
  );
}