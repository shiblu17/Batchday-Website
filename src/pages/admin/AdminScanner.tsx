import { useState, useCallback, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, CheckCircle, XCircle, ScanLine, Loader2, RefreshCw, X, Shirt, Utensils, Users, Volume2, VolumeX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

function playScannerTone(type: "success" | "warn" | "error") {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === "warn") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(160, now + 0.2);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

interface ScanResult {
  found: boolean;
  name?: string;
  roll?: string;
  dept?: string;
  hall?: string;
  tshirtSize?: string;
  tshirtClaimed?: boolean;
  foodClaimed?: boolean;
  status?: string;
}

export default function AdminScanner() {
  const { toast } = useToast();
  const [manualInput, setManualInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingToken, setUpdatingToken] = useState<"tshirt" | "food" | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveStats, setLiveStats] = useState({ attended: 0, tshirt: 0, food: 0, total: 0 });
  const [result, setResult] = useState<ScanResult | null>(null);

  const fetchLiveStats = useCallback(async () => {
    const { data, error } = await supabase
      .from("registrations")
      .select("attended, tshirt_claimed, food_claimed, status")
      .in("status", ["verified", "approved"]);
    if (!error && data) {
      setLiveStats({
        total: data.length,
        attended: data.filter((r) => Boolean(r.attended)).length,
        tshirt: data.filter((r) => Boolean(r.tshirt_claimed)).length,
        food: data.filter((r) => Boolean(r.food_claimed)).length,
      });
    }
  }, []);

  useEffect(() => {
    void fetchLiveStats();
  }, [fetchLiveStats]);

  const lookupQR = useCallback(async (code: string) => {
    const roll = code.replace("JU52-", "").trim();
    setLoading(true);

    const { data: reg, error } = await supabase
      .from("registrations")
      .select("name, roll, department, hall, tshirt_size, tshirt_claimed, food_claimed, status, attended")
      .eq("roll", roll)
      .maybeSingle();

    if (error) {
      toast({ title: "Database error", variant: "destructive" });
      setLoading(false);
      return;
    }

    setLoading(false);

    if (reg && (reg.status === "verified" || reg.status === "approved")) {
      const scanStatus = reg.attended ? "already" : "success";
      setResult({
        found: true,
        name: reg.name,
        roll: reg.roll,
        dept: reg.department,
        hall: reg.hall,
        tshirtSize: reg.tshirt_size,
        tshirtClaimed: Boolean(reg.tshirt_claimed),
        foodClaimed: Boolean(reg.food_claimed),
        status: scanStatus,
      });
      if (!reg.attended) {
        await supabase.from("registrations").update({ attended: true }).eq("roll", roll);
        setScanCount((c) => c + 1);
        setLiveStats((prev) => ({ ...prev, attended: prev.attended + 1 }));
      }
      if (soundEnabled) playScannerTone(reg.attended ? "warn" : "success");
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(reg.attended ? [60, 40, 60] : 120);
      }
      toast({ title: `✅ ${reg.name} — Entry confirmed!` });
    } else if (reg) {
      setResult({
        found: true,
        name: reg.name,
        roll: reg.roll,
        dept: reg.department,
        hall: reg.hall,
        tshirtSize: reg.tshirt_size,
        tshirtClaimed: Boolean(reg.tshirt_claimed),
        foodClaimed: Boolean(reg.food_claimed),
        status: "not_verified",
      });
      if (soundEnabled) playScannerTone("error");
      toast({ title: "❌ Payment not verified", variant: "destructive" });
    } else {
      setResult({ found: false });
      if (soundEnabled) playScannerTone("error");
      toast({ title: "❌ Registration not found", variant: "destructive" });
    }
  }, [toast, soundEnabled]);

  const toggleClaimToken = async (field: "tshirt" | "food") => {
    if (!result?.roll || (result.status !== "success" && result.status !== "already")) return;
    const isTshirt = field === "tshirt";
    const nextValue = !(isTshirt ? result.tshirtClaimed : result.foodClaimed);

    setUpdatingToken(field);
    const updatePayload = isTshirt ? { tshirt_claimed: nextValue } : { food_claimed: nextValue };
    const { error } = await supabase
      .from("registrations")
      .update(updatePayload)
      .eq("roll", result.roll);
    setUpdatingToken(null);

    if (error) {
      toast({ title: "Failed to update token", variant: "destructive" });
      return;
    }

    setResult((prev) =>
      prev
        ? {
            ...prev,
            tshirtClaimed: isTshirt ? nextValue : prev.tshirtClaimed,
            foodClaimed: !isTshirt ? nextValue : prev.foodClaimed,
          }
        : null
    );
    setLiveStats((prev) => ({
      ...prev,
      tshirt: isTshirt ? Math.max(0, prev.tshirt + (nextValue ? 1 : -1)) : prev.tshirt,
      food: !isTshirt ? Math.max(0, prev.food + (nextValue ? 1 : -1)) : prev.food,
    }));
    if (soundEnabled) playScannerTone("success");
    toast({
      title: isTshirt
        ? nextValue
          ? `T-Shirt (${result.tshirtSize}) issued ✅`
          : "T-Shirt token unmarked"
        : nextValue
          ? "Food token issued ✅"
          : "Food token unmarked",
    });
  };

  const stopScanner = useCallback(async () => {
    const instance = scannerRef.current;
    if (instance) {
      scannerRef.current = null;
      try {
        await instance.stop();
        await instance.clear();
      } catch {
        // Ignore stop errors if camera was not active
      }
      setIsScanning(false);
    }
  }, []);

  const startScanner = useCallback(async () => {
    try {
      await stopScanner();
      const html5QrCode = new Html5Qrcode("reader");
      scannerRef.current = html5QrCode;

      const config = { fps: 10, qrbox: { width: 250, height: 250 } };

      await html5QrCode.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          if (decodedText.startsWith("JU52-")) {
            html5QrCode.pause();
            lookupQR(decodedText);
            setTimeout(() => {
              try {
                html5QrCode.resume();
              } catch {
                // Ignore if unmounted
              }
            }, 3000);
          }
        },
        () => {}
      );
      setIsScanning(true);
    } catch (err) {
      console.error("Scanner failed:", err);
      toast({ title: "Unable to start camera", description: "Please check camera permissions", variant: "destructive" });
    }
  }, [lookupQR, stopScanner, toast]);

  useEffect(() => {
    startScanner();
    return () => {
      void stopScanner();
    };
  }, [startScanner, stopScanner]);

  const handleManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      lookupQR(`JU52-${manualInput.trim()}`);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary">QR Scanner</h1>
          {scanCount > 0 && (
            <p className="text-xs font-semibold text-emerald-700 mt-1">
              Check-ins this session: <span className="font-mono">{scanCount}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? "Mute scanner chime" : "Enable scanner chime"}
            aria-label={soundEnabled ? "Mute scanner chime" : "Enable scanner chime"}
            className="p-3 rounded-full bg-card border border-border text-foreground hover:bg-muted transition-all cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-5 w-5 text-primary" /> : <VolumeX className="h-5 w-5 text-muted-foreground" />}
          </button>
          <button
            type="button"
            onClick={() => {
              void startScanner();
              void fetchLiveStats();
            }}
            aria-label="Restart scanner and refresh stats"
            className="p-3 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-all cursor-pointer"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Live Gate Stats Bar */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        <div className="rounded-2xl bg-card border border-border p-3 text-center shadow-sm">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Users className="w-3 h-3 text-primary" /> Checked In
          </div>
          <p className="font-mono text-lg font-extrabold text-foreground mt-0.5">
            {liveStats.attended}
            <span className="text-[11px] font-medium text-muted-foreground">/{liveStats.total}</span>
          </p>
        </div>
        <div className="rounded-2xl bg-card border border-border p-3 text-center shadow-sm">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Shirt className="w-3 h-3 text-amber-600" /> T-Shirts
          </div>
          <p className="font-mono text-lg font-extrabold text-foreground mt-0.5">{liveStats.tshirt}</p>
        </div>
        <div className="rounded-2xl bg-card border border-border p-3 text-center shadow-sm">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Utensils className="w-3 h-3 text-emerald-600" /> Food
          </div>
          <p className="font-mono text-lg font-extrabold text-foreground mt-0.5">{liveStats.food}</p>
        </div>
      </div>

      {/* bKash Style Custom Scanner UI */}
      <div className="relative aspect-square w-full rounded-[2rem] overflow-hidden bg-black shadow-2xl mb-8 border-4 border-white">
        <div id="reader" className="w-full h-full object-cover"></div>
        
        {/* Overlay with scanning square */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="relative w-64 h-64 border-2 border-white/50 rounded-2xl shadow-[0_0_0_100vmax_rgba(0,0,0,0.6)]">
            {/* Corners */}
            <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-xl"></div>
            <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-xl"></div>
            <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-xl"></div>
            <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-xl"></div>
            
            {/* Animated Laser Line */}
            <motion.div 
              animate={{ top: ['10%', '90%', '10%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="absolute left-4 right-4 h-1 bg-primary/80 shadow-[0_0_15px_rgba(128,0,0,0.8)] z-10"
            />
          </div>
        </div>

        {!isScanning && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
            <button 
              onClick={startScanner}
              className="bg-primary text-secondary px-8 py-3 rounded-xl font-bold flex items-center gap-2"
            >
              <Camera className="h-5 w-5" /> Start Camera
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleManual} className="flex gap-2 mb-8">
        <div className="relative flex-1">
          <ScanLine className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <input
            className="w-full rounded-2xl border-2 border-border bg-card pl-12 pr-4 py-4 text-sm font-semibold focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all shadow-sm"
            placeholder="Check by roll number"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-8 rounded-2xl bg-primary text-secondary font-display font-bold text-sm hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 shadow-lg shadow-primary/20"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Check"}
        </button>
      </form>

      <AnimatePresence>
        {result && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-x-4 bottom-8 md:relative md:inset-auto z-50"
          >
            <div className={`relative rounded-3xl p-6 shadow-2xl border-2 ${
              result.status === 'success' ? 'bg-green-50 border-green-200' : 
              result.status === 'already' ? 'bg-amber-50 border-amber-200' :
              'bg-red-50 border-red-200'
            }`}>
              <button 
                onClick={() => setResult(null)}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-5">
                <div className={`h-16 w-16 rounded-2xl flex items-center justify-center shrink-0 ${
                  result.status === 'success' ? 'bg-green-100 text-green-600' : 
                  result.status === 'already' ? 'bg-amber-100 text-amber-600' :
                  'bg-red-100 text-red-600'
                }`}>
                  {result.status === 'success' || result.status === 'already' ? <CheckCircle className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
                </div>
                <div>
                  <p className="font-display font-black text-xl text-slate-900">{result.name || "Unknown"}</p>
                  {result.found ? (
                    <>
                      <p className="text-sm font-bold text-slate-600">Roll: <span className="font-mono">{result.roll}</span> — {result.dept}</p>
                      {(result.hall || result.tshirtSize) && (
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">
                          {result.hall ? `Hall: ${result.hall}` : ""}{result.hall && result.tshirtSize ? " • " : ""}{result.tshirtSize ? `T-Shirt: ${result.tshirtSize}` : ""}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-red-700">No registration found for this roll number</p>
                  )}
                  <p className={`mt-2 font-bold inline-block px-3 py-1 rounded-lg text-sm ${
                    result.status === "success" ? "bg-green-600 text-white" :
                    result.status === "already" ? "bg-amber-500 text-white" :
                    "bg-red-600 text-white"
                  }`}>
                    {result.status === "success" && "Entry Approved ✅"}
                    {result.status === "already" && "Already Checked In ⚠️"}
                    {result.status === "not_verified" && "Payment Pending ❌"}
                    {!result.found && "Not Found ❌"}
                  </p>
                </div>
              </div>

              {(result.status === "success" || result.status === "already") && (
                <div className="mt-4 pt-4 border-t border-black/10 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={updatingToken === "tshirt"}
                    onClick={() => void toggleClaimToken("tshirt")}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                      result.tshirtClaimed
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Shirt className="h-4 w-4" />
                    <span>{result.tshirtClaimed ? `T-Shirt Given ✓ (${result.tshirtSize})` : `Issue T-Shirt (${result.tshirtSize})`}</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingToken === "food"}
                    onClick={() => void toggleClaimToken("food")}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                      result.foodClaimed
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Utensils className="h-4 w-4" />
                    <span>{result.foodClaimed ? "Food Token Given ✓" : "Issue Food Token"}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
