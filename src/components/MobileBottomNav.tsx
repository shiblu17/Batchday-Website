import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  Trophy,
  Gamepad2,
  Compass,
  BookOpen,
  Hourglass,
  Zap,
  MessageCircleHeart,
  UserCheck,
  Image as ImageIcon,
  Sparkles,
  LayoutGrid,
  X,
  Video,
  Shirt,
  Smartphone,
  Download,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface RadialItem {
  to: string;
  label: string;
  icon: React.ElementType;
  lightBg: string;
  lightText: string;
  darkBg: string;
  darkText: string;
  isLive?: boolean;
}

const RADIAL_ITEMS: RadialItem[] = [
  {
    to: "/stream",
    label: "Live Stream",
    icon: Video,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-rose-600 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-rose-400",
    isLive: true,
  },
  {
    to: "/jersey",
    label: "Digital Jersey",
    icon: Shirt,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-emerald-700 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-emerald-400",
  },
  {
    to: "/memories",
    label: "Vibes & Memories",
    icon: Compass,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-teal-700 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-teal-400",
  },
  {
    to: "/time-capsule",
    label: "Time Capsule",
    icon: Hourglass,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-amber-700 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-amber-400",
  },
  {
    to: "/stage-pulse",
    label: "Live Pulse",
    icon: Zap,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-rose-600 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-rose-400",
    isLive: true,
  },
  {
    to: "/leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-amber-600 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-amber-400",
  },
  {
    to: "/status",
    label: "Status & Pass",
    icon: UserCheck,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-indigo-700 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-indigo-400",
  },
  {
    to: "/gallery",
    label: "Gallery",
    icon: ImageIcon,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-pink-700 font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-pink-400",
  },
  {
    to: "/register",
    label: "Register",
    icon: Sparkles,
    lightBg: "bg-card hover:bg-muted/80 border border-border/80 shadow-sm",
    lightText: "text-primary font-semibold",
    darkBg: "dark:bg-[#1a1c24] dark:border-white/10 dark:hover:bg-[#222530]",
    darkText: "dark:text-primary",
  },
];

const APK_DOWNLOAD_URL =
  "https://github.com/shiblu17/Batchday-Website/releases/download/app-latest/JU-52.apk";

export default function MobileBottomNav() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // PWA & APK Installation State
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isFloatingDismissed, setIsFloatingDismissed] = useState(false);

  useEffect(() => {
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isNativeApp = userAgent.includes("ju52app");
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    const isAndroidDevice = userAgent.includes("android");

    setIsIOS(isIosDevice);
    setIsAndroid(isAndroidDevice);

    // Check if running inside installed PWA or Android WebView APK
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone ||
      Boolean(window.__pwaInstalled) ||
      isNativeApp;
    setIsStandalone(Boolean(isRunningStandalone));

    // Detect if inside in-app browser (Facebook, Messenger, Instagram)
    const inApp =
      userAgent.includes("fban") ||
      userAgent.includes("fbav") ||
      userAgent.includes("instagram") ||
      userAgent.includes("messenger") ||
      userAgent.includes("fb_iab");
    setIsInAppBrowser(inApp);

    // 1. Check if early prompt was already captured by index.html
    if (window.__deferredPwaPrompt) {
      setDeferredPrompt(window.__deferredPwaPrompt);
    }

    // 2. Listen for custom event when early prompt is ready
    const handlePromptReady = () => {
      if (window.__deferredPwaPrompt) {
        setDeferredPrompt(window.__deferredPwaPrompt);
      }
    };
    window.addEventListener("pwa-prompt-ready", handlePromptReady);

    // 3. Listen for PWA install prompt in case it fires later
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvt = e as BeforeInstallPromptEvent;
      window.__deferredPwaPrompt = promptEvt;
      setDeferredPrompt(promptEvt);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    const handleAppInstalled = () => {
      setIsStandalone(true);
      window.__pwaInstalled = true;
      window.__deferredPwaPrompt = null;
      setDeferredPrompt(null);
    };
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("pwa-prompt-ready", handlePromptReady);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const triggerApkDownload = useCallback(() => {
    if (isInAppBrowser) {
      window.open(APK_DOWNLOAD_URL, "_blank", "noopener,noreferrer");
    } else {
      const link = document.createElement("a");
      link.href = APK_DOWNLOAD_URL;
      link.setAttribute("download", "JU-52.apk");
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setIsOpen(false);
    toast({
      title: "JU 52 App download started! 📥",
      description: "Once downloaded, tap JU-52.apk in your notifications and press Install.",
    });
  }, [isInAppBrowser]);

  const handleInstallClick = useCallback(async () => {
    const ua = window.navigator.userAgent.toLowerCase();
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone ||
      Boolean(window.__pwaInstalled) ||
      ua.includes("ju52app");

    if (isRunningStandalone) {
      toast({
        title: "Already installed! ✨",
        description: "You are already using the JU 52 app directly.",
      });
      return;
    }

    // iOS devices cannot install .apk files — show Safari 2-step guide
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    // Android devices: auto-download real signed APK immediately on tap (works in every browser)
    if (isAndroid || ua.includes("android")) {
      triggerApkDownload();
      return;
    }

    // Desktop browsers: trigger native PWA install prompt if available, otherwise download APK
    const promptEvent = deferredPrompt || window.__deferredPwaPrompt;
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === "accepted") {
          toast({
            title: "Installing! 🎉",
            description: "The JU 52 app has been added to your device.",
          });
          setDeferredPrompt(null);
          window.__deferredPwaPrompt = null;
          window.__pwaInstalled = true;
          setIsStandalone(true);
          setIsOpen(false);
        }
        return;
      } catch (err) {
        console.error("Install prompt error:", err);
      }
    }

    triggerApkDownload();
  }, [deferredPrompt, isIOS, isAndroid, triggerApkDownload]);

  // Expose global trigger for PWA install so any button across the app can trigger it
  useEffect(() => {
    const handleTrigger = () => {
      handleInstallClick();
    };
    window.addEventListener("trigger-pwa-install", handleTrigger);
    window.__triggerPwaInstall = handleInstallClick;

    return () => {
      window.removeEventListener("trigger-pwa-install", handleTrigger);
      delete window.__triggerPwaInstall;
    };
  }, [handleInstallClick]);

  // Close radial menu automatically on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Handle ESC key and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleNavigate = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(false);
    navigate(to);
  };

  const isHome = location.pathname === "/";
  const isStream = location.pathname === "/stream";
  const isConfession = location.pathname === "/confessions";
  const isGame = location.pathname.startsWith("/game");

  return (
    <>
      {/* ===== BOTTOM NAVIGATION BAR ===== */}
      <nav
        aria-label="Mobile navigation menu"
        className="md:hidden fixed left-0 right-0 bottom-0 z-50 pointer-events-auto select-none"
        style={{
          filter: "drop-shadow(0 -4px 16px rgba(0, 0, 0, 0.14))",
        }}
      >
        <div
          className="relative grid grid-cols-[1fr_1fr_88px_1fr_1fr] items-center bg-card/95 dark:bg-card/95 backdrop-blur-xl border-t border-border/40 transition-colors"
          style={{
            height: "calc(72px + env(safe-area-inset-bottom, 0px))",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
            borderTopLeftRadius: "24px",
            borderTopRightRadius: "24px",
            WebkitMask:
              "radial-gradient(circle 46px at 50% 0px, transparent 96%, #000 100%)",
            mask: "radial-gradient(circle 46px at 50% 0px, transparent 96%, #000 100%)",
          }}
        >
          {/* 1. Home */}
          <Link
            to="/"
            aria-current={isHome ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[56px] text-xs font-semibold transition-colors ${
              isHome
                ? "text-primary dark:text-rose-400 font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Home className="w-5 h-5 transition-transform active:scale-90" />
            <span className="text-[11px] leading-tight font-display">Home</span>
          </Link>

          {/* 2. Live Stream */}
          <Link
            to="/stream"
            aria-current={isStream ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[56px] text-xs font-semibold transition-colors ${
              isStream
                ? "text-primary dark:text-rose-400 font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Video className="w-5 h-5 transition-transform active:scale-90" />
            <span className="text-[11px] leading-tight font-display">Stream</span>
          </Link>

          {/* 3. Center Slot (Reserved for Notch) */}
          <div aria-hidden="true" className="w-[88px]" />

          {/* 4. Confessions */}
          <Link
            to="/confessions"
            aria-current={isConfession ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[56px] text-xs font-semibold transition-colors ${
              isConfession
                ? "text-primary dark:text-rose-400 font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageCircleHeart className="w-5 h-5 transition-transform active:scale-90" />
            <span className="text-[11px] leading-tight font-display">Confessions</span>
          </Link>

          {/* 5. Game Zone */}
          <Link
            to="/game"
            aria-current={isGame ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[56px] text-xs font-semibold transition-colors ${
              isGame
                ? "text-primary dark:text-rose-400 font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Gamepad2 className="w-5 h-5 transition-transform active:scale-90" />
            <span className="text-[11px] leading-tight font-display">Games</span>
          </Link>
        </div>

        {/* Floating Center Action Button (FAB) */}
        <div className="absolute left-1/2 -top-[28px] -translate-x-1/2 z-50">
          {/* Subtle Ambient Pulse Ring */}
          <span className="absolute inset-0 rounded-full bg-primary/30 dark:bg-primary/50 animate-ping [animation-duration:2.5s] -z-10 pointer-events-none" />

          <motion.button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Close menu" : "Open all features menu"}
            aria-expanded={isOpen}
            whileTap={{ scale: 0.92 }}
            className={`relative flex items-center justify-center w-16 h-16 rounded-full border-[5px] border-background dark:border-[#0f0f17] shadow-xl text-white transition-all cursor-pointer ${
              isOpen
                ? "bg-primary shadow-primary/40"
                : "bg-gradient-to-tr from-[#7F1130] via-[#540A20] to-[#2C0510] shadow-primary/40 ring-1 ring-amber-300/30"
            }`}
          >
            <motion.div
              animate={{ rotate: isOpen ? 90 : 0 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
            >
              {isOpen ? (
                <X className="w-7 h-7 stroke-[2.5]" />
              ) : (
                <LayoutGrid className="w-7 h-7 stroke-[2.2]" />
              )}
            </motion.div>
          </motion.button>
        </div>
      </nav>

      {/* ===== DIRECT FLOATING QUICK-INSTALL PILL (MOBILE) ===== */}
      {!isStandalone && !isFloatingDismissed && !isOpen && (
        <motion.div
          initial={{ y: 20, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 20, opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="md:hidden fixed z-40 left-1/2 -translate-x-1/2 pointer-events-auto select-none"
          style={{
            bottom: "calc(82px + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <div className="flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-full bg-stone-950/95 dark:bg-stone-950/95 backdrop-blur-xl text-white shadow-2xl shadow-black/70 border border-amber-400/70 ring-1 ring-white/10 text-xs font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
            </span>
            <button
              type="button"
              onClick={handleInstallClick}
              className="font-display font-extrabold text-amber-300 hover:text-amber-200 active:scale-95 transition-transform flex items-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              <span>{isIOS ? "Install JU 52 App" : "Download JU 52 App"}</span>
              <Download className="w-3 h-3 text-amber-400" />
            </button>
            <button
              type="button"
              onClick={() => setIsFloatingDismissed(true)}
              className="text-white/60 hover:text-white p-1 rounded-full cursor-pointer ml-0.5 transition-colors"
              aria-label="Dismiss notification"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* ===== RADIAL OVERLAY MENU ===== */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-[100] flex flex-col items-center justify-center select-none px-4"
          role="dialog"
          aria-modal="true"
          aria-label="All features and shortcuts menu"
        >
          {/* Backdrop Blur - tap to close */}
          <div
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          />

          {/* Circular Wheel Dial with Entrance Animation */}
          <motion.div
            initial={{ scale: 0.3, opacity: 0, y: 60 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            className="relative rounded-full aspect-square bg-card dark:bg-card border border-border/80 dark:border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.4)] flex items-center justify-center pointer-events-auto shrink-0"
            style={{
              width: "min(340px, 86vw)",
              height: "min(340px, 86vw)",
            }}
          >
              {/* Outer decorative dotted boundary */}
              <div className="absolute inset-4 rounded-full border border-dashed border-primary/25 dark:border-primary/35 pointer-events-none" />

              {/* Radial Items Positioned with Exact Centered Math */}
              {RADIAL_ITEMS.map((item, index) => {
                const total = RADIAL_ITEMS.length;
                const angleDeg = -90 + (360 / total) * index;
                const angleRad = (angleDeg * Math.PI) / 180;
                // Exact radial distance in pixels (fits evenly within 340px diameter)
                const distance = 112;
                const targetX = Math.round(Math.cos(angleRad) * distance);
                const targetY = Math.round(Math.sin(angleRad) * distance);

                const itemSize = 62; // px
                const halfSize = itemSize / 2; // 31px

                const Icon = item.icon;
                const isActive = location.pathname === item.to;

                return (
                  <motion.div
                    key={item.to}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 360,
                      damping: 24,
                      delay: 0.02 * index,
                    }}
                    style={{
                      position: "absolute",
                      left: `calc(50% + ${targetX}px - ${halfSize}px)`,
                      top: `calc(50% + ${targetY}px - ${halfSize}px)`,
                      width: `${itemSize}px`,
                      height: `${itemSize}px`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => handleNavigate(e, item.to)}
                      className={`group relative flex flex-col items-center justify-center w-full h-full rounded-full transition-all duration-200 active:scale-90 shadow-md cursor-pointer ${
                        item.lightBg
                      } ${item.lightText} ${item.darkBg} ${item.darkText} ${
                        isActive
                          ? "ring-3 ring-primary ring-offset-2 dark:ring-offset-background font-bold scale-105"
                          : "hover:scale-105"
                      }`}
                    >
                      {/* Live Indicator Dot */}
                      {item.isLive && (
                        <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                      )}

                      <Icon className="w-5 h-5 mb-0.5 transition-transform group-hover:scale-110" />
                      <span className="text-[10px] font-bold text-center leading-tight tracking-tight px-1 font-display">
                        {item.label}
                      </span>
                    </button>
                  </motion.div>
                );
              })}

              {/* Center Close Button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="relative z-20 flex flex-col items-center justify-center w-16 h-16 rounded-full bg-primary text-white shadow-xl shadow-primary/40 cursor-pointer border-2 border-white/20 active:scale-90 hover:bg-primary/90 transition-all"
                aria-label="Close menu"
              >
                <X className="w-6 h-6 stroke-[2.5]" />
                <span className="text-[9px] font-bold tracking-wider uppercase font-display mt-0.5">
                  JU-52
                </span>
              </button>
            </motion.div>

            {/* PWA / APK INSTALL ACTION BUTTON (UNDER WHEEL DIAL) */}
            {!isStandalone && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="relative z-20 mt-4 sm:mt-5 flex flex-col items-center gap-1.5 pointer-events-auto max-w-xs text-center"
              >
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-stone-950 font-display font-extrabold text-xs shadow-lg shadow-amber-500/25 border border-white/40 active:scale-95 transition-all cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-stone-900" />
                  <span>{isIOS ? "Install JU 52 App on iPhone" : "Download JU 52 App (APK)"}</span>
                  <Download className="w-3.5 h-3.5 text-stone-900" />
                </button>
                <span className="text-[11px] text-white/75 font-medium">
                  {isIOS
                    ? "Save directly to your home screen — no App Store needed"
                    : "Tap to start downloading the app directly to your phone"}
                </span>
              </motion.div>
            )}
          </div>
        )}

      {/* iOS Safari Install Guide Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in select-none">
          <div className="bg-card dark:bg-[#1a1c24] border border-border/80 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl relative">
            <button
              onClick={() => setShowIOSModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground p-1 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-amber-400/20 text-amber-500 mx-auto flex items-center justify-center mb-3">
              <Smartphone className="w-7 h-7" />
            </div>

            <h3 className="font-display font-bold text-lg text-foreground mb-1">
              Install JU 52 App on iPhone
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Save to your home screen in 2 quick taps — no App Store required
            </p>

            <div className="space-y-3 text-left bg-muted/60 rounded-2xl p-4 text-xs font-medium text-foreground mb-4">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0">1</span>
                <span>Tap the <strong>Share</strong> icon at the bottom of Safari</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0">2</span>
                <span>Select <strong>"Add to Home Screen" (+)</strong> from the menu</span>
              </div>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 rounded-xl bg-primary text-white font-bold text-xs cursor-pointer hover:bg-primary/90 transition-all shadow-md"
            >
              Got it ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
