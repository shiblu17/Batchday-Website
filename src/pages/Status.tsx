import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Clock, CheckCircle, XCircle, Download, Loader2, CreditCard, ShieldCheck, WifiOff, Trash2, Share2 } from "lucide-react";
import { generateStoryShareCardBlob } from "@/utils/storyShareCard";
import QRCode from "qrcode";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { RoyalPageHeader } from "@/components/AlponaBackdrop";
import Sponsors from "@/components/Sponsors";
import {
  saveOfflinePass,
  loadOfflinePass,
  clearOfflinePass,
  type PassUserData,
  type SavedDigitalPass,
} from "@/utils/offlinePass";

type Status = "idle" | "pending" | "verified" | "rejected" | "not_found" | "loading";

const statusConfig: Record<string, { icon: React.ElementType; label: string; color: string; bg: string }> = {
  pending: { icon: Clock, label: "Payment Pending", color: "text-amber-500", bg: "bg-amber-50" },
  verified: { icon: CheckCircle, label: "Payment Verified ✅", color: "text-emerald-500", bg: "bg-emerald-50" },
  rejected: { icon: XCircle, label: "Payment Rejected", color: "text-red-500", bg: "bg-red-50" },
  not_found: { icon: Search, label: "No Record Found", color: "text-slate-400", bg: "bg-slate-50" },
};

export default function StatusPage() {
  const { toast } = useToast();
  const [roll, setRoll] = useState("");
  const [activeRoll, setActiveRoll] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [userData, setUserData] = useState<PassUserData | null>(null);
  const [savedPass, setSavedPass] = useState<SavedDigitalPass | null>(() => loadOfflinePass());
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Auto-display cached pass when opening Status page without internet
  useEffect(() => {
    if (savedPass && typeof navigator !== "undefined" && !navigator.onLine) {
      setActiveRoll(savedPass.roll);
      setRoll(savedPass.roll);
      setUserData(savedPass.userData);
      setStatus("verified");
      setIsOfflinePreview(true);
    }
  }, [savedPass]);

  const handleOpenSavedPass = () => {
    if (!savedPass) return;
    setActiveRoll(savedPass.roll);
    setRoll(savedPass.roll);
    setUserData(savedPass.userData);
    setStatus("verified");
    setIsOfflinePreview(true);
  };

  const handleClearSavedPass = () => {
    clearOfflinePass();
    setSavedPass(null);
    if (isOfflinePreview) {
      setUserData(null);
      setStatus("idle");
      setPreviewUrl("");
      setIsOfflinePreview(false);
    }
    toast({ title: "Saved pass removed" });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoll = roll.trim();
    const cleanPhone = phone.trim();

    if (!cleanRoll) {
      toast({ title: "Please enter your roll number", variant: "destructive" });
      return;
    }
    if (!cleanPhone) {
      toast({ title: "Please enter your phone number for verification", variant: "destructive" });
      return;
    }

    setStatus("loading");

    try {
      if (cleanPhone.replace(/\D/g, "").length < 4) {
        toast({
          title: "Invalid Phone Number",
          description: "For security, enter the registered phone number (at least the last 4 digits).",
          variant: "destructive",
        });
        setStatus("idle");
        return;
      }

      const { data: rpcData, error } = await supabase.rpc("lookup_registration_status", {
        p_roll: cleanRoll,
        p_phone_last4: cleanPhone,
      });

      const data = Array.isArray(rpcData) ? rpcData[0] ?? null : rpcData;

      if (error) {
        // Offline fallback if network query fails and matches saved pass
        if (savedPass && savedPass.roll === cleanRoll) {
          handleOpenSavedPass();
          toast({ title: "Showing Offline Pass", description: "No internet connection detected. Opened your saved pass." });
          return;
        }
        throw error;
      }

      if (!data) {
        setUserData(null);
        setStatus("not_found");
        setPreviewUrl('');
        setIsOfflinePreview(false);
        toast({
          title: "Record Not Found",
          description: "No registration matched this roll and phone number. Please double-check your details.",
          variant: "destructive",
        });
        return;
      }

      setActiveRoll(cleanRoll);
      setUserData(data);
      setStatus(data.status as Status);
      setIsOfflinePreview(false);

      if (data.status === "verified") {
        saveOfflinePass(cleanRoll, data);
        setSavedPass(loadOfflinePass());
      }
    } catch (err: unknown) {
      console.error("Status search error:", err);
      if (savedPass && savedPass.roll === cleanRoll) {
        handleOpenSavedPass();
        return;
      }
      setStatus("not_found");
    }
  };

  // Live Realtime sync if Admin updates student's name, hall, or status
  useEffect(() => {
    if (!userData?.id) return;

    const channel = supabase
      .channel(`status_realtime_${userData.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "registrations",
          filter: `id=eq.${userData.id}`,
        },
        (payload) => {
          if (payload.new) {
            const updated = payload.new as PassUserData;
            setUserData(updated);
            setStatus(updated.status as Status);
            if (updated.status === "verified" && activeRoll) {
              saveOfflinePass(activeRoll, updated);
              setSavedPass(loadOfflinePass());
            }
            toast({
              title: "Details Updated! ✨",
              description: "Your information was updated in real time by the admin.",
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userData?.id, activeRoll, toast]);

  useEffect(() => {
    let cancelled = false;
    const targetRoll = activeRoll || roll.trim();
    if (status !== "verified" || !userData || !targetRoll || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Card Dimensions (Ratio 2:3)
    canvas.width = 600;
    canvas.height = 900;

    // 1. Premium Maroon Background with Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 900);
    gradient.addColorStop(0, '#800000');
    gradient.addColorStop(0.5, '#600000');
    gradient.addColorStop(1, '#400000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 900);

    // 2. Complex Premium Background elements
    ctx.fillStyle = 'rgba(255, 215, 0, 0.03)';

    // Top Right Circle
    ctx.beginPath();
    ctx.arc(600, 0, 350, 0, Math.PI * 2);
    ctx.fill();

    // Bottom Left Circle
    ctx.beginPath();
    ctx.arc(0, 900, 250, 0, Math.PI * 2);
    ctx.fill();

    // Decorative center band
    const bgGradient = ctx.createLinearGradient(0, 400, 600, 400);
    bgGradient.addColorStop(0, 'rgba(255, 215, 0, 0)');
    bgGradient.addColorStop(0.5, 'rgba(255, 215, 0, 0.05)');
    bgGradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 400, 600, 100);

    // 3. Luxurious Gold Borders
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 540, 840);
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, 520, 820);

    // Corner accents
    ctx.fillStyle = '#FFD700';
    const corners = [[30, 30], [570, 30], [30, 870], [570, 870]];
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Header Section
    ctx.fillStyle = '#FFD700';
    ctx.font = '900 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JU 52nd BATCH', 300, 110);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 20px sans-serif';
    ctx.letterSpacing = "2px";
    ctx.fillText('BATCH DAY 2027 • OFFICIAL ID', 300, 150);
    ctx.letterSpacing = "0px";

    // 5. User Details (Premium Typography)
    ctx.fillStyle = '#ffffff';

    // Auto-shrink name to prevent border overflow
    let fontSize = 56;
    ctx.font = `900 ${fontSize}px sans-serif`;
    const nameText = userData.name.toUpperCase();
    while (ctx.measureText(nameText).width > 480 && fontSize > 24) {
      fontSize -= 2;
      ctx.font = `900 ${fontSize}px sans-serif`;
    }
    ctx.fillText(nameText, 300, 600);

    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(`ID: JU52-${targetRoll}`, 300, 660);

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(userData.department, 300, 720);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Hall: ${userData.hall}`, 300, 765);

    // T-Shirt Size Badge
    ctx.fillStyle = '#FFAE00';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`T-SHIRT: ${userData.tshirt_size}`, 300, 820);

    // 6. Offline-capable local QR Code generation
    QRCode.toDataURL(`JU52-${targetRoll}`, { width: 200, margin: 1, errorCorrectionLevel: "M" })
      .then((qrDataUrl) => {
        if (cancelled) return;
        const qrImage = new Image();
        qrImage.onload = () => {
          if (cancelled) return;
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 20;
          ctx.fillRect(200, 260, 200, 200);
          ctx.shadowBlur = 0;
          ctx.drawImage(qrImage, 210, 270, 180, 180);
          setPreviewUrl(canvas.toDataURL('image/png', 0.85));
        };
        qrImage.src = qrDataUrl;
      })
      .catch(() => {
        if (cancelled) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(200, 260, 200, 200);
        ctx.fillStyle = '#600000';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('JU 52ND BATCH', 300, 350);
        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = '#111827';
        ctx.fillText(`JU52-${targetRoll}`, 300, 380);
        setPreviewUrl(canvas.toDataURL('image/png', 0.85));
      });

    return () => {
      cancelled = true;
    };
  }, [status, userData, activeRoll, roll]);

  const downloadPDF = async () => {
    if (!canvasRef.current || !userData) return;
    const targetRoll = activeRoll || roll.trim();

    try {
      setDownloadLoading(true);
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvasRef.current.toDataURL('image/jpeg', 0.85);

      // A4 is 210 x 297 mm, we want to center 100x150mm ID card
      const imgW = 100;
      const imgH = 150;
      const x = (210 - imgW) / 2;
      const y = (297 - imgH) / 2;

      pdf.addImage(imgData, 'JPEG', x, y, imgW, imgH);
      pdf.save(`JU52_ID_${targetRoll}.pdf`);

      toast({ title: "PDF download started ✅" });
    } catch (err: unknown) {
      console.error("PDF error:", err);
      toast({ title: "Download failed", variant: "destructive" });
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleShareStoryCard = async () => {
    if (!userData) return;
    const targetRoll = activeRoll || roll.trim();
    try {
      setStoryLoading(true);
      const blob = await generateStoryShareCardBlob(userData, targetRoll, "2027");
      const filename = `JU52_Story_${targetRoll}.png`;
      const file = new File([blob], filename, { type: "image/png" });

      if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "I'm Going to JU-52 Batch Day!",
          text: "Join me at Jahangirnagar University 52nd Batch Day!",
        });
        toast({ title: "Story card ready to share! 🎉" });
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Story card downloaded! Post it to your story 🎉" });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      console.error("Story card error:", err);
      toast({ title: "Could not create story card", variant: "destructive" });
    } finally {
      setStoryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground py-8 px-4 pb-32 md:pb-12 flex flex-col">
      <div className="max-w-xl mx-auto space-y-6 w-full flex-grow">
        
        {/* Unified Royal Maroon + Alpona Header */}
        <RoyalPageHeader
          badge="JU-52 Digital Pass"
          title="Status & Entry Pass"
          subtitle="Verify using your roll number and registered phone number"
        />

        {/* Secure Search Bar */}
        <form onSubmit={handleSearch} className="bg-card p-4 sm:p-5 rounded-3xl border border-border shadow-xl shadow-black/5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block px-1">Roll Number *</label>
              <input
                className="w-full bg-muted/50 focus:bg-background border border-border focus:border-primary/60 focus:ring-4 focus:ring-primary/10 rounded-2xl outline-none px-4 py-2.5 sm:py-3 font-mono font-bold text-foreground placeholder:text-muted-foreground/70 placeholder:font-body text-sm transition-all"
                placeholder="e.g., 89"
                value={roll}
                onChange={(e) => setRoll(e.target.value)}
                required
              />
            </div>
            <div className="relative">
              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block px-1">Registered Phone *</label>
              <input
                type="tel"
                className="w-full bg-muted/50 focus:bg-background border border-border focus:border-primary/60 focus:ring-4 focus:ring-primary/10 rounded-2xl outline-none px-4 py-2.5 sm:py-3 font-mono font-bold text-foreground placeholder:text-muted-foreground/70 placeholder:font-body text-sm transition-all"
                placeholder="e.g., 017XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full bg-gradient-to-r from-[#7F1130] to-[#540A20] hover:from-[#96153A] hover:to-[#690D27] text-white py-3.5 rounded-2xl font-display font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 text-sm sm:text-base shadow-lg shadow-primary/25 cursor-pointer"
          >
            {status === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
            Verify Ticket & Status
          </button>
        </form>

        {/* Saved Offline Pass Quick Card */}
        {savedPass && status !== "verified" && (
          <div className="flex items-center justify-between gap-3 bg-emerald-50/90 border border-emerald-200 rounded-2xl px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <WifiOff className="h-4 w-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-900 truncate">
                  Offline pass saved (<span className="font-mono">Roll: {savedPass.roll}</span>)
                </p>
                <p className="text-[11px] text-emerald-700 truncate">{savedPass.userData.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenSavedPass}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                View Pass
              </button>
              <button
                type="button"
                onClick={handleClearSavedPass}
                title="Remove saved pass"
                aria-label="Remove saved pass"
                className="p-1.5 rounded-xl text-emerald-700 hover:bg-emerald-100 cursor-pointer transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {status !== "idle" && status !== "loading" && (
            <motion.div
              key={status + (activeRoll || roll)}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              {status !== "not_found" && userData ? (
                <div className="space-y-6">
                  
                  {/* Status Badge */}
                  <div className={`flex flex-wrap items-center justify-center gap-3 p-4 rounded-2xl border ${statusConfig[status]?.bg} ${statusConfig[status]?.color} border-current/20 shadow-sm`}>
                    {(() => {
                      const Icon = statusConfig[status]?.icon;
                      return Icon ? <Icon className="h-6 w-6 stroke-[3px]" /> : null;
                    })()}
                    <span className="font-black text-lg tracking-wide">
                      {statusConfig[status]?.label}
                    </span>
                    {isOfflinePreview && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/80 text-emerald-800 border border-emerald-200">
                        <WifiOff className="h-3 w-3" /> Offline Pass
                      </span>
                    )}
                    {userData.attended && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                        Checked In ✓
                      </span>
                    )}
                  </div>

                  {/* ID Card Result (Verified Only) */}
                  {status === "verified" ? (
                    <motion.div 
                      layoutId="id-card"
                      className="relative flex flex-col items-center bg-card p-6 rounded-[2.5rem] shadow-2xl border border-border"
                    >
                      <canvas ref={canvasRef} className="hidden" />
                      
                      {/* Premium Card Image Preview */}
                      <div className="relative group w-full max-w-[320px] aspect-[2/3] rounded-[1.5rem] overflow-hidden shadow-[0_20px_50px_-10px_rgba(128,0,0,0.45)] border-4 border-white/90 dark:border-white/20 mb-8">
                        {previewUrl ? (
                          <img src={previewUrl} alt="ID card preview" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-muted animate-pulse flex items-center justify-center">
                            <CreditCard className="w-12 h-12 text-muted-foreground/50" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                      </div>

                      <div className="w-full space-y-3">
                        <button 
                          onClick={downloadPDF}
                          disabled={downloadLoading}
                          className="w-full bg-gradient-to-r from-[#7F1130] to-[#540A20] hover:from-[#96153A] hover:to-[#690D27] text-white py-4 rounded-2xl font-display font-bold flex items-center justify-center gap-3 shadow-lg transition-all active:scale-95 disabled:opacity-75 cursor-pointer"
                        >
                          {downloadLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
                          Download Official PDF
                        </button>
                        
                        <a 
                          href={previewUrl}
                          download={`JU52_ID_${activeRoll || roll}.png`}
                          className="w-full bg-primary/10 hover:bg-primary/15 text-primary py-4 rounded-2xl font-display font-bold flex items-center justify-center gap-3 transition-all active:scale-95 border border-primary/20"
                        >
                          <CreditCard className="h-5 w-5" />
                          Download as Image
                        </a>

                        <button
                          type="button"
                          onClick={() => void handleShareStoryCard()}
                          disabled={storyLoading}
                          className="w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-stone-950 py-4 rounded-2xl font-display font-bold flex items-center justify-center gap-3 transition-all active:scale-95 shadow-md shadow-amber-400/20 disabled:opacity-70 cursor-pointer"
                        >
                          {storyLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />}
                          Share “I’m Going” Story Card
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    /* Non-verified Info */
                    <div className="bg-card p-8 rounded-[2rem] shadow-xl border border-border text-center space-y-2">
                      <p className="text-muted-foreground font-medium">Your registration was found, but your payment has not been verified yet.</p>
                      <p className="font-bold text-foreground">Name: {userData.name}</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Not Found Box */
                <div className="bg-destructive/10 p-10 rounded-[2rem] border border-destructive/25 text-center space-y-4">
                  <XCircle className="w-16 h-16 text-destructive mx-auto" />
                  <div>
                    <h3 className="text-xl font-bold text-foreground font-display">Registration Not Found</h3>
                    <p className="text-muted-foreground font-medium">Please double-check your roll and phone number</p>
                  </div>
                  <button onClick={() => setStatus("idle")} className="text-primary font-bold underline underline-offset-4 cursor-pointer">Try Again</button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Sponsor Banner */}
      <div className="max-w-xl mx-auto w-full mt-12 pt-8">
        <div className="-mx-4 sm:mx-0">
          <Sponsors type="status" mobileAspect="aspect-[16/9]" />
        </div>
      </div>
    </div>
  );
}
