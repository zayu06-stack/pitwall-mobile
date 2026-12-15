// Run: node --test tests/core.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../core.js');

const MIN = 60e3;
// A running race: a → b → c → a, one handover every 30 minutes.
function race() {
  let s = P.beginRace(P.createState());
  const [a, b, c] = s.drivers.map(d => d.id);
  let t = 1e12;
  for (const id of [b, c, a]) s = P.handover(s, { outgoingWatch: '3000', incomingWatch: '0', incomingId: id }, t += 30 * MIN);
  return { s, a, b, c, t };
}

test('parseDuration reads keypad shorthand and rejects bad input', () => {
  assert.equal(P.parseDuration('3842'), 38 * 60 + 42);
  assert.equal(P.parseDuration('215'), 2 * 60 + 15);
  assert.equal(P.parseDuration('10503'), 3600 + 5 * 60 + 3);
  assert.equal(P.parseDuration('1:05:03'), 3903);
  assert.equal(P.parseDuration('7060'), null);
  assert.equal(P.parseDuration('abc'), null);
});

test('handover records the stopped stint and adds 10 s to the running watch', () => {
  const { s, a } = race();
  assert.equal(s.stints.length, 3);
  assert.equal(s.pitEvents.length, 3);
  assert.equal(s.active.driverId, a);
  assert.equal(s.active.baseSec, P.OFFSET_SEC);
  assert.equal(s.active.sequence, 4);
});

test('undoing the last handover restores the previous driver exactly', () => {
  const { s, c, t } = race();
  const u = P.undoLastHandover(s, t + MIN);
  assert.equal(u.active.driverId, c);
  assert.equal(u.active.sequence, 3);
  assert.equal(u.stints.length, 2);
  assert.equal(u.pitEvents.length, 2);
});

test('deleting an earlier handover merges the two stints for the outgoing driver', () => {
  const { s, a, t } = race();
  const first = s.pitEvents[0].id;
  const r = P.removeHandover(s, first, t + MIN);
  assert.equal(r.stints.length, 2);
  assert.equal(r.stints[0].driverId, a);
  assert.equal(r.stints[0].durationSec, 2 * 30 * 60);
  assert.deepEqual(r.stints.map(x => x.sequence), [1, 2]);
  assert.equal(r.active.sequence, 3);
});

test('deleting an earlier handover keeps each stint length on the same stint', () => {
  let { s, t } = race();
  // Stint 3 had a length set while it was current; stint 4 (current) is set to 50:00; stint 5 is planned at 40:00.
  s = P.setStintLength(s, 3, 45 * 60);
  s = P.setStintLength(s, 4, 50 * 60);
  s = P.setStintLength(s, 5, 40 * 60);
  const r = P.removeHandover(s, s.pitEvents[0].id, t + MIN);
  assert.equal(r.active.sequence, 3);
  assert.equal(r.strategy.lengths[3], 50 * 60, 'current stint keeps its 50:00');
  assert.equal(r.strategy.lengths[4], 40 * 60, 'next planned stint keeps its 40:00');
});

test('changing who took over moves the stint to the new driver', () => {
  let { s, a, b, c } = race();
  // Handover 1 was a → b; say it was really a → c is not allowed (c takes over next), so use the last handover: c → a becomes c → b.
  const last = s.pitEvents.at(-1).id;
  const r = P.changeHandoverDriver(s, last, b);
  assert.equal(r.active.driverId, b);
  assert.throws(() => P.changeHandoverDriver(s, s.pitEvents[0].id, c), /took over at the following handover/);
  assert.equal(s.active.driverId, a, 'input state is not mutated');
});

test('strategy plan covers the remaining race within the maximum stint', () => {
  let { s, t } = race();
  s = P.setupRace(s, {
    name: 'Test', drivers: s.drivers, starterId: s.starterId, maxStintSec: 70 * 60, minRestSec: 0,
    mandatoryStops: 0, startAt: t - 90 * MIN, lengthSec: 6 * 3600,
  });
  const plan = P.planStrategy(s, t);
  assert.equal(plan.ready, true);
  assert.ok(plan.stints.every(x => x.lenSec <= 70 * 60));
  const lastEnd = plan.stints.at(-1).endAt;
  assert.ok(Math.abs(lastEnd - plan.end.endAt) < 2000, 'plan ends at the flag');
});

test('a saved race passes the load check after edits', () => {
  const { s, t } = race();
  const r = P.removeHandover(s, s.pitEvents[0].id, t + MIN);
  assert.equal(P.validateBackup(JSON.parse(JSON.stringify(r))), true);
});
