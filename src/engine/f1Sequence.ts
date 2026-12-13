export type RacePhase =
  | 'IDLE'
  | 'COUNTDOWN'
  | 'HOLDING'
  | 'LIGHTS_OUT'
  | 'FINISHED'
  | 'ABORTED';

export type HoldMode = 'f1-random' | 'fast' | 'long';
export type SoundMode = 'full' | 'beep-only' | 'muted';
export type WinnerTag = 'son' | 'dad' | 'tie' | null;

export interface RaceRecord {
  id: string;
  round: number;
  elapsedMs: number;
  holdMs: number;
  winner: WinnerTag;
  createdAt: number;
}

export interface GantryState {
  phase: RacePhase;
  litPods: number; // 0..5 red pods lit
  amberOn: boolean; // top abort warning lamps
  greenOn: boolean; // top green GO lamps
  holdDurationMs: number;
  lightsOutAtMs: number | null;
  elapsedMs: number;
}

export const TOTAL_PODS = 5;
export const STEP_INTERVAL_MS = 1000;

export const HOLD_RANGES: Record<HoldMode, { minMs: number; maxMs: number; label: string }> = {
  'f1-random': { minMs: 400, maxMs: 2800, label: '실제 F1 (랜덤)' },
  fast: { minMs: 350, maxMs: 750, label: '빠른 출발' },
  long: { minMs: 1800, maxMs: 4000, label: '긴장감 (길게)' },
};

export function createInitialGantryState(): GantryState {
  return {
    phase: 'IDLE',
    litPods: 0,
    amberOn: false,
    greenOn: false,
    holdDurationMs: 0,
    lightsOutAtMs: null,
    elapsedMs: 0,
  };
}

/**
 * Computes a bounded hold duration in milliseconds after all 5 red pods illuminate.
 * Accepts an optional unit-range random sample [0, 1) for deterministic testing.
 */
export function computeHoldDurationMs(mode: HoldMode, randomSample: number = Math.random()): number {
  const clamped = Math.min(0.999999, Math.max(0, randomSample));
  const { minMs, maxMs } = HOLD_RANGES[mode];
  return Math.round(minMs + clamped * (maxMs - minMs));
}

export function startRaceSequence(holdDurationMs: number): GantryState {
  return {
    phase: 'COUNTDOWN',
    litPods: 1,
    amberOn: false,
    greenOn: false,
    holdDurationMs,
    lightsOutAtMs: null,
    elapsedMs: 0,
  };
}

export function advancePodSequence(state: GantryState): GantryState {
  if (state.phase !== 'COUNTDOWN') {
    return state;
  }
  const nextLit = Math.min(TOTAL_PODS, state.litPods + 1);
  if (nextLit >= TOTAL_PODS) {
    return {
      ...state,
      phase: 'HOLDING',
      litPods: TOTAL_PODS,
    };
  }
  return {
    ...state,
    litPods: nextLit,
  };
}

export function triggerLightsOut(state: GantryState, timestampMs: number): GantryState {
  if (state.phase !== 'HOLDING' && state.phase !== 'COUNTDOWN') {
    return state;
  }
  return {
    ...state,
    phase: 'LIGHTS_OUT',
    litPods: 0,
    amberOn: false,
    greenOn: true,
    lightsOutAtMs: timestampMs,
    elapsedMs: 0,
  };
}

export function abortRaceSequence(state: GantryState): GantryState {
  if (state.phase !== 'COUNTDOWN' && state.phase !== 'HOLDING') {
    return state;
  }
  return {
    ...state,
    phase: 'ABORTED',
    litPods: 0,
    amberOn: true,
    greenOn: false,
    lightsOutAtMs: null,
  };
}

export function finishRace(state: GantryState, timestampMs: number): GantryState {
  if (state.phase !== 'LIGHTS_OUT' || state.lightsOutAtMs === null) {
    return state;
  }
  const elapsedMs = Math.max(0, timestampMs - state.lightsOutAtMs);
  return {
    ...state,
    phase: 'FINISHED',
    greenOn: false,
    elapsedMs,
  };
}

export function formatRaceTime(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safeMs / 60000);
  const seconds = Math.floor((safeMs % 60000) / 1000);
  const centis = Math.floor((safeMs % 1000) / 10);

  if (minutes > 0) {
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  }
  return `${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function getPhaseStatusCopy(phase: RacePhase, litPods: number): {
  title: string;
  subtitle: string;
} {
  switch (phase) {
    case 'IDLE':
      return {
        title: '출발 준비 완료',
        subtitle: '차를 출발선에 세우고 시작 버튼을 누르세요',
      };
    case 'COUNTDOWN':
      return {
        title: `${litPods} / ${TOTAL_PODS} 점등`,
        subtitle: '엔진 회전수를 높이고 신호를 주시하세요',
      };
    case 'HOLDING':
      return {
        title: '전부 점등 · 대기',
        subtitle: '초록불이 켜지면 즉시 출발하세요',
      };
    case 'LIGHTS_OUT':
      return {
        title: '출발!',
        subtitle: '초록불 점등 · 결승선 통과 시 정지를 누르세요',
      };
    case 'FINISHED':
      return {
        title: '완주 기록 확정',
        subtitle: '우승자를 기록하거나 다음 경주를 시작하세요',
      };
    case 'ABORTED':
      return {
        title: '출발 중단',
        subtitle: '경주가 중단되었습니다 · 다시 준비 후 출발하세요',
      };
  }
}
