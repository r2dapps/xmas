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
  clampDecorationPosition,
  computeNaturalPlacement,
  computeRedoTransition,
  computeUndoTransition,
  createDecorationRecord,
  createHistoryEntry,
  generateCascadeDemoDecorations,
  GIFT_SIZE_SCALES,
  isDecorationOnGround,
  isGroundPlacementType,
  resolvePlacementSurface,
} from '../services/decorationService';
import {
  adaptPositionToTreeEnvelope,
  getBranchTipSlot,
  getTreeVariantShapeMultiplier,
} from './treeGeometryMath';
import { computeMountainFogParams } from './atmosphereMath';
import {
  detectClockDiscrepancy,
  formatCountdown,
  formatInstantInTimezone,
  isValidTimezone,
} from './timezone';
import { decodeSignalingBundle, encodeSignalingBundle } from '../services/signalingService';
import { parseAndValidateBackup, serializeBackup } from './exportImport';
import { getDailyCarolForDate } from '../services/audioService';
import {
  computeSnapshotFrameLayout,
  getPreferredVideoFormat,
  wrapDedicationLines,
} from '../services/snapshotService';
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

test('Feathered Pine ornament envelope places ornaments on outer frond tips and syncs with tree variant shape multipliers', () => {
  const classicMid = getBranchTipSlot(4).position;
  const featheredNordic = adaptPositionToTreeEnvelope(classicMid, false, 'feathered', 'nordic_spruce');
  const normY = Math.min(0.95, Math.max(0, (featheredNordic.y - 0.72) / 4.95));
  const featheredCone = Math.max(0.24, 1.92 * (1 - normY));
  const actualRadius = Math.hypot(featheredNordic.x, featheredNordic.z);
  assert.ok(
    actualRadius > featheredCone + 0.1,
    `feathered ornament buried inside fronds: radius ${actualRadius} <= cone ${featheredCone}`,
  );

  // Wider variants (frosted_cedar) expand radial placement vs alpine_fir (slender)
  const frostedPos = adaptPositionToTreeEnvelope(classicMid, false, 'classic', 'frosted_cedar');
  const alpinePos = adaptPositionToTreeEnvelope(classicMid, false, 'classic', 'alpine_fir');
  assert.ok(
    Math.hypot(frostedPos.x, frostedPos.z) > Math.hypot(alpinePos.x, alpinePos.z),
    'frosted_cedar should sit wider than slender alpine_fir',
  );
  assert.ok(alpinePos.y > frostedPos.y, 'taller alpine_fir should scale Y higher than frosted_cedar');

  // Legacy feathered_pine variant maps cleanly to unit multiplier
  assert.deepEqual(getTreeVariantShapeMultiplier('feathered_pine'), { xz: 1, y: 1 });

  // Ground gifts remain anchored on ground regardless of base style
  const groundGift = { x: 1.8, y: 0.22, z: 0.9 };
  assert.deepEqual(
    adaptPositionToTreeEnvelope(groundGift, true, 'feathered', 'alpine_fir'),
    groundGift,
  );
});

test('getPreferredVideoFormat returns safe browser-default fallback when MediaRecorder is unavailable', () => {
  const fmt = getPreferredVideoFormat();
  assert.equal(fmt.mime, null);
  assert.equal(fmt.ext, 'mp4');
});

test('small gift boxes can attach to tree branches while floor gifts remain anchored under the tree', () => {
  assert.equal(resolvePlacementSurface('gift_box', undefined, 'small'), 'branch');
  assert.equal(resolvePlacementSurface('gift_box', undefined, 'medium'), 'ground');
  assert.equal(resolvePlacementSurface('gift_box', 'branch', 'medium'), 'branch');
  assert.equal(resolvePlacementSurface('gift_box', 'ground', 'small'), 'ground');
  assert.equal(resolvePlacementSurface('gift_card', 'branch', 'small'), 'ground');

  const branchGiftPlacement = computeNaturalPlacement('gift_box', 2, GIFT_SIZE_SCALES.small, 'branch');
  assert.ok(
    branchGiftPlacement.position.y > 0.7,
    `expected branch gift elevated on pine tip, got y=${branchGiftPlacement.position.y}`,
  );

  const branchGift = createDecorationRecord({
    type: 'gift_box',
    position: branchGiftPlacement.position,
    rotation: branchGiftPlacement.rotation,
    giftSize: 'small',
    placementSurface: 'branch',
    message: 'Tiny branch parcel',
    memoryDate: '2026-12-24',
    authorName: 'Tester',
    authorId: 'solo_owner',
  });
  assert.equal(isDecorationOnGround(branchGift), false);
  assert.ok(branchGift.position.y > 0.7);

  // Moving a branch-hung gift preserves elevated Y instead of clamping to floor
  const moved = clampDecorationPosition({ x: 1.1, y: 2.9, z: 0.4 }, 'gift_box', 'branch');
  assert.equal(moved.y, 2.9);

  // Legacy floor gift without placementSurface stays recognized as ground
  assert.equal(
    isDecorationOnGround({ type: 'gift_box', position: { x: 1.5, y: 0.2, z: 0.8 } }),
    true,
  );
  // Floor gift placement sits on tree skirt
  const floorGiftPlacement = computeNaturalPlacement('gift_box', 2, GIFT_SIZE_SCALES.large, 'ground');
  assert.ok(floorGiftPlacement.position.y <= 0.35);
});

test('Grand Noble Fir base style and Holly & Gold foliage variant compute valid outer branch tip envelopes', () => {
  const sample = getBranchTipSlot(5).position;
  const noblePos = adaptPositionToTreeEnvelope(sample, false, 'royal_noble', 'crimson_berry');
  const radius = Math.hypot(noblePos.x, noblePos.z);
  assert.ok(radius > 0.3 && radius < 2.3, `noble fir radius out of bounds: ${radius}`);
  assert.ok(noblePos.y >= 0.85 && noblePos.y <= 5.5, `noble fir y out of bounds: ${noblePos.y}`);

  const mult = getTreeVariantShapeMultiplier('crimson_berry');
  assert.equal(mult.xz, 1.05);
  assert.equal(mult.y, 1.02);
});

test('procedural mountain mist clamps intensity, preserves clear foreground fog bounds, and harmonizes tint per sky', () => {
  const zero = computeMountainFogParams(0, 0.017, 'candlelight_evening', 'evening_pine');
  assert.equal(zero.mistDensity, 0);
  assert.equal(zero.valleySheetOpacity, 0);
  assert.equal(zero.ridgeVeilOpacity, 0);
  assert.equal(zero.expFogDensity, 0.017);

  const high = computeMountainFogParams(1.5, 0.017, 'midnight_starlight', 'bethlehem_night');
  assert.equal(high.mistDensity, 1);
  assert.ok(high.expFogDensity > 0.025 && high.expFogDensity <= 0.04);
  assert.ok(high.valleySheetOpacity > 0.45 && high.ridgeVeilOpacity > 0.4);
  assert.equal(high.mistGlowHex, 0xf7dca2);

  const aurora = computeMountainFogParams(0.5, 0.017, 'candlelight_evening', 'aurora_borealis');
  assert.equal(aurora.mistGlowHex, 0x8ef0cf);
  assert.notEqual(aurora.mistColorHex, high.mistColorHex);
});




