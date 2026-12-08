import React, { useEffect, useState } from 'react';
import {
  Minus,
  Palette,
  PenLine,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Decoration, GiftSize, OrnamentColorVariant, OrnamentNote } from '../../types/christmas';
import {
  GIFT_SIZE_SCALES,
  isGroundPlacementType,
  ORNAMENT_CATALOG,
} from '../../services/decorationService';
import { formatMemoryDate } from '../../utils/dateFormatting';
import { ScreenPosition } from '../ChristmasScene/ChristmasScene';

interface DecorationEditorProps {
  decoration: Decoration | null;
  anchorPos: ScreenPosition | null;
  displayTimezone: string;
  currentAuthorId?: string;
  currentAuthorName?: string;
  onClose: () => void;
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<
        Decoration,
        | 'position'
        | 'rotation'
        | 'scale'
        | 'colorVariant'
        | 'giftSize'
        | 'message'
        | 'notes'
        | 'memoryDate'
      >
    >,
  ) => void;
  onDelete: (id: string) => void;
}

const FINISH_DOTS: { id: OrnamentColorVariant; label: string; hex: string }[] = [
  { id: 'gold', label: 'Gold', hex: '#D4B475' },
  { id: 'crimson', label: 'Santa Red', hex: '#B41F2A' },
  { id: 'silver', label: 'Silver', hex: '#D5DCE2' },
  { id: 'ivory', label: 'Ivory', hex: '#F7F1E5' },
  { id: 'forest', label: 'Forest', hex: '#18442E' },
];

export const DecorationEditor: React.FC<DecorationEditorProps> = ({
  decoration,
  anchorPos,
  displayTimezone,
  currentAuthorId = 'local',
  currentAuthorName = 'Beloved',
  onClose,
  onUpdate,
  onDelete,
}) => {
  const [message, setMessage] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (decoration) {
      setMessage('');
      setMemoryDate(decoration.memoryDate);
      setConfirmDelete(false);
    }
  }, [decoration]);

  useEffect(() => {
    setExpanded(false);
    setConfirmDelete(false);
  }, [decoration?.id]);

  if (!decoration) return null;

  const catalogItem = ORNAMENT_CATALOG.find((c) => c.type === decoration.type);
  const radialAngle = Math.atan2(decoration.position.z, decoration.position.x);
  const radialDist = Math.hypot(decoration.position.x, decoration.position.z);
  const isGround = isGroundPlacementType(decoration.type);

  const handleOrbitMove = (nextAngle: number, nextY: number, nextDist: number) => {
    onUpdate(decoration.id, {
      position: {
        x: Number((Math.cos(nextAngle) * nextDist).toFixed(3)),
        y: Number(nextY.toFixed(3)),
        z: Number((Math.sin(nextAngle) * nextDist).toFixed(3)),
      },
      rotation: {
        ...decoration.rotation,
        y: Number((-nextAngle + Math.PI / 2).toFixed(3)),
      },
    });
  };

  const handleCycleColor = () => {
    const idx = FINISH_DOTS.findIndex((f) => f.id === decoration.colorVariant);
    const next = FINISH_DOTS[(idx + 1) % FINISH_DOTS.length];
    onUpdate(decoration.id, { colorVariant: next.id });
  };

  if (!expanded) {
    const left = anchorPos ? `${anchorPos.x}px` : '50%';
    const top = anchorPos ? `${Math.max(76, anchorPos.y - 26)}px` : '50%';

    return (
      <div
        role="toolbar"
        aria-label="Quick ornament adjustments"
        style={{ left, top, transform: 'translate(-50%, -100%)' }}
        className="fixed z-20 flex items-center gap-0.5 bg-[#0F261A]/95 border border-[#D4B475]/55 rounded-full px-1.5 py-1 text-[#F7F1E5] shadow-2xl max-w-[94vw]"
      >
        <button
          type="button"
          onClick={() =>
            onUpdate(decoration.id, {
              rotation: { ...decoration.rotation, y: Number((decoration.rotation.y - 0.4).toFixed(3)) },
            })
          }
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#D4B475]"
          aria-label="Rotate left"
          title="Rotate Left"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() =>
            onUpdate(decoration.id, {
              rotation: { ...decoration.rotation, y: Number((decoration.rotation.y + 0.4).toFixed(3)) },
            })
          }
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#D4B475]"
          aria-label="Rotate right"
          title="Rotate Right"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() =>
            onUpdate(decoration.id, {
              scale: Number(Math.max(0.6, decoration.scale / 1.15).toFixed(2)),
            })
          }
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#F7F1E5]"
          aria-label="Smaller size"
          title="Smaller"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() =>
            onUpdate(decoration.id, {
              scale: Number(Math.min(1.75, decoration.scale * 1.15).toFixed(2)),
            })
          }
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#F7F1E5]"
          aria-label="Larger size"
          title="Larger"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleCycleColor}
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#D4B475]"
          aria-label="Cycle finish color"
          title="Cycle Color"
        >
          <Palette className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#E5CA94]"
          aria-label="Edit position and note"
          title="Note & Position"
        >
          <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-8 h-8 rounded-full hover:bg-[#A61C24]/40 flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Remove ornament"
            title="Remove"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onDelete(decoration.id);
              onClose();
            }}
            className="px-2.5 h-7 rounded-full bg-[#A61C24] text-[#F7F1E5] text-[11px] font-semibold"
          >
            Delete
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full hover:bg-[#173828] flex items-center justify-center text-[#CFC4B0]"
          aria-label="Close ornament toolbar"
          title="Close"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Selected ornament editor"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 sm:bottom-20 z-20 w-[min(94vw,340px)] bg-[#0F261A]/95 border border-[#D4B475]/40 rounded-2xl p-4 text-[#F7F1E5] shadow-2xl max-h-[68vh] overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#D4B475]/20">
        <div>
          <h3 className="font-display text-lg font-semibold leading-tight">
            {catalogItem?.label ?? 'Ornament'}
          </h3>
          <p className="text-[11px] text-[#CFC4B0] mt-0.5">
            {decoration.authorName} · {formatMemoryDate(decoration.memoryDate, displayTimezone)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-[#D4B475] hover:bg-[#173828]"
            aria-label="Compact toolbar"
            title="Compact Toolbar"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Close ornament editor"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-2.5">
        {/* Finish Swatches & Quick S/M/L Size */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {FINISH_DOTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onUpdate(decoration.id, { colorVariant: f.id })}
                title={f.label}
                aria-label={`Finish ${f.label}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  decoration.colorVariant === f.id ? 'border-[#E5CA94] scale-110' : 'border-white/25'
                }`}
                style={{ backgroundColor: f.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(['small', 'medium', 'large'] as GiftSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() =>
                  onUpdate(decoration.id, {
                    giftSize: sz,
                    scale: GIFT_SIZE_SCALES[sz],
                  })
                }
                className={`px-2 py-1 rounded text-[10px] font-semibold uppercase border ${
                  Math.abs(decoration.scale - GIFT_SIZE_SCALES[sz]) < 0.08
                    ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                    : 'bg-[#0B1F15] text-[#CFC4B0] border-[#D4B475]/25'
                }`}
              >
                {sz[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="edit-angle" className="block text-[11px] text-[#D4B475] mb-1">
              Around Tree
            </label>
            <input
              id="edit-angle"
              type="range"
              min={-Math.PI}
              max={Math.PI}
              step={0.05}
              value={radialAngle}
              onChange={(e) =>
                handleOrbitMove(Number(e.target.value), decoration.position.y, radialDist)
              }
              className="w-full accent-[#D4B475]"
            />
          </div>

          <div>
            <label htmlFor="edit-height" className="block text-[11px] text-[#D4B475] mb-1">
              Height
            </label>
            <input
              id="edit-height"
              type="range"
              min={isGround ? 0.12 : 0.75}
              max={isGround ? 0.55 : 5.45}
              step={0.05}
              value={decoration.position.y}
              onChange={(e) =>
                handleOrbitMove(radialAngle, Number(e.target.value), radialDist)
              }
              className="w-full accent-[#D4B475]"
            />
          </div>

          <div>
            <label htmlFor="edit-depth" className="block text-[11px] text-[#D4B475] mb-1">
              Branch Depth
            </label>
            <input
              id="edit-depth"
              type="range"
              min={0.25}
              max={2.6}
              step={0.04}
              value={radialDist}
              onChange={(e) =>
                handleOrbitMove(radialAngle, decoration.position.y, Number(e.target.value))
              }
              className="w-full accent-[#D4B475]"
            />
          </div>

          <div>
            <label htmlFor="edit-scale" className="block text-[11px] text-[#D4B475] mb-1">
              Scale ({decoration.scale.toFixed(2)}×)
            </label>
            <input
              id="edit-scale"
              type="range"
              min={0.6}
              max={1.75}
              step={0.05}
              value={decoration.scale}
              onChange={(e) => onUpdate(decoration.id, { scale: Number(e.target.value) })}
              className="w-full accent-[#D4B475]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="edit-rot-y" className="block text-[11px] text-[#D4B475] mb-1">
            Spin
          </label>
          <input
            id="edit-rot-y"
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step={0.08}
            value={decoration.rotation.y}
            onChange={(e) =>
              onUpdate(decoration.id, {
                rotation: { ...decoration.rotation, y: Number(e.target.value) },
              })
            }
            className="w-full accent-[#D4B475]"
          />
        </div>

        {/* Shared Notes Thread (Both partners' notes under this ornament) */}
        {(() => {
          const existingNotes: OrnamentNote[] =
            decoration.notes && decoration.notes.length > 0
              ? decoration.notes
              : decoration.message?.trim()
                ? [
                    {
                      id: 'initial',
                      authorId: decoration.authorId,
                      authorName: decoration.authorName,
                      text: decoration.message,
                      createdAt: decoration.createdAt,
                    },
                  ]
                : [];
          return existingNotes.length > 0 ? (
            <div className="space-y-1 max-h-24 overflow-y-auto rounded-lg bg-[#0B1F15]/80 border border-[#D4B475]/20 p-2">
              {existingNotes.map((n) => (
                <div key={n.id} className="text-[11px] leading-snug">
                  <span className="font-semibold text-[#E5CA94]">{n.authorName}: </span>
                  <span className="text-[#F7F1E5]/90">{n.text}</span>
                </div>
              ))}
            </div>
          ) : null;
        })()}

        <input
          id="edit-memory-note"
          type="text"
          maxLength={220}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a shared note with your name…"
          aria-label="Memory note"
          className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5] focus:outline-none focus:border-[#D4B475]"
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              const trimmed = message.trim();
              if (!trimmed) return;
              const baseNotes: OrnamentNote[] =
                decoration.notes && decoration.notes.length > 0
                  ? decoration.notes
                  : decoration.message?.trim()
                    ? [
                        {
                          id: 'initial',
                          authorId: decoration.authorId,
                          authorName: decoration.authorName,
                          text: decoration.message,
                          createdAt: decoration.createdAt,
                        },
                      ]
                    : [];
              const nextNote: OrnamentNote = {
                id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                authorId: currentAuthorId,
                authorName: currentAuthorName,
                text: trimmed,
                createdAt: Date.now(),
              };
              onUpdate(decoration.id, {
                message: trimmed,
                notes: [...baseNotes, nextNote],
                memoryDate,
              });
              setMessage('');
            }}
            disabled={!message.trim()}
            className="flex-1 min-h-[38px] rounded-lg bg-[#A61C24] text-[#F7F1E5] text-xs font-semibold hover:bg-[#C4242E] disabled:opacity-45 transition-colors"
          >
            Add Note
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[38px] min-w-[38px] px-3 rounded-lg border border-[#D4B475]/30 text-[#CFC4B0] hover:text-[#F7F1E5] hover:border-[#D4B475] flex items-center justify-center"
              aria-label="Remove ornament"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onDelete(decoration.id);
                onClose();
              }}
              className="min-h-[38px] px-3 rounded-lg bg-[#173828] border border-[#D4B475] text-[#E5CA94] text-xs font-semibold"
            >
              Confirm
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
