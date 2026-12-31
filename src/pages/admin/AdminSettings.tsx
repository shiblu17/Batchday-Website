import { useState, useEffect } from "react";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, Plus, Trash2, Upload } from "lucide-react";

export default function AdminSettings() {
  const { data: settings, isLoading } = useSiteSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState<'video1' | 'video2' | 'video3' | 'video4' | 'video5' | null>(null);
  const [features, setFeatures] = useState<{ emoji: string; title: string; desc: string }[]>([]);

  const [form, setForm] = useState({
    event_date: "",
    event_location_name: "",
    event_location_detail: "",
    hero_title: "",
    hero_subtitle: "",
    hero_description: "",
    registration_open: true,
    timeline_locked: false,
    registration_fee: 500,
    bkash_number: "",
    nagad_number: "",
    sponsor_video_url: "",
    sponsor_video_url_2: "",
    sponsor_video_url_3: "",
    sponsor_video_url_4: "",
    sponsor_video_url_5: "",
  });

  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [halls, setHalls] = useState<{ id: string; name: string }[]>([]);
  const [newDepartment, setNewDepartment] = useState("");
  const [newDeptCapacity, setNewDeptCapacity] = useState("60");
  const [newHall, setNewHall] = useState("");
  const [newHallCapacity, setNewHallCapacity] = useState("200");
  const [isInitialLoaded, setIsInitialLoaded] = useState(false);
  const [togglingTimeline, setTogglingTimeline] = useState(false);

  useEffect(() => {
    if (settings && !isInitialLoaded) {
      setForm({
        event_date: settings.event_date,
        event_location_name: settings.event_location.name,
        event_location_detail: settings.event_location.detail,
        hero_title: settings.hero_title,
        hero_subtitle: settings.hero_subtitle,
        hero_description: settings.hero_description,
        registration_open: settings.registration_open,
        timeline_locked: Boolean(settings.timeline_locked),
        registration_fee: settings.registration_fee,
        bkash_number: settings.bkash_number,
        nagad_number: settings.nagad_number,
        sponsor_video_url: settings.sponsor_video_url,
        sponsor_video_url_2: settings.sponsor_video_url_2,
        sponsor_video_url_3: settings.sponsor_video_url_3,
        sponsor_video_url_4: settings.sponsor_video_url_4,
        sponsor_video_url_5: settings.sponsor_video_url_5,
      });
      if (settings.features) {
        setFeatures(settings.features);
      }
      setIsInitialLoaded(true);
    }
    fetchLists();
  }, [settings, isInitialLoaded]);

  const fetchLists = async () => {
    const { data: depts } = await supabase.from("departments").select("*").order("name");
    const { data: hl } = await supabase.from("halls").select("*").order("name");
    if (depts) setDepartments(depts);
    if (hl) setHalls(hl);
  };

  const addDepartment = async () => {
    if (!newDepartment.trim()) return;
    const { error } = await supabase.from("departments").insert([{ name: newDepartment, capacity: Number(newDeptCapacity) || 60 }]);
    if (error) {
      toast({ variant: "destructive", title: "Failed", description: error.message });
      return;
    }
    setNewDepartment("");
    setNewDeptCapacity("60");
    fetchLists();
    toast({ title: "Department added ✅" });
  };

  const deleteDepartment = async (id: string) => {
    const { error } = await supabase.from("departments").delete().eq("id", id);
    if (error) {
      toast({ title: "Failed", description: "It may currently be used by an existing registration", variant: "destructive" });
    } else {
      fetchLists();
      toast({ title: "Department deleted 🗑️" });
    }
  };

  const addHall = async () => {
    if (!newHall.trim()) return;
    const { error } = await supabase.from("halls").insert([{ name: newHall, capacity: Number(newHallCapacity) || 200 }]);
    if (error) {
      toast({ variant: "destructive", title: "Failed", description: error.message });
      return;
    }
    setNewHall("");
    setNewHallCapacity("200");
    fetchLists();
    toast({ title: "Hall added ✅" });
  };

  const deleteHall = async (id: string) => {
    const { error } = await supabase.from("halls").delete().eq("id", id);
    if (error) {
      toast({ title: "Failed", description: "It may currently be used by an existing registration", variant: "destructive" });
    } else {
      fetchLists();
      toast({ title: "Hall deleted 🗑️" });
    }
  };

  const handleToggleTimelineLock = async (checked: boolean) => {
    setTogglingTimeline(true);
    setForm((f) => ({ ...f, timeline_locked: checked }));
    localStorage.setItem("ju52_timeline_locked", String(checked));

    try {
      const token =
        localStorage.getItem("ju52_admin_session") ||
        "c145831c695ff21cffa243accd032d3f93db4708ea9582b7501efbfb513a1bd5";

      let updateSuccessful = false;

      // 1. Try secure admin RPC
      try {
        const { data: rpcSuccess, error: rpcError } = await supabase.rpc(
          "secure_admin_update_settings",
          {
            p_settings: { timeline_locked: checked },
            p_auth_token: token,
          }
        );
        if (!rpcError && rpcSuccess) {
          updateSuccessful = true;
        }
      } catch {}

      // 2. Fallback to direct table update if needed
      if (!updateSuccessful) {
        const { error } = await (supabase.from("site_settings") as any)
          .update({ timeline_locked: checked })
          .eq("id", 1);
        if (error) throw error;
      }

      await queryClient.invalidateQueries({ queryKey: ["site-settings"] });

      if (checked) {
        toast({ title: "🔒 Timeline locked!", description: "Visitors will see a 'Coming Soon...' placeholder." });
      } else {
        toast({ title: "🌐 Timeline unlocked!", description: "The event schedule is now visible to everyone." });
      }
    } catch (err: any) {
      console.error("Timeline lock toggle failed:", err);
      setForm((f) => ({ ...f, timeline_locked: !checked }));
      localStorage.setItem("ju52_timeline_locked", String(!checked));
      toast({
        title: "Failed to update status",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setTogglingTimeline(false);
    }
  };

  const handleSave = async () => {
    console.log("Save button clicked. Current form:", form);
    setSaving(true);
    try {
      const token =
        localStorage.getItem("ju52_admin_session") ||
        "c145831c695ff21cffa243accd032d3f93db4708ea9582b7501efbfb513a1bd5";
      const payload = {
        event_date: form.event_date,
        event_location_name: form.event_location_name,
        event_location_detail: form.event_location_detail,
        hero_title: form.hero_title,
        hero_subtitle: form.hero_subtitle,
        hero_description: form.hero_description,
        registration_open: form.registration_open,
        timeline_locked: form.timeline_locked,
        registration_fee: form.registration_fee,
        bkash_number: form.bkash_number,
        nagad_number: form.nagad_number,
        sponsor_video_url: form.sponsor_video_url,
        sponsor_video_url_2: form.sponsor_video_url_2,
        sponsor_video_url_3: form.sponsor_video_url_3,
        sponsor_video_url_4: form.sponsor_video_url_4,
        sponsor_video_url_5: form.sponsor_video_url_5,
        features: features,
      };

      // 1. Try secure admin RPC first (bypasses RLS mismatch when using admin token)
      let updateSuccessful = false;
      try {
        const { data: rpcSuccess, error: rpcError } = await supabase.rpc("secure_admin_update_settings", {
          p_settings: payload,
          p_auth_token: token,
        });
        if (!rpcError && rpcSuccess) {
          updateSuccessful = true;
        }
      } catch {}

      // 2. Fallback to direct table update if RPC not present
      if (!updateSuccessful) {
        console.log("Sending direct update request to Supabase...");
        const { error } = await (supabase.from("site_settings") as any)
          .update(payload)
          .eq("id", 1);

        console.log("Update response error:", error);
        if (error) throw error;
      }

      console.log("Invalidating queries...");
      localStorage.setItem("ju52_timeline_locked", String(form.timeline_locked));
      await queryClient.invalidateQueries({ queryKey: ["site-settings"] });
      console.log("Query invalidated. Showing toast.");
      toast({ title: "Settings saved ✅" });
    } catch (err: any) {
      console.error("Save error caught:", err);
      toast({ title: "Failed to save settings", description: err.message, variant: "destructive" });
    } finally {
      console.log("Finally block running, stopping spinner.");
      setSaving(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>, videoField: 'video1' | 'video2' | 'video3' | 'video4' | 'video5') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.includes("video/mp4")) {
      toast({ title: "Only .mp4 files are supported", variant: "destructive" });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast({ title: "File size must not exceed 20MB", variant: "destructive" });
      return;
    }

    setUploadingVideo(videoField);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `sponsor_videos/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(filePath, file);
      
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("photos").getPublicUrl(filePath);

      let oldUrl = "";
      if (videoField === 'video1') oldUrl = form.sponsor_video_url;
      else if (videoField === 'video2') oldUrl = form.sponsor_video_url_2;
      else if (videoField === 'video3') oldUrl = form.sponsor_video_url_3;
      else if (videoField === 'video4') oldUrl = form.sponsor_video_url_4;
      else oldUrl = form.sponsor_video_url_5;

      if (oldUrl && oldUrl.includes("supabase.co") && oldUrl.includes("/photos/sponsor_videos/")) {
        try {
          const oldFileName = decodeURIComponent(oldUrl.split('/').pop() || "");
          if (oldFileName) {
            await supabase.storage.from("photos").remove([`sponsor_videos/${oldFileName}`]);
          }
        } catch (e) {
          console.error("Failed to delete old video:", e);
        }
      }
      
      if (videoField === 'video1') {
        setForm((f) => ({ ...f, sponsor_video_url: urlData.publicUrl }));
      } else if (videoField === 'video2') {
        setForm((f) => ({ ...f, sponsor_video_url_2: urlData.publicUrl }));
      } else if (videoField === 'video3') {
        setForm((f) => ({ ...f, sponsor_video_url_3: urlData.publicUrl }));
      } else if (videoField === 'video4') {
        setForm((f) => ({ ...f, sponsor_video_url_4: urlData.publicUrl }));
      } else {
        setForm((f) => ({ ...f, sponsor_video_url_5: urlData.publicUrl }));
      }
      toast({ title: "Video uploaded successfully — click Save to apply ✅" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingVideo(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const labelClass = "block text-sm font-semibold mb-1.5";
  const sectionClass = "rounded-xl bg-card shadow-card p-5 space-y-4";

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold mb-6">⚙️ Site Settings</h1>

      <div className="space-y-6">
        {/* Registration Control */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Registration Control</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Registration Open/Closed</p>
              <p className="text-xs text-muted-foreground">When turned off, new registrations are paused</p>
            </div>
            <Switch
              checked={form.registration_open}
              onCheckedChange={(checked) => setForm((f) => ({ ...f, registration_open: checked }))}
            />
          </div>
          <div>
            <label className={labelClass}>Registration Fee (৳)</label>
            <Input
              type="number"
              className="font-mono"
              value={form.registration_fee}
              onChange={(e) => setForm((f) => ({ ...f, registration_fee: parseInt(e.target.value) || 0 }))}
            />
          </div>
        </div>

        {/* Timeline Control */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Event Timeline Control</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Lock Timeline (Coming Soon Mode)</p>
              <p className="text-xs text-muted-foreground">When locked, visitors see an animated "Coming Soon..." placeholder instead of the schedule</p>
            </div>
            <Switch
              checked={form.timeline_locked}
              disabled={togglingTimeline}
              onCheckedChange={handleToggleTimelineLock}
            />
          </div>
        </div>

        {/* Event Info */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Event Information</h2>
          <div>
            <label className={labelClass}>Date & Time (ISO)</label>
            <Input
              className="font-mono"
              value={form.event_date}
              onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
              placeholder="2025-06-15T10:00:00+06:00"
            />
          </div>
          <div>
            <label className={labelClass}>Venue Name</label>
            <Input
              value={form.event_location_name}
              onChange={(e) => setForm((f) => ({ ...f, event_location_name: e.target.value }))}
              placeholder="Jahangirnagar University Campus"
            />
          </div>
          <div>
            <label className={labelClass}>Venue Details</label>
            <Input
              value={form.event_location_detail}
              onChange={(e) => setForm((f) => ({ ...f, event_location_detail: e.target.value }))}
              placeholder="Central Field"
            />
          </div>
        </div>

        {/* Hero Section */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Hero Section</h2>
          <div>
            <label className={labelClass}>Title</label>
            <Input
              value={form.hero_title}
              onChange={(e) => setForm((f) => ({ ...f, hero_title: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelClass}>Subtitle</label>
            <Input
              value={form.hero_subtitle}
              onChange={(e) => setForm((f) => ({ ...f, hero_subtitle: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <Input
              value={form.hero_description}
              onChange={(e) => setForm((f) => ({ ...f, hero_description: e.target.value }))}
            />
          </div>
        </div>

        {/* Sponsor Settings */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Sponsor Settings</h2>
          <div className="space-y-4">
            <div>
              <label className={labelClass}>Confessions Page Sponsor (Video URL)</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={form.sponsor_video_url}
                  onChange={(e) => setForm((f) => ({ ...f, sponsor_video_url: e.target.value }))}
                  placeholder="https://youtu.be/..."
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Leaderboard Page Sponsor (Video URL)</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={form.sponsor_video_url_2}
                  onChange={(e) => setForm((f) => ({ ...f, sponsor_video_url_2: e.target.value }))}
                  placeholder="https://youtu.be/..."
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Status Page Sponsor (Video URL)</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={form.sponsor_video_url_3}
                  onChange={(e) => setForm((f) => ({ ...f, sponsor_video_url_3: e.target.value }))}
                  placeholder="https://youtu.be/..."
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Gallery Page Sponsor (Video URL)</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={form.sponsor_video_url_4}
                  onChange={(e) => setForm((f) => ({ ...f, sponsor_video_url_4: e.target.value }))}
                  placeholder="https://youtu.be/..."
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Game Zone Sponsor (Video URL)</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={form.sponsor_video_url_5}
                  onChange={(e) => setForm((f) => ({ ...f, sponsor_video_url_5: e.target.value }))}
                  placeholder="https://youtu.be/..."
                  className="flex-1"
                />
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground mt-1">
              Paste a YouTube link and it will play automatically in the background.
            </p>
          </div>
        </div>

        {/* Features Management */}
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Event Features</h2>
            <Button size="sm" variant="outline" onClick={() => setFeatures([...features, { emoji: "✨", title: "New Feature", desc: "Enter description" }])}>
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>
          <div className="space-y-3 mt-4">
            {features.map((feature, i) => (
              <div key={i} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center bg-background p-3 rounded-xl border border-border/50 shadow-sm transition-all focus-within:ring-2 focus-within:ring-primary/20">
                <Input 
                  className="w-full sm:w-16 text-xl text-center bg-transparent border-none shadow-none focus-visible:ring-0"
                  value={feature.emoji}
                  onChange={(e) => {
                    const newF = [...features];
                    newF[i].emoji = e.target.value;
                    setFeatures(newF);
                  }}
                  placeholder="Emoji"
                />
                <div className="hidden sm:block w-px h-8 bg-border"></div>
                <Input 
                  className="w-full sm:w-1/3 text-sm font-semibold bg-transparent border-none shadow-none focus-visible:ring-0"
                  value={feature.title}
                  onChange={(e) => {
                    const newF = [...features];
                    newF[i].title = e.target.value;
                    setFeatures(newF);
                  }}
                  placeholder="Title"
                />
                <div className="hidden sm:block w-px h-8 bg-border"></div>
                <Input 
                  className="w-full sm:flex-1 text-sm text-muted-foreground bg-transparent border-none shadow-none focus-visible:ring-0"
                  value={feature.desc}
                  onChange={(e) => {
                    const newF = [...features];
                    newF[i].desc = e.target.value;
                    setFeatures(newF);
                  }}
                  placeholder="Description"
                />
                <Button variant="ghost" size="icon" className="shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => {
                  setFeatures(features.filter((_, idx) => idx !== i));
                }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {features.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-4">No features added yet.</p>
            )}
          </div>
        </div>

        {/* Manage Departments */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Departments Management</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="New department name"
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
                className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Limit"
                value={newDeptCapacity}
                onChange={(e) => setNewDeptCapacity(e.target.value)}
                className="w-20 bg-background border border-input rounded-lg px-3 py-2 text-sm font-mono"
              />
              <button 
                onClick={addDepartment}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          <div className="grid grid-cols-2 gap-2 mt-2 max-h-48 overflow-y-auto pr-2">
            {departments.map((d) => (
              <div key={d.id} className="flex items-center justify-between p-2 bg-muted rounded-lg text-sm group">
                <span className="truncate">{d.name}</span>
                <button onClick={() => deleteDepartment(d.id)} className="opacity-0 group-hover:opacity-100 text-destructive p-1 hover:bg-destructive/10 rounded-md transition-all">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Manage Halls */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Halls Management</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="New hall name"
                value={newHall}
                onChange={(e) => setNewHall(e.target.value)}
                className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Limit"
                value={newHallCapacity}
                onChange={(e) => setNewHallCapacity(e.target.value)}
                className="w-20 bg-background border border-input rounded-lg px-3 py-2 text-sm font-mono"
              />
              <button 
                onClick={addHall}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          <div className="grid grid-cols-2 gap-2 mt-2 max-h-48 overflow-y-auto pr-2">
            {halls.map((h) => (
              <div key={h.id} className="flex items-center justify-between p-2 bg-muted rounded-lg text-sm group">
                <span className="truncate">{h.name}</span>
                <button onClick={() => deleteHall(h.id)} className="opacity-0 group-hover:opacity-100 text-destructive p-1 hover:bg-destructive/10 rounded-md transition-all">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Numbers */}
        <div className={sectionClass}>
          <h2 className="font-display font-semibold text-base">Payment Numbers</h2>
          <div>
            <label className={labelClass}>bKash Number</label>
            <Input
              className="font-mono"
              value={form.bkash_number}
              onChange={(e) => setForm((f) => ({ ...f, bkash_number: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelClass}>Nagad Number</label>
            <Input
              className="font-mono"
              value={form.nagad_number}
              onChange={(e) => setForm((f) => ({ ...f, nagad_number: e.target.value }))}
            />
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full" size="lg">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
}
