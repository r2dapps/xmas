import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppMode,
  AppSettings,
  AvailabilityState,
  ChatMessage,
  ChurchShareConfig,
  Decoration,
  DecorationHistoryEntry,
  GiftSize,
  JournalEntry,
  OrnamentColorVariant,
  OrnamentType,
  PinAuthRecord,
  PlacementSurface,
  RoomState,
  SnapshotRecord,
  SynchronizationState,
  TreeState,
  Vector3Tuple,
} from './types/christmas';
import {
  createDefaultSettings,
  createDefaultSoloTree,
  soloDatabase,
} from './services/soloDatabase';
import {
  createDefaultRoomState,
  createDefaultSharedTree,
  createDefaultSyncState,
  togetherDatabase,
} from './services/togetherDatabase';
import { soloStore } from './store/soloStore';
import { togetherStore } from './store/togetherStore';
import { settingsStore } from './store/settingsStore';
import { audioService } from './services/audioService';
import {
  createHistoryEntry,
  generateCascadeDemoDecorations,
  generateRandomDemoDecorations,
} from './services/decorationService';
import {
  CardBorderTheme,
  captureSceneJpg,
  createSnapshotRecord,
  SnapshotAspect,
} from './services/snapshotService';
import { updateAvailabilityInterval } from './services/timeService';
import { createInitialAvailability } from './utils/conflictResolution';
import { getTodayIsoDate } from './utils/dateFormatting';
import {
  parseChurchShareFromSearch,
  parseChurchSlugFromSearch,
} from './utils/churchSharing';
import { ADVENT_BIBLE_DAYS, getAdventDayForDate } from './data/bibleVerses';
import { useLocalTime } from './hooks/useLocalTime';
import { useDecorationTimer } from './hooks/useDecorationTimer';
import { useUndoRedo } from './hooks/useUndoRedo';
import { useTreeState } from './hooks/useTreeState';
import { useDecorations } from './hooks/useDecorations';
import { useWebRTC } from './hooks/useWebRTC';
import { useSharedRoom } from './hooks/useSharedRoom';
import { useLocalDatabase } from './hooks/useLocalDatabase';
import { LoadingExperience } from './components/LoadingExperience/LoadingExperience';
import { PinLockScreen } from './components/PinLock/PinLockScreen';
import { InitialExperience } from './components/InitialExperience/InitialExperience';
import {
  CameraPreset,
  ChristmasScene,
  ScreenPosition,
} from './components/ChristmasScene/ChristmasScene';
import { FloatingControls, WhisperVerseData } from './components/FloatingControls/FloatingControls';
import { DecorationCollection } from './components/DecorationCollection/DecorationCollection';
import { DecorationEditor } from './components/DecorationEditor/DecorationEditor';
import { BibleVerses } from './components/BibleVerses/BibleVerses';
import { StarJourneyMapModal } from './components/AdventMap/StarJourneyMapModal';
import { ArOverlayHud } from './components/WebAR/ArOverlayHud';
import { ChristmasJournal } from './components/ChristmasJournal/ChristmasJournal';
import { MemorySnapshots } from './components/MemorySnapshots/MemorySnapshots';
import { InvitationModal } from './components/Invitation/InvitationModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import { ChurchShareModal } from './components/ChurchShare/ChurchShareModal';
import { SanctuaryProjectorOverlay } from './components/ChurchShare/SanctuaryProjectorOverlay';

interface PendingPlacement {
  type: OrnamentType;
  colorVariant: OrnamentColorVariant;
  giftSize: GiftSize;
  placementSurface: PlacementSurface;
  message: string;
  memoryDate: string;
  isPrivateWish: boolean;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [pinAuth, setPinAuth] = useState<PinAuthRecord | null>(null);
  const [localKey, setLocalKey] = useState<CryptoKey | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [enteredScene, setEnteredScene] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(createDefaultSettings);
  const [mode, setMode] = useState<AppMode>('solo');

  // Solo isolated state
  const [soloTree, setSoloTree] = useState<TreeState>(createDefaultSoloTree);
  const [soloDecorations, setSoloDecorations] = useState<Decoration[]>([]);
  const [soloHistory, setSoloHistory] = useState<DecorationHistoryEntry[]>([]);
  const [soloSnapshots, setSoloSnapshots] = useState<SnapshotRecord[]>([]);
  const [soloMemories, setSoloMemories] = useState<JournalEntry[]>([]);

  // Together isolated state
  const [roomState, setRoomState] = useState<RoomState>(() => createDefaultRoomState());
  const [togetherTree, setTogetherTree] = useState<TreeState>(createDefaultSharedTree);
  const [togetherDecorations, setTogetherDecorations] = useState<Decoration[]>([]);
  const [togetherHistory, setTogetherHistory] = useState<DecorationHistoryEntry[]>([]);
  const [togetherSnapshots, setTogetherSnapshots] = useState<SnapshotRecord[]>([]);
  const [togetherMemories, setTogetherMemories] = useState<JournalEntry[]>([]);
  const [togetherChats, setTogetherChats] = useState<ChatMessage[]>([]);
  const [availability, setAvailability] = useState<AvailabilityState>(() =>
    createInitialAvailability(),
  );
  const [syncState, setSyncState] = useState<SynchronizationState>(createDefaultSyncState);

  // UI state
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'collection'
    | 'bible'
    | 'starmap'
    | 'journal'
    | 'snapshots'
    | 'settings'
    | 'invitation'
    | 'church'
  >('none');
  const [arModeActive, setArModeActive] = useState(false);
  const [arSelectedDay, setArSelectedDay] = useState(() => getAdventDayForDate());
  const [arFacingMode, setArFacingMode] = useState<'environment' | 'user'>('environment');
  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(null);
  const [selectedScreenPos, setSelectedScreenPos] = useState<ScreenPosition | null>(null);
  const [pendingPlacement, setPendingPlacement] = useState<PendingPlacement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('default');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState(0);
  const [demoActive, setDemoActive] = useState(false);
  const [demoDecorations, setDemoDecorations] = useState<Decoration[]>([]);
  const [demoAnimationKey, setDemoAnimationKey] = useState(0);
  const [lightCeremonyKey, setLightCeremonyKey] = useState(0);
  const [idleDim, setIdleDim] = useState(false);
  const [whisperVerse, setWhisperVerse] = useState<WhisperVerseData | null>(null);
  const [sanctuaryView, setSanctuaryView] = useState(false);
  const [churchConfig, setChurchConfig] = useState<ChurchShareConfig>({
    churchName: 'Christmas Sanctuary',
    greeting: 'Glory to God in the highest, and on earth peace — Luke 2:14',
    language: 'bilingual',
    christmasEveVigil: true,
    preDecorated: true,
  });
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [pendingJoinRoomCode, setPendingJoinRoomCode] = useState<string | null>(null);

  const captureCanvasRef = useRef<(() => string | null) | null>(null);
  const startXrRef = useRef<
    | ((
        overlayEl: HTMLElement | null,
        onSessionEnd?: () => void,
      ) => Promise<{
        ok: boolean;
        end?: () => Promise<void>;
        error?: string;
      }>)
    | null
  >(null);
  const arVideoRef = useRef<HTMLVideoElement | null>(null);
  const sendMessageRef = useRef<((msg: Parameters<typeof webrtc.sendSyncMessage>[0]) => Promise<boolean>) | null>(null);
  const whisperTimerRef = useRef<number | null>(null);
  const whisperDayOffsetRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  // Online / Offline indicator listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Keep screen awake while viewing the 3D tree
  useEffect(() => {
    if (!unlocked || !enteredScene || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return;
    }
    let sentinel: WakeLockSentinel | null = null;
    let active = true;
    const requestLock = async () => {
      try {
        if (document.visibilityState === 'visible' && active) {
          sentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // WakeLock not supported or denied
      }
    };
    void requestLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release().catch(() => {});
    };
  }, [unlocked, enteredScene]);

  // Load isolated Solo & Together IndexedDB data once PIN is unlocked
  const loadAllVaults = useCallback(async (key: CryptoKey | null, participantName: string) => {
    const [soloData, togetherData] = await Promise.all([
      soloStore.loadAll(key),
      togetherStore.loadAll(key, participantName),
    ]);
    setSoloTree(soloData.tree);
    setSoloDecorations(soloData.decorations);
    setSoloHistory(soloData.history);
    setSoloSnapshots(soloData.snapshots);
    setSoloMemories(soloData.memories);

    setRoomState(togetherData.room);
    setTogetherTree(togetherData.tree);
    setTogetherDecorations(togetherData.decorations);
    setTogetherHistory(togetherData.history);
    setTogetherSnapshots(togetherData.snapshots);
    setTogetherMemories(togetherData.memories);
    setTogetherChats(togetherData.chats);
    setAvailability(togetherData.availability);
    setSyncState(togetherData.syncState);
  }, []);

  // Boot check for PIN auth, settings, and Church QR/Share links
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [[authRecord, loadedSettings]] = await Promise.all([
          Promise.all([soloDatabase.getPinAuth(), settingsStore.load()]),
          new Promise((resolve) => window.setTimeout(resolve, 2500)),
        ]);
        if (!active) return;
        setPinAuth(authRecord);

        let sharedChurch = parseChurchShareFromSearch(window.location.search);
        const slug = parseChurchSlugFromSearch(window.location.search);
        if (!sharedChurch && slug) {
          try {
            const resp = await fetch(`./churches/${slug}.json`);
            if (resp.ok) {
              sharedChurch = (await resp.json()) as ChurchShareConfig;
            }
          } catch {
            // Ignore missing preset slug
          }
        }

        if (sharedChurch && active) {
          setChurchConfig(sharedChurch);
          const nextSettings: AppSettings = {
            ...loadedSettings,
            verseLanguage: sharedChurch.language === 'te' ? 'te' : 'en',
            hasCompletedIntro: true,
          };
          setSettings(nextSettings);
          setMode('solo');
          await loadAllVaults(null, nextSettings.participantName);
          if (!active) return;
          if (sharedChurch.christmasEveVigil) {
            setSoloTree((t) => ({ ...t, lighting: 'christmas_eve_glow', christmasEveLit: true }));
          }
          if (sharedChurch.preDecorated) {
            const items = generateCascadeDemoDecorations(
              'solo_owner',
              sharedChurch.churchName,
              getTodayIsoDate(nextSettings.displayTimezone),
            );
            setDemoDecorations(items);
            setDemoActive(true);
            setDemoAnimationKey((k) => k + 1);
          }
          setUnlocked(true);
          setEnteredScene(true);
        } else {
          const joinRoomParam = new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase();
          setSettings(loadedSettings);
          setMode(joinRoomParam ? 'together' : loadedSettings.preferredMode);
          if (joinRoomParam) {
            setPendingJoinRoomCode(joinRoomParam);
          }
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAllVaults]);

  const handleUnlock = useCallback(
    async (key: CryptoKey) => {
      setLocalKey(key);
      await loadAllVaults(key, settings.participantName);
      setUnlocked(true);
      const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
      if (settings.hasCompletedIntro || autostart) {
        setEnteredScene(true);
      }
    },
    [loadAllVaults, settings.participantName, settings.hasCompletedIntro],
  );

  const handleCreatePin = useCallback(
    async (record: PinAuthRecord, key: CryptoKey, participantName: string) => {
      await soloDatabase.savePinAuth(record);
      setPinAuth(record);
      const nextSettings: AppSettings = {
        ...settings,
        participantName,
      };
      setSettings(nextSettings);
      await settingsStore.save(nextSettings);
      setLocalKey(key);
      await loadAllVaults(key, participantName);
      setUnlocked(true);
      const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
      if (autostart) {
        setEnteredScene(true);
      }
    },
    [settings, loadAllVaults],
  );

  // Sync audio volume, mute, & daily carol mode
  useEffect(() => {
    audioService.setVolume(settings.soundVolume);
    audioService.setMuted(settings.soundMuted);
    audioService.setCarolMode(settings.carolMode ?? 'auto');
    if (unlocked && enteredScene && !settings.soundMuted) {
      audioService.start();
    } else if (!enteredScene || !unlocked) {
      audioService.stop();
    }
  }, [unlocked, enteredScene, settings.soundVolume, settings.soundMuted, settings.carolMode]);

  // Keep settings.soundMuted synced if user unmutes via mini-player, day chime, or custom tracks
  useEffect(() => {
    if (!unlocked || !enteredScene) return;
    let prevMuted = audioService.getPlaybackState().muted;
    return audioService.subscribePlayback((state) => {
      if (prevMuted && !state.muted) {
        setSettings((prev) => {
          if (!prev.soundMuted) return prev;
          const next = { ...prev, soundMuted: false };
          void settingsStore.save(next);
          return next;
        });
      }
      prevMuted = state.muted;
    });
  }, [unlocked, enteredScene]);

  // Shared Room & WebRTC wiring
  const sharedRoom = useSharedRoom({
    localKey,
    room: roomState,
    setRoom: setRoomState,
    tree: togetherTree,
    setTree: setTogetherTree,
    decorations: togetherDecorations,
    setDecorations: setTogetherDecorations,
    history: togetherHistory,
    setHistory: setTogetherHistory,
    availability,
    setAvailability,
    memories: togetherMemories,
    setMemories: setTogetherMemories,
    chats: togetherChats,
    setChats: setTogetherChats,
    syncState,
    setSyncState,
    sendMessageRef,
  });

  const webrtc = useWebRTC({
    onIncomingSyncMessage: (msg) => {
      void sharedRoom.handleIncomingMessage(msg);
    },
    onPeerConnected: () => {
      void sharedRoom.sendFullStateHandshake();
      showToast('Connected directly with your partner.');
    },
  });
  sendMessageRef.current = webrtc.sendSyncMessage;

  // Time & shared availability countdown
  const { nowEpochMs } = useLocalTime(settings.displayTimezone);
  const handleAutoRefreshAvailability = useCallback(
    (refreshed: AvailabilityState) => {
      setAvailability(refreshed);
      void togetherDatabase.saveAvailability(refreshed);
    },
    [],
  );

  const timer = useDecorationTimer({
    availability,
    displayTimezone: settings.displayTimezone,
    nowEpochMs,
    peerClockDeltaMs: syncState.lastPeerClockDeltaMs,
    onAutoRefresh: handleAutoRefreshAvailability,
  });

  // Join ?room=CODE only after PIN unlock and vault load have completed
  useEffect(() => {
    if (!unlocked || booting || !pendingJoinRoomCode) return;
    const code = pendingJoinRoomCode;
    setPendingJoinRoomCode(null);
    setMode('together');
    setEnteredScene(true);
    setActiveModal('invitation');
    void webrtc.joinRoom(code, settings.participantName || 'Guest').catch((err) => {
      showToast(err instanceof Error ? err.message : `Could not join room ${code}.`);
    });
  }, [unlocked, booting, pendingJoinRoomCode, settings.participantName, webrtc, showToast]);

  // Active mode pointers (strictly isolated Solo vs Together)
  const activeTree = mode === 'solo' ? soloTree : togetherTree;
  const setActiveTree = mode === 'solo' ? setSoloTree : setTogetherTree;
  const activeDecorations = mode === 'solo' ? soloDecorations : togetherDecorations;
  const setActiveDecorations = mode === 'solo' ? setSoloDecorations : setTogetherDecorations;
  const setActiveHistory = mode === 'solo' ? setSoloHistory : setTogetherHistory;
  const activeSnapshots = mode === 'solo' ? soloSnapshots : togetherSnapshots;
  const setActiveSnapshots = mode === 'solo' ? setSoloSnapshots : setTogetherSnapshots;
  const activeMemories = mode === 'solo' ? soloMemories : togetherMemories;
  const setActiveMemories = mode === 'solo' ? setSoloMemories : setTogetherMemories;

  const undoRedo = useUndoRedo();

  const { setVariant, setLighting, toggleChristmasEveLight, setChristmasEveCeremony, persistTree } =
    useTreeState({
      mode,
      tree: activeTree,
      setTree: setActiveTree,
      onSyncTree: mode === 'together' ? sharedRoom.broadcastTreeUpdate : undefined,
    });

  const decorationActions = useDecorations({
    mode,
    actorId: mode === 'solo' ? 'solo_owner' : roomState.localParticipantId,
    actorName: settings.participantName || 'Beloved',
    decorations: activeDecorations,
    setDecorations: setActiveDecorations,
    setHistory: setActiveHistory,
    availability,
    setAvailability,
    undoRedo,
    onSyncOperation: mode === 'together' ? sharedRoom.broadcastDecorationOp : undefined,
  });

  const { exportModeBackup, importModeBackup } = useLocalDatabase(mode, localKey);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        void settingsStore.save(next);
        if (patch.participantName && patch.participantName.trim()) {
          setRoomState((r) => {
            const updatedRoom = { ...r, localParticipantName: patch.participantName!.trim() };
            void togetherDatabase.saveRoomState(updatedRoom);
            return updatedRoom;
          });
        }
        return next;
      });
    },
    [],
  );

  const handleSwitchMode = useCallback(
    (nextMode: AppMode) => {
      setMode(nextMode);
      setDemoActive(false);
      setSelectedDecorationId(null);
      setPendingPlacement(null);
      undoRedo.clearStacks();
      handleUpdateSettings({ preferredMode: nextMode });
      if (nextMode === 'together' && !webrtc.isConnected) {
        setActiveModal('invitation');
      }
    },
    [undoRedo, handleUpdateSettings, webrtc.isConnected],
  );

  const handleStartDemo = useCallback(() => {
    const actorId = mode === 'solo' ? 'solo_owner' : roomState.localParticipantId;
    const actorName = settings.participantName || 'Beloved';
    const items = generateRandomDemoDecorations(
      actorId,
      actorName,
      getTodayIsoDate(settings.displayTimezone),
    );
    setDemoDecorations(items);
    setDemoActive(true);
    setSelectedDecorationId(null);
    setPendingPlacement(null);
    setActiveModal('none');
    setCameraPreset('default');
    setCameraPresetTrigger((t) => t + 1);
    setEnteredScene(true);
    handleUpdateSettings({ hasCompletedIntro: true });
    if (!settings.soundMuted) {
      audioService.start();
    }
    audioService.playSoftChime();
    setDemoAnimationKey((k) => k + 1);
  }, [
    mode,
    roomState.localParticipantId,
    settings.participantName,
    settings.displayTimezone,
    settings.soundMuted,
    handleUpdateSettings,
  ]);

  const handleReplayDemo = useCallback(() => {
    if (demoDecorations.length === 0) {
      handleStartDemo();
      return;
    }
    audioService.playSoftChime();
    setDemoAnimationKey((k) => k + 1);
  }, [demoDecorations.length, handleStartDemo]);

  const handleApplyDemo = useCallback(async () => {
    if (mode !== 'solo' || demoDecorations.length === 0) return;
    const nextList = [...soloDecorations, ...demoDecorations];
    const lastItem = demoDecorations[demoDecorations.length - 1];
    const entry = createHistoryEntry({
      type: 'add',
      decorationId: lastItem.id,
      before: null,
      after: lastItem,
      consumedCredit: false,
      actorId: 'solo_owner',
      actorName: settings.participantName || 'Beloved',
      revision: 1,
    });
    setSoloDecorations(nextList);
    setSoloHistory((prev) => [...prev, entry]);
    await soloDatabase.commitDecorationChange(nextList, entry);
    setDemoActive(false);
    setSelectedDecorationId(null);
    audioService.playSoftChime();
    showToast(`Applied ${demoDecorations.length} demo decorations to Solo Tree.`);
  }, [mode, demoDecorations, soloDecorations, settings.participantName, showToast]);

  const handleExitDemo = useCallback(() => {
    setDemoActive(false);
    setSelectedDecorationId(null);
  }, []);

  const handlePlaceAtSurfacePoint = useCallback(
    async (point: Vector3Tuple, rotation: Vector3Tuple) => {
      if (!pendingPlacement) return;
      const res = await decorationActions.addDecoration({
        ...pendingPlacement,
        position: point,
        rotation,
      });
      setPendingPlacement(null);
      if (!res.ok) {
        showToast(res.error ?? 'Could not place ornament.');
      } else if (res.decoration) {
        audioService.playSoftChime();
        setSelectedDecorationId(res.decoration.id);
      }
    },
    [pendingPlacement, decorationActions, showToast],
  );

  const handleAddJournalEntry = useCallback(
    async (input: {
      kind: 'tradition' | 'prayer' | 'memory';
      title: string;
      body: string;
      year: number;
    }) => {
      const now = Date.now();
      const entry: JournalEntry = {
        id: `mem_${crypto.randomUUID()}`,
        kind: input.kind,
        title: input.title,
        body: input.body,
        year: input.year,
        createdAt: now,
        updatedAt: now,
        authorName: settings.participantName || 'Beloved',
        authorId: mode === 'solo' ? 'solo_owner' : roomState.localParticipantId,
        encrypted: Boolean(localKey),
      };
      setActiveMemories((prev) => [entry, ...prev]);
      if (mode === 'solo') {
        await soloDatabase.saveMemory(entry, localKey);
      } else {
        await togetherDatabase.saveMemory(entry, localKey);
        await sharedRoom.broadcastJournalEntry(entry);
      }
    },
    [settings.participantName, mode, roomState.localParticipantId, localKey, setActiveMemories, sharedRoom],
  );

  const handleDeleteJournalEntry = useCallback(
    async (id: string) => {
      setActiveMemories((prev) => prev.filter((m) => m.id !== id));
      if (mode === 'solo') {
        await soloDatabase.deleteMemory(id);
      } else {
        await togetherDatabase.deleteMemory(id);
      }
    },
    [mode, setActiveMemories],
  );

  const handleSendChat = useCallback(
    async (text: string) => {
      const chat: ChatMessage = {
        id: `chat_${crypto.randomUUID()}`,
        senderId: roomState.localParticipantId,
        senderName: settings.participantName || 'Beloved',
        text,
        timestamp: Date.now(),
      };
      setTogetherChats((prev) => [...prev, chat]);
      await togetherDatabase.saveChatMessage(chat, localKey);
      await sharedRoom.broadcastChatMessage(chat);
    },
    [roomState.localParticipantId, settings.participantName, localKey, sharedRoom],
  );

  const handleShareAppLink = useCallback(async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const shareTitle = 'Noel Together — Grow a 3D Christmas Tree';
    const shareText =
      'Decorate a shared 3D Christmas tree together day by day, read bilingual Dec 1–25 verses, and light Christmas Eve together.';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('Copied invitation link to share with your loved ones & church.');
    } catch {
      showToast('Share link ready in browser address bar.');
    }
  }, [showToast]);

  const handleCaptureSnapshot = useCallback(
    async (params: {
      title: string;
      dedication: string;
      includeFrame: boolean;
      aspect?: SnapshotAspect;
      borderTheme?: CardBorderTheme;
    }) => {
      const todayDay = getAdventDayForDate();
      const imageDataUrl = await captureSceneJpg({
        captureCanvas: () => captureCanvasRef.current?.() ?? null,
        dedication: params.dedication,
        includeKeepsakeFrame: params.includeFrame,
        aspect: params.aspect,
        borderTheme: params.borderTheme,
        dayBadgeLabel: params.includeFrame ? `Dec ${todayDay} · Bethlehem Journey` : undefined,
      });
      const record = createSnapshotRecord({
        title: params.title,
        dedication: params.dedication,
        imageDataUrl,
        decorations: activeDecorations,
        tree: activeTree,
        authorName: settings.participantName || 'Beloved',
      });
      setActiveSnapshots((prev) => [record, ...prev]);
      if (mode === 'solo') {
        await soloDatabase.saveSnapshot(record);
      } else {
        await togetherDatabase.saveSnapshot(record);
      }
      return record;
    },
    [activeDecorations, activeTree, settings.participantName, mode, setActiveSnapshots],
  );

  const handleRestoreStage = useCallback(
    async (snapshot: SnapshotRecord) => {
      const restoredDecs = snapshot.decorationsSnapshot;
      const restoredTree: TreeState = {
        ...snapshot.treeSnapshot,
        id: activeTree.id,
        revision: activeTree.revision + 1,
        updatedAt: Date.now(),
      };
      setActiveDecorations(restoredDecs);
      await persistTree(restoredTree);
      if (mode === 'solo') {
        await soloDatabase.replaceDecorations(restoredDecs);
      } else {
        await togetherDatabase.commitTogetherMutation({
          decorations: restoredDecs,
          tree: restoredTree,
        });
      }
      showToast(`Restored stage "${snapshot.title}".`);
      setActiveModal('none');
    },
    [activeTree.id, activeTree.revision, mode, persistTree, setActiveDecorations, showToast],
  );

  const handleDeleteSnapshot = useCallback(
    async (id: string) => {
      setActiveSnapshots((prev) => prev.filter((s) => s.id !== id));
      if (mode === 'solo') {
        await soloDatabase.deleteSnapshot(id);
      } else {
        await togetherDatabase.deleteSnapshot(id);
      }
    },
    [mode, setActiveSnapshots],
  );

  const handleImportBackup = useCallback(
    async (file: File) => {
      await importModeBackup(file);
      if (localKey) {
        await loadAllVaults(localKey, settings.participantName);
      }
    },
    [importModeBackup, localKey, loadAllVaults, settings.participantName],
  );

  const handleUpdateIntervalHours = useCallback(
    (hours: number) => {
      const next = updateAvailabilityInterval(availability, hours);
      setAvailability(next);
      void togetherDatabase.saveAvailability(next);
      if (mode === 'together') {
        void sharedRoom.broadcastAvailability(next);
      }
    },
    [availability, mode, sharedRoom],
  );

  const showWhisperVerse = useCallback(
    (advanceDay = false) => {
      if (whisperTimerRef.current) {
        window.clearTimeout(whisperTimerRef.current);
      }
      const baseDay = getAdventDayForDate();
      if (advanceDay) {
        whisperDayOffsetRef.current = (whisperDayOffsetRef.current + 1) % ADVENT_BIBLE_DAYS.length;
      }
      const idx = (baseDay - 1 + whisperDayOffsetRef.current) % ADVENT_BIBLE_DAYS.length;
      const entry = ADVENT_BIBLE_DAYS[idx];
      const lang = settings.verseLanguage;
      setWhisperVerse({
        text: lang === 'te' ? entry.textTe : entry.textEn,
        reference: lang === 'te' ? entry.referenceTe : entry.referenceEn,
        language: lang,
      });
      whisperTimerRef.current = window.setTimeout(() => {
        setWhisperVerse(null);
      }, 13500);
    },
    [settings.verseLanguage],
  );

  const handleLightTreeCeremony = useCallback(() => {
    setLightCeremonyKey((k) => k + 1);
    if (!activeTree.christmasEveLit) {
      toggleChristmasEveLight();
    }
    audioService.playSoftChime();
    showWhisperVerse(true);
  }, [activeTree.christmasEveLit, toggleChristmasEveLight, showWhisperVerse]);

  // Ambient idle dim for peaceful contemplation after 7s of stillness
  useEffect(() => {
    if (
      !enteredScene ||
      !unlocked ||
      demoActive ||
      sanctuaryView ||
      arModeActive ||
      activeModal !== 'none' ||
      Boolean(selectedDecorationId) ||
      Boolean(pendingPlacement)
    ) {
      setIdleDim(false);
      return;
    }

    let timerId: number | null = null;
    const armIdle = () => {
      setIdleDim(false);
      if (timerId) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setIdleDim(true);
      }, 7000);
    };

    armIdle();
    window.addEventListener('pointerdown', armIdle, { passive: true });
    window.addEventListener('wheel', armIdle, { passive: true });
    window.addEventListener('keydown', armIdle);
    return () => {
      if (timerId) window.clearTimeout(timerId);
      window.removeEventListener('pointerdown', armIdle);
      window.removeEventListener('wheel', armIdle);
      window.removeEventListener('keydown', armIdle);
    };
  }, [
    enteredScene,
    unlocked,
    demoActive,
    sanctuaryView,
    arModeActive,
    activeModal,
    selectedDecorationId,
    pendingPlacement,
  ]);

  // Brief quiet Advent verse welcome on entering sanctuary
  useEffect(() => {
    if (enteredScene && unlocked && !demoActive && !sanctuaryView) {
      const t = window.setTimeout(() => showWhisperVerse(false), 1200);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [enteredScene, unlocked, demoActive, sanctuaryView, showWhisperVerse]);

  if (booting) {
    return <LoadingExperience />;
  }

  if (!unlocked) {
    return (
      <PinLockScreen
        existingAuth={pinAuth}
        initialName={settings.participantName}
        onUnlock={handleUnlock}
        onCreatePin={handleCreatePin}
      />
    );
  }

  if (!enteredScene) {
    return (
      <>
        <InitialExperience
          mode={mode}
          settings={settings}
          tree={activeTree}
          onSelectMode={handleSwitchMode}
          onUpdateSettings={handleUpdateSettings}
          onUpdateTreeVariant={setVariant}
          onUpdateLighting={setLighting}
          onEnterScene={() => {
            handleUpdateSettings({ hasCompletedIntro: true });
            setEnteredScene(true);
            if (!settings.soundMuted) {
              audioService.start();
            }
          }}
          onStartDemo={handleStartDemo}
          onOpenTogetherPairing={() => setActiveModal('invitation')}
        />
        <InvitationModal
          isOpen={activeModal === 'invitation'}
          participantId={roomState.localParticipantId}
          participantName={settings.participantName}
          roomTitle={roomState.roomTitle}
          connectionState={webrtc.connectionState}
          statusDetail={webrtc.statusDetail}
          e2eeFingerprint={webrtc.e2eeFingerprint}
          partnerName={webrtc.connectedPartnerName}
          roomCode={webrtc.roomCode}
          members={webrtc.members}
          isRoomAdmin={webrtc.isRoomAdmin}
          voiceState={webrtc.voiceState}
          onHostRoom={webrtc.hostRoom}
          onJoinRoom={webrtc.joinRoom}
          onToggleVoice={webrtc.toggleVoice}
          onAdminMuteMember={webrtc.adminMuteMember}
          onAdminKickMember={webrtc.adminKickMember}
          onCreateOffer={webrtc.createOffer}
          onAcceptOffer={webrtc.acceptOffer}
          onAcceptAnswer={webrtc.acceptAnswer}
          onDisconnect={webrtc.disconnect}
          onClose={() => setActiveModal('none')}
        />
      </>
    );
  }

  const displayedDecorations = demoActive ? demoDecorations : activeDecorations;
  const selectedDecoration =
    displayedDecorations.find((d) => d.id === selectedDecorationId) ?? null;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0B1F15]"
      data-mode={mode}
      data-ornaments={displayedDecorations.length}
      data-demo={demoActive ? 'active' : 'off'}
      data-ar={arModeActive ? 'active' : 'off'}
    >
      {/* Live Camera Video Backdrop when WebAR Studio is active */}
      {arModeActive && (
        <div className="fixed inset-0 z-0 bg-[radial-gradient(circle_at_center,#173828_0%,#0B1F15_70%,#051009_100%)]">
          <video
            ref={arVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${arFacingMode === 'user' ? '-scale-x-100' : ''}`}
          />
        </div>
      )}

      <ChristmasScene
        treeVariant={activeTree.variant}
        treeBaseStyle={settings.treeBaseStyle ?? 'classic'}
        groundTheme={settings.groundTheme ?? 'christmas_plaza'}
        skyTheme={settings.skyTheme ?? 'evening_pine'}
        lightingPreset={activeTree.lighting}
        lightColorTheme={settings.lightColorTheme ?? 'warm_gold'}
        lightAnimation={settings.lightAnimation ?? 'twinkle'}
        lightPattern={settings.lightPattern ?? 'spiral'}
        christmasEveLit={activeTree.christmasEveLit}
        snowfall={settings.snowfall}
        autoRotate={!arModeActive && (sanctuaryView || settings.autoRotateCamera)}
        touchSensitivity={settings.touchSensitivity}
        bloomStrength={settings.bloomStrength ?? 0.03}
        mountainMist={settings.mountainMist ?? 0.45}
        arModeActive={arModeActive}
        decorations={displayedDecorations}
        selectedDecorationId={selectedDecorationId}
        placementModeActive={Boolean(pendingPlacement) && !demoActive && !sanctuaryView}
        placementSurface={pendingPlacement?.placementSurface}
        cameraPreset={cameraPreset}
        cameraPresetTrigger={cameraPresetTrigger}
        demoAnimationKey={demoAnimationKey}
        lightCeremonyKey={lightCeremonyKey}
        onSelectDecoration={(id) => {
          if (!demoActive && !sanctuaryView) {
            setSelectedDecorationId(id);
            if (!id) setSelectedScreenPos(null);
          }
        }}
        onSelectedScreenPos={setSelectedScreenPos}
        onPlaceAtSurfacePoint={handlePlaceAtSurfacePoint}
        onSceneReady={(fn) => {
          captureCanvasRef.current = fn;
        }}
        onXrControllerReady={(fn) => {
          startXrRef.current = fn;
        }}
      />

      {sanctuaryView ? (
        <SanctuaryProjectorOverlay
          churchConfig={churchConfig}
          onExit={() => setSanctuaryView(false)}
        />
      ) : arModeActive ? (
        <ArOverlayHud
          selectedDay={arSelectedDay}
          onChangeDay={setArSelectedDay}
          demoActive={demoActive}
          onToggleDemo={() => {
            if (demoActive) {
              setDemoActive(false);
            } else {
              handleStartDemo();
            }
          }}
          facingMode={arFacingMode}
          onToggleFacingMode={() =>
            setArFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
          }
          videoRef={arVideoRef}
          captureTreeCanvas={() => captureCanvasRef.current?.() ?? null}
          onLaunchWebXr={(el, onSessionEnd) =>
            startXrRef.current
              ? startXrRef.current(el, onSessionEnd)
              : Promise.resolve({ ok: false, error: '3D scene is still loading.' })
          }
          dedication={activeTree.dedication}
          onExitAr={() => setArModeActive(false)}
          onToast={showToast}
        />
      ) : (
        <FloatingControls
          mode={mode}
          dockCollapsed={dockCollapsed}
          idleDim={idleDim}
          onToggleDock={() => setDockCollapsed((c) => !c)}
          onSwitchMode={handleSwitchMode}
          onOpenCollection={() => {
            if (demoActive) setDemoActive(false);
            setActiveModal('collection');
          }}
          onOpenBible={() => setActiveModal('bible')}
          onOpenStarMap={() => setActiveModal('starmap')}
          onOpenArStudio={() => {
            setSelectedDecorationId(null);
            setActiveModal('none');
            setArModeActive(true);
          }}
          onOpenJournal={() => setActiveModal('journal')}
          onOpenSnapshots={() => setActiveModal('snapshots')}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenConnect={() => setActiveModal('invitation')}
          onOpenChurchShare={() => setActiveModal('church')}
          onShareLink={() => {
            void handleShareAppLink();
          }}
          onLightTree={() => {
            const order: Array<NonNullable<AppSettings['lightColorTheme']>> = [
              'warm_gold',
              'multicolor',
              'noel_classic',
              'frosted_ice',
              'aurora_emerald',
              'candy_cane',
              'bethlehem_starlight',
              'royal_crimson_gold',
            ];
            const labels: Record<NonNullable<AppSettings['lightColorTheme']>, string> = {
              warm_gold: 'Warm Champagne Gold',
              multicolor: 'Classic Multicolor',
              noel_classic: 'Noel Crimson & Gold',
              frosted_ice: 'Frosted Winter Ice',
              aurora_emerald: 'Aurora Emerald & Gold',
              candy_cane: 'Candy Cane Red & Pearl',
              bethlehem_starlight: 'Bethlehem Starlight',
              royal_crimson_gold: 'Royal Crimson & Gold',
            };
            const cur = settings.lightColorTheme ?? 'warm_gold';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            handleUpdateSettings({ lightColorTheme: next });
            setLightCeremonyKey((k) => k + 1);
            audioService.playSoftChime();
            showToast(`Tree Lights: ${labels[next]}`);
          }}
          onCycleLightAnim={() => {
            const order: Array<NonNullable<AppSettings['lightAnimation']>> = [
              'twinkle',
              'rgb_chase',
              'wave',
              'breathing',
              'sparkle',
              'candle_flicker',
              'aurora_sweep',
            ];
            const labels: Record<NonNullable<AppSettings['lightAnimation']>, string> = {
              twinkle: 'Warm Twinkle',
              rgb_chase: 'RGB Running Chase',
              wave: 'Vertical Wave',
              breathing: 'Gentle Breathing',
              sparkle: 'Starlight Sparkle',
              candle_flicker: 'Candlelight Flicker',
              aurora_sweep: 'Aurora Ribbon Sweep',
            };
            const cur = settings.lightAnimation ?? 'twinkle';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            handleUpdateSettings({ lightAnimation: next });
            showToast(`Light Motion: ${labels[next]}`);
          }}
          onCycleLightPattern={() => {
            const order: Array<NonNullable<AppSettings['lightPattern']>> = [
              'spiral',
              'vertical_cascade',
              'ring_tiers',
              'cathedral_drape',
            ];
            const labels: Record<NonNullable<AppSettings['lightPattern']>, string> = {
              spiral: 'Classic Spiral Garland',
              vertical_cascade: 'Vertical Cascade Strands',
              ring_tiers: 'Concentric Ring Tiers',
              cathedral_drape: 'Cathedral Swag Drapes',
            };
            const cur = settings.lightPattern ?? 'spiral';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            handleUpdateSettings({ lightPattern: next });
            showToast(`Light Pattern: ${labels[next]}`);
          }}
          onFollowTrain={() => {
            setCameraPreset('train_follow');
            setCameraPresetTrigger((t) => t + 1);
            showToast('Camera following Express Train (tap again to switch train)');
          }}
          onResetCamera={() => {
            setCameraPreset('default');
            setCameraPresetTrigger((t) => t + 1);
          }}
          treeBaseStyle={settings.treeBaseStyle ?? 'classic'}
          treeVariant={activeTree.variant}
          skyTheme={settings.skyTheme ?? 'evening_pine'}
          groundTheme={settings.groundTheme ?? 'christmas_plaza'}
          bloomStrength={settings.bloomStrength ?? 0.03}
          mountainMist={settings.mountainMist ?? 0.45}
          onChangeTreeBase={(base) => {
            handleUpdateSettings({ treeBaseStyle: base });
            if (base !== 'feathered' && activeTree.variant === 'feathered_pine') {
              setVariant('nordic_spruce');
            }
          }}
          onChangeTreeVariant={(variant) => setVariant(variant)}
          onChangeSkyTheme={(sky) => handleUpdateSettings({ skyTheme: sky })}
          onChangeGroundTheme={(ground) => handleUpdateSettings({ groundTheme: ground })}
          onChangeBloomStrength={(val) => handleUpdateSettings({ bloomStrength: val })}
          onChangeMountainMist={(val) => handleUpdateSettings({ mountainMist: val })}
          christmasEveLit={activeTree.christmasEveLit}
          whisperVerse={activeModal === 'none' && !selectedDecorationId ? whisperVerse : null}
          onToggleMute={() => handleUpdateSettings({ soundMuted: !settings.soundMuted })}
          onUndo={() => {
            void decorationActions.undoLatest();
          }}
          onRedo={() => {
            void decorationActions.redoLatest().then((res) => {
              if (!res.ok && res.error) showToast(res.error);
            });
          }}
          onLockApp={() => {
            audioService.stop();
            setUnlocked(false);
            setLocalKey(null);
          }}
          demoActive={demoActive}
          onStartDemo={handleStartDemo}
          onReplayDemo={handleReplayDemo}
          onApplyDemo={() => {
            void handleApplyDemo();
          }}
          onExitDemo={handleExitDemo}
          soundMuted={settings.soundMuted}
          canUndo={undoRedo.canUndo}
          canRedo={undoRedo.canRedo}
          placementModeActive={Boolean(pendingPlacement)}
          onCancelPlacement={() => setPendingPlacement(null)}
          connectionState={webrtc.connectionState}
          partnerName={webrtc.connectedPartnerName}
          e2eeFingerprint={webrtc.e2eeFingerprint}
          voiceState={webrtc.voiceState}
          onToggleVoice={() => {
            void webrtc.toggleVoice();
          }}
          creditsRemaining={timer.creditsRemaining}
          maxCredits={timer.maxCredits}
          countdownText={timer.countdownText}
          nextRefreshFormatted={timer.nextRefreshFormatted}
          clockWarningMessage={mode === 'together' ? timer.clockWarningMessage : null}
          decorationCount={displayedDecorations.length}
        />
      )}

      {/* Selected Ornament Contextual Quick Pill & Full Editor */}
      {activeModal === 'none' && !demoActive && !sanctuaryView && (
        <DecorationEditor
          decoration={selectedDecoration}
          anchorPos={selectedScreenPos}
          displayTimezone={settings.displayTimezone}
          currentAuthorId={mode === 'solo' ? 'solo_owner' : roomState.localParticipantId}
          currentAuthorName={settings.participantName || 'Beloved'}
          onClose={() => {
            setSelectedDecorationId(null);
            setSelectedScreenPos(null);
          }}
          onUpdate={(id, patch) => {
            void decorationActions.updateDecoration(id, patch);
          }}
          onDelete={(id) => {
            void decorationActions.deleteDecoration(id);
          }}
        />
      )}

      {/* Non-intrusive offline notice */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-4 z-20 rounded-lg bg-[#112A1E] border border-[#D4B475]/40 px-3 py-1.5 text-xs text-[#E5CA94]"
        >
          Offline · Local vault active
        </div>
      )}

      {/* Subtle status toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-[#112A1E] border border-[#D4B475] px-4 py-2 text-xs text-[#F7F1E5] shadow-xl"
        >
          {toast}
        </div>
      )}

      <DecorationCollection
        isOpen={activeModal === 'collection'}
        mode={mode}
        creditsRemaining={timer.creditsRemaining}
        maxCredits={timer.maxCredits}
        countdownText={timer.countdownText}
        nextRefreshFormatted={timer.nextRefreshFormatted}
        displayTimezone={settings.displayTimezone}
        onClose={() => setActiveModal('none')}
        onPlaceNaturally={async (payload) => {
          const res = await decorationActions.addDecoration(payload);
          if (res.ok && res.decoration) {
            audioService.playSoftChime();
            setSelectedDecorationId(res.decoration.id);
          }
          return res;
        }}
        onStartSurfacePlacement={(payload) => {
          setPendingPlacement(payload);
          setSelectedDecorationId(null);
        }}
      />

      <BibleVerses
        isOpen={activeModal === 'bible'}
        language={settings.verseLanguage}
        christmasEveLit={activeTree.christmasEveLit}
        onChangeLanguage={(lang) => handleUpdateSettings({ verseLanguage: lang })}
        onActivateChristmasEveVigil={() => {
          setLighting('christmas_eve_glow');
          if (!activeTree.christmasEveLit) {
            toggleChristmasEveLight();
          }
          audioService.playSoftChime();
          showToast('Christmas Eve Candlelight activated.');
        }}
        onClose={() => setActiveModal('none')}
      />

      <StarJourneyMapModal
        isOpen={activeModal === 'starmap'}
        language={settings.verseLanguage}
        onChangeLanguage={(lang) => handleUpdateSettings({ verseLanguage: lang })}
        onOpenArForDay={(day) => {
          setArSelectedDay(day);
          setArModeActive(true);
        }}
        onActivateChristmasEveVigil={() => {
          setLighting('christmas_eve_glow');
          if (!activeTree.christmasEveLit) {
            toggleChristmasEveLight();
          }
          audioService.playSoftChime();
          showToast('Nativity Candlelight activated.');
        }}
        onClose={() => setActiveModal('none')}
      />

      <ChristmasJournal
        isOpen={activeModal === 'journal'}
        mode={mode}
        participantId={roomState.localParticipantId}
        participantName={settings.participantName}
        displayTimezone={settings.displayTimezone}
        decorations={activeDecorations}
        memories={activeMemories}
        chats={togetherChats}
        isPeerConnected={webrtc.isConnected}
        onAddJournalEntry={handleAddJournalEntry}
        onDeleteJournalEntry={handleDeleteJournalEntry}
        onSendChat={handleSendChat}
        onSelectDecoration={(id) => setSelectedDecorationId(id)}
        onClose={() => setActiveModal('none')}
      />

      <MemorySnapshots
        isOpen={activeModal === 'snapshots'}
        tree={activeTree}
        snapshots={activeSnapshots}
        displayTimezone={settings.displayTimezone}
        onCaptureSnapshot={handleCaptureSnapshot}
        onRestoreStage={handleRestoreStage}
        onDeleteSnapshot={handleDeleteSnapshot}
        onToggleChristmasEveCeremony={(dedication) => {
          setChristmasEveCeremony(dedication);
          audioService.playSoftChime();
        }}
        onClose={() => setActiveModal('none')}
      />

      <InvitationModal
        isOpen={activeModal === 'invitation'}
        participantId={roomState.localParticipantId}
        participantName={settings.participantName}
        roomTitle={roomState.roomTitle}
        connectionState={webrtc.connectionState}
        statusDetail={webrtc.statusDetail}
        e2eeFingerprint={webrtc.e2eeFingerprint}
        partnerName={webrtc.connectedPartnerName}
        roomCode={webrtc.roomCode}
        members={webrtc.members}
        isRoomAdmin={webrtc.isRoomAdmin}
        voiceState={webrtc.voiceState}
        onHostRoom={webrtc.hostRoom}
        onJoinRoom={webrtc.joinRoom}
        onToggleVoice={webrtc.toggleVoice}
        onAdminMuteMember={webrtc.adminMuteMember}
        onAdminKickMember={webrtc.adminKickMember}
        onCreateOffer={webrtc.createOffer}
        onAcceptOffer={webrtc.acceptOffer}
        onAcceptAnswer={webrtc.acceptAnswer}
        onDisconnect={webrtc.disconnect}
        onClose={() => setActiveModal('none')}
      />

      <ChurchShareModal
        isOpen={activeModal === 'church'}
        initialConfig={churchConfig}
        onSaveConfig={(nextCfg) => setChurchConfig(nextCfg)}
        onEnterSanctuaryView={(nextCfg) => {
          setChurchConfig(nextCfg);
          if (nextCfg.christmasEveVigil) {
            setLighting('christmas_eve_glow');
            if (!activeTree.christmasEveLit) {
              toggleChristmasEveLight();
            }
          }
          if (nextCfg.preDecorated && activeDecorations.length === 0 && !demoActive) {
            handleStartDemo();
          }
          setSanctuaryView(true);
        }}
        onClose={() => setActiveModal('none')}
      />

      <SettingsModal
        isOpen={activeModal === 'settings'}
        mode={mode}
        settings={settings}
        tree={activeTree}
        availability={availability}
        onUpdateSettings={handleUpdateSettings}
        onUpdateTreeVariant={setVariant}
        onUpdateLighting={setLighting}
        onUpdateIntervalHours={handleUpdateIntervalHours}
        onSelectCameraPreset={(preset) => {
          setCameraPreset(preset);
          setCameraPresetTrigger((t) => t + 1);
        }}
        onSwitchMode={handleSwitchMode}
        onOpenChurchShare={() => setActiveModal('church')}
        onEnterSanctuaryView={() => setSanctuaryView(true)}
        onExportBackup={exportModeBackup}
        onImportBackup={handleImportBackup}
        onReturnToSetup={() => setEnteredScene(false)}
        onClose={() => setActiveModal('none')}
      />
    </div>
  );
}
