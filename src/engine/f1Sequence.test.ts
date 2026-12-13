import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_PODS,
  HOLD_RANGES,
  createInitialGantryState,
  computeHoldDurationMs,
  startRaceSequence,
  advancePodSequence,
  triggerLightsOut,
  abortRaceSequence,
  finishRace,
  formatRaceTime,
  getPhaseStatusCopy,
} from './f1Sequence';

test('initial state has zero lit pods and IDLE phase', () => {
  const state = createInitialGantryState();
  assert.equal(state.phase, 'IDLE');
  assert.equal(state.litPods, 0);
  assert.equal(state.amberOn, false);
  assert.equal(state.greenOn, false);
  assert.equal(state.elapsedMs, 0);
});

test('computeHoldDurationMs respects configured bounds per mode', () => {
  for (const mode of Object.keys(HOLD_RANGES) as Array<keyof typeof HOLD_RANGES>) {
    const min = computeHoldDurationMs(mode, 0);
    const max = computeHoldDurationMs(mode, 0.999999);
    assert.equal(min, HOLD_RANGES[mode].minMs);
    assert.ok(max <= HOLD_RANGES[mode].maxMs && max >= HOLD_RANGES[mode].minMs);
  }
});

test('countdown advances sequentially from pod 1 to 5 and enters HOLDING', () => {
  let state = startRaceSequence(1200);
  assert.equal(state.phase, 'COUNTDOWN');
  assert.equal(state.litPods, 1);

  state = advancePodSequence(state);
  assert.equal(state.phase, 'COUNTDOWN');
  assert.equal(state.litPods, 2);

  state = advancePodSequence(state);
  assert.equal(state.litPods, 3);

  state = advancePodSequence(state);
  assert.equal(state.litPods, 4);

  state = advancePodSequence(state);
  assert.equal(state.litPods, TOTAL_PODS);
  assert.equal(state.phase, 'HOLDING');
});

test('lights out turns off all red pods and starts race timer', () => {
  let state = startRaceSequence(800);
  for (let i = 0; i < 4; i++) {
    state = advancePodSequence(state);
  }
  assert.equal(state.phase, 'HOLDING');

  state = triggerLightsOut(state, 5000);
  assert.equal(state.phase, 'LIGHTS_OUT');
  assert.equal(state.litPods, 0);
  assert.equal(state.amberOn, false);
  assert.equal(state.greenOn, true);
  assert.equal(state.lightsOutAtMs, 5000);

  state = finishRace(state, 9340);
  assert.equal(state.phase, 'FINISHED');
  assert.equal(state.greenOn, false);
  assert.equal(state.elapsedMs, 4340);
});

test('abort mid-sequence clears red lights and activates amber warning', () => {
  let state = startRaceSequence(1000);
  state = advancePodSequence(state);
  assert.equal(state.litPods, 2);

  state = abortRaceSequence(state);
  assert.equal(state.phase, 'ABORTED');
  assert.equal(state.litPods, 0);
  assert.equal(state.amberOn, true);
  assert.equal(state.greenOn, false);
});

test('formatRaceTime formats seconds and minutes with centiseconds', () => {
  assert.equal(formatRaceTime(0), '00.00');
  assert.equal(formatRaceTime(4349), '04.34');
  assert.equal(formatRaceTime(65120), '01:05.12');
});

test('status copy matches every race phase', () => {
  assert.equal(getPhaseStatusCopy('IDLE', 0).title, '출발 준비 완료');
  assert.equal(getPhaseStatusCopy('COUNTDOWN', 3).title, '3 / 5 점등');
  assert.equal(getPhaseStatusCopy('HOLDING', 5).title, '전부 점등 · 대기');
  assert.equal(getPhaseStatusCopy('LIGHTS_OUT', 0).title, '출발!');
  assert.equal(getPhaseStatusCopy('ABORTED', 0).title, '출발 중단');
});
