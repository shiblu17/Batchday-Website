import React, { useState, useEffect, useRef } from "react";
import { BookOpen, Heart, Sparkles, Send, Search, Download, Share2, PenLine, MessageSquare, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import votersData from "@/data/voters.json";
import html2canvas from "html2canvas";

interface SlamEntry {
  id: string;
  target_roll: string;
  target_name: string;
  author_name: string;
  author_dept: string;
  nickname: string;
  badge: string;
  memory: string;
  wish: string;
  created_at: string;
}

const BADGES = [
  { label: "Tea Buddy", emoji: "☕" },
  { label: "Forever Friend", emoji: "❤️" },
  { label: "Note Supplier", emoji: "📚" },
  { label: "Night Owl", emoji: "🌙" },
  { label: "Campus Rockstar", emoji: "🎸" },
  { label: "Forever Sleepy", emoji: "😴" },
  { label: "Bottola Foodie", emoji: "🍽️" },
  { label: "Future BCS Boss", emoji: "💼" },
];

const LOCAL_STORAGE_KEY = "ju52_slambook_entries";

export default function SlamBook() {
  const [searchRoll, setSearchRoll] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<{ name: string; dept: string; hall: string } | null>(null);
  const [entries, setEntries] = useState<SlamEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [authorName, setAuthorName] = useState("");
  const [authorDept, setAuthorDept] = useState("");
  const [nickname, setNickname] = useState("");
  const [selectedBadge, setSelectedBadge] = useState(BADGES[0].label);
  const [memory, setMemory] = useState("");
  const [wish, setWish] = useState("");

  const postcardRef = useRef<HTMLDivElement>(null);

  // Auto-detect ?name= parameter from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nameParam = params.get("name");
    if (nameParam) {
      const decodedName = decodeURIComponent(nameParam);
      setSearchRoll(decodedName);
      const found = votersData.find(
        (v) => v.name.toLowerCase() === decodedName.toLowerCase()
      );
      if (found) {
        setSelectedStudent(found);
      } else {
        setSelectedStudent({
          name: decodedName.toUpperCase(),
          dept: "Jahangirnagar University",
          hall: "JU-52",
        });
      }
    }
  }, []);

  // Load entries when a student is selected
  useEffect(() => {
    if (!selectedStudent) return;
    loadEntries(selectedStudent.name);
  }, [selectedStudent]);

  const loadEntries = async (targetName: string) => {
    setIsLoading(true);
    try {
      let dedicatedEntries: SlamEntry[] = [];
      // 1. Fetch from dedicated slambook_entries table
      try {
        const { data: directData, error: directErr } = await supabase
          .from("slambook_entries")
          .select("*")
          .ilike("target_name", targetName)
          .order("created_at", { ascending: false });

        if (!directErr && directData && directData.length > 0) {
          dedicatedEntries = directData.map((row: any) => ({
            id: row.id,
            target_name: row.target_name,
            target_roll: row.target_roll,
            author_name: row.author_name,
            author_dept: row.author_dept,
            nickname: row.nickname || "",
            badge: row.badge || "Forever Friend",
            memory: row.memory || "",
            wish: row.wish || "",
            created_at: row.created_at,
          }));
        }
      } catch (e) {
        console.warn("slambook_entries table query fallback:", e);
      }

      // 2. Fetch legacy entries from gallery_photos
      const { data: legacyData } = await supabase
        .from("gallery_photos")
        .select("*")
        .ilike("caption", "[SLAM]:%")
        .order("created_at", { ascending: false });

      let cloudEntries: SlamEntry[] = [];
      if (legacyData) {
        cloudEntries = legacyData
          .map((row) => {
            try {
              const rawJson = (row.caption || "").replace("[SLAM]:", "").trim();
              const parsed = JSON.parse(rawJson);
              return {
                ...parsed,
                id: parsed.id || row.id,
                created_at: parsed.created_at || row.created_at,
              };
            } catch {
              return null;
            }
          })
          .filter(
            (e): e is SlamEntry =>
              e !== null &&
              e.target_name.toLowerCase() === targetName.toLowerCase()
          );
      }

      // 3. Fetch from LocalStorage fallback
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      const localEntries: SlamEntry[] = stored
        ? JSON.parse(stored).filter(
            (e: SlamEntry) =>
              e.target_name.toLowerCase() === targetName.toLowerCase()
          )
        : [];

      // Combine avoiding duplicates by ID or identical author+memory
      const combinedMap = new Map<string, SlamEntry>();
      [...dedicatedEntries, ...cloudEntries, ...localEntries].forEach((e) => {
        const key = e.id || `${e.author_name}_${e.memory}`;
        if (!combinedMap.has(key)) {
          combinedMap.set(key, e);
        }
      });

      setEntries(Array.from(combinedMap.values()));
    } catch (err) {
      console.warn("SlamBook load fallback:", err);
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed: SlamEntry[] = JSON.parse(stored);
        setEntries(
          parsed.filter(
            (e) => e.target_name.toLowerCase() === targetName.toLowerCase()
          )
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchRoll.trim()) return;

    const query = searchRoll.trim().toLowerCase();
    // Search in votersData by name, dept, or match
    const found = votersData.find(
      (v) => v.name.toLowerCase().includes(query) || v.dept.toLowerCase().includes(query)
    );

    if (found) {
      setSelectedStudent(found);
    } else {
      // Allow custom name
      setSelectedStudent({
        name: searchRoll.trim().toUpperCase(),
        dept: "Jahangirnagar University",
        hall: "JU-52",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !authorName.trim() || !wish.trim()) {
      toast({ title: "Name and note message are required", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    const newEntry: SlamEntry = {
      id: Math.random().toString(36).substring(2, 9),
      target_roll: searchRoll || selectedStudent.name,
      target_name: selectedStudent.name,
      author_name: authorName.trim(),
      author_dept: authorDept.trim() || "JU-52",
      nickname: nickname.trim(),
      badge: selectedBadge,
      memory: memory.trim(),
      wish: wish.trim(),
      created_at: new Date().toISOString(),
    };

    // 1. Optimistic UI update
    setEntries((prev) => [newEntry, ...prev]);

    // 2. Save to dedicated slambook_entries Supabase table
    try {
      await supabase.from("slambook_entries").insert({
        target_name: newEntry.target_name,
        target_roll: newEntry.target_roll,
        author_name: newEntry.author_name,
        author_dept: newEntry.author_dept,
        nickname: newEntry.nickname,
        badge: newEntry.badge,
        memory: newEntry.memory,
        wish: newEntry.wish,
      });
    } catch (err) {
      console.warn("slambook_entries cloud insert:", err);
    }

    // 3. Local storage persistence
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      const all: SlamEntry[] = stored ? JSON.parse(stored) : [];
      all.unshift(newEntry);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
    } catch (err) {
      console.warn("Storage err:", err);
    }

    setIsSubmitting(false);

    toast({
      title: "🎉 Note added to diary!",
      description: "Your message has been saved successfully.",
    });

    // Reset form
    setAuthorName("");
    setAuthorDept("");
    setNickname("");
    setMemory("");
    setWish("");

    toast({
      title: "Note submitted! 💌",
      description: "Your memory is now preserved in your friend's slam book.",
    });
  };

  const handleDownloadPostcard = async () => {
    if (!postcardRef.current) return;
    try {
      const canvas = await html2canvas(postcardRef.current, { scale: 2, useCORS: true });
      const link = document.createElement("a");
      link.download = `${selectedStudent?.name || "JU52"}_SlamBook_Memories.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast({ title: "Slam book memory card saved! 🎉" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
            <BookOpen className="w-4 h-4" />
            JU-52 Digital Friendship Diary
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-black text-foreground">
            Friendship Slam Book & Notes
          </h1>
          <p className="font-body text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            Write your last-day notes and unspoken words in your friends' diaries. A bond that stays forever.
          </p>
        </div>

        {/* Search / Select Student Card */}
        <Card className="border border-border/80 shadow-lg bg-card/60 backdrop-blur-md">
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchRoll}
                  onChange={(e) => setSearchRoll(e.target.value)}
                  placeholder="Search by friend's name or department..."
                  className="pl-10"
                />
              </div>
              <Button type="submit" className="gap-2 font-display">
                <Search className="w-4 h-4" />
                Open Diary
              </Button>
            </form>

            {/* Quick Suggestions from voter sample */}
            {!selectedStudent && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Examples:</span>
                {votersData.slice(0, 5).map((v, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedStudent(v);
                      setSearchRoll(v.name);
                    }}
                    className="text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-primary/15 hover:text-primary transition-colors"
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {selectedStudent && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Post a Note */}
            <div className="lg:col-span-5 space-y-6">
              <Card className="border border-primary/20 shadow-xl bg-card">
                <CardHeader>
                  <CardTitle className="font-display text-lg flex items-center gap-2">
                    <PenLine className="w-5 h-5 text-primary" />
                    Write a note for {selectedStudent.name}
                  </CardTitle>
                  <CardDescription>
                    {selectedStudent.dept} • {selectedStudent.hall}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold">Your Name *</label>
                        <Input
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder="Your name"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold">Your Department</label>
                        <Input
                          value={authorDept}
                          onChange={(e) => setAuthorDept(e.target.value)}
                          placeholder="Department name"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Secret Nickname You Called Them</label>
                      <Input
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="e.g. Philosopher, Tea Addict..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Special Friendship Badge</label>
                      <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1 border rounded-lg bg-muted/20">
                        {BADGES.map((b) => (
                          <button
                            type="button"
                            key={b.label}
                            onClick={() => setSelectedBadge(b.label)}
                            className={`flex items-center gap-1.5 p-2 rounded-lg text-xs text-left transition-all ${
                              selectedBadge === b.label
                                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                                : "hover:bg-muted text-foreground"
                            }`}
                          >
                            <span>{b.emoji}</span>
                            <span className="truncate">{b.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Best Campus Memory Together</label>
                      <Input
                        value={memory}
                        onChange={(e) => setMemory(e.target.value)}
                        placeholder="Bottola hangout, concert night, or a rainy day..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Note / Final Words *</label>
                      <Textarea
                        value={wish}
                        onChange={(e) => setWish(e.target.value)}
                        placeholder="Best wishes for the future or something from the heart..."
                        rows={3}
                        required
                      />
                    </div>

                    <Button type="submit" className="w-full gap-2 font-display" disabled={isSubmitting}>
                      <Send className="w-4 h-4" />
                      {isSubmitting ? "Submitting..." : "Add to Diary"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Slam Book Entries & Visual Postcard */}
            <div className="lg:col-span-7 space-y-6">
              {/* Header with actions */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-xl text-foreground">
                    {selectedStudent.name}&apos;s Diary Page
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    {entries.length} {entries.length === 1 ? "note" : "notes"} collected
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!selectedStudent) return;
                      const shareUrl = `${window.location.origin}/slambook?name=${encodeURIComponent(
                        selectedStudent.name
                      )}`;
                      navigator.clipboard.writeText(shareUrl);
                      toast({
                        title: "Diary link copied! 🔗",
                        description: "Send it to friends so they can leave a note.",
                      });
                    }}
                    className="gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share Link
                  </Button>
                  {entries.length > 0 && (
                    <Button variant="outline" size="sm" onClick={handleDownloadPostcard} className="gap-2">
                      <Download className="w-3.5 h-3.5" />
                      Save Memory Card
                    </Button>
                  )}
                </div>
              </div>

              {/* Printable / Renderable Postcard Container */}
              <div ref={postcardRef} className="space-y-4 p-2 rounded-2xl bg-muted/10">
                {isLoading ? (
                  <div className="text-center py-12 text-muted-foreground text-sm font-body">
                    Loading notes...
                  </div>
                ) : entries.length === 0 ? (
                  <Card className="border border-dashed border-border bg-card/40 text-center py-12">
                    <CardContent className="space-y-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <h4 className="font-display font-semibold text-base">No notes yet!</h4>
                      <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
                        Be the first friend to write a note in {selectedStudent.name}&apos;s diary!
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  entries.map((entry) => {
                    const badgeObj = BADGES.find((b) => b.label === entry.badge) || BADGES[0];
                    return (
                      <Card
                        key={entry.id}
                        className="relative overflow-hidden border border-border/80 shadow-md hover:shadow-lg transition-all bg-card/90"
                      >
                        {/* Stamp ribbon */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
                          <span>{badgeObj.emoji}</span>
                          <span>{entry.badge}</span>
                        </div>

                        <CardContent className="p-5 space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-foreground">{entry.author_name}</span>
                            <span className="text-[11px] text-muted-foreground">({entry.author_dept})</span>
                          </div>

                          {entry.nickname && (
                            <div className="text-xs text-primary font-medium flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              Nickname: &ldquo;{entry.nickname}&rdquo;
                            </div>
                          )}

                          {entry.memory && (
                            <div className="text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-lg border border-border/50">
                              <strong className="text-foreground">Favorite Memory:</strong> {entry.memory}
                            </div>
                          )}

                          <blockquote className="text-lg text-foreground/90 font-handwriting border-l-2 border-primary pl-3 py-1">
                            &ldquo;{entry.wish}&rdquo;
                          </blockquote>

                          <div className="text-[10px] font-mono text-muted-foreground text-right">
                            {new Date(entry.created_at).toLocaleDateString("en-US")}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
