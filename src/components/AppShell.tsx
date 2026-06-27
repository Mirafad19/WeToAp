import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Home,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Monitor,
  Menu,
  X,
  Info,
  Globe,
} from "lucide-react";
import { AppConfig } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface AppShellProps {
  appId: string;
}

export default function AppShell({ appId }: AppShellProps) {
  const [app, setApp] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showToolbar, setShowToolbar] = useState(true);
  const [iframeKey, setIframeKey] = useState(0); // For reloading
  const [frameBlocked, setFrameBlocked] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const fetchAppConfig = async () => {
      try {
        const res = await fetch(`/api/apps/${appId}`);
        if (!res.ok) throw new Error("PWA configuration not found.");
        const data = await res.json();
        setApp(data);
      } catch (err: any) {
        setError(err.message || "Failed to launch application shell");
      } finally {
        setLoading(false);
      }
    };

    fetchAppConfig();
  }, [appId]);

  const handleRefresh = () => {
    // Incrementing key forces React to fully unmount and remount the iframe, causing a hard refresh!
    setIframeKey((prev) => prev + 1);
  };

  const handleGoHome = () => {
    if (iframeRef.current && app) {
      iframeRef.current.src = app.targetUrl;
    }
  };

  const handleGoBack = () => {
    try {
      if (iframeRef.current) {
        // Attempt standard history back (may be blocked by browser due to same-origin restrictions)
        iframeRef.current.contentWindow?.history.back();
      }
    } catch (e) {
      console.warn("Iframe history navigation blocked due to cross-origin security.");
      // If blocked, tell the user they can refresh or go home
      alert("Note: External website back-navigation is managed internally by the site. If you are stuck, tap the Home button.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-6 border-8 border-black">
        <div className="relative w-20 h-20 bg-black flex items-center justify-center border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] mb-4">
          <Globe className="w-8 h-8 text-white animate-spin" />
        </div>
        <p className="text-xs font-black uppercase tracking-widest text-black">Launching Custom Web Shell...</p>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-6 text-center border-8 border-black">
        <div className="w-16 h-16 bg-red-600 text-white border-2 border-black flex items-center justify-center mb-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <X className="w-8 h-8 stroke-[3]" />
        </div>
        <h3 className="text-2xl font-black uppercase tracking-tight text-black">Shell Crash</h3>
        <p className="text-sm font-bold text-neutral-600 mt-2 max-w-sm">
          {error || "The application wrapper shell failed to boot up correctly."}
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

  let domain = "target-app";
  try {
    domain = new URL(app.targetUrl).hostname;
  } catch {
    domain = app.targetUrl;
  }

  return (
    <div className="min-h-screen bg-white text-black flex flex-col overflow-hidden relative selection:bg-blue-600 selection:text-white">
      {/* Dynamic Customizable Shell Status Bar */}
      <AnimatePresence>
        {showToolbar && (
          <motion.header
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "64px", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full shrink-0 flex items-center justify-between px-6 z-40 overflow-hidden relative bg-white border-b-4 border-black"
          >
            {/* Status Info / Logo */}
            <div className="flex items-center gap-3 max-w-[40%]">
              <div className="w-8 h-8 rounded-none overflow-hidden bg-white border-2 border-black flex items-center justify-center shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <img
                  src={`/api/icon/${app.id}`}
                  alt={app.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-black uppercase tracking-tight text-black truncate">{app.name}</h2>
                <p className="text-[10px] font-bold text-blue-600 font-mono truncate uppercase">{domain}</p>
              </div>
            </div>

            {/* Navigation Action controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleGoBack}
                className="p-2 border-2 border-black bg-white hover:bg-neutral-50 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4 stroke-[3]" />
              </button>

              <button
                onClick={handleGoHome}
                className="p-2 border-2 border-black bg-white hover:bg-neutral-50 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                title="Home Directory"
              >
                <Home className="w-4 h-4 stroke-[3]" />
              </button>

              <button
                onClick={handleRefresh}
                className="p-2 border-2 border-black bg-white hover:bg-neutral-50 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                title="Hard Reload Frame"
              >
                <RefreshCw className="w-4 h-4 stroke-[3]" />
              </button>

              <div className="w-[2px] h-6 bg-black mx-1" />

              {/* Launcher link */}
              <a
                href={app.targetUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 border-2 border-black bg-white hover:bg-neutral-50 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1.5 cursor-pointer text-xs font-black uppercase tracking-wider"
                title="Open directly in new window"
              >
                <ExternalLink className="w-4 h-4 stroke-[3]" />
                <span className="hidden md:inline">Open in Browser</span>
              </a>
            </div>

            {/* Toolbar Minimizer */}
            <div>
              <button
                onClick={() => setShowToolbar(false)}
                className="p-2 border-2 border-black bg-white hover:bg-neutral-50 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
                title="Hide Shell Header"
              >
                <ChevronUp className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Embedded Application Frame Area */}
      <div className="flex-1 w-full bg-neutral-100 relative">
        {/* Floating Toggle button when header is hidden */}
        {!showToolbar && (
          <motion.button
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => setShowToolbar(true)}
            style={{ backgroundColor: app.themeColor }}
            className="absolute top-4 right-6 z-50 p-3 rounded-none text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 border-black hover:translate-x-[-1px] hover:translate-y-[-1px] active:translate-x-0 active:translate-y-0 active:shadow-none transition-all cursor-pointer"
            title="Show Shell Controls"
          >
            <ChevronDown className="w-5 h-5 stroke-[3]" />
          </motion.button>
        )}

        {/* Dynamic IFrame Core */}
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src={app.targetUrl}
          className="w-full h-full border-none"
          title={app.name}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; geolocation; camera; microphone"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
        />

        {/* Embedded assistance banner if iframe block detected (CORS warning) */}
        <div className="absolute bottom-6 left-6 right-6 bg-white p-5 rounded-none border-4 border-black text-xs text-black flex flex-col sm:flex-row items-center justify-between gap-4 pointer-events-auto shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] max-w-3xl mx-auto z-30">
          <div className="flex items-start gap-3 min-w-0">
            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="font-bold text-neutral-800">
              <span className="font-black uppercase text-black">Security Framework Prompt:</span> Some platforms (Google, Facebook, GitHub, etc.) prohibit frame embedding. If the wrapper frame is blank:
            </div>
          </div>
          <a
            href={app.targetUrl}
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2.5 border-2 border-black bg-black hover:bg-neutral-800 font-black uppercase tracking-wider text-white transition-all text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
          >
            <span>Open Original URL</span>
            <ExternalLink className="w-3.5 h-3.5 stroke-[3]" />
          </a>
        </div>
      </div>
    </div>
  );
}
