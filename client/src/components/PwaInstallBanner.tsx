import { X, Download } from "lucide-react";
import { usePwaInstall } from "@/hooks/usePwaInstall";

export default function PwaInstallBanner() {
  const { showBanner, install, dismiss } = usePwaInstall();

  if (!showBanner) return null;

  return (
    <div
      data-testid="pwa-install-banner"
      className="fixed top-0 left-0 right-0 z-[100] flex items-center gap-3 px-4 py-3 bg-[#1a3a2a] text-white shadow-lg"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
    >
      <img
        src="/icon-192.png"
        alt="App icon"
        className="h-10 w-10 rounded-xl flex-shrink-0"
        data-testid="img-pwa-icon"
      />
      <p className="flex-1 text-sm leading-tight" data-testid="text-pwa-message">
        <span className="font-semibold">Install Real Food Festival</span>
        <br />
        <span className="text-white/75 text-xs">Get a better experience on your phone</span>
      </p>
      <button
        data-testid="button-pwa-install"
        onClick={install}
        className="flex items-center gap-1.5 bg-white text-[#1a3a2a] text-sm font-semibold px-3 py-1.5 rounded-lg flex-shrink-0 hover:bg-white/90 active:scale-95 transition-all"
      >
        <Download className="h-4 w-4" />
        Install
      </button>
      <button
        data-testid="button-pwa-dismiss"
        onClick={dismiss}
        aria-label="Dismiss install banner"
        className="text-white/70 hover:text-white flex-shrink-0 p-1"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
}
