import React, { useState, useEffect } from "react";
import {
  Download,
  Share,
  Info,
  CheckCircle,
  Smartphone,
  Tablet,
  Laptop,
  ArrowUp,
  X,
  ExternalLink,
  ChevronRight,
  Monitor,
} from "lucide-react";
import { AppConfig } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface InstallPageProps {
  appId: string;
}

export default function InstallPage({ appId }: InstallPageProps) {
  const [app, setApp] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // PWA Prompt Installation states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [devicePlatform, setDevicePlatform] = useState<"ios" | "android" | "desktop" | "other">("desktop");

  useEffect(() => {
    // 1. Fetch PWA config
    const fetchAppConfig = async () => {
      try {
        const res = await fetch(`/api/apps/${appId}`);
        if (!res.ok) throw new Error("PWA configuration not found.");
        const data = await res.json();
        setApp(data);
      } catch (err: any) {
        setError(err.message || "Failed to load application installer");
      } finally {
        setLoading(false);
      }
    };

    fetchAppConfig();

    // 2. Platform Detection
    const ua = navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isAndroid = /android/.test(ua);

    if (isIOS) {
      setDevicePlatform("ios");
    } else if (isAndroid) {
      setDevicePlatform("android");
    } else {
      setDevicePlatform("desktop");
    }

    // 3. Listen for beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      console.log("Captured PWA beforeinstallprompt event!");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 4. Detect standalone mode
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone
    ) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, [appId]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User installation decision: ${outcome}`);
      if (outcome === "accepted") {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    } else {
      // Show helper guide modal based on platform
      setShowGuide(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-6 border-8 border-black">
        <div className="relative w-20 h-20 bg-black flex items-center justify-center border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] mb-4">
          <Download className="w-8 h-8 text-white animate-bounce" />
        </div>
        <p className="text-xs font-black uppercase tracking-widest text-black">Compiling Launch Screen...</p>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-6 text-center border-8 border-black">
        <div className="w-16 h-16 bg-red-600 text-white border-2 border-black flex items-center justify-center mb-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <X className="w-8 h-8 stroke-[3]" />
        </div>
        <h3 className="text-2xl font-black uppercase tracking-tight text-black">Installer Missing</h3>
        <p className="text-sm font-bold text-neutral-600 mt-2 max-w-sm">
          {error || "The requested application wrapper configuration could not be loaded from this server."}
        </p>
        <a
          href="/"
          className="mt-6 px-6 py-3.5 bg-black hover:bg-neutral-800 text-white font-black uppercase tracking-widest text-xs border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
        >
          Return to Dashboard
        </a>
      </div>
    );
  }

  // Get displayable hostname
  let domain = "web-app";
  try {
    domain = new URL(app.targetUrl).hostname;
  } catch {
    domain = app.targetUrl;
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans relative selection:bg-blue-600 selection:text-white">
      {/* Structural background lines instead of organic glows */}
      <div className="absolute top-0 left-12 right-12 bottom-0 border-l border-r border-black/5 pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 py-12 md:py-24 relative z-10">
        {/* Main Installer Frame (Header layout matching image) */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 border-b-4 border-black pb-12 mb-12">
          <div className="flex items-center gap-6 text-center md:text-left flex-col md:flex-row">
            {/* Custom rounded app logo */}
            <div className="w-24 h-24 rounded-none overflow-hidden bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0">
              <img
                src={`/api/icon/${app.id}`}
                alt={app.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
                }}
              />
            </div>
            <div>
              <h1 className="text-4xl font-black uppercase tracking-tighter text-black mb-1">
                {app.name}
              </h1>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center justify-center md:justify-start gap-1.5 font-mono">
                <span className="w-2 h-2 bg-blue-600 inline-block" />
                {domain}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
            {/* Main Action Install Button */}
            <button
              onClick={handleInstallClick}
              style={{ backgroundColor: app.themeColor }}
              className="px-8 py-4.5 text-white font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-2.5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 border-black hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:translate-x-[0px] active:translate-y-[0px] active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer shrink-0 min-w-[170px]"
            >
              {isInstalled ? (
                <>
                  <CheckCircle className="w-5 h-5 text-white stroke-[3]" />
                  <span>Installed</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 text-white stroke-[3]" />
                  <span>Install App</span>
                </>
              )}
            </button>

            {/* Launch directly in wrapper link */}
            <a
              href={`/app/${app.id}`}
              className="px-6 py-4.5 bg-white hover:bg-neutral-50 border-2 border-black text-black font-black uppercase tracking-widest text-xs text-center transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[0px] active:translate-y-[0px] active:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
            >
              <span>Launch Web Shell</span>
              <ExternalLink className="w-4 h-4 text-black stroke-[3]" />
            </a>
          </div>
        </div>

        {/* Informational Blocks */}
        <div className="space-y-12 max-w-3xl">
          {/* Section 1: Description */}
          <section className="space-y-4">
            <h3 className="text-2xl font-black uppercase tracking-tight text-black flex items-center gap-2">
              <Info className="w-6 h-6 text-black" />
              What is this app?
            </h3>
            <p className="text-neutral-700 leading-relaxed text-base font-medium">
              This app is a <span className="underline decoration-2 decoration-blue-600 font-bold uppercase text-black">Progressive Web App</span> (or PWA). Installing it loads it directly onto your device launcher as a native, lightweight package. It occupies minimal storage space, bypasses third-party app stores, and updates automatically. It operates within a secure, sandboxed web browser frame.
            </p>
          </section>

          {/* Section 2: Device Specific Availability instructions */}
          <section className="space-y-4">
            <h3 className="text-2xl font-black uppercase tracking-tight text-black flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-black" />
              Compatibility & Availability
            </h3>
            <p className="text-neutral-700 leading-relaxed text-base font-medium">
              Install <span className="font-bold text-black uppercase">{app.name}</span> in seconds without registration. Our universal compilation bridge supports native execution on **iOS/iPadOS** (via Safari), on **Android** (via Chrome), and on **macOS & Windows** (via Chrome or Edge).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
              <div className="p-5 bg-gray-50 border-2 border-black rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-3">
                <Smartphone className="w-6 h-6 text-blue-600" />
                <h4 className="font-black uppercase tracking-tight text-black text-sm">Mobile Systems</h4>
                <p className="text-xs text-neutral-600 font-semibold leading-normal">
                  Supported across iOS (Safari manual action) and Android (automated popup). Generates a high-definition home screen app shortcut.
                </p>
              </div>

              <div className="p-5 bg-gray-50 border-2 border-black rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-3">
                <Laptop className="w-6 h-6 text-purple-600" />
                <h4 className="font-black uppercase tracking-tight text-black text-sm">Desktop OS</h4>
                <p className="text-xs text-neutral-600 font-semibold leading-normal">
                  Windows and macOS fully supported. Runs in a dedicated, distraction-free application window separate from standard browser tabs.
                </p>
              </div>

              <div className="p-5 bg-gray-50 border-2 border-black rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-3">
                <Tablet className="w-6 h-6 text-emerald-600" />
                <h4 className="font-black uppercase tracking-tight text-black text-sm">Tablet Integration</h4>
                <p className="text-xs text-neutral-600 font-semibold leading-normal">
                  Fully responsive viewport wrapper automatically standardizes margins, layouts, and desktop navigation styles cleanly.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Interactive Platform Guide Overlay Modal */}
      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white border-4 border-black rounded-none max-w-md w-full overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowGuide(false)}
                className="absolute top-4 right-4 p-1.5 border border-black bg-white hover:bg-black hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[3]" />
              </button>

              <div className="p-6">
                <div className="flex items-center gap-3 mb-6 border-b-2 border-black pb-4">
                  <div className="p-2 bg-black text-white">
                    <Download className="w-6 h-6 stroke-[3]" />
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight text-black">How to Install</h3>
                </div>

                {/* iOS instructions */}
                {devicePlatform === "ios" && (
                  <div className="space-y-4 font-sans text-black text-sm leading-relaxed">
                    <p className="font-bold">
                      Apple iOS Safari does not support automated browser trigger events. You can easily add this app manually in seconds:
                    </p>
                    <ol className="space-y-4 pl-1 text-neutral-800 font-semibold">
                      <li className="flex gap-2 items-start">
                        <span className="w-5 h-5 bg-black text-white text-[10px] font-black flex items-center justify-center shrink-0">1</span>
                        <span>
                          Tap the browser <span className="underline decoration-2 decoration-blue-600 font-bold inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline text-blue-600" /> Share button</span> on the Safari action bar.
                        </span>
                      </li>
                      <li className="flex gap-2 items-start">
                        <span className="w-5 h-5 bg-black text-white text-[10px] font-black flex items-center justify-center shrink-0">2</span>
                        <span>
                          Scroll down and select <span className="underline decoration-2 decoration-blue-600 font-bold inline-flex items-center gap-1"><ArrowUp className="w-3.5 h-3.5 inline text-black" /> Add to Home Screen</span>.
                        </span>
                      </li>
                    </ol>
                    <div className="p-4 bg-gray-50 rounded-none border-2 border-black text-xs text-neutral-600 mt-4 flex items-start gap-2.5 font-bold">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Once added, the application will open full-screen directly from your home screen like any native iOS App.</span>
                    </div>
                  </div>
                )}

                {/* Android / Desktop Chrome or browser fallback instructions */}
                {devicePlatform !== "ios" && (
                  <div className="space-y-4 font-sans text-black text-sm leading-relaxed">
                    <p className="font-bold">
                      Your browser has bypassed or not yet fully cached the PWA manifest. Follow these directions to proceed:
                    </p>

                    <div className="space-y-4 text-neutral-800 font-semibold">
                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 bg-black text-white text-xs font-black flex items-center justify-center shrink-0">1</span>
                        <p>
                          Look at your browser's address bar at the top of the window. Click on the <span className="font-bold text-black uppercase decoration-2 decoration-blue-600 underline underline-offset-2">Install Icon</span> (shaped like a computer screen with a downward arrow).
                        </p>
                      </div>

                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 bg-black text-white text-xs font-black flex items-center justify-center shrink-0">2</span>
                        <p>
                          Alternatively, open your browser's settings menu (the <span className="font-bold text-black">3 dots</span> icon in the top right corner) and click <span className="font-bold text-black uppercase">"Install App"</span> or <span className="font-bold text-black uppercase">"Add to Home screen"</span>.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-gray-100 border-2 border-black rounded-none flex items-center justify-between mt-6">
                      <span className="text-xs text-neutral-600 font-mono font-bold">Run directly:</span>
                      <a
                        href={`/app/${app.id}`}
                        className="text-xs text-blue-600 font-black uppercase tracking-wider flex items-center gap-1 hover:underline"
                      >
                        Launch Now
                        <ChevronRight className="w-4 h-4 stroke-[3]" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
              <div className="px-6 py-4 bg-gray-50 border-t-2 border-black flex justify-end">
                <button
                  onClick={() => setShowGuide(false)}
                  style={{ backgroundColor: app.themeColor }}
                  className="px-6 py-3 border-2 border-black text-white font-black uppercase tracking-widest text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
