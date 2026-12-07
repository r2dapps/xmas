import React, { useState } from 'react';
import { Camera, Download, Flame, Trash2, X } from 'lucide-react';
import { SnapshotRecord, TreeState } from '../../types/christmas';
import { formatTimestamp } from '../../utils/dateFormatting';
import { downloadJpgDataUrl } from '../../services/snapshotService';

interface MemorySnapshotsProps {
  isOpen: boolean;
  tree: TreeState;
  snapshots: SnapshotRecord[];
  displayTimezone: string;
  onCaptureSnapshot: (params: {
    title: string;
    dedication: string;
    includeFrame: boolean;
  }) => Promise<SnapshotRecord>;
  onRestoreStage: (snapshot: SnapshotRecord) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
  onToggleChristmasEveCeremony: (dedication: string) => void;
  onClose: () => void;
}

export const MemorySnapshots: React.FC<MemorySnapshotsProps> = ({
  isOpen,
  tree,
  snapshots,
  displayTimezone,
  onCaptureSnapshot,
  onRestoreStage,
  onDeleteSnapshot,
  onToggleChristmasEveCeremony,
  onClose,
}) => {
  const [title, setTitle] = useState('Christmas Keepsake');
  const [dedication, setDedication] = useState(tree.dedication);
  const [includeFrame, setIncludeFrame] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCapture = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const created = await onCaptureSnapshot({
        title,
        dedication,
        includeFrame,
      });
      downloadJpgDataUrl(
        created.imageDataUrl,
        `${created.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'christmas-tree'}.jpg`,
      );
      setNotice('High-resolution JPG downloaded and preserved in your local keepsakes.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to capture scene.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="snapshots-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-6 text-[#F7F1E5] shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#D4B475]/20">
          <div>
            <h2 id="snapshots-title" className="font-display text-2xl font-semibold">
              Snapshots &amp; Glow
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Close snapshots and keepsakes"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Christmas Eve Lighting & Dedication */}
        <section className="rounded-xl bg-[#112A1E] border border-[#D4B475]/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#E5CA94]">
                Christmas Eve Lights
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onToggleChristmasEveCeremony(dedication)}
              className={`min-h-[42px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                tree.christmasEveLit
                  ? 'bg-[#D4B475] text-[#0B1F15]'
                  : 'border border-[#D4B475] bg-[#173828] text-[#F7F1E5]'
              }`}
            >
              <Flame className="w-4 h-4" aria-hidden="true" />
              <span>{tree.christmasEveLit ? 'Christmas Eve Lights On' : 'Light Christmas Eve Tree'}</span>
            </button>
          </div>

          <div>
            <label htmlFor="snapshot-dedication" className="block text-[11px] text-[#D4B475] mb-1">
              Personalized Christmas Dedication
            </label>
            <input
              id="snapshot-dedication"
              type="text"
              maxLength={96}
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
              className="w-full min-h-[42px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
            />
          </div>
        </section>

        {/* JPG Capture Controls */}
        <section className="rounded-xl bg-[#112A1E] border border-[#D4B475]/25 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="snapshot-title" className="block text-[11px] text-[#D4B475] mb-1">
                Snapshot Title
              </label>
              <input
                id="snapshot-title"
                type="text"
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[42px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
              />
            </div>

            <div className="flex items-end">
              <label className="w-full min-h-[42px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/25 px-3 flex items-center gap-2 text-xs text-[#CFC4B0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFrame}
                  onChange={(e) => setIncludeFrame(e.target.checked)}
                  className="accent-[#D4B475] w-4 h-4"
                />
                <span>Include keepsake dedication border</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCapture}
            disabled={busy}
            className="w-full min-h-[44px] rounded-xl bg-[#A61C24] text-[#F7F1E5] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#C4242E] disabled:opacity-60"
          >
            <Camera className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
            <span>{busy ? 'Rendering…' : 'Capture JPG'}</span>
          </button>

          {notice && (
            <p role="status" className="text-xs text-[#E5CA94]">
              {notice}
            </p>
          )}
        </section>

        {/* Historical Snapshots Gallery */}
        <section className="space-y-3">
          <h3 className="text-xs font-medium text-[#D4B475]">
            Saved Stages ({snapshots.length})
          </h3>
          {snapshots.length === 0 ? (
            <p className="text-xs text-[#CFC4B0] py-2">
              No snapshots yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-xl border border-[#D4B475]/25 bg-[#0B1F15]/65 overflow-hidden flex flex-col"
                >
                  <img
                    src={snap.imageDataUrl}
                    alt={snap.title}
                    className="w-full h-40 object-cover bg-[#0B1F15]"
                  />
                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#F7F1E5]">{snap.title}</div>
                      <div className="text-[11px] text-[#CFC4B0] mt-0.5">
                        {formatTimestamp(snap.createdAt, displayTimezone)} ·{' '}
                        {snap.decorationsSnapshot.length} ornaments
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          downloadJpgDataUrl(
                            snap.imageDataUrl,
                            `${snap.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'keepsake'}.jpg`,
                          )
                        }
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#D4B475]/30 text-[11px] text-[#F7F1E5] inline-flex items-center gap-1"
                        aria-label={`Download ${snap.title}`}
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>JPG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestoreStage(snap)}
                        className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-[#173828] border border-[#D4B475]/35 text-[11px] text-[#E5CA94]"
                      >
                        Revisit Stage
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#CFC4B0]/70 hover:text-[#F7F1E5]"
                        aria-label={`Delete snapshot ${snap.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
