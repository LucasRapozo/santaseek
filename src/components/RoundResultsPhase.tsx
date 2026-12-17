import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Crown,
  Medal,
  Pencil,
  Repeat,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { GAME_CONSTANTS, type RoomStateSnapshot } from "../../shared/types";
import { getMapById } from "../data/maps";
import { PROPS, getPropById } from "../data/props";
import { useI18n } from "../i18n/I18nContext";
import { InteractiveMap, type RenderPlacement } from "./InteractiveMap";

interface RoundResultsPhaseProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  onUpdateName: (name: string) => void;
  onSelectProp: (propId: string) => void;
  onNextRound: () => void;
  onShowPodium: () => void;
  onResetMatch: () => void;
  onBackToLobby: () => void;
}

export function RoundResultsPhase({
  roomState,
  playerId,
  onUpdateName,
  onSelectProp,
  onNextRound,
  onShowPodium,
  onResetMatch,
  onBackToLobby,
}: RoundResultsPhaseProps) {
  const { locale, t } = useI18n();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"round" | "standings">("round");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [propPickerOpen, setPropPickerOpen] = useState(false);

  const map = useMemo(
    () => getMapById(roomState.settings.mapId),
    [roomState.settings.mapId]
  );

  const me = roomState.players.find((p) => p.id === playerId);
  const isHost = me?.isHost ?? false;
  const connectedCount = roomState.players.filter((p) => p.connected).length;
  const canContinue = connectedCount >= GAME_CONSTANTS.MIN_PLAYERS_TO_START;
  const results = roomState.roundResults;

  const playerNames = useMemo(
    () => new Map(roomState.players.map((p) => [p.id, p.name])),
    [roomState.players]
  );

  const renderPlacements: RenderPlacement[] = useMemo(() => {
    return roomState.placements.map((p) => ({
      playerId: p.playerId,
      playerName: playerNames.get(p.playerId),
      propId: p.propId,
      x: p.x,
      y: p.y,
      rotation: p.rotation,
      variant: p.found ? "found" : "survivor",
      highlighted: selectedPlayerId === p.playerId,
      isSelf: p.playerId === playerId,
    }));
  }, [roomState.placements, playerNames, selectedPlayerId, playerId]);

  const sortedStandings = useMemo(() => {
    return [...roomState.players].sort((a, b) => b.score - a.score);
  }, [roomState.players]);

  const champion = sortedStandings[0];
  const myProp = getPropById(me?.propId ?? GAME_CONSTANTS.DEFAULT_PROP_ID);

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

  if (!results) return null;

  const resultsFullscreenOverlay = (
    <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[calc(100%-8.5rem)] flex-wrap items-center gap-2.5 rounded-xl border border-gold-400/30 bg-pine-950/95 px-3 py-1.5 text-xs font-semibold shadow-xl md:bg-pine-950/85 md:backdrop-blur-md sm:top-3 sm:left-3">
      <span className="rounded-full border border-gold-400/40 bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold text-gold-300">
        {t("results.roundOver", { round: results.roundNumber })}
      </span>
      <span className="flex items-center gap-1.5 text-gold-300">
        <span className="h-2.5 w-2.5 rounded-full bg-gold-400 shadow-[0_0_8px_rgba(232,184,91,0.9)]" />
        {t("results.legendSurvived")}
      </span>
      <span className="flex items-center gap-1.5 text-emerald-300">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        {t("results.legendFound")}
      </span>
      <span className="font-mono font-bold text-emerald-300">
        {results.foundCount}/{results.totalHiders}
      </span>
    </div>
  );

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Header Summary Banner */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-400/35 bg-pine-900/95 px-5 py-4 shadow-xl md:bg-gradient-to-r md:from-pine-900/95 md:via-pine-900/85 md:to-crimson-500/15 md:backdrop-blur-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-gold-400/40 bg-gold-400/15 px-2.5 py-0.5 text-xs font-bold text-gold-300">
              {t("results.roundOver", { round: results.roundNumber })}
            </span>
            {results.isMatchComplete && champion && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-300 bg-gold-400/25 px-3 py-0.5 text-xs font-bold text-gold-300">
                <Crown className="h-3.5 w-3.5" />
                <span>
                  {t("results.matchComplete", { winner: champion.name })}
                </span>
              </span>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-xl font-bold text-snow-50 sm:text-2xl">
            {results.endedReason === "out_of_lives"
              ? t("results.outOfLivesTitle")
              : results.allFound
                ? t("results.allFoundTitle")
                : t("results.survivorsTitle", { count: results.survivedCount })}
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <div className="rounded-xl border border-snow-50/15 bg-pine-950/65 px-3 py-2 text-center">
            <span className="block text-[10px] text-snow-50/60 uppercase">
              {t("results.legendFound")}
            </span>
            <span className="font-mono text-base font-bold text-emerald-300">
              {results.foundCount}/{results.totalHiders}
            </span>
          </div>
          <div className="rounded-xl border border-gold-400/30 bg-pine-950/65 px-3 py-2 text-center">
            <span className="block text-[10px] text-snow-50/60 uppercase">
              {t("results.legendSurvived")}
            </span>
            <span className="font-mono text-base font-bold text-gold-300">
              {results.survivedCount}
            </span>
          </div>
        </div>
      </section>

      {/* Split Layout: Reveal Map + Scoreboards */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Full Reveal Map */}
        <section className="relative h-[44dvh] min-h-[260px] min-w-0 sm:h-[480px] lg:col-span-7 lg:h-[calc(100dvh-14rem)] lg:min-h-[460px]">
          <InteractiveMap
            map={map}
            mapSeed={roomState.mapSeed}
            decoyCountPerProp={roomState.settings.decoyCountPerProp}
            placements={renderPlacements}
            enableFullscreen
            fullscreenOverlay={resultsFullscreenOverlay}
          />

          {/* Map Legend */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-3 rounded-xl border border-snow-50/15 bg-pine-950/95 px-3 py-1.5 text-[11px] font-semibold md:bg-pine-950/85 md:backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-gold-300">
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400 shadow-[0_0_8px_rgba(232,184,91,0.9)]" />
              {t("results.legendSurvived")}
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              {t("results.legendFound")}
            </span>
          </div>
        </section>

        {/* Right: Round Breakdown + Leaderboard + Host Controls */}
        <aside className="flex min-w-0 flex-col gap-3.5 lg:col-span-5 lg:gap-4">
          {/* Mobile Tab Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-snow-50/12 bg-pine-900/85 p-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("round")}
              className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold transition ${
                mobileTab === "round"
                  ? "bg-crimson-500 text-snow-50 shadow"
                  : "text-snow-50/70 hover:text-snow-50"
              }`}
            >
              {t("results.roundScores")}
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("standings")}
              className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold transition ${
                mobileTab === "standings"
                  ? "bg-crimson-500 text-snow-50 shadow"
                  : "text-snow-50/70 hover:text-snow-50"
              }`}
            >
              {t("results.leaderboard")}
            </button>
          </div>

          {/* Round Scores */}
          <section
            className={`rounded-2xl border border-snow-50/12 bg-pine-900/95 p-4 shadow-xl md:bg-pine-900/85 md:backdrop-blur-md ${
              mobileTab === "round" ? "block" : "hidden lg:block"
            }`}
          >
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-snow-50">
              <Sparkles className="h-4 w-4 text-gold-300" />
              <span>{t("results.roundScores")}</span>
            </h2>

            <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {results.scores.map((entry) => {
                const prop = getPropById(entry.propId);
                const isHider = entry.role === "hider";
                const isSelected = selectedPlayerId === entry.playerId;

                let detailText = "";
                if (isHider) {
                  detailText = entry.survivedFullRound
                    ? t("results.detailSurvivedFull")
                    : t("results.detailFoundAt", {
                        sec: Math.round((entry.survivedMs ?? 0) / 1000),
                      });
                  if ((entry.tauntBonus ?? 0) > 0) {
                    detailText += ` • ${t("results.detailTauntBonus", {
                      bonus: entry.tauntBonus ?? 0,
                    })}`;
                  }
                } else {
                  detailText = t("results.detailSeekerFinds", {
                    count: entry.findsCount ?? 0,
                  });
                  if ((entry.speedBonus ?? 0) > 0) {
                    detailText += ` • ${t("results.detailSpeedBonus", {
                      bonus: entry.speedBonus ?? 0,
                    })}`;
                  }
                }

                return (
                  <div
                    key={entry.playerId}
                    onMouseEnter={() =>
                      isHider ? setSelectedPlayerId(entry.playerId) : undefined
                    }
                    onMouseLeave={() => setSelectedPlayerId(null)}
                    onClick={() =>
                      isHider
                        ? setSelectedPlayerId((prev) =>
                            prev === entry.playerId ? null : entry.playerId
                          )
                        : undefined
                    }
                    className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 transition ${
                      isHider ? "cursor-pointer" : ""
                    } ${
                      isSelected
                        ? "border-gold-400 bg-gold-400/15"
                        : "border-snow-50/10 bg-pine-950/55 hover:border-snow-50/25"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={prop.imageUrl}
                        alt={prop.name[locale]}
                        className="h-7 w-7 shrink-0 object-contain"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-snow-50">
                            {entry.playerName}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              entry.role === "seeker"
                                ? "border border-sky-400/40 bg-sky-500/15 text-sky-200"
                                : entry.survivedFullRound
                                  ? "border border-gold-400/45 bg-gold-400/15 text-gold-300"
                                  : "border border-red-500/40 bg-red-500/15 text-red-300"
                            }`}
                          >
                            {entry.role === "seeker"
                              ? t("results.roleSeeker")
                              : entry.survivedFullRound
                                ? t("results.statusSurvived")
                                : t("results.statusFound")}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-snow-50/60">
                          {detailText}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-sm font-bold text-gold-300">
                      +{entry.pointsEarned}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Overall Leaderboard */}
          <section
            className={`flex-1 rounded-2xl border border-snow-50/12 bg-pine-900/95 p-4 shadow-xl md:bg-pine-900/85 md:backdrop-blur-md ${
              mobileTab === "standings" ? "block" : "hidden lg:block"
            }`}
          >
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-snow-50">
              <Trophy className="h-4 w-4 text-gold-300" />
              <span>{t("results.leaderboard")}</span>
            </h2>

            <div className="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {sortedStandings.map((player, index) => {
                const prop = getPropById(player.propId);
                const isSelf = player.id === playerId;
                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${
                      isSelf
                        ? "border-gold-400/45 bg-gold-400/10"
                        : "border-snow-50/10 bg-pine-950/55"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine-800 text-xs font-bold">
                        {index === 0 ? (
                          <Crown className="h-3.5 w-3.5 text-gold-300" />
                        ) : index === 1 ? (
                          <Medal className="h-3.5 w-3.5 text-slate-300" />
                        ) : index === 2 ? (
                          <Award className="h-3.5 w-3.5 text-amber-500" />
                        ) : (
                          <span className="text-snow-50/60">{index + 1}</span>
                        )}
                      </span>
                      <img
                        src={prop.imageUrl}
                        alt={prop.name[locale]}
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                      <span className="truncate text-xs font-semibold text-snow-50">
                        {player.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-gold-300">
                      {t("lobby.pts", { score: player.score })}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Between-Round Profile: Nickname Edit & Prop Swap */}
          {me && (
            <section className="rounded-2xl border border-snow-50/12 bg-pine-900/95 p-3.5 shadow-xl md:bg-pine-900/90 md:backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-pine-950 p-1">
                    <img
                      src={myProp.imageUrl}
                      alt={myProp.name[locale]}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold tracking-wide text-snow-50/55 uppercase">
                      {t("results.yourNextRound")}
                    </span>
                    {editingName ? (
                      <div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitNameEdit();
                          }}
                          className="mt-0.5 flex items-center gap-1"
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
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-snow-50">
                          {me.name}
                        </span>
                        <span className="hidden text-[11px] text-snow-50/55 sm:inline">
                          • {myProp.name[locale]}
                        </span>
                        <button
                          type="button"
                          onClick={startNameEdit}
                          title={t("profile.editName")}
                          aria-label={t("profile.editName")}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-snow-50/10 bg-pine-950/90 text-gold-300/85 transition hover:border-gold-400/50 hover:text-gold-300"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {!results.isMatchComplete && (
                  <button
                    type="button"
                    onClick={() => setPropPickerOpen((v) => !v)}
                    className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-none md:transition-colors ${
                      propPickerOpen
                        ? "border-gold-400 bg-[#2f2b18] text-gold-300"
                        : "border-snow-50/15 bg-pine-950/85 text-gold-300 hover:border-gold-400/50"
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span>
                      {propPickerOpen
                        ? t("results.hidePropPicker")
                        : t("results.changeProp")}
                    </span>
                  </button>
                )}
              </div>

              {propPickerOpen && !results.isMatchComplete && (
                <div className="mt-3 grid grid-cols-4 gap-2 border-t border-snow-50/10 pt-3 sm:grid-cols-6">
                  {PROPS.map((p) => {
                    const selected = p.id === me.propId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        title={p.name[locale]}
                        onClick={() => {
                          onSelectProp(p.id);
                          setPropPickerOpen(false);
                        }}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 transition-none md:transition-colors ${
                          selected
                            ? "border-gold-400 bg-[#2f2b18] md:shadow-md md:shadow-gold-400/10"
                            : "border-snow-50/10 bg-pine-950/85 hover:border-snow-50/30 hover:bg-pine-800/70"
                        }`}
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.name[locale]}
                          className="h-8 w-8 object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Host Controls */}
          <section className="rounded-2xl border border-snow-50/12 bg-pine-900/95 p-4 shadow-xl md:bg-pine-900/90 md:backdrop-blur-md">
            {isHost ? (
              <div className="flex flex-col gap-2.5">
                {results.isMatchComplete ? (
                  <button
                    type="button"
                    onClick={onShowPodium}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-gold-400 to-amber-500 px-4 py-3 text-sm font-black text-pine-950 shadow-lg transition hover:brightness-105"
                  >
                    <Trophy className="h-4.5 w-4.5" />
                    <span>{t("results.revealPodium")}</span>
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      disabled={!canContinue}
                      onClick={onNextRound}
                      className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-crimson-500 px-4 py-3 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 disabled:cursor-not-allowed disabled:bg-pine-800 disabled:text-snow-50/40"
                    >
                      <span>{t("results.nextRound")}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    {roomState.settings.maxRounds === null &&
                      roomState.roundNumber >= 1 && (
                        <button
                          type="button"
                          onClick={onShowPodium}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-gold-400/50 bg-[#2f2b18] px-3.5 py-3 text-xs font-bold text-gold-300 transition hover:border-gold-400 hover:bg-gold-400/20"
                        >
                          <Trophy className="h-4 w-4" />
                          <span>{t("results.endAndShowPodium")}</span>
                        </button>
                      )}
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  {results.isMatchComplete && (
                    <button
                      type="button"
                      disabled={!canContinue}
                      onClick={onResetMatch}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-crimson-400/40 bg-crimson-500/15 px-4 py-2.5 text-xs font-bold text-crimson-200 transition hover:bg-crimson-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t("results.newMatch")}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBackToLobby}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-snow-50/20 bg-pine-950/70 px-4 py-2.5 text-xs font-semibold text-snow-50/90 transition hover:border-gold-400/50 hover:text-snow-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t("results.backToLobby")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-1 text-center text-xs font-medium text-snow-50/70">
                {t("results.waitingHost")}
              </p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
