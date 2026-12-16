import { RefreshCw, WifiOff } from "lucide-react";
import type { ConnectionStatus } from "../hooks/useRoomConnection";
import { useI18n } from "../i18n/I18nContext";

interface ConnectionBannerProps {
  status: ConnectionStatus;
  onReconnect: () => void;
}

export function ConnectionBanner({
  status,
  onReconnect,
}: ConnectionBannerProps) {
  const { t } = useI18n();

  if (status !== "reconnecting" && status !== "disconnected") {
    return null;
  }

  return (
    <div className="border-b border-amber-400/35 bg-amber-950/95 px-4 py-2 text-xs text-amber-100 md:bg-amber-950/85 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          {status === "reconnecting" ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-300" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-crimson-300" />
          )}
          <span>
            {status === "reconnecting"
              ? t("conn.reconnecting")
              : t("conn.disconnected")}
          </span>
        </div>

        <button
          type="button"
          onClick={onReconnect}
          className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/25"
        >
          {t("conn.retry")}
        </button>
      </div>
    </div>
  );
}
