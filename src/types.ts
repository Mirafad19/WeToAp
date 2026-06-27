export interface AppConfig {
  id: string;
  name: string;
  shortName: string;
  targetUrl: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  iconData: string; // Base64 data url or fallback SVG
  category: string;
  displayMode: "standalone" | "minimal-ui";
  createdAt: string;
  hasIcon?: boolean;
}

export interface AnalyzeResult {
  name: string;
  shortName: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  category: string;
  targetUrl: string;
  faviconUrl: string;
}
