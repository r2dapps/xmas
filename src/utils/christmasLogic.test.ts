import test from 'node:test';
import assert from 'node:assert/strict';
import {
  consumeDecorationCredit,
  createInitialAvailability,
  mergeDecorationLists,
  reconcileAvailability,
  refreshAvailabilityIfDue,
  refundDecorationCreditOnUndo,
} from './conflictResolution';
import {
  computeNaturalPlacement,
  computeRedoTransition,
  computeUndoTransition,
  createDecorationRecord,
  createHistoryEntry,
  generateCascadeDemoDecorations,
  GIFT_SIZE_SCALES,
  isGroundPlacementType,
} from '../services/decorationService';
import { getBranchTipSlot } from './treeGeometryMath';
import {
  detectClockDiscrepancy,
  formatCountdown,
  formatInstantInTimezone,
  isValidTimezone,
} from './timezone';
import { decodeSignalingBundle, encodeSignalingBundle } from '../services/signalingService';
import { parseAndValidateBackup, serializeBackup } from './exportImport';
import { getDailyCarolForDate } from '../services/audioService';
import { computeSnapshotFrameLayout, wrapDedicationLines } from '../services/snapshotService';
import { getWaypointForDay } from '../components/AdventMap/StarJourneyMapModal';
import { ADVENT_BIBLE_DAYS, getAdventDayForDate } from '../data/bibleVerses';
import {
  buildChurchShareUrl,
  parseChurchShareFromSearch,
  parseChurchSlugFromSearch,
} from './churchSharing';

test('shared availability consumes credit once per transactionId and refreshes on universal epoch', () => {
  const start = 1_766_600_000_000;
  const init = createInitialAvailability(start, 6);
  assert.equal(init.creditsRemaining, 2);

  // First placement consumes 1 credit
  const first = consumeDecorationCredit(init, 'tx-1', start + 1000);
  assert.equal(first.allowed, true);
  assert.equal(first.nextState.creditsRemaining, 1);

  // Duplicate transaction ID does not double-consume
  const dup = consumeDecorationCredit(first.nextState, 'tx-1', start + 1005);
  assert.equal(dup.allowed, true);
  assert.equal(dup.nextState.creditsRemaining, 1);

  // Second placement consumes 2nd credit
  const second = consumeDecorationCredit(dup.nextState, 'tx-2', start + 2000);
  assert.equal(second.allowed, true);
  assert.equal(second.nextState.creditsRemaining, 0);

  // Third placement is blocked before 6 hours elapse
  const third = consumeDecorationCredit(second.nextState, 'tx-3', start + 3600_000);
  assert.equal(third.allowed, false);
  assert.equal(third.nextState.creditsRemaining, 0);

  // After 6 hours (universal epoch), credits refresh to 2
  const after6h = refreshAvailabilityIfDue(second.nextState, start + 6 * 3600_000 + 10);
  assert.equal(after6h.creditsRemaining, 2);
});

test('reconcileAvailability resolves simultaneous same-revision credit consumption conservatively', () => {
  const start = 1_766_600_000_000;
  const base = createInitialAvailability(start, 6);
  const peerA = consumeDecorationCredit(base, 'tx-a', start + 1000).nextState;
  const peerB = consumeDecorationCredit(peerA, 'tx-b', start + 2000).nextState;

  // Higher revision wins
  assert.equal(reconcileAvailability(peerA, peerB, start + 3000).creditsRemaining, 0);

  // Equal revision tie-breaker picks lower creditsRemaining
  const peerC = { ...peerA, creditsRemaining: 0, revision: peerA.revision };
  assert.equal(reconcileAvailability(peerA, peerC, start + 3000).creditsRemaining, 0);
});

test('undo/redo credit rules: placement consumes, delete does not refund, undo of placement refunds', () => {
  const placement = computeNaturalPlacement('gold_ball', 0);
  const dec = createDecorationRecord({
    type: 'gold_ball',
    position: placement.position,
    rotation: placement.rotation,
    message: 'First ornament',
    memoryDate: '2026-12-24',
    authorName: 'A',
    authorId: 'peer-a',
    now: 1000,
  });

  const addEntry = createHistoryEntry({
    type: 'add',
    decorationId: dec.id,
    before: null,
    after: dec,
    consumedCredit: true,
    actorId: 'peer-a',
    actorName: 'A',
    revision: 1,
    timestamp: 1000,
  });

  const undoAdd = computeUndoTransition([dec], addEntry);
  assert.equal(undoAdd.nextDecorations.length, 0);
  assert.equal(undoAdd.shouldRefundCredit, true);

  const redoAdd = computeRedoTransition(undoAdd.nextDecorations, addEntry);
  assert.equal(redoAdd.nextDecorations.length, 1);
  assert.equal(redoAdd.shouldConsumeCredit, true);

  // Delete does NOT refund credit
  const delEntry = createHistoryEntry({
    type: 'delete',
    decorationId: dec.id,
    before: dec,
    after: null,
    consumedCredit: false,
    actorId: 'peer-a',
    actorName: 'A',
    revision: 2,
    timestamp: 2000,
  });
  const undoDel = computeUndoTransition([], delEntry);
  assert.equal(undoDel.nextDecorations.length, 1);
  assert.equal(undoDel.shouldRefundCredit, false);

  // Refund caps at maxCredits
  const start = 1_766_600_000_000;
  const init = createInitialAvailability(start, 6);
  const spent = consumeDecorationCredit(init, 'tx-1', start + 500).nextState;
  const refunded = refundDecorationCreditOnUndo(spent, 'undo-1', start + 1000);
  assert.equal(refunded.creditsRemaining, 2);
});

test('timezone formatting displays same universal instant in distinct IANA zones', () => {
  assert.equal(isValidTimezone('Asia/Kolkata'), true);
  assert.equal(isValidTimezone('America/New_York'), true);
  assert.equal(isValidTimezone('Invalid/Zone'), false);

  const instant = Date.UTC(2026, 11, 24, 13, 0, 0); // 13:00 UTC
  const ist = formatInstantInTimezone(instant, 'Asia/Kolkata');
  const ny = formatInstantInTimezone(instant, 'America/New_York');
  assert.notEqual(ist, ny);
  assert.equal(formatCountdown(3661_000), '01:01:01');
  assert.equal(detectClockDiscrepancy(10 * 60_000).hasDiscrepancy, true);
  assert.equal(detectClockDiscrepancy(60_000).hasDiscrepancy, false);
});

test('mergeDecorationLists resolves conflicting revisions deterministically', () => {
  const base = createDecorationRecord({
    type: 'bell',
    position: { x: 1, y: 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    message: 'Initial',
    memoryDate: '2026-12-20',
    authorName: 'A',
    authorId: 'a',
    now: 1000,
  });
  const remoteUpdated = { ...base, message: 'Updated by B', revision: 2, updatedAt: 2000 };
  const merged = mergeDecorationLists([base], [remoteUpdated]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].message, 'Updated by B');
});

test('signaling bundle roundtrip and backup mode isolation validation', () => {
  const code = encodeSignalingBundle({
    v: 1,
    kind: 'offer',
    sdp: { type: 'offer', sdp: 'v=0\r\n' },
    candidates: [],
    ecdhPublicKey: 'AAAA',
    senderName: 'Beloved',
    senderId: 'peer-1',
    roomTitle: 'Our Tree',
  });
  const decoded = decodeSignalingBundle(code, 'offer');
  assert.equal(decoded.senderName, 'Beloved');
  assert.throws(() => decodeSignalingBundle(code, 'answer'));

  const serialized = serializeBackup({
    formatVersion: 1,
    mode: 'solo',
    exportedAt: 12345,
    data: {
      treeState: null,
      decorations: [],
      history: [],
      snapshots: [],
      memories: [],
    },
  });
  assert.throws(() => parseAndValidateBackup(serialized, 'together'));
  const valid = parseAndValidateBackup(serialized, 'solo');
  assert.equal(valid.mode, 'solo');
});

test('branch-tip attachment slots sit on outer pine tips and expanded demo generates 58 lush ornaments & gifts', () => {
  for (let i = 0; i < 12; i++) {
    const slot = getBranchTipSlot(i);
    const radius = Math.hypot(slot.position.x, slot.position.z);
    assert.ok(radius > 0.35 && radius < 2.2, `branch tip radius out of range: ${radius}`);
    assert.ok(slot.position.y >= 0.65 && slot.position.y <= 5.5, `branch tip height out of range: ${slot.position.y}`);
  }

  const demo = generateCascadeDemoDecorations('solo_owner', 'Tester', '2026-12-25');
  assert.equal(demo.length, 58, `expected lush 58-item demo, got ${demo.length}`);

  const branchItems = demo.filter((d) => !isGroundPlacementType(d.type));
  const groundItems = demo.filter((d) => isGroundPlacementType(d.type));
  assert.equal(branchItems.length, 40);
  assert.equal(groundItems.length, 18);
  assert.ok(branchItems.some((d) => d.colorVariant === 'crimson'));
  assert.ok(branchItems.some((d) => d.type === 'poinsettia'));
  assert.ok(branchItems.some((d) => d.type === 'pinecone'));
  assert.ok(groundItems.some((d) => d.type === 'gift_card' && d.giftSize === 'large'));
  assert.ok(groundItems.some((d) => d.type === 'gift_card' && d.giftSize === 'small'));
  assert.ok(groundItems.some((d) => d.type === 'gift_box' && d.giftSize === 'large'));
  assert.ok(groundItems.some((d) => d.type === 'gift_box' && d.giftSize === 'small'));

  for (const g of groundItems) {
    assert.ok(g.position.y <= 0.35, `ground item floating too high: ${g.position.y}`);
    assert.equal(g.scale, GIFT_SIZE_SCALES[g.giftSize!]);
  }
});

test('25-day Bethlehem Star Advent verses and Star Journey map cover Dec 1 to Dec 25', () => {
  assert.equal(ADVENT_BIBLE_DAYS.length, 25);
  ADVENT_BIBLE_DAYS.forEach((entry, idx) => {
    assert.equal(entry.day, idx + 1);
    assert.ok(entry.textEn.trim().length > 10);
    assert.ok(entry.textTe.trim().length > 10);
    assert.ok(entry.referenceEn.trim().length > 2);
    assert.ok(entry.referenceTe.trim().length > 2);
  });

  assert.equal(getAdventDayForDate(new Date(2026, 11, 1)), 1);
  assert.equal(getAdventDayForDate(new Date(2026, 11, 6)), 6);
  assert.equal(getAdventDayForDate(new Date(2026, 11, 25)), 25);
  assert.equal(getAdventDayForDate(new Date(2026, 11, 30)), 25);
  assert.equal(getAdventDayForDate(new Date(2026, 10, 15)), 1);

  assert.equal(getWaypointForDay(1).id, 'prophecy');
  assert.equal(getWaypointForDay(25).id, 'manger');
});

test('daily carol scheduler switches automatically by December day and plays Jingle Bells on Dec 25', () => {
  const dec25 = getDailyCarolForDate(new Date(2026, 11, 25), 'auto');
  assert.equal(dec25.day, 25);
  assert.equal(dec25.themeId, 'jingle_bells');

  const dec24 = getDailyCarolForDate(new Date(2026, 11, 24), 'auto');
  assert.equal(dec24.day, 24);
  assert.equal(dec24.themeId, 'silent_night');

  const forced = getDailyCarolForDate(new Date(2026, 11, 10), 'joy_to_world');
  assert.equal(forced.themeId, 'joy_to_world');
});

test('snapshot keepsake mat framing separates image, divider, wrapped dedication, and footer without overlap', () => {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const [l1, l2] = wrapDedicationLines(
      'Peace, joy, and light under our evergreen across every mile together.',
      34,
    );
    assert.ok(l1.length > 0 && l2 && l2.length > 0);
    const layout = computeSnapshotFrameLayout(w, h, true);
    assert.ok(layout.borderInset < layout.pad);
    assert.ok(layout.dividerY > layout.imageY + h);
    assert.ok(layout.dedicationLine1Y > layout.dividerY + 8);
    assert.ok(layout.dedicationLine2Y > layout.dedicationLine1Y + 12);
    assert.ok(layout.subtitleY > layout.dedicationLine2Y + 12);
    assert.ok(layout.subtitleY < layout.outHeight - layout.borderInset - 8);
  }
});

test('Church share URL roundtrip and slug parsing use generic universal parameters', () => {
  const url = buildChurchShareUrl('https://example.org/noel/', {
    churchName: 'Christmas Sanctuary',
    greeting: 'Glory to God in the highest',
    language: 'bilingual',
    christmasEveVigil: true,
    preDecorated: true,
  });

  const query = url.slice(url.indexOf('?'));
  const parsed = parseChurchShareFromSearch(query);
  assert.ok(parsed);
  assert.equal(parsed.churchName, 'Christmas Sanctuary');
  assert.equal(parsed.greeting, 'Glory to God in the highest');
  assert.equal(parsed.language, 'bilingual');
  assert.equal(parsed.christmasEveVigil, true);
  assert.equal(parsed.preDecorated, true);

  assert.equal(parseChurchShareFromSearch('?foo=bar'), null);
  assert.equal(parseChurchSlugFromSearch('?c=sanctuary'), 'sanctuary');
  assert.equal(parseChurchSlugFromSearch('?c=../bad'), null);
});


