import React from 'react';
import { TOTAL_PODS, formatRaceTime, getPhaseStatusCopy, type RacePhase } from '../engine/f1Sequence';

interface StartingGantryProps {
  phase: RacePhase;
  litPods: number;
  amberOn: boolean;
  greenOn: boolean;
  elapsedMs: number;
}

export const StartingGantry: React.FC<StartingGantryProps> = ({
  phase,
  litPods,
  amberOn,
  greenOn,
  elapsedMs,
}) => {
  const statusCopy = getPhaseStatusCopy(phase, litPods);
  const pods = Array.from({ length: TOTAL_PODS }, (_, index) => index + 1);

  return (
    <section
      aria-label="F1 출발 신호등 갠트리"
      data-testid="starting-gantry"
      data-phase={phase}
      data-lit-pods={litPods}
      data-green-lit={greenOn ? 'true' : 'false'}
      className="w-full max-w-4xl mx-auto select-none"
    >
      {/* Overhead Gantry Truss Beam */}
      <div className="relative mx-auto w-[92%] sm:w-[88%]">
        <div className="h-3.5 sm:h-4 w-full rounded-t-md bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-900 border-x border-t border-white/10 shadow-inner flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500/70" />
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500/70" />
          </div>
          <span className="text-[10px] font-mono tracking-[0.22em] text-zinc-400">
            FIA START GANTRY
          </span>
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500/70" />
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500/70" />
          </div>
        </div>

        {/* Gantry Drop Mounts */}
        <div className="grid grid-cols-5 gap-2 sm:gap-4 px-2 sm:px-6">
          {pods.map((podIndex) => (
            <div key={podIndex} className="flex justify-center gap-6 sm:gap-9">
              <div className="w-1.5 sm:w-2 h-3 bg-zinc-800 border-x border-white/10" />
              <div className="w-1.5 sm:w-2 h-3 bg-zinc-800 border-x border-white/10" />
            </div>
          ))}
        </div>
      </div>

      {/* Main 5-Pod Signal Housing */}
      <div className="carbon-weave rounded-2xl border border-white/10 p-3 sm:p-4 md:p-5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
        <div className="grid grid-cols-5 gap-2 sm:gap-3.5 md:gap-4">
          {pods.map((podIndex) => {
            const isRedLit = podIndex <= litPods;
            const topLampLit = greenOn || amberOn;
            return (
              <div
                key={podIndex}
                data-testid={`signal-pod-${podIndex}`}
                data-red-lit={isRedLit ? 'true' : 'false'}
                data-amber-lit={amberOn ? 'true' : 'false'}
                data-green-lit={greenOn ? 'true' : 'false'}
                className="relative flex flex-col items-center gap-1.5 sm:gap-2.5 rounded-xl bg-[#0D0F14] border border-white/[0.07] py-2 px-1.5 sm:py-3.5 sm:px-3 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]"
              >
                {/* Top 2 Signal Lamps: Green on GO, Amber on Abort */}
                {[1, 2].map((topSlot) => (
                  <div
                    key={`top-${topSlot}`}
                    className="relative w-full aspect-square max-w-[48px] sm:max-w-[60px] rounded-full bg-[#07080A] p-1 sm:p-1.5 border border-white/[0.06] shadow-[inset_0_4px_8px_rgba(0,0,0,0.95)]"
                  >
                    {/* Protective Top Sun Visor Rim */}
                    <div className="pointer-events-none absolute -top-0.5 inset-x-1 h-2 rounded-t-full border-t-2 border-zinc-700/70 z-10" />
                    <div
                      className={`relative w-full h-full rounded-full overflow-hidden transition-all duration-100 ${
                        greenOn
                          ? 'bg-[radial-gradient(circle_at_50%_40%,#BBF7D0_0%,#22C55E_45%,#15803D_100%)] shadow-[0_0_34px_rgba(34,197,94,0.95),0_0_14px_rgba(74,222,128,0.8),inset_0_0_10px_rgba(255,255,255,0.45)]'
                          : amberOn
                            ? 'bg-[radial-gradient(circle_at_50%_42%,#FEF08A_0%,#F59E0B_52%,#B45309_100%)] shadow-[0_0_28px_rgba(245,158,11,0.85),inset_0_0_8px_rgba(255,255,255,0.45)]'
                            : 'bg-[#121318] opacity-85'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 ${topLampLit ? 'led-diode-overlay-on' : 'led-diode-overlay-off'}`}
                      />
                    </div>
                  </div>
                ))}

                {/* Subtle Hardware Separator */}
                <div className="w-3/4 h-px bg-white/[0.06]" />

                {/* Bottom 2 Iconic Crimson Red Starting Lamps */}
                {[1, 2].map((redSlot) => (
                  <div
                    key={`red-${redSlot}`}
                    className="relative w-full aspect-square max-w-[48px] sm:max-w-[60px] rounded-full bg-[#07080A] p-1 sm:p-1.5 border border-white/[0.08] shadow-[inset_0_4px_10px_rgba(0,0,0,0.95)]"
                  >
                    <div className="pointer-events-none absolute -top-0.5 inset-x-1 h-2 rounded-t-full border-t-2 border-zinc-600/80 z-10" />
                    <div
                      className={`relative w-full h-full rounded-full overflow-hidden transition-all duration-75 ${
                        isRedLit
                          ? 'bg-[radial-gradient(circle_at_50%_40%,#FF998F_0%,#FF1A0E_44%,#990000_100%)] shadow-[0_0_34px_rgba(225,6,0,0.95),0_0_14px_rgba(255,70,50,0.8),inset_0_0_10px_rgba(255,255,255,0.4)]'
                          : 'bg-[#150E10] opacity-90'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 ${isRedLit ? 'led-diode-overlay-on' : 'led-diode-overlay-off'}`}
                      />
                    </div>
                  </div>
                ))}

                {/* Pod Index Number */}
                <span className="mt-0.5 text-[11px] font-mono tabular-nums text-zinc-500">
                  {podIndex}
                </span>
              </div>
            );
          })}
        </div>

        {/* Integrated Race Director Status & Stopwatch Bar */}
        <div
          className={`mt-3.5 sm:mt-4 rounded-xl border px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 transition-colors duration-150 ${
            phase === 'LIGHTS_OUT'
              ? 'bg-emerald-950/60 border-emerald-500/40'
              : phase === 'ABORTED'
                ? 'bg-amber-950/50 border-amber-500/40'
                : phase === 'HOLDING' || phase === 'COUNTDOWN'
                  ? 'bg-red-950/30 border-[#E10600]/35'
                  : 'bg-[#101319] border-white/[0.07]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                data-testid="phase-title"
                className={`text-lg sm:text-2xl font-bold tracking-tight ${
                  phase === 'LIGHTS_OUT'
                    ? 'text-emerald-300'
                    : phase === 'ABORTED'
                      ? 'text-amber-300'
                      : phase === 'COUNTDOWN' || phase === 'HOLDING'
                        ? 'text-red-300'
                        : 'text-white'
                }`}
              >
                {statusCopy.title}
              </span>
              {phase === 'LIGHTS_OUT' && (
                <span className="text-xs font-mono tracking-wider text-emerald-400/90">
                  · LIGHTS OUT
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 truncate">
              {statusCopy.subtitle}
            </p>
          </div>

          <div className="flex items-baseline justify-between sm:justify-end gap-2 sm:text-right border-t sm:border-t-0 border-white/[0.06] pt-2.5 sm:pt-0">
            <span className="text-xs text-zinc-500 sm:hidden">경주 시간</span>
            <div className="flex items-baseline gap-1.5">
              <span
                data-testid="race-timer"
                className={`font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight ${
                  phase === 'LIGHTS_OUT'
                    ? 'text-emerald-300'
                    : phase === 'FINISHED'
                      ? 'text-white'
                      : 'text-zinc-500'
                }`}
              >
                {formatRaceTime(elapsedMs)}
              </span>
              <span className="text-xs font-mono text-zinc-500">초</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
