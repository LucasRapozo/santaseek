import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  EyeOff,
  HelpCircle,
  PlusCircle,
  Search,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { JoinIntent } from "../../shared/types";
import { PROPS } from "../data/props";
import { useI18n } from "../i18n/I18nContext";
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from "../utils/roomCode";

interface HomeScreenProps {
  initialInviteCode: string | null;
  playerName: string;
  propId: string;
  externalError?: string | null;
  onClearExternalError?: () => void;
  onChangeProfile: (name: string, propId: string) => void;
  onEnterRoom: (code: string, intent: JoinIntent) => void;
  onOpenHowToPlay: () => void;
}

export function HomeScreen({
  initialInviteCode,
  playerName,
  propId,
  externalError = null,
  onClearExternalError,
  onChangeProfile,
  onEnterRoom,
  onOpenHowToPlay,
}: HomeScreenProps) {
  const { locale, t } = useI18n();
  const [joinCode, setJoinCode] = useState(initialInviteCode ?? "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ensureValidName = (): boolean => {
    if (!playerName.trim()) {
      setErrorMsg(t("home.missingName"));
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleCreateRoom = () => {
    onClearExternalError?.();
    if (!ensureValidName()) return;
    onEnterRoom(generateRoomCode(), "create");
  };

  const handleJoinInvited = () => {
    onClearExternalError?.();
    if (!initialInviteCode || !ensureValidName()) return;
    onEnterRoom(initialInviteCode, "join");
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    onClearExternalError?.();
    if (!ensureValidName()) return;
    const normalized = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(normalized)) {
      setErrorMsg(t("home.invalidCode"));
      return;
    }
    onEnterRoom(normalized, "join");
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-8 sm:py-10">
      {externalError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-crimson-400/50 bg-crimson-950/95 px-4 py-3 text-sm font-semibold text-crimson-100 shadow-lg md:bg-crimson-500/20 md:backdrop-blur-md"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-crimson-300" />
            <span className="break-words">{externalError}</span>
          </div>
          {onClearExternalError && (
            <button
              type="button"
              onClick={onClearExternalError}
              aria-label={t("common.close")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-crimson-200/80 transition hover:bg-white/10 hover:text-snow-50"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Hero Section */}
      <section className="relative min-w-0 overflow-hidden rounded-3xl border border-gold-400/25 bg-pine-900/95 p-6 shadow-2xl md:bg-gradient-to-br md:from-pine-900/95 md:via-pine-900/80 md:to-pine-800/90 md:backdrop-blur-md sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 hidden h-60 w-60 rounded-full bg-crimson-500/15 blur-3xl md:block" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 hidden h-60 w-60 rounded-full bg-gold-400/10 blur-3xl md:block" />

        <div className="relative flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-semibold text-gold-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("home.badge")}</span>
            </div>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-gold-400/35 bg-pine-950/75 px-3.5 py-1 text-xs font-bold text-gold-300 transition hover:border-gold-400 hover:bg-pine-800 hover:text-snow-50"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{t("howToPlay.btn")}</span>
            </button>
          </div>

          <div className="max-w-2xl">
            <h1 className="font-display text-3xl leading-tight font-bold text-snow-50 sm:text-5xl">
              {t("home.headline")}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-snow-50/75 sm:text-base">
              {t("home.description")}
            </p>
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-snow-50/10 bg-pine-950/55 p-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-gold-300">
                <EyeOff className="h-4 w-4" />
                <span>{t("home.step1Title")}</span>
              </div>
              <p className="mt-1 text-xs text-snow-50/70">
                {t("home.step1Desc")}
              </p>
            </div>
            <div className="rounded-2xl border border-snow-50/10 bg-pine-950/55 p-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-crimson-300">
                <Search className="h-4 w-4" />
                <span>{t("home.step2Title")}</span>
              </div>
              <p className="mt-1 text-xs text-snow-50/70">
                {t("home.step2Desc")}
              </p>
            </div>
            <div className="rounded-2xl border border-snow-50/10 bg-pine-950/55 p-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Trophy className="h-4 w-4" />
                <span>{t("home.step3Title")}</span>
              </div>
              <p className="mt-1 text-xs text-snow-50/70">
                {t("home.step3Desc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Profile + Actions Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Player Profile Card */}
        <section className="min-w-0 rounded-3xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md lg:col-span-6 sm:p-6">
          <h2 className="font-display text-xl font-bold text-snow-50">
            {t("home.profileTitle")}
          </h2>

          <div className="mt-4">
            <label
              htmlFor="home-nickname"
              className="block text-xs font-semibold tracking-wide text-snow-50/70 uppercase"
            >
              {t("home.nicknameLabel")}
            </label>
            <input
              id="home-nickname"
              type="text"
              maxLength={20}
              value={playerName}
              onChange={(e) => {
                setErrorMsg(null);
                onClearExternalError?.();
                onChangeProfile(e.target.value, propId);
              }}
              placeholder={t("home.nicknamePlaceholder")}
              className="mt-1.5 w-full rounded-xl border border-snow-50/15 bg-pine-950/80 px-3.5 py-2.5 text-sm font-medium text-snow-50 outline-none transition placeholder:text-snow-50/35 focus:border-gold-400"
            />
          </div>

          <div className="mt-5">
            <span className="block text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
              {t("home.propLabel")}
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {PROPS.map((prop) => {
                const selected = prop.id === propId;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => onChangeProfile(playerName, prop.id)}
                    title={prop.name[locale]}
                    className={`group flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 transition-none md:transition-colors ${
                      selected
                        ? "border-gold-400 bg-[#2f2b18] md:shadow-md md:shadow-gold-400/10"
                        : "border-snow-50/10 bg-pine-950/85 hover:border-snow-50/30 hover:bg-pine-800/70"
                    }`}
                  >
                    <img
                      src={prop.imageUrl}
                      alt={prop.name[locale]}
                      className="h-9 w-9 object-contain md:transition-transform md:group-hover:scale-110"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <p className="mt-4 rounded-xl border border-crimson-400/40 bg-crimson-500/15 px-3 py-2 text-xs font-semibold text-crimson-200">
              {errorMsg}
            </p>
          )}
        </section>

        {/* Room Actions Column */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-6">
          {initialInviteCode && (
            <section className="rounded-3xl border border-gold-400/50 bg-pine-900/95 p-5 shadow-xl md:bg-gradient-to-r md:from-crimson-500/20 md:to-gold-400/15 md:backdrop-blur-md">
              <p className="text-sm font-semibold text-gold-300">
                {t("home.joinInvitedTitle", { code: initialInviteCode })}
              </p>
              <button
                type="button"
                onClick={handleJoinInvited}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-crimson-500 px-5 py-3 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400"
              >
                <span>{t("home.joinInvitedBtn", { code: initialInviteCode })}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-2.5 text-center text-xs text-snow-50/60">
                {t("home.orCreateOther")}
              </p>
            </section>
          )}

          <section className="rounded-3xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md sm:p-6">
            <h2 className="font-display text-xl font-bold text-snow-50">
              {t("home.createTitle")}
            </h2>
            <p className="mt-1 text-xs text-snow-50/70">
              {t("home.createDesc")}
            </p>
            <button
              type="button"
              onClick={handleCreateRoom}
              className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-crimson-500 px-5 py-3 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400"
            >
              <PlusCircle className="h-4.5 w-4.5" />
              <span>{t("home.createBtn")}</span>
            </button>
          </section>

          <section className="rounded-3xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md sm:p-6">
            <h2 className="font-display text-xl font-bold text-snow-50">
              {t("home.joinTitle")}
            </h2>
            <p className="mt-1 text-xs text-snow-50/70">
              {t("home.joinDesc")}
            </p>
            <form onSubmit={handleJoinSubmit} className="mt-4 flex gap-2.5">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => {
                  setErrorMsg(null);
                  onClearExternalError?.();
                  setJoinCode(normalizeRoomCode(e.target.value));
                }}
                placeholder={t("home.codePlaceholder")}
                className="min-w-0 flex-1 rounded-xl border border-snow-50/15 bg-pine-950/80 px-3.5 py-2.5 font-mono text-base font-bold tracking-widest text-snow-50 uppercase outline-none transition placeholder:text-snow-50/30 focus:border-gold-400"
              />
              <button
                type="submit"
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-gold-400/50 bg-gold-400/15 px-5 py-2.5 text-sm font-bold text-gold-300 transition hover:bg-gold-400/25"
              >
                <span>{t("home.joinBtn")}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
