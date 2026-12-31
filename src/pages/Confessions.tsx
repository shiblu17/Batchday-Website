import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquarePlus, MessageCircleHeart, ArrowLeft, Send, Loader2, Sparkles, Music, Search, X as CloseIcon, Play, Pause, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Sponsors from "@/components/Sponsors";
import { RoyalPageHeader } from "@/components/AlponaBackdrop";

interface Confession {
  id: string;
  content: string;
  author_nickname: string;
  to_name?: string;
  song_info?: {
    name: string;
    artist: string;
    artwork: string;
    previewUrl?: string;
  };
  created_at: string;
  reactions?: {
    love?: number;
    haha?: number;
  };
}

export default function Confessions() {
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 50;

  // form state
  const [content, setContent] = useState("");
  const [nickname, setNickname] = useState("");
  const [toName, setToName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // music playback state
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  
  // read more state
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedCards(prev => ({ ...prev, [id]: !prev[id] }));
  };
  
  // local reaction tracking
  const [reactedConfessions, setReactedConfessions] = useState<Record<string, 'love' | 'haha'>>(() => {
    try {
      return JSON.parse(localStorage.getItem('ju52_reactions') || '{}');
    } catch {
      return {};
    }
  });

  // cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audio) {
        audio.pause();
        audio.src = "";
      }
    };
  }, [audio]);

  // music search state
  const [songSearch, setSongSearch] = useState("");
  const [songResults, setSongResults] = useState<any[]>([]);
  const [selectedSong, setSelectedSong] = useState<any | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (songSearch.trim().length > 2) {
        searchSongs(songSearch);
      } else {
        setSongResults([]);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [songSearch]);

  const searchSongs = async (term: string) => {
    setIsSearching(true);
    try {
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&limit=5&media=music`);
      const data = await response.json();
      setSongResults(data.results.map((r: any) => ({
        name: r.trackName,
        artist: r.artistName,
        artwork: r.artworkUrl100,
        previewUrl: r.previewUrl
      })));
    } catch (err) {
      console.error("Music search failed", err);
    }
    setIsSearching(false);
  };

  useEffect(() => {
    fetchConfessions(0);
    
    // Subscribe to new approved confessions and live reaction updates
    const channel = supabase
      .channel("public:confessions")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "confessions", filter: "is_approved=eq.true" }, (payload) => {
         // Add new confession to the top of the list instantly
         setConfessions(prev => {
           // Prevent duplicates
           if (prev.some(c => c.id === payload.new.id)) return prev;
           return [payload.new as Confession, ...prev];
         });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "confessions", filter: "is_approved=eq.true" }, (payload) => {
         // Hot-swap only the updated confession (reactions) seamlessly without reloading everything
         setConfessions(prev => prev.map(c => 
           c.id === payload.new.id ? payload.new as Confession : c
         ));
      })
      .subscribe();
      
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchConfessions = async (pageNumber: number) => {
    if (pageNumber === 0) setLoading(true);
    
    const from = pageNumber * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, error } = await (supabase
      .from("confessions") as any)
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .range(from, to);
      
    if (data && !error) {
      if (pageNumber === 0) {
        setConfessions(data as unknown as Confession[]);
      } else {
        setConfessions(prev => [...prev, ...(data as unknown as Confession[])]);
      }
      setHasMore(data.length === PAGE_SIZE);
      setPage(pageNumber);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanContent = content.trim();
    if (!cleanContent) return;

    if (cleanContent.length > 1500) {
      toast.error("Confessions must be 1,500 characters or fewer.");
      return;
    }

    const COOLDOWN_KEY = "ju52_last_confession_at";
    const lastSent = Number(localStorage.getItem(COOLDOWN_KEY) || "0");
    const elapsedSec = Math.floor((Date.now() - lastSent) / 1000);
    if (lastSent > 0 && elapsedSec < 60) {
      toast.error(`Please try again in ${60 - elapsedSec} seconds.`);
      return;
    }

    setSubmitting(true);
    const { error } = await (supabase.from("confessions") as any).insert({
      content: cleanContent,
      author_nickname: nickname.trim().slice(0, 60) || "Anonymous",
      to_name: toName.trim().slice(0, 60),
      song_info: selectedSong
    });
    
    setSubmitting(false);
    if (error) {
      toast.error(`Failed to send! Error: ${error.message}`);
      console.error(error);
    } else {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      toast.success("Submitted! It will appear here once approved by an admin.");
      setOpen(false);
      setContent("");
      setNickname("");
      setToName("");
      setSelectedSong(null);
      setSongSearch("");
    }
  };

  const handleReaction = async (id: string, type: 'love' | 'haha') => {
    if (reactedConfessions[id]) return; // Prevent multiple reactions
    
    // Save locally
    const params = { ...reactedConfessions, [id]: type };
    setReactedConfessions(params);
    localStorage.setItem('ju52_reactions', JSON.stringify(params));

    // Optimistic UI update
    setConfessions(prev => prev.map(c => {
      if (c.id === id) {
        const reactions = (c as any).reactions || {};
        return { ...c, reactions: { ...reactions, [type]: (reactions[type] || 0) + 1 } };
      }
      return c;
    }));

    // Try RPC first for race-condition safe increment
    const { error } = await supabase.rpc('increment_reaction', { confession_id: id, reaction_type: type });
    
    if (error) {
      // Fallback: Actual update - in a real app, we would use a database function (RPC) to increment safely
      const { data: current } = await (supabase.from("confessions") as any).select("reactions").eq("id", id).single();
      const reactions = current?.reactions || {};
      reactions[type] = (reactions[type] || 0) + 1;
      
      await (supabase.from("confessions") as any).update({ reactions }).eq("id", id);
    }
  };
  
  const togglePlay = (confessionId: string, url: string) => {
    if (playingId === confessionId) {
      audio?.pause();
      setPlayingId(null);
    } else {
      // stop current
      if (audio) {
        audio.pause();
      }
      
      const newAudio = new Audio(url);
      newAudio.play();
      setAudio(newAudio);
      setPlayingId(confessionId);
      
      newAudio.onended = () => {
        setPlayingId(null);
      };
    }
  };
  const filteredConfessions = confessions.filter((c) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return c.to_name?.toLowerCase().includes(query) || c.author_nickname?.toLowerCase().includes(query) || c.content?.toLowerCase().includes(query);
  });

  const playingConfession = playingId ? confessions.find(c => c.id === playingId) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container max-w-6xl py-8 min-h-[90vh] pb-24 px-4">
        <RoyalPageHeader
          badge="JU-52 Anonymous Thoughts"
          title="💌 Confession Wall"
          subtitle="Share unspoken words, funny batch memories, or secrets! (Your identity stays completely anonymous)"
        />
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center mb-8 gap-3">
        
        <div className="flex flex-col sm:flex-row w-full items-stretch sm:items-center justify-center gap-3">
          <div className="relative w-full sm:w-[260px] md:w-[320px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 sm:py-2.5 bg-card border border-border rounded-full text-sm font-medium placeholder:text-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary/35 shadow-sm transition-all"
            />
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center justify-center gap-2 px-6 py-3 sm:py-2.5 rounded-full bg-gradient-to-r from-[#7F1130] to-[#540A20] hover:from-[#96153A] hover:to-[#690D27] text-white font-display font-bold hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all shadow-md shrink-0 cursor-pointer">
                <MessageSquarePlus className="w-5 h-5" />
                Post a Confession
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card rounded-3xl p-6 w-[95vw]">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-bold flex items-center justify-center gap-2 text-rose-600 mb-4">
                <Sparkles className="w-6 h-6" />
                Share What's on Your Mind
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your confession or a funny memory here..."
                  className="w-full h-32 p-4 rounded-xl border border-input bg-background resize-none focus:outline-none focus:ring-2 focus:ring-rose-500/50 text-foreground font-body"
                  required
                />
              </div>
              <div>
                <input
                  type="text"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  placeholder="To whom? (e.g. Mira, Batch 52)"
                  className="w-full p-4 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/50 text-foreground font-body"
                  maxLength={30}
                />
              </div>
              <div className="relative">
                {!selectedSong ? (
                  <>
                    <div className="relative">
                      <Music className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
                      <input
                        type="text"
                        value={songSearch}
                        onChange={(e) => setSongSearch(e.target.value)}
                        placeholder="Search a song for the background..."
                        className="w-full pl-10 p-4 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/50 text-sm font-body"
                      />
                      {isSearching && <Loader2 className="absolute right-3 top-4 h-4 w-4 animate-spin text-muted-foreground" />}
                    </div>
                    {songResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                        {songResults.map((s, i) => (
                          <div 
                            key={i} 
                            onClick={() => setSelectedSong(s)}
                            className="p-3 flex items-center gap-3 hover:bg-muted cursor-pointer transition-colors border-b border-border last:border-0"
                          >
                            <img src={s.artwork} className="w-10 h-10 rounded-md" alt="" />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold truncate">{s.name}</span>
                              <span className="text-[10px] text-muted-foreground truncate">{s.artist}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-3 bg-muted rounded-xl flex items-center justify-between gap-3 border border-border">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={selectedSong.artwork} className="w-12 h-12 rounded-lg shadow-sm" alt="" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold truncate">{selectedSong.name}</span>
                        <span className="text-[11px] text-muted-foreground truncate">{selectedSong.artist}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSelectedSong(null)}
                      className="p-1.5 hover:bg-card rounded-full text-muted-foreground transition-colors"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              <div>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Your name/nickname (leave blank for 'Anonymous')"
                  className="w-full p-4 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/50 text-foreground font-body"
                  maxLength={30}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center font-body">
                *Posts appear on the public wall after admin verification.
              </p>
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-display font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                {submitting ? "Sending..." : "Post Confession"}
              </button>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Sponsors Section below header */}
      <div className="mb-8 -mx-4 sm:-mx-8 md:-mx-0">
        <Sponsors />
      </div>

      {loading ? (
        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6 mt-8 px-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="break-inside-avoid rounded-2xl bg-card border border-border/60 p-6 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-24 rounded-full bg-muted" />
                <div className="h-3 w-14 rounded bg-muted" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-muted" />
                <div className="h-4 w-5/6 rounded bg-muted" />
                {i % 2 === 0 && <div className="h-4 w-2/3 rounded bg-muted" />}
              </div>
              <div className="flex gap-2 pt-2">
                <div className="h-7 w-14 rounded-full bg-muted" />
                <div className="h-7 w-14 rounded-full bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : confessions.length === 0 ? (
        <div className="text-center py-24 bg-card/60 backdrop-blur rounded-[2.5rem] border border-border mt-8 mx-2 shadow-sm">
          <MessageCircleHeart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-display text-2xl font-bold text-foreground mb-2">No confessions yet!</h3>
          <p className="text-muted-foreground text-sm font-body">Be the first to share what's on your mind.</p>
        </div>
      ) : filteredConfessions.length === 0 ? (
        <div className="text-center py-24 bg-white/50 backdrop-blur-sm rounded-[2.5rem] mt-8 mx-2 shadow-sm">
          <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4 -scale-x-100" />
          <h3 className="font-display text-xl font-bold text-foreground mb-2">No results found</h3>
          <p className="text-muted-foreground text-sm font-body">Try searching with a different name or keyword.</p>
        </div>
      ) : (
        <div className="px-2 mt-12 pb-8">
          <div className="columns-1 md:columns-2 lg:columns-3 gap-8 space-y-8">
            <AnimatePresence>
              {filteredConfessions.map((confession) => (
                <motion.div
                  key={confession.id}
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -5, transition: { duration: 0.2 } }}
                  className="break-inside-avoid bg-white/70 backdrop-blur-md rounded-[2.5rem] border border-white/50 shadow-xl overflow-hidden group flex flex-col transition-all duration-300"
                >
                  {/* Card Header - To section */}
                  <div className="p-6 pb-0 flex items-start justify-between">
                    {confession.to_name && (
                      <div className="px-5 py-1.5 bg-blue-100/80 text-blue-600 rounded-full text-[13px] font-bold tracking-tight">
                        To: {confession.to_name}
                      </div>
                    )}
                    <span className="text-[11px] font-mono font-bold text-slate-400 bg-slate-100/50 px-3 py-1 rounded-full uppercase tracking-widest">
                     {new Date(confession.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <div className="p-8 pt-4 flex-1">
                    <p className={`font-handwriting text-xl md:text-2xl text-slate-800 leading-relaxed font-semibold transition-all duration-300 ${expandedCards[confession.id] ? "" : "line-clamp-4"}`}>
                      {confession.content}
                    </p>
                    {confession.content.length > 150 && (
                      <button 
                        onClick={() => toggleExpand(confession.id)}
                        className="text-rose-500 text-sm font-bold mt-2 hover:underline"
                      >
                        {expandedCards[confession.id] ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>

                  {/* Card Footer - Music info & Reactions */}
                  <div className="bg-slate-50/80 border-t border-slate-100 p-6">
                    {confession.song_info && (
                      <div className="mb-4 p-3 bg-white/50 border border-slate-100 rounded-2xl flex items-center gap-3">
                        <div className="relative group/play flex-shrink-0">
                          <img src={confession.song_info.artwork} className="w-12 h-12 rounded-lg object-cover" alt="" />
                          <button 
                            onClick={() => togglePlay(confession.id, confession.song_info!.previewUrl!)}
                            className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover/play:opacity-100 transition-opacity rounded-lg"
                          >
                            {playingId === confession.id ? (
                              <Pause className="w-5 h-5 text-white fill-current" />
                            ) : (
                              <Play className="w-5 h-5 text-white fill-current translate-x-0.5" />
                            )}
                          </button>
                          {playingId === confession.id && (
                            <div className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center animate-bounce">
                               <Volume2 className="w-2.5 h-2.5 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-700 truncate">{confession.song_info.name}</span>
                            {playingId === confession.id && (
                              <div className="flex gap-0.5 items-end h-3">
                                <div className="w-0.5 bg-rose-500 animate-[music-bar_0.8s_ease-in-out_infinite]" />
                                <div className="w-0.5 bg-rose-500 animate-[music-bar_1s_ease-in-out_infinite]" />
                                <div className="w-0.5 bg-rose-500 animate-[music-bar_1.2s_ease-in-out_infinite]" />
                              </div>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-medium truncate">{confession.song_info.artist}</span>
                        </div>
                        <button 
                           onClick={() => togglePlay(confession.id, confession.song_info!.previewUrl!)}
                           className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${playingId === confession.id ? 'bg-rose-500 text-white shadow-lg' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                        >
                           {playingId === confession.id ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
                        </button>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-0.5">FROM</span>
                        <span className="text-sm font-bold text-slate-700 truncate max-w-[120px]">
                          {confession.author_nickname}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button 
                          disabled={!!reactedConfessions[confession.id]}
                          onClick={() => handleReaction(confession.id, 'love')}
                          className={`w-10 h-10 rounded-full shadow-sm flex items-center justify-center text-rose-500 transition-all border border-slate-100 ${reactedConfessions[confession.id] === 'love' ? 'bg-rose-50 border-rose-200' : 'bg-white hover:scale-110 active:scale-90'} ${reactedConfessions[confession.id] && reactedConfessions[confession.id] !== 'love' ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                        >
                          ❤️ <span className="text-[10px] ml-0.5 font-bold">{(confession as any).reactions?.love || 0}</span>
                        </button>
                        <button 
                           disabled={!!reactedConfessions[confession.id]}
                           onClick={() => handleReaction(confession.id, 'haha')}
                           className={`w-10 h-10 rounded-full shadow-sm flex items-center justify-center text-yellow-600 transition-all border border-slate-100 ${reactedConfessions[confession.id] === 'haha' ? 'bg-yellow-50 border-yellow-200' : 'bg-white hover:scale-110 active:scale-90'} ${reactedConfessions[confession.id] && reactedConfessions[confession.id] !== 'haha' ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                        >
                          😂 <span className="text-[10px] ml-0.5 font-bold">{(confession as any).reactions?.haha || 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          
          {hasMore && (
            <div className="flex justify-center mt-12 mb-16">
              <button
                onClick={() => fetchConfessions(page + 1)}
                className="px-8 py-3 bg-white/80 backdrop-blur-md border border-rose-200 text-rose-600 font-display font-bold rounded-full shadow-sm hover:shadow-md hover:bg-white transition-all active:scale-95 flex items-center gap-2"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      )}
      </div>

      {/* Global Mini Player */}
      <AnimatePresence>
        {playingId && playingConfession && playingConfession.song_info && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 bg-white/90 backdrop-blur-md border border-slate-200 shadow-2xl rounded-full p-2 pr-4 flex items-center gap-3 md:gap-4"
          >
            <div className="relative w-12 h-12 rounded-full overflow-hidden animate-spin" style={{ animationDuration: '4s' }}>
              <img src={playingConfession.song_info.artwork} className="w-full h-full object-cover" alt="" />
              <div className="absolute inset-0 border-[4px] border-slate-900/10 rounded-full" />
              <div className="absolute inset-[35%] bg-white rounded-full shadow-sm" />
            </div>
            <div className="flex flex-col min-w-0 max-w-[120px] sm:max-w-[180px]">
              <span className="text-sm font-bold text-slate-800 truncate">{playingConfession.song_info.name}</span>
              <span className="text-[10px] text-slate-500 font-medium truncate">{playingConfession.song_info.artist}</span>
            </div>
            <div className="flex gap-1 items-end h-4 ml-1 md:ml-2">
              <div className="w-1 bg-rose-500 rounded-t animate-[music-bar_0.8s_ease-in-out_infinite]" />
              <div className="w-1 bg-rose-500 rounded-t animate-[music-bar_1s_ease-in-out_infinite]" />
              <div className="w-1 bg-rose-500 rounded-t animate-[music-bar_1.2s_ease-in-out_infinite]" />
            </div>
            <button 
              onClick={() => togglePlay(playingConfession.id, playingConfession.song_info!.previewUrl!)}
              className="w-10 h-10 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100 flex items-center justify-center transition-colors ml-1 md:ml-2"
            >
              <Pause className="w-5 h-5 fill-current" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
