import { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Crown,
  Heart,
  Map as MapIcon,
  Minus,
  Moon,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Sparkles,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import {
  GAME_CONSTANTS,
  type DecoyCountPerProp,
  type RoomSettings,
  type RoomStateSnapshot,
  type SeekerMode,
} from "../../shared/types";
import { MAPS } from "../data/maps";
import { PROPS, getPropById } from "../data/props";
import { useLobbyMapPreviews } from "../hooks/useProceduralMap";
import { useI18n } from "../i18n/I18nContext";
import { buildInviteUrl } from "../utils/roomCode";

interface LobbyScreenProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  onUpdateProfile: (patch: { name?: string; propId?: string }) => void;
  onUpdateName: (name: string) => void;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onStartGame: () => void;
}

const HIDING_DURATIONS = [20, 35, 50, 60];
const SEEKING_DURATIONS = [60, 90, 120, 180];
const ROUND_PRESETS: Array<number | null> = [null, 3, 5, 10];
const SEEKER_LIVES_OPTIONS: Array<number | null> = [1, 2, 3, 4, 5, null];
const BLACKOUT_OPTIONS = [0, 10, 15, 20, 30];
const DECOY_DENSITY_OPTIONS: DecoyCountPerProp[] = [7, 9, 11];

export function LobbyScreen({
  roomState,
  playerId,
  onUpdateProfile,
  onUpdateName,
  onUpdateSettings,
  onStartGame,
}: LobbyScreenProps) {
  const { locale, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const mapPreviews = useLobbyMapPreviews(MAPS);

  const me = roomState.players.find((p) => p.id === playerId);
  const isHost = me?.isHost ?? false;
  const connectedCount = roomState.players.filter((p) => p.connected).length;
  const canStart = isHost && connectedCount >= GAME_CONSTANTS.MIN_PLAYERS_TO_START;

  const isCustomRounds =
    roomState.settings.maxRounds !== null &&
    ![3, 5, 10].includes(roomState.settings.maxRounds);

  const [customRoundsOpen, setCustomRoundsOpen] = useState(isCustomRounds);
  const [customRoundsInput, setCustomRoundsInput] = useState(() =>
    isCustomRounds && roomState.settings.maxRounds !== null
      ? String(roomState.settings.maxRounds)
      : "7"
  );

  useEffect(() => {
    if (isCustomRounds && roomState.settings.maxRounds !== null) {
      setCustomRoundsOpen(true);
      setCustomRoundsInput(String(roomState.settings.maxRounds));
    } else if (!isHost) {
      setCustomRoundsOpen(false);
    }
  }, [isCustomRounds, isHost, roomState.settings.maxRounds]);

  const applyCustomRounds = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      setCustomRoundsInput(String(roomState.settings.maxRounds ?? 7));
      return;
    }
    const clamped = Math.min(
      GAME_CONSTANTS.MAX_CUSTOM_ROUNDS,
      Math.max(GAME_CONSTANTS.MIN_CUSTOM_ROUNDS, parsed)
    );
    setCustomRoundsInput(String(clamped));
    onUpdateSettings({ maxRounds: clamped });
  };

  const stepCustomRounds = (delta: number) => {
    if (!isHost) return;
    const currentParsed = Number.parseInt(customRoundsInput, 10);
    const base = Number.isFinite(currentParsed)
      ? currentParsed
      : (roomState.settings.maxRounds ?? 7);
    const next = Math.min(
      GAME_CONSTANTS.MAX_CUSTOM_ROUNDS,
      Math.max(GAME_CONSTANTS.MIN_CUSTOM_ROUNDS, base + delta)
    );
    setCustomRoundsInput(String(next));
    onUpdateSettings({ maxRounds: next });
  };

  const parsedCustomRounds = Number.parseInt(customRoundsInput, 10);
  const currentCustomRoundsValue = Number.isFinite(parsedCustomRounds)
    ? parsedCustomRounds
    : (roomState.settings.maxRounds ?? 7);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(roomState.roomCode));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  };

  const startNameEdit = () => {
    setNameDraft(me?.name ?? "");
    setNameError(null);
    setEditingName(true);
  };

  const cancelNameEdit = () => {
    setEditingName(false);
    setNameError(null);
  };

  const commitNameEdit = () => {
    const trimmed = nameDraft.trim().replace(/\s+/g, " ");
    if (
      trimmed.length < 1 ||
      trimmed.length > GAME_CONSTANTS.MAX_NAME_LENGTH
    ) {
      setNameError(t("profile.nameInvalid"));
      return;
    }
    onUpdateName(trimmed);
    setEditingName(false);
    setNameError(null);
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-3 py-5 sm:px-5 sm:py-6">
      {/* Top Invite Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold-400/25 bg-pine-900/95 px-5 py-4 shadow-xl md:bg-pine-900/85 md:backdrop-blur-md">
        <div>
          <span className="text-xs font-semibold tracking-wider text-gold-300/85 uppercase">
            {t("lobby.roomCode")}
          </span>
          <div className="mt-0.5 flex items-center gap-3">
            <span className="font-mono text-2xl font-bold tracking-[0.2em] text-snow-50 sm:text-3xl">
              {roomState.roomCode}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyInvite}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-gold-400/45 bg-gold-400/15 px-4 py-2.5 text-sm font-bold text-gold-300 transition hover:bg-gold-400/25"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              <span>{t("lobby.copied")}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>{t("lobby.copyLink")}</span>
            </>
          )}
        </button>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Prop Picker + Players List */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {/* Prop Picker */}
          <section className="rounded-2xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md">
            <h2 className="font-display text-lg font-bold text-snow-50">
              {t("lobby.chooseProp")}
            </h2>
            <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {PROPS.map((prop) => {
                const isMine = me?.propId === prop.id;
                const owners = roomState.players.filter(
                  (p) => p.propId === prop.id
                );
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => onUpdateProfile({ propId: prop.id })}
                    className={`relative flex flex-col items-center gap-1.5 rounded-xl border-2 p-2.5 text-center transition-none md:transition-colors ${
                      isMine
                        ? "border-gold-400 bg-[#2f2b18] md:shadow-md md:shadow-gold-400/10"
                        : "border-snow-50/10 bg-pine-950/85 hover:border-snow-50/30 hover:bg-pine-800/60"
                    }`}
                  >
                    <img
                      src={prop.imageUrl}
                      alt={prop.name[locale]}
                      className="h-10 w-10 object-contain"
                    />
                    <span className="line-clamp-1 text-[11px] font-medium text-snow-50/85">
                      {prop.name[locale]}
                    </span>
                    {owners.length > 0 && (
                      <div className="absolute top-1.5 right-1.5 flex -space-x-1">
                        {owners.slice(0, 3).map((owner) => (
                          <span
                            key={owner.id}
                            title={owner.name}
                            className={`h-2.5 w-2.5 rounded-full border border-pine-950 ${
                              owner.id === playerId
                                ? "bg-gold-400"
                                : "bg-emerald-400"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Players List */}
          <section className="rounded-2xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-snow-50">
                <Users className="h-4.5 w-4.5 text-gold-300" />
                <span>
                  {t("lobby.playersTitle")} ({roomState.players.length})
                </span>
              </h2>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {roomState.players.map((player) => {
                const prop = getPropById(player.propId);
                const isSelf = player.id === playerId;
                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                      isSelf
                        ? "border-gold-400/40 bg-[#242317]"
                        : "border-snow-50/10 bg-pine-950/85"
                    } ${!player.connected ? "opacity-55" : ""}`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <img
                        src={prop.imageUrl}
                        alt={prop.name[locale]}
                        className="h-8 w-8 shrink-0 object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        {isSelf && editingName ? (
                          <div>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                commitNameEdit();
                              }}
                              className="flex items-center gap-1"
                            >
                              <input
                                type="text"
                                autoFocus
                                maxLength={GAME_CONSTANTS.MAX_NAME_LENGTH}
                                value={nameDraft}
                                onChange={(e) => {
                                  setNameDraft(e.target.value);
                                  if (nameError) setNameError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") {
                                    e.preventDefault();
                                    cancelNameEdit();
                                  }
                                }}
                                aria-label={t("home.nicknameLabel")}
                                className="min-w-0 flex-1 rounded-lg border border-gold-400/60 bg-pine-950 px-2 py-1 text-xs font-semibold text-snow-50 outline-none focus:border-gold-400"
                              />
                              <button
                                type="submit"
                                title={t("profile.saveName")}
                                aria-label={t("profile.saveName")}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-400/45 bg-emerald-500/20 text-emerald-300 transition hover:bg-emerald-500/35"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={cancelNameEdit}
                                title={t("profile.cancelEdit")}
                                aria-label={t("profile.cancelEdit")}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-snow-50/15 bg-pine-900 text-snow-50/75 transition hover:border-crimson-400/50 hover:text-crimson-200"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </form>
                            {nameError && (
                              <p className="mt-1 text-[10px] font-medium text-crimson-300">
                                {nameError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-snow-50">
                                {player.name}
                              </span>
                              {player.isHost && (
                                <span
                                  title={t("lobby.host")}
                                  className="inline-flex items-center gap-0.5 rounded bg-gold-400/20 px-1.5 py-0.5 text-[10px] font-bold text-gold-300"
                                >
                                  <Crown className="h-3 w-3" />
                                </span>
                              )}
                              {isSelf && (
                                <>
                                  <span className="rounded bg-snow-50/10 px-1.5 py-0.5 text-[10px] font-semibold text-snow-50/75">
                                    {t("lobby.you")}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={startNameEdit}
                                    title={t("profile.editName")}
                                    aria-label={t("profile.editName")}
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-snow-50/10 bg-pine-900/90 text-gold-300/85 transition hover:border-gold-400/50 hover:text-gold-300"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                </>
                              )}
                            </div>
                            <span className="text-[11px] text-snow-50/55">
                              {prop.name[locale]}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {!player.connected && (
                        <WifiOff
                          className="h-3.5 w-3.5 text-crimson-300"
                          aria-label={t("lobby.offline")}
                        />
                      )}
                      {player.score > 0 && (
                        <span className="rounded-lg bg-pine-800 px-2 py-0.5 text-xs font-bold text-gold-300">
                          {t("lobby.pts", { score: player.score })}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Match Settings + Start */}
        <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <section className="flex flex-1 flex-col justify-between gap-5 rounded-2xl border border-snow-50/12 bg-pine-900/95 p-5 shadow-xl md:bg-pine-900/80 md:backdrop-blur-md">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-snow-50">
                  <MapIcon className="h-4.5 w-4.5 text-gold-300" />
                  <span>{t("lobby.settingsTitle")}</span>
                </h2>
                {!isHost && (
                  <span className="rounded-full border border-snow-50/15 bg-pine-950/60 px-2.5 py-0.5 text-[11px] text-snow-50/65">
                    {t("lobby.readOnlyHint")}
                  </span>
                )}
              </div>

              {/* Map Picker */}
              <div>
                <span className="text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  {t("lobby.mapLabel")}
                </span>
                <div className="mt-2 grid gap-2.5">
                  {MAPS.map((map) => {
                    const selected = roomState.settings.mapId === map.id;
                    return (
                      <button
                        key={map.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({
                            mapId: map.id,
                            mapAspectRatio: map.aspectRatio,
                          })
                        }
                        className={`flex items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-none md:transition-colors ${
                          selected
                            ? "border-gold-400 bg-[#2f2b18]"
                            : "border-snow-50/10 bg-pine-950/85 hover:border-snow-50/25"
                        } ${!isHost ? "cursor-default" : ""}`}
                      >
                        <img
                          src={mapPreviews[map.id] ?? map.imageUrl}
                          alt={map.name[locale]}
                          className="h-16 w-24 shrink-0 rounded-lg border border-snow-50/15 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-snow-50">
                              {map.name[locale]}
                            </span>
                            <span className="shrink-0 rounded-full border border-gold-400/30 bg-pine-900 px-2 py-0.5 text-[10px] font-semibold text-gold-300">
                              {t(`lobby.difficulty.${map.difficulty}`)}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-snow-50/65">
                            {map.description[locale]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Hiding Duration */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{t("lobby.hidingTime")}</span>
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {HIDING_DURATIONS.map((sec) => {
                    const active = roomState.settings.hidingDuration === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({ hidingDuration: sec })
                        }
                        className={`rounded-xl border-2 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Seeking Duration */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{t("lobby.seekingTime")}</span>
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {SEEKING_DURATIONS.map((sec) => {
                    const active = roomState.settings.seekingDuration === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({ seekingDuration: sec })
                        }
                        className={`rounded-xl border-2 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Seeker Mode */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>{t("lobby.seekerMode")}</span>
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(["sequential", "random"] as SeekerMode[]).map((mode) => {
                    const active = roomState.settings.seekerMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ seekerMode: mode })}
                        className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {t(`lobby.mode.${mode}`)}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Max Rounds */}
              <div>
                <span className="text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  {t("lobby.maxRounds")}
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ROUND_PRESETS.map((count) => {
                    const active =
                      !customRoundsOpen &&
                      roomState.settings.maxRounds === count;
                    return (
                      <button
                        key={count === null ? "free" : count}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          setCustomRoundsOpen(false);
                          onUpdateSettings({ maxRounds: count });
                        }}
                        className={`min-h-9 min-w-[3.25rem] flex-1 whitespace-nowrap rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {count === null ? t("lobby.roundsFree") : count}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      const nextOpen = !customRoundsOpen;
                      setCustomRoundsOpen(nextOpen);
                      if (nextOpen) {
                        applyCustomRounds(customRoundsInput || "7");
                      }
                    }}
                    className={`min-h-9 flex-1 whitespace-nowrap rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-none md:transition-colors ${
                      customRoundsOpen || isCustomRounds
                        ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                        : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                    } disabled:cursor-default`}
                  >
                    {t("lobby.roundsCustom")}
                  </button>
                </div>

                {(customRoundsOpen || isCustomRounds) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2.5 rounded-xl border border-gold-400/25 bg-pine-950/60 px-3 py-2">
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-snow-50/15 bg-pine-900">
                      <button
                        type="button"
                        disabled={
                          !isHost ||
                          currentCustomRoundsValue <=
                            GAME_CONSTANTS.MIN_CUSTOM_ROUNDS
                        }
                        onClick={() => stepCustomRounds(-1)}
                        aria-label="Decrease rounds"
                        className="flex h-9 w-9 items-center justify-center border-r border-snow-50/10 text-snow-50/80 transition hover:bg-pine-800 hover:text-gold-300 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-snow-50/80"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={GAME_CONSTANTS.MIN_CUSTOM_ROUNDS}
                        max={GAME_CONSTANTS.MAX_CUSTOM_ROUNDS}
                        disabled={!isHost}
                        value={customRoundsInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomRoundsInput(val);
                          const num = Number.parseInt(val, 10);
                          if (
                            Number.isFinite(num) &&
                            num >= GAME_CONSTANTS.MIN_CUSTOM_ROUNDS &&
                            num <= GAME_CONSTANTS.MAX_CUSTOM_ROUNDS
                          ) {
                            onUpdateSettings({ maxRounds: num });
                          }
                        }}
                        onBlur={() => applyCustomRounds(customRoundsInput)}
                        className="h-9 w-16 bg-transparent px-2 text-center font-mono text-sm font-bold text-gold-300 outline-none disabled:opacity-65"
                      />
                      <button
                        type="button"
                        disabled={
                          !isHost ||
                          currentCustomRoundsValue >=
                            GAME_CONSTANTS.MAX_CUSTOM_ROUNDS
                        }
                        onClick={() => stepCustomRounds(1)}
                        aria-label="Increase rounds"
                        className="flex h-9 w-9 items-center justify-center border-l border-snow-50/10 text-snow-50/80 transition hover:bg-pine-800 hover:text-gold-300 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-snow-50/80"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-xs text-snow-50/70">
                      {t("lobby.roundsCustomHint")}
                    </span>
                  </div>
                )}
              </div>

              {/* Seeker Lives */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Heart className="h-3.5 w-3.5 text-crimson-400" />
                  <span>{t("lobby.seekerLives")}</span>
                </span>
                <div className="mt-2 grid grid-cols-6 gap-2">
                  {SEEKER_LIVES_OPTIONS.map((lives) => {
                    const active = roomState.settings.seekerLives === lives;
                    return (
                      <button
                        key={lives === null ? "inf" : lives}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({ seekerLives: lives })
                        }
                        className={`rounded-xl border-2 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-crimson-400 bg-[#3b1b1c] text-crimson-200"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {lives === null ? t("lobby.livesInfinite") : lives}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Christmas Blackout */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Moon className="h-3.5 w-3.5 text-gold-300" />
                  <span>{t("lobby.blackoutTime")}</span>
                </span>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {BLACKOUT_OPTIONS.map((sec) => {
                    const active = roomState.settings.blackoutSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({ blackoutSeconds: sec })
                        }
                        className={`rounded-xl border-2 py-2 text-xs font-bold transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {sec === 0 ? t("lobby.blackoutOff") : `${sec}s`}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>

              {/* Decoy Density */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-snow-50/70 uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-gold-300" />
                  <span>{t("lobby.decoyDensity")}</span>
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {DECOY_DENSITY_OPTIONS.map((count) => {
                    const active = roomState.settings.decoyCountPerProp === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateSettings({ decoyCountPerProp: count })
                        }
                        className={`rounded-xl border-2 px-2 py-2 text-xs font-bold whitespace-nowrap transition-none md:transition-colors ${
                          active
                            ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                            : "border-snow-50/10 bg-pine-950/85 text-snow-50/75 hover:border-snow-50/25"
                        } disabled:cursor-default`}
                      >
                        {t("lobby.decoyOption", {
                          perProp: count,
                          total: count * PROPS.length,
                        })}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-snow-50/60">
                  {t("lobby.livesRecoveryHint")}
                </p>
              </div>
            </div>

            {/* Start Match CTA */}
            <div className="border-t border-snow-50/10 pt-4">
              {isHost ? (
                <>
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartGame}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-crimson-500 px-5 py-3.5 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 disabled:cursor-not-allowed disabled:bg-pine-800 disabled:text-snow-50/40"
                  >
                    <Play className="h-4.5 w-4.5 fill-current" />
                    <span>{t("lobby.startGame")}</span>
                  </button>
                  {!canStart && (
                    <p className="mt-2 text-center text-xs text-amber-300/85">
                      {t("lobby.needMorePlayers")}
                    </p>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-snow-50/10 bg-pine-950/60 px-4 py-3 text-center text-xs font-medium text-snow-50/70">
                  {t("lobby.waitingHost")}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
