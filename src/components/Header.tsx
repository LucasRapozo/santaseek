import { useState } from "react";
import {
  Check,
  Copy,
  Globe,
  HelpCircle,
  Link2,
  LogOut,
  Snowflake,
  TreePine,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { buildInviteUrl } from "../utils/roomCode";
import { MusicPopover } from "./MusicPopover";

interface HeaderProps {
  roomCode: string | null;
  isMuted: boolean;
  onToggleMute: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  onOpenHowToPlay: () => void;
  onLeaveRoom: () => void;
}

export function Header({
  roomCode,
  isMuted,
  onToggleMute,
  snowEnabled,
  onToggleSnow,
  onOpenHowToPlay,
  onLeaveRoom,
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard API fallback not needed if blocked.
    }
  };

  const handleCopyInvite = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(buildInviteUrl(roomCode));
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // Clipboard API fallback not needed if blocked.
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gold-400/15 bg-pine-950/95 md:bg-pine-950/85 md:backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1.5 px-2 sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-400/40 bg-crimson-500/20 text-gold-300 shadow-inner">
            <TreePine className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 leading-tight">
            <span
              className={`font-display text-lg font-bold tracking-tight text-snow-50 ${
                roomCode ? "hidden sm:inline" : "inline"
              }`}
            >
              {t("app.title")}
            </span>
            <span className="hidden text-xs text-snow-50/55 lg:ml-2.5 lg:inline">
              {t("app.subtitle")}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {roomCode && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex min-h-8 items-center gap-1 rounded-lg border border-gold-400/35 bg-pine-900/90 px-1.5 py-1 text-[11px] font-semibold text-gold-300 transition hover:border-gold-400/60 hover:bg-pine-800 sm:min-h-9 sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-xs"
                title={copiedCode ? t("header.codeCopied") : t("header.copyCode")}
              >
                <span className="hidden text-snow-50/60 sm:inline">
                  {t("header.roomLabel")}:
                </span>
                <span className="font-mono tracking-wider text-snow-50">
                  {roomCode}
                </span>
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-gold-300" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-lg border border-gold-400/30 bg-pine-900/90 p-1.5 text-xs font-semibold text-gold-300 transition hover:border-gold-400/60 hover:bg-pine-800 sm:min-h-9 sm:min-w-9 sm:px-2"
                title={copiedInvite ? t("header.copied") : t("header.copyInvite")}
                aria-label={t("header.copyInvite")}
              >
                {copiedInvite ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-gold-300" />
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenHowToPlay}
            title={t("header.howToPlay")}
            aria-label={t("header.howToPlay")}
            className="flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-snow-50/15 bg-pine-900/70 p-1.5 text-gold-300 transition hover:border-gold-400/45 hover:text-snow-50 sm:min-h-9 sm:min-w-9"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <MusicPopover />

          <button
            type="button"
            onClick={onToggleSnow}
            title={snowEnabled ? t("header.snowOn") : t("header.snowOff")}
            className={`flex min-h-8 min-w-8 items-center justify-center rounded-lg border p-1.5 transition sm:min-h-9 sm:min-w-9 ${
              snowEnabled
                ? "border-sky-300/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                : "border-snow-50/15 bg-pine-900/70 text-snow-50/50 hover:text-snow-50"
            }`}
          >
            <Snowflake className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? t("header.unmute") : t("header.mute")}
            className={`flex min-h-8 min-w-8 items-center justify-center rounded-lg border p-1.5 transition sm:min-h-9 sm:min-w-9 ${
              isMuted
                ? "border-crimson-400/35 bg-crimson-500/15 text-crimson-300 hover:bg-crimson-500/25"
                : "border-snow-50/15 bg-pine-900/70 text-snow-50/80 hover:text-snow-50"
            }`}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === "pt" ? "en" : "pt")}
            className="flex min-h-8 items-center gap-1 rounded-lg border border-snow-50/15 bg-pine-900/70 px-1.5 py-1 text-[11px] font-semibold text-snow-50/85 transition hover:border-gold-400/40 hover:text-snow-50 sm:min-h-9 sm:px-2 sm:py-1.5 sm:text-xs"
          >
            <Globe className="hidden h-3.5 w-3.5 text-gold-300 min-[400px]:inline" />
            <span>{locale.toUpperCase()}</span>
          </button>

          {roomCode && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex min-h-8 items-center gap-1 rounded-lg border border-crimson-400/30 bg-crimson-500/15 px-2 py-1 text-xs font-semibold text-crimson-200 transition hover:bg-crimson-500/30 sm:min-h-9 sm:px-2.5 sm:py-1.5"
              title={t("header.leave")}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("header.leave")}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
