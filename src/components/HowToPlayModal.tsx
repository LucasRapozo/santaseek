import { useEffect } from "react";
import {
  EyeOff,
  Heart,
  HelpCircle,
  Megaphone,
  Moon,
  Search,
  Snowflake,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { useI18n } from "../i18n/I18nContext";

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ isOpen, onClose }: HowToPlayModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 md:backdrop-blur-xs sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-gold-400/30 bg-pine-900 p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/40 bg-crimson-500/20 text-gold-300">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="how-to-play-title"
                className="font-display text-xl font-bold text-snow-50 sm:text-2xl"
              >
                {t("howToPlay.title")}
              </h2>
              <p className="text-xs text-snow-50/70 sm:text-sm">
                {t("howToPlay.subtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-snow-50/15 bg-pine-950/70 text-snow-50/80 transition hover:border-gold-400/45 hover:text-snow-50"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-300 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t("howToPlay.stepsHeading")}</span>
          </h3>

          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-snow-50/12 bg-pine-950/75 p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-gold-300">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{t("howToPlay.step1Title")}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.step1Desc")}
              </p>
            </div>

            <div className="rounded-2xl border border-snow-50/12 bg-pine-950/75 p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-crimson-300">
                <EyeOff className="h-4 w-4 shrink-0" />
                <span>{t("howToPlay.step2Title")}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.step2Desc")}
              </p>
            </div>

            <div className="rounded-2xl border border-snow-50/12 bg-pine-950/75 p-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <Search className="h-4 w-4 shrink-0" />
                <span>{t("howToPlay.step3Title")}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.step3Desc")}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-300 uppercase">
            <Trophy className="h-3.5 w-3.5" />
            <span>{t("howToPlay.mechanicsHeading")}</span>
          </h3>

          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-crimson-400/25 bg-pine-950/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-crimson-300 sm:text-sm">
                <Heart className="h-4 w-4 shrink-0 fill-crimson-500 text-crimson-400" />
                <span>{t("howToPlay.livesTitle")}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.livesDesc")}
              </p>
            </div>

            <div className="rounded-2xl border border-sky-300/25 bg-pine-950/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-200 sm:text-sm">
                <Snowflake className="h-4 w-4 shrink-0 text-sky-300" />
                <span>{t("howToPlay.blizzardTitle")}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.blizzardDesc")}
              </p>
            </div>

            <div className="rounded-2xl border border-gold-400/25 bg-pine-950/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-gold-300 sm:text-sm">
                <Megaphone className="h-4 w-4 shrink-0 text-gold-300" />
                <span>{t("howToPlay.tauntTitle")}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.tauntDesc")}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-300/25 bg-pine-950/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200 sm:text-sm">
                <Moon className="h-4 w-4 shrink-0 text-gold-300" />
                <span>{t("howToPlay.blackoutTitle")}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-snow-50/75">
                {t("howToPlay.blackoutDesc")}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 w-full items-center justify-center rounded-xl bg-crimson-500 px-5 py-2.5 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 sm:w-auto"
          >
            {t("howToPlay.gotIt")}
          </button>
        </div>
      </div>
    </div>
  );
}
