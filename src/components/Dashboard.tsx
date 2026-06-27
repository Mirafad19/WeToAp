import React, { useState, useEffect } from "react";
import {
  Globe,
  Smartphone,
  Laptop,
  Tablet,
  Download,
  Sparkles,
  Trash2,
  ExternalLink,
  Share2,
  Check,
  Loader2,
  Palette,
  Search,
  Plus,
  ArrowRight,
  Info,
  Shield,
  Zap,
} from "lucide-react";
import { AppConfig, AnalyzeResult } from "../types";
import { motion, AnimatePresence } from "motion/react";

export default function Dashboard() {
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [apps, setApps] = useState<AppConfig[]>([]);
  const [selectedApp, setSelectedApp] = useState<AppConfig | null>(null);

  // Builder States
  const [builderConfig, setBuilderConfig] = useState<Partial<AppConfig> | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingIcon, setGeneratingIcon] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const analysisSteps = [
    "Establishing secure gateway to remote host...",
    "Scanning HTML structure and reading meta elements...",
    "Gemini AI analyzing brand colors & category...",
    "Generating responsive shell parameters...",
    "Ready to wrap website!",
  ];

  // Fetch created apps
  const fetchApps = async () => {
    try {
      const res = await fetch("/api/apps");
      if (res.ok) {
        const data = await res.json();
        setApps(data);
      }
    } catch (err) {
      console.error("Failed to fetch apps:", err);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  // Trigger step animations during URL analysis
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (analyzing) {
      setAnalysisStep(0);
      interval = setInterval(() => {
        setAnalysisStep((prev) => {
          if (prev < analysisSteps.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [analyzing]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!res.ok) {
        throw new Error("Failed to analyze URL");
      }

      const data: AnalyzeResult = await res.json();
      setBuilderConfig({
        name: data.name,
        shortName: data.shortName,
        targetUrl: data.targetUrl,
        description: data.description,
        themeColor: data.themeColor,
        backgroundColor: data.backgroundColor,
        category: data.category,
        displayMode: "standalone",
        iconData: data.faviconUrl, // Starts with favicon URL
      });
    } catch (err) {
      console.error(err);
      // Fallback builderConfig if offline or endpoint errors
      setBuilderConfig({
        name: "My Web App",
        shortName: "WebApp",
        targetUrl: url,
        description: "Standalone installable web application",
        themeColor: "#3b82f6",
        backgroundColor: "#ffffff",
        category: "utilities",
        displayMode: "standalone",
        iconData: `https://www.google.com/s2/favicons?domain=${url}&sz=128`,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateAiIcon = async () => {
    if (!builderConfig?.name) return;
    setGeneratingIcon(true);
    try {
      const res = await fetch("/api/generate-icon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          appName: builderConfig.name,
        }),
      });

      if (!res.ok) throw new Error("AI Icon generation failed");
      const data = await res.json();
      if (data.iconData) {
        setBuilderConfig((prev) => prev ? { ...prev, iconData: data.iconData } : null);
      }
    } catch (err) {
      console.error(err);
      alert("AI Icon generation is only available with a valid GEMINI_API_KEY. Please verify key setup in Secrets.");
    } finally {
      setGeneratingIcon(false);
    }
  };

  const handleCreateApp = async () => {
    if (!builderConfig?.name || !builderConfig?.targetUrl) return;

    try {
      const res = await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(builderConfig),
      });

      if (res.ok) {
        const newApp = await res.json();
        setApps((prev) => [newApp, ...prev]);
        setBuilderConfig(null);
        setUrl("");
        setSelectedApp(newApp);
      } else {
        alert("Failed to wrap website. Please review input values.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteApp = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this converted app?")) return;

    try {
      const res = await fetch(`/api/apps/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setApps((prev) => prev.filter((a) => a.id !== id));
        if (selectedApp?.id === id) {
          setSelectedApp(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLink = (appId: string) => {
    const installUrl = `${window.location.origin}/install/${appId}`;
    navigator.clipboard.writeText(installUrl);
    setCopiedId(appId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const colorPresets = [
    "#3b82f6", // Blue
    "#10b981", // Emerald
    "#f59e0b", // Amber
    "#ef4444", // Red
    "#8b5cf6", // Purple
    "#ec4899", // Pink
    "#1f2937", // Dark Gray
    "#06b6d4", // Cyan
  ];

  const categories = [
    { value: "utilities", label: "Utility" },
    { value: "news", label: "News & Media" },
    { value: "social", label: "Social Networking" },
    { value: "productivity", label: "Productivity" },
    { value: "entertainment", label: "Entertainment" },
    { value: "shopping", label: "Shopping" },
    { value: "sports", label: "Sports" },
    { value: "finance", label: "Finance & Crypto" },
    { value: "education", label: "Education" },
    { value: "travel", label: "Travel & Navigation" },
    { value: "food", label: "Food & Drinks" },
  ];

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-blue-600 selection:text-white relative pb-12">
      {/* Structural background lines instead of organic glows */}
      <div className="absolute top-0 left-12 right-12 bottom-0 border-l border-r border-black/5 pointer-events-none" />

      {/* Header */}
      <header className="border-b-4 border-black bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-black flex items-center justify-center border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tighter uppercase text-black">
                WebToApp.io
              </h1>
              <p className="text-[10px] text-blue-600 font-black uppercase tracking-widest">PWA COMPILER v1.2</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full bg-blue-600 opacity-75"></span>
              <span className="relative inline-flex h-3 w-3 bg-blue-600"></span>
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-black">Secure Bridge Active</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        {/* Pitch Hero */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-4 inline-block">
              <span className="bg-black text-white text-[10px] px-3 py-1.5 uppercase font-bold tracking-[0.2em]">
                Universal Device Bridge
              </span>
            </div>
            <h2 className="text-5xl md:text-8xl font-black uppercase tracking-tighter text-black mb-6 leading-[0.85] text-center">
              Turn Any Website<br />Into a Native App.
            </h2>
            <p className="text-xl md:text-2xl font-medium max-w-2xl mx-auto mb-10 leading-snug text-neutral-700 italic">
              Create professional, standalone installations for every platform. Just paste a link and we'll handle the rest with standard{" "}
              <span className="underline decoration-4 decoration-blue-600 underline-offset-4 font-bold">W3C system manifests</span>, custom splash backgrounds, and high-definition compiled icons.
            </p>
          </motion.div>

          {/* Quick link entry */}
          <motion.form
            onSubmit={handleAnalyze}
            className="flex flex-col md:flex-row gap-0 max-w-2xl mx-auto bg-white rounded-none border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            <div className="flex-1 flex items-center gap-3 px-4 py-2 border-b-2 md:border-b-0 md:border-r-2 border-black">
              <Globe className="w-5 h-5 text-black shrink-0" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste website URL (e.g. news.ycombinator.com)"
                className="w-full bg-transparent border-none text-black placeholder-neutral-500 focus:outline-none focus:ring-0 text-base py-3 font-semibold"
                disabled={analyzing}
              />
            </div>
            <button
              type="submit"
              disabled={analyzing || !url.trim()}
              className="px-8 py-5 bg-blue-600 hover:bg-blue-500 font-black uppercase tracking-widest text-white text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Wrapping...</span>
                </>
              ) : (
                <>
                  <span>Compile URL</span>
                  <ArrowRight className="w-5 h-5 stroke-[3]" />
                </>
              )}
            </button>
          </motion.form>

          {/* Analysis overlay loading screen */}
          <AnimatePresence>
            {analyzing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 border-8 border-black"
              >
                <div className="max-w-md text-center">
                  <div className="relative w-28 h-28 mx-auto mb-8 bg-black border-4 border-black flex items-center justify-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                    <Globe className="w-12 h-12 text-white animate-pulse" />
                  </div>
                  <h3 className="text-3xl font-black uppercase tracking-tight text-black mb-3">Compiling Core Shell</h3>
                  <div className="h-8 overflow-hidden relative w-80 mx-auto border-t border-b border-black/25 py-1">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={analysisStep}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -20, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-xs font-bold uppercase tracking-wider text-blue-600 font-mono"
                      >
                        {analysisSteps[analysisStep]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Builder Studio Panel */}
        <AnimatePresence>
          {builderConfig && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 bg-gray-50 border-4 border-black p-6 md:p-8 rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden"
              id="builder-studio"
            >
              {/* Settings Form */}
              <div className="lg:col-span-7 space-y-6">
                <div className="border-b-2 border-black pb-4">
                  <span className="bg-black text-white text-[9px] px-2 py-0.5 uppercase font-bold tracking-widest mb-1.5 inline-block">
                    Studio Stage 02
                  </span>
                  <h3 className="text-3xl font-black uppercase tracking-tight text-black flex items-center gap-2">
                    Customization Studio
                  </h3>
                  <p className="text-sm font-semibold text-neutral-600 mt-1">
                    Fine-tune app shell parameters, brand accents, and installation meta tags.
                  </p>
                </div>

                <div className="space-y-5">
                  {/* Name Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">App Name</label>
                      <input
                        type="text"
                        value={builderConfig.name || ""}
                        onChange={(e) =>
                          setBuilderConfig((prev) => prev ? { ...prev, name: e.target.value } : null)
                        }
                        placeholder="e.g. Hacker News"
                        className="w-full bg-white border-2 border-black rounded-none px-4 py-3 text-black font-semibold text-sm focus:border-blue-600 focus:outline-none focus:ring-0"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">Short Launcher Name</label>
                      <input
                        type="text"
                        value={builderConfig.shortName || ""}
                        onChange={(e) =>
                          setBuilderConfig((prev) => prev ? { ...prev, shortName: e.target.value } : null)
                        }
                        maxLength={12}
                        placeholder="e.g. HackerNews"
                        className="w-full bg-white border-2 border-black rounded-none px-4 py-3 text-black font-semibold text-sm focus:border-blue-600 focus:outline-none focus:ring-0"
                      />
                    </div>
                  </div>

                  {/* Target URL (Read-only for accuracy) */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">Target Address</label>
                    <div className="flex items-center gap-2 bg-neutral-100 border-2 border-black rounded-none px-4 py-3 text-neutral-700 font-mono text-sm font-bold">
                      <Globe className="w-4 h-4 text-black shrink-0" />
                      <span className="truncate">{builderConfig.targetUrl}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">App Description</label>
                    <textarea
                      value={builderConfig.description || ""}
                      onChange={(e) =>
                        setBuilderConfig((prev) => prev ? { ...prev, description: e.target.value } : null)
                      }
                      rows={2}
                      placeholder="Enter what this app does..."
                      className="w-full bg-white border-2 border-black rounded-none px-4 py-3 text-black font-semibold text-sm focus:border-blue-600 focus:outline-none focus:ring-0 resize-none"
                    />
                  </div>

                  {/* Category & Display Mode */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">Category</label>
                      <select
                        value={builderConfig.category || "utilities"}
                        onChange={(e) =>
                          setBuilderConfig((prev) => prev ? { ...prev, category: e.target.value } : null)
                        }
                        className="w-full bg-white border-2 border-black rounded-none px-4 py-3 text-black font-semibold text-sm focus:border-blue-600 focus:outline-none focus:ring-0 cursor-pointer"
                      >
                        {categories.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">Display Mode</label>
                      <select
                        value={builderConfig.displayMode || "standalone"}
                        onChange={(e) =>
                          setBuilderConfig((prev) =>
                            prev ? { ...prev, displayMode: e.target.value as "standalone" | "minimal-ui" } : null
                          )
                        }
                        className="w-full bg-white border-2 border-black rounded-none px-4 py-3 text-black font-semibold text-sm focus:border-blue-600 focus:outline-none focus:ring-0 cursor-pointer"
                      >
                        <option value="standalone">Standalone (Native feel, no browser URL bar)</option>
                        <option value="minimal-ui">Minimal UI (Slight chrome header, easy navigation)</option>
                      </select>
                    </div>
                  </div>

                  {/* Color Adjustments */}
                  <div className="p-4 bg-white border-2 border-black rounded-none space-y-4">
                    <div className="flex items-center gap-2 text-sm font-black uppercase text-black">
                      <Palette className="w-4 h-4 text-black" />
                      <span>Branding and Accents</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xs font-bold text-neutral-700 mb-2 uppercase">Theme Color</span>
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={builderConfig.themeColor || "#3b82f6"}
                            onChange={(e) =>
                              setBuilderConfig((prev) => prev ? { ...prev, themeColor: e.target.value } : null)
                            }
                            className="w-10 h-10 rounded-none cursor-pointer bg-white border-2 border-black"
                          />
                          <div className="flex gap-1 flex-wrap">
                            {colorPresets.map((color) => (
                              <button
                                key={color}
                                type="button"
                                onClick={() =>
                                  setBuilderConfig((prev) => prev ? { ...prev, themeColor: color } : null)
                                }
                                style={{ backgroundColor: color }}
                                className="w-6 h-6 rounded-none border border-black hover:scale-110 hover:-translate-y-0.5 transition-all cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-bold text-neutral-700 mb-2 uppercase">Splash Background</span>
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={builderConfig.backgroundColor || "#ffffff"}
                            onChange={(e) =>
                              setBuilderConfig((prev) => prev ? { ...prev, backgroundColor: e.target.value } : null)
                            }
                            className="w-10 h-10 rounded-none cursor-pointer bg-white border-2 border-black"
                          />
                          <div className="flex gap-1">
                            {["#ffffff", "#0f172a", "#1e1e1e", "#f8fafc"].map((color) => (
                              <button
                                key={color}
                                type="button"
                                onClick={() =>
                                  setBuilderConfig((prev) => prev ? { ...prev, backgroundColor: color } : null)
                                }
                                style={{ backgroundColor: color }}
                                className="w-6 h-6 rounded-none border border-black hover:scale-110 hover:-translate-y-0.5 transition-all cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic AI Icon Generator */}
                  <div className="p-4 bg-white border-2 border-black rounded-none space-y-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center justify-between border-b border-black/10 pb-2">
                      <div className="flex items-center gap-2 text-sm font-black uppercase text-black">
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        <span>AI App Icon Generator</span>
                      </div>
                      <span className="text-[10px] bg-black text-white px-2 py-0.5 font-bold tracking-widest font-mono">
                        GEMINI 2.5
                      </span>
                    </div>

                    <p className="text-xs text-neutral-600 font-medium">
                      Standard web favicons can appear blurry on mobile launch screens. Describe a clean vector logo concept, and we'll compile a sharp, professional 512px icon block.
                    </p>

                    <div className="flex flex-col md:flex-row gap-2">
                      <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g. blue neon futuristic anchor logo, sleek glassmorphism"
                        className="flex-1 bg-white border-2 border-black rounded-none px-3 py-2 text-sm text-black font-semibold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateAiIcon}
                        disabled={generatingIcon}
                        className="px-4 py-2.5 bg-black hover:bg-neutral-800 disabled:opacity-50 text-white rounded-none text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {generatingIcon ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Drawing...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Generate</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex gap-1.5 flex-wrap">
                      {["glassmorphism logo", "isometric flat icon", "vintage stamp look", "3d gradient emblem"].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setAiPrompt(tag)}
                          className="text-[10px] px-2.5 py-1 rounded-none bg-neutral-100 border border-black text-black font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-black/10">
                  <button
                    type="button"
                    onClick={handleCreateApp}
                    className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                  >
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>Wrap & Publish Installer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderConfig(null)}
                    className="px-6 py-4 bg-white hover:bg-neutral-50 border-2 border-black text-black font-black uppercase tracking-widest transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Live Preview Device Frame */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center border-t-2 lg:border-t-0 lg:border-l-2 border-black pt-8 lg:pt-0 lg:pl-8">
                <span className="text-xs font-black uppercase tracking-widest text-black mb-4">Live App Mockup</span>

                {/* iPhone Simulator Shell (Neo-Brutalist Frame) */}
                <div className="relative w-72 h-[520px] bg-white rounded-none border-[8px] border-black p-3 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center overflow-hidden">
                  {/* Dynamic Splash Simulator */}
                  <div
                    style={{ backgroundColor: builderConfig.backgroundColor || "#ffffff" }}
                    className="w-full h-full rounded-none p-6 flex flex-col items-center justify-between relative transition-colors duration-500 border border-black/10"
                  >
                    {/* Top Status Indicators */}
                    <div className="w-full flex justify-between items-center px-1">
                      <span className="text-[10px] font-black font-mono uppercase" style={{ color: "#000" }}>9:41 AM</span>
                      <div className="w-16 h-3 rounded-none bg-black/15" />
                      <span className="text-[10px] font-black font-mono uppercase" style={{ color: "#000" }}>100%</span>
                    </div>

                    {/* Centered App Brand */}
                    <div className="flex flex-col items-center text-center space-y-4 my-auto">
                      {/* Dynamic Icon with hard shadow */}
                      <div className="w-24 h-24 rounded-none overflow-hidden bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative flex items-center justify-center">
                        {builderConfig.iconData ? (
                          builderConfig.iconData.startsWith("http") || builderConfig.iconData.startsWith("data:") ? (
                            <img
                              src={builderConfig.iconData}
                              alt="Custom PWA Icon"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-600 font-black text-white text-3xl uppercase">
                              {builderConfig.name?.charAt(0)}
                            </div>
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-blue-600 font-black text-white text-3xl uppercase">
                            {builderConfig.name?.charAt(0)}
                          </div>
                        )}
                      </div>

                      {/* Title */}
                      <div>
                        <h4 className="text-xl font-black uppercase tracking-tight text-black truncate max-w-[200px]">
                          {builderConfig.name || "App Name"}
                        </h4>
                        <p className="text-[11px] font-bold text-neutral-500 mt-1 truncate max-w-[200px] font-mono">
                          {builderConfig.targetUrl ? new URL(/^https?:\/\//i.test(builderConfig.targetUrl) ? builderConfig.targetUrl : `https://${builderConfig.targetUrl}`).hostname : "domain.com"}
                        </p>
                      </div>
                    </div>

                    {/* Progress Loader bar */}
                    <div className="w-2/3 h-2 bg-neutral-200 border border-black rounded-none overflow-hidden">
                      <div
                        style={{ backgroundColor: builderConfig.themeColor || "#3b82f6" }}
                        className="w-2/5 h-full rounded-none transition-all duration-300"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  <span className="text-xs font-black uppercase tracking-wider text-black">SPLASH SCREEN PREVIEW</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Existing Apps Shelf */}
        <div className="mt-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-4 border-b-2 border-black">
            <div>
              <h3 className="text-3xl font-black uppercase tracking-tight text-black">Wrapped Applications</h3>
              <p className="text-sm font-semibold text-neutral-600">Active sites converted and serving from this system.</p>
            </div>
            <span className="text-xs font-black uppercase tracking-widest text-black bg-white border-2 border-black px-4 py-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              {apps.length} APPS PUBLISHED
            </span>
          </div>

          {apps.length === 0 ? (
            <div className="text-center p-16 border-2 border-dashed border-black bg-neutral-50">
              <div className="w-16 h-16 bg-white border-2 border-black flex items-center justify-center mx-auto mb-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                <Globe className="w-8 h-8 text-black" />
              </div>
              <h4 className="text-xl font-black uppercase tracking-tight text-black">No apps compiled yet</h4>
              <p className="text-sm font-medium text-neutral-600 mt-2 max-w-sm mx-auto">
                Paste a website address in the link compilation box above to generate your first installer.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {apps.map((appItem) => (
                <motion.div
                  key={appItem.id}
                  onClick={() => setSelectedApp(appItem)}
                  className={`border-2 border-black p-5 rounded-none bg-white cursor-pointer transition-all flex flex-col justify-between h-52 relative overflow-hidden group ${
                    selectedApp?.id === appItem.id
                      ? "bg-gray-50/50 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -translate-x-0.5 -translate-y-0.5 ring-2 ring-blue-600"
                      : "shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-x-0.5 hover:-translate-y-0.5"
                  }`}
                  layout
                >
                  {/* Visual theme band */}
                  <div
                    style={{ backgroundColor: appItem.themeColor }}
                    className="absolute top-0 left-0 right-0 h-2 border-b border-black"
                  />

                  <div className="flex gap-4 mt-2">
                    {/* App logo fallback or graphic */}
                    <div className="w-14 h-14 rounded-none bg-white border-2 border-black overflow-hidden flex items-center justify-center shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      {appItem.hasIcon ? (
                        <img
                          src={`/api/icon/${appItem.id}`}
                          alt={appItem.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          style={{ backgroundColor: appItem.themeColor }}
                          className="w-full h-full flex items-center justify-center text-white font-black text-2xl uppercase"
                        >
                          {appItem.name.charAt(0)}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-black text-black text-lg truncate group-hover:text-blue-600 transition-colors uppercase tracking-tight">
                        {appItem.name}
                      </h4>
                      <p className="text-xs font-medium text-neutral-600 truncate mt-0.5 leading-normal">{appItem.description}</p>
                      <span className="inline-block px-2 py-0.5 mt-2 rounded-none bg-black text-white text-[9px] font-black uppercase tracking-widest">
                        {appItem.category}
                      </span>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between border-t border-black/10 pt-4 mt-4">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyLink(appItem.id);
                        }}
                        className="text-[10px] font-black uppercase tracking-widest px-2.5 py-2 border border-black bg-white hover:bg-black hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                        title="Copy Installer URL"
                      >
                        {copiedId === appItem.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      <a
                        href={`/install/${appItem.id}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[10px] font-black uppercase tracking-widest px-2.5 py-2 border border-black bg-blue-600 hover:bg-blue-500 text-white transition-all flex items-center gap-1 cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] animate-none"
                      >
                        <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Install Page</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteApp(appItem.id, e)}
                      className="p-1.5 rounded-none border border-black hover:bg-red-50 text-neutral-700 hover:text-red-600 transition-colors cursor-pointer"
                      title="Delete App Wrapper"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Feature Explanation Cards */}
        <div className="mt-24 border-t-2 border-black pt-12">
          <h3 className="text-3xl font-black text-center text-black uppercase tracking-tight mb-12">How Does Browser Compilation Work?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white border-2 border-black p-6 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-4">
              <div className="w-12 h-12 bg-black text-white flex items-center justify-center border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-black uppercase tracking-tight text-black">1. Secure Sandboxed Shell</h4>
              <p className="text-sm font-medium text-neutral-700 leading-relaxed">
                We load your chosen target webpage inside an ultra-responsive application sandboxed frame, which locks viewport scaling, handles cache headers, and optimizes navigation.
              </p>
            </div>

            <div className="bg-white border-2 border-black p-6 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-4">
              <div className="w-12 h-12 bg-black text-white flex items-center justify-center border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-black uppercase tracking-tight text-black">2. Active Manifest Synthesis</h4>
              <p className="text-sm font-medium text-neutral-700 leading-relaxed">
                Each compiler bundle writes a customized standard PWA manifest file at build-time. This declares the launcher short names, display profiles, themes, and dynamic app launch configurations.
              </p>
            </div>

            <div className="bg-white border-2 border-black p-6 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-4">
              <div className="w-12 h-12 bg-black text-white flex items-center justify-center border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <Download className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-black uppercase tracking-tight text-black">3. Unified PWA Installer</h4>
              <p className="text-sm font-medium text-neutral-700 leading-relaxed">
                When users load your wrapper landing link, our installer automatically synchronizes standard web trigger prompts to provide direct home screen placement across major mobile and desktop OSs.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-4 border-black mt-24 py-12 bg-white text-black relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-600 text-center md:text-left">
            &copy; 2026 WebToApp Converter Studio. Built with React, Vite, Express, and Gemini.
          </p>
          <div className="flex items-center gap-6 text-xs font-black uppercase tracking-widest">
            <span>STABLE CHANNEL</span>
            <span>&bull;</span>
            <span>PWA CERTIFIED</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
