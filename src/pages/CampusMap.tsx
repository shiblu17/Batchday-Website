import React, { useState, useEffect } from "react";
import { MapPin, Sparkles, Plus, Heart, MessageSquare, Coffee, Compass, Trees, Music, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface CampusSpot {
  id: string;
  name: string;
  category: "culture" | "food" | "nature" | "adda";
  coords: { x: number; y: number }; // Percentage position on map
  emoji: string;
  lore: string;
  funFact: string;
}

interface SpotMemory {
  id: string;
  spotId: string;
  authorName: string;
  dept: string;
  text: string;
  created_at: string;
}

const SPOTS: CampusSpot[] = [
  {
    id: "shahid-minar",
    name: "Central Shaheed Minar",
    category: "culture",
    coords: { x: 45, y: 35 },
    emoji: "🏛️",
    lore: "One of the most striking and tallest Shaheed Minars in the country. The quietest spot on campus at dawn or dusk.",
    funFact: "On Ekushey February and special nights, thousands of candles turn it into an unforgettable sight.",
  },
  {
    id: "muktamancha",
    name: "Muktamancha",
    category: "culture",
    coords: { x: 52, y: 45 },
    emoji: "🎭",
    lore: "The cultural heart of Jahangirnagar. A paradise for plays, concerts, and friends singing in a circle under the open sky.",
    funFact: "This open-air stage has witnessed countless historic moments of Selim Al Deen's timeless plays.",
  },
  {
    id: "bottola",
    name: "Bottola",
    category: "food",
    coords: { x: 40, y: 58 },
    emoji: "🍲",
    lore: "An inseparable part of campus life. Fifty varieties of special vorta, steaming rice, and endless laughter with friends.",
    funFact: "Half of campus life's stories were written over Bottola tables and cups of tea.",
  },
  {
    id: "tarzan-point",
    name: "Tarzan Point",
    category: "nature",
    coords: { x: 30, y: 40 },
    emoji: "🌿",
    lore: "An adventurous hangout spot tucked beneath overhanging branches and lush greenery.",
    funFact: "Student life at Jahangirnagar isn't complete without at least one hangout here!",
  },
  {
    id: "transport",
    name: "Transport Chattar",
    category: "adda",
    coords: { x: 55, y: 65 },
    emoji: "🚌",
    lore: "The gathering hub of the iconic red buses — Dhaka commutes, 9 PM hangouts, and hot kettle tea.",
    funFact: "Countless friendships and love stories first began right at this bus stop.",
  },
  {
    id: "lotus-lake",
    name: "Red Lotus Lake & Migratory Birds",
    category: "nature",
    coords: { x: 62, y: 30 },
    emoji: "🪷",
    lore: "Thousands of migratory birds in winter and the serenity of blooming red lotuses.",
    funFact: "Watching the winter sunrise pierce the mist over the lake is Jahangirnagar's greatest gift.",
  },
  {
    id: "zahir-raihan",
    name: "Zahir Raihan Auditorium & Cafeteria",
    category: "culture",
    coords: { x: 48, y: 50 },
    emoji: "🎬",
    lore: "Film festivals, convocation rehearsals, and crispy hot singaras from the Central Cafeteria.",
    funFact: "Skipping class to hang out on the long cafeteria veranda was a daily ritual.",
  },
  {
    id: "prantik",
    name: "Prantik Gate",
    category: "adda",
    coords: { x: 22, y: 70 },
    emoji: "🚪",
    lore: "The familiar gateway for heading out into the city or coming back home to campus from afar.",
    funFact: "The irresistible late-night destination for snacks and khichuri.",
  },
];

const LOCAL_STORAGE_MEMORIES = "ju52_campus_spot_memories";

export default function CampusMap() {
  const [selectedSpot, setSelectedSpot] = useState<CampusSpot>(SPOTS[0]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [memories, setMemories] = useState<SpotMemory[]>([]);
  const [isAddingMemory, setIsAddingMemory] = useState(false);

  // Form State
  const [authorName, setAuthorName] = useState("");
  const [authorDept, setAuthorDept] = useState("");
  const [memoryText, setMemoryText] = useState("");

  // Realtime subscription for campus spot memories
  useEffect(() => {
    loadSpotMemories(selectedSpot.id);

    const channel = supabase
      .channel("realtime:campus_spot_memories")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "campus_spot_memories",
          filter: `spot_id=eq.${selectedSpot.id}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (row) {
            const incoming: SpotMemory = {
              id: row.id,
              spotId: row.spot_id,
              authorName: row.author_name,
              dept: row.dept,
              text: row.text,
              created_at: row.created_at,
            };
            setMemories((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              return [incoming, ...prev];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedSpot.id]);

  const loadSpotMemories = async (spotId: string) => {
    try {
      // 1. Fetch from Supabase Cloud
      const { data, error } = await supabase
        .from("campus_spot_memories")
        .select("*")
        .eq("spot_id", spotId)
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const cloudMemories: SpotMemory[] = data.map((row: any) => ({
          id: row.id,
          spotId: row.spot_id,
          authorName: row.author_name,
          dept: row.dept,
          text: row.text,
          created_at: row.created_at,
        }));
        setMemories(cloudMemories);
        return;
      }

      // 2. Fallback to LocalStorage + seed memories
      const stored = localStorage.getItem(LOCAL_STORAGE_MEMORIES);
      if (stored) {
        const all: SpotMemory[] = JSON.parse(stored);
        setMemories(all.filter((m) => m.spotId === spotId));
      } else {
        setMemories(
          [
            {
              id: "seed-1",
              spotId: "bottola",
              authorName: "Rakib & Friends",
              dept: "Economics",
              text: "I'll never forget the taste of egg vorta and hot khichuri at Bottola after a rainy-day class!",
              created_at: new Date().toISOString(),
            },
            {
              id: "seed-2",
              spotId: "muktamancha",
              authorName: "Tanvir",
              dept: "CSE",
              text: "The rush of raising our hands and singing together on concert night still echoes in my heart.",
              created_at: new Date().toISOString(),
            },
          ].filter((m) => m.spotId === spotId)
        );
      }
    } catch {
      setMemories([]);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !memoryText.trim()) {
      toast({ title: "Please enter your name and memory", variant: "destructive" });
      return;
    }

    const newMem: SpotMemory = {
      id: Math.random().toString(36).substring(2, 9),
      spotId: selectedSpot.id,
      authorName: authorName.trim(),
      dept: authorDept.trim() || "JU-52",
      text: memoryText.trim(),
      created_at: new Date().toISOString(),
    };

    // 1. Optimistic UI update
    setMemories((prev) => [newMem, ...prev]);
    setIsAddingMemory(false);
    setAuthorName("");
    setAuthorDept("");
    setMemoryText("");

    toast({
      title: "Memory pinned! 📍",
      description: `Your memory has been pinned to ${selectedSpot.name}.`,
    });

    // 2. Backup to localStorage
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_MEMORIES);
      const all: SpotMemory[] = stored ? JSON.parse(stored) : [];
      all.unshift(newMem);
      localStorage.setItem(LOCAL_STORAGE_MEMORIES, JSON.stringify(all));
    } catch (err) {
      console.warn("Storage err:", err);
    }

    // 3. Persist to Supabase Cloud
    try {
      await supabase.from("campus_spot_memories").insert({
        spot_id: selectedSpot.id,
        author_name: newMem.authorName,
        dept: newMem.dept,
        text: newMem.text,
      });
    } catch (err) {
      console.warn("Supabase spot memory insert error:", err);
    }
  };

  const filteredSpots = activeCategory === "all"
    ? SPOTS
    : SPOTS.filter((s) => s.category === activeCategory);

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <Compass className="w-4 h-4" />
            Interactive 700-Acre Memory Map
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-foreground">
            Campus Memory Map
          </h1>
          <p className="font-body text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            Explore your favorite spots across campus and pin your golden batch memories right where they happened.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[
            { id: "all", label: "All Spots", icon: Compass },
            { id: "culture", label: "Culture & Heritage", icon: Music },
            { id: "food", label: "Food Hangouts", icon: Coffee },
            { id: "nature", label: "Lakes & Nature", icon: Trees },
            { id: "adda", label: "Hangout Zones", icon: MessageSquare },
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Map Layout & Spot Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Illustrated Map Canvas (Left 7 cols) */}
          <div className="lg:col-span-7">
            <Card className="border border-border/80 shadow-xl overflow-hidden bg-gradient-to-br from-emerald-950/20 via-background to-primary/5">
              <div className="relative aspect-[4/3] w-full bg-emerald-950/10 dark:bg-emerald-950/40 border-b border-border overflow-hidden rounded-t-xl flex items-center justify-center p-4">
                {/* Stylized 700 Acres Greenery & Lakes Illustration */}
                <div className="absolute inset-0 opacity-20 pointer-events-none">
                  {/* Lakes */}
                  <div className="absolute top-[20%] right-[15%] w-36 h-24 bg-sky-500 rounded-full blur-xl" />
                  <div className="absolute bottom-[25%] left-[20%] w-44 h-28 bg-emerald-600 rounded-full blur-xl" />
                </div>

                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-background/80 backdrop-blur-md text-[11px] font-bold text-foreground border border-border">
                  🗺️ 700-Acre Campus Map (click a pin to explore)
                </div>

                {/* Spot Markers placed across the canvas */}
                {filteredSpots.map((spot) => {
                  const isSelected = selectedSpot.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      onClick={() => setSelectedSpot(spot)}
                      style={{
                        left: `${spot.coords.x}%`,
                        top: `${spot.coords.y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center transition-all duration-300 z-20 ${
                        isSelected ? "scale-125 z-30" : "hover:scale-110"
                      }`}
                    >
                      <div
                        className={`flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full shadow-xl transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground ring-4 ring-primary/40 scale-110"
                            : "bg-card/90 text-foreground border-2 border-primary/50 group-hover:border-primary"
                        }`}
                      >
                        <span className="text-base sm:text-lg">{spot.emoji}</span>
                      </div>
                      <span
                        className={`mt-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold shadow-md whitespace-nowrap transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-background/90 text-foreground border border-border"
                        }`}
                      >
                        {spot.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Spot Quick Selector Pills */}
              <div className="p-3 bg-muted/20 flex flex-wrap gap-1.5 overflow-x-auto">
                {SPOTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSpot(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      selectedSpot.id === s.id
                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                        : "bg-card hover:bg-muted text-foreground border border-border/60"
                    }`}
                  >
                    {s.emoji} {s.name}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Selected Spot Details & Memories (Right 5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="border border-primary/20 shadow-xl bg-card">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{selectedSpot.emoji}</span>
                    <CardTitle className="text-xl font-display font-black text-foreground">
                      {selectedSpot.name}
                    </CardTitle>
                  </div>
                  <Button
                    size="sm"
                    variant={isAddingMemory ? "secondary" : "default"}
                    onClick={() => setIsAddingMemory(!isAddingMemory)}
                    className="gap-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isAddingMemory ? "Cancel" : "Pin Memory"}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-body">
                  {selectedSpot.lore}
                </p>

                <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-xs text-muted-foreground font-body">
                  <strong className="text-primary font-bold">Campus Lore: </strong>
                  {selectedSpot.funFact}
                </div>

                {/* Add Memory Form */}
                {isAddingMemory && (
                  <form onSubmit={handleAddMemory} className="p-3.5 rounded-xl border border-border bg-muted/30 space-y-3 animate-in fade-in duration-200">
                    <div className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      Add your memory to {selectedSpot.name}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder="Your Name *"
                        className="text-xs h-8"
                        required
                      />
                      <Input
                        value={authorDept}
                        onChange={(e) => setAuthorDept(e.target.value)}
                        placeholder="Department"
                        className="text-xs h-8"
                      />
                    </div>

                    <Textarea
                      value={memoryText}
                      onChange={(e) => setMemoryText(e.target.value)}
                      placeholder="Your best memory from this spot..."
                      className="text-xs"
                      rows={2}
                      required
                    />

                    <Button type="submit" size="sm" className="w-full text-xs font-display">
                      Pin It 📍
                    </Button>
                  </form>
                )}

                {/* Memories Pinned at this spot */}
                <div className="space-y-2.5 pt-2">
                  <div className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>Pinned Memories (<span className="font-mono">{memories.length}</span>)</span>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {memories.length === 0 ? (
                      <div className="text-center py-6 text-xs text-muted-foreground border border-dashed rounded-lg font-body">
                        No memories pinned here yet. Be the first to add one!
                      </div>
                    ) : (
                      memories.map((m) => (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl bg-muted/40 border border-border/60 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-semibold text-foreground">
                            <span>{m.authorName} ({m.dept})</span>
                            <span className="text-[10px] font-mono text-muted-foreground font-normal">
                              {new Date(m.created_at).toLocaleDateString("en-US")}
                            </span>
                          </div>
                          <p className="text-muted-foreground italic">
                            &ldquo;{m.text}&rdquo;
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
