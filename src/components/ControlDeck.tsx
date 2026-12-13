import React from 'react';
import { Flag, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import {
  HOLD_RANGES,
  type HoldMode,
  type RacePhase,
  type SoundMode,
} from '../engine/f1Sequence';

interface ControlDeckProps {
  phase: RacePhase;
  holdMode: HoldMode;
  soundMode: SoundMode;
  volume: number;
  onStartRace: () => void;
  onAbortRace: () => void;
  onFinishRace: () => void;
  onResetIdle: () => void;
  onChangeHoldMode: (mode: HoldMode) => void;
  onChangeSoundMode: (mode: SoundMode) => void;
  onChangeVolume: (volume: number) => void;
}

const SOUND_OPTIONS: Array<{ value: SoundMode; label: string }> = [
  { value: 'full', label: '신호 + 엔진' },
  { value: 'beep-only', label: '신호음만' },
  { value: 'muted', label: '음소거' },
];

export const ControlDeck: React.FC<ControlDeckProps> = ({
  phase,
  holdMode,
  soundMode,
  volume,
  onStartRace,
  onAbortRace,
  onFinishRace,
  onResetIdle,
  onChangeHoldMode,
  onChangeSoundMode,
  onChangeVolume,
}) => {
  const isSequenceActive = phase === 'COUNTDOWN' || phase === 'HOLDING';
  const isRacing = phase === 'LIGHTS_OUT';
  const canResetToIdle = phase === 'FINISHED' || phase === 'ABORTED';

  return (
    <section
      aria-label="경주 제어 패널"
      className="w-full max-w-4xl mx-auto flex flex-col gap-5"
    >
      {/* Primary Action Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {phase === 'IDLE' && (
          <button
            type="button"
            onClick={onStartRace}
            className="flex-1 min-h-[56px] sm:min-h-[62px] px-6 py-3.5 rounded-xl bg-[#E10600] hover:bg-[#F31812] active:scale-[0.99] text-white font-bold text-lg sm:text-xl tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_30px_-8px_rgba(225,6,0,0.65)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>경주 시작</span>
          </button>
        )}

        {isSequenceActive && (
          <button
            type="button"
            onClick={onAbortRace}
            className="flex-1 min-h-[56px] sm:min-h-[62px] px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-zinc-950 font-bold text-lg sm:text-xl tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-8px_rgba(245,158,11,0.5)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
          >
            <Square className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>중단</span>
          </button>
        )}

        {isRacing && (
          <button
            type="button"
            onClick={onFinishRace}
            className="flex-1 min-h-[56px] sm:min-h-[62px] px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-bold text-lg sm:text-xl tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.55)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
          >
            <Flag className="w-5 h-5" aria-hidden="true" />
            <span>완주 정지</span>
          </button>
        )}

        {canResetToIdle && (
          <>
            <button
              type="button"
              onClick={onStartRace}
              className="flex-1 min-h-[56px] sm:min-h-[62px] px-6 py-3.5 rounded-xl bg-[#E10600] hover:bg-[#F31812] active:scale-[0.99] text-white font-bold text-lg sm:text-xl tracking-tight flex items-center justify-center gap-2.5 shadow-[0_10px_30px_-8px_rgba(225,6,0,0.65)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>바로 다시 시작</span>
            </button>
            <button
              type="button"
              onClick={onResetIdle}
              className="sm:w-44 min-h-[52px] sm:min-h-[62px] px-5 py-3.5 rounded-xl bg-[#161920] hover:bg-[#1E222C] border border-white/10 text-zinc-200 font-semibold text-base flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>다시 준비</span>
            </button>
          </>
        )}
      </div>

      {/* Options & Audio Settings Bar */}
      <div className="rounded-xl bg-[#13161C] border border-white/[0.08] p-3.5 sm:p-4 grid grid-cols-1 lg:grid-cols-[1.35fr_1.15fr_0.8fr] gap-3.5 items-center">
        {/* Hold Timing Mode */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-zinc-400">출발 대기 방식</span>
          <div
            role="group"
            aria-label="출발 대기 방식"
            className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0D11] border border-white/[0.06]"
          >
            {(Object.keys(HOLD_RANGES) as HoldMode[]).map((mode) => {
              const active = holdMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  disabled={isSequenceActive}
                  onClick={() => onChangeHoldMode(mode)}
                  aria-pressed={active}
                  className={`min-h-[40px] px-2 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'bg-[#222733] text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  } ${isSequenceActive ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {HOLD_RANGES[mode].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound Mode */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-zinc-400">소리 효과</span>
          <div
            role="group"
            aria-label="소리 효과"
            className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0D11] border border-white/[0.06]"
          >
            {SOUND_OPTIONS.map((opt) => {
              const active = soundMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeSoundMode(opt.value)}
                  aria-pressed={active}
                  className={`min-h-[40px] px-2 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'bg-[#222733] text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Volume Slider */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="volume-slider" className="text-xs font-medium text-zinc-400">
              음량
            </label>
            <span className="text-xs font-mono tabular-nums text-zinc-400">
              {soundMode === 'muted' ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
          </div>
          <div className="min-h-[40px] flex items-center gap-2.5 px-2.5 rounded-lg bg-[#0B0D11] border border-white/[0.06]">
            {soundMode === 'muted' || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-zinc-300 shrink-0" aria-hidden="true" />
            )}
            <input
              id="volume-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={soundMode === 'muted' ? 0 : Math.round(volume * 100)}
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                onChangeVolume(next);
              }}
              aria-label="음량 조절"
              className="w-full accent-[#E10600] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Subtle Keyboard Shortcut Hint */}
      <p className="text-center text-xs text-zinc-500">
        키보드 단축키: <span className="font-mono text-zinc-400">Space</span> 시작 / 정지
        <span className="mx-2" aria-hidden="true">·</span>
        <span className="font-mono text-zinc-400">R</span> 다시 준비
      </p>
    </section>
  );
};
