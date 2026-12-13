import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH_DURATION_SEC, LAUNCH_GEAR_STAGES } from './f1Audio';

test('launch gear stages cover full duration with positive frequencies for exponential ramps', () => {
  assert.ok(LAUNCH_DURATION_SEC >= 3.0);
  assert.equal(LAUNCH_GEAR_STAGES[0].startSec, 0);
  assert.equal(LAUNCH_GEAR_STAGES[LAUNCH_GEAR_STAGES.length - 1].endSec, LAUNCH_DURATION_SEC);

  for (let i = 0; i < LAUNCH_GEAR_STAGES.length; i++) {
    const stage = LAUNCH_GEAR_STAGES[i];
    assert.ok(stage.endSec > stage.startSec);
    assert.ok(stage.startHz > 0 && stage.endHz > stage.startHz);
    assert.ok(stage.filterStartHz > 0 && stage.filterEndHz > 0);
    if (i > 0) {
      assert.equal(stage.startSec, LAUNCH_GEAR_STAGES[i - 1].endSec);
      // Realistic upshift RPM drop
      assert.ok(stage.startHz < LAUNCH_GEAR_STAGES[i - 1].endHz);
    }
  }
});
