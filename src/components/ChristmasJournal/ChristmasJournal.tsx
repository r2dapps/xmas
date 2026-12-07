import React, { useState } from 'react';
import { Lock, Send, Trash2, X } from 'lucide-react';
import {
  AppMode,
  ChatMessage,
  Decoration,
  JournalEntry,
} from '../../types/christmas';
import { ORNAMENT_CATALOG } from '../../services/decorationService';
import { formatMemoryDate, formatTimestamp } from '../../utils/dateFormatting';

interface ChristmasJournalProps {
  isOpen: boolean;
  mode: AppMode;
  participantId: string;
  participantName: string;
  displayTimezone: string;
  decorations: Decoration[];
  memories: JournalEntry[];
  chats: ChatMessage[];
  isPeerConnected: boolean;
  onAddJournalEntry: (entry: {
    kind: 'tradition' | 'prayer' | 'memory';
    title: string;
    body: string;
    year: number;
  }) => Promise<void>;
  onDeleteJournalEntry: (id: string) => Promise<void>;
  onSendChat: (text: string) => Promise<void>;
  onSelectDecoration: (id: string) => void;
  onClose: () => void;
}

export const ChristmasJournal: React.FC<ChristmasJournalProps> = ({
  isOpen,
  mode,
  participantId,
  displayTimezone,
  decorations,
  memories,
  chats,
  isPeerConnected,
  onAddJournalEntry,
  onDeleteJournalEntry,
  onSendChat,
  onSelectDecoration,
  onClose,
}) => {
  const [tab, setTab] = useState<'journal' | 'timeline' | 'chat'>('journal');
  const [kind, setKind] = useState<'tradition' | 'prayer' | 'memory'>('prayer');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [chatInput, setChatInput] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setBusy(true);
    try {
      await onAddJournalEntry({
        kind,
        title: title.trim(),
        body: body.trim(),
        year,
      });
      setTitle('');
      setBody('');
    } finally {
      setBusy(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    await onSendChat(text);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-modal-title"
    >
      <div className="w-full sm:max-w-2xl h-[86vh] sm:h-[82vh] flex flex-col bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl text-[#F7F1E5] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D4B475]/20 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="journal-modal-title" className="font-display text-2xl font-semibold">
              {mode === 'together' ? 'Shared Journal' : 'Christmas Journal'}
            </h2>
            <p className="text-[11px] text-[#CFC4B0] flex items-center gap-1.5 mt-0.5">
              <Lock className="w-3 h-3 text-[#D4B475]" aria-hidden="true" />
              <span>Encrypted locally{mode === 'together' ? ' & P2P' : ''}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Close journal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-[#D4B475]/15 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('journal')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
              tab === 'journal' ? 'bg-[#D4B475] text-[#0B1F15] font-semibold' : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
            }`}
          >
            Traditions &amp; Prayers ({memories.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('timeline')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
              tab === 'timeline' ? 'bg-[#D4B475] text-[#0B1F15] font-semibold' : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
            }`}
          >
            Ornament Timeline ({decorations.length})
          </button>
          {mode === 'together' && (
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
                tab === 'chat' ? 'bg-[#D4B475] text-[#0B1F15] font-semibold' : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
              }`}
            >
              Private Chat ({chats.length})
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'journal' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveEntry}
                className="bg-[#112A1E] border border-[#D4B475]/25 rounded-xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="journal-kind" className="block text-[11px] text-[#D4B475] mb-1">
                      Entry Type
                    </label>
                    <select
                      id="journal-kind"
                      value={kind}
                      onChange={(e) => setKind(e.target.value as 'tradition' | 'prayer' | 'memory')}
                      className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
                    >
                      <option value="prayer">Prayer</option>
                      <option value="tradition">Yearly Tradition</option>
                      <option value="memory">Memory</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="journal-year" className="block text-[11px] text-[#D4B475] mb-1">
                      Year
                    </label>
                    <input
                      id="journal-year"
                      type="number"
                      min={1990}
                      max={2100}
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5] tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="journal-title" className="block text-[11px] text-[#D4B475] mb-1">
                      Title
                    </label>
                    <input
                      id="journal-title"
                      type="text"
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Christmas Eve Prayer"
                      className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="journal-body" className="block text-[11px] text-[#D4B475] mb-1">
                    Reflection
                  </label>
                  <textarea
                    id="journal-body"
                    rows={3}
                    maxLength={1000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write a prayer, gratitude note, or yearly Christmas tradition…"
                    className="w-full rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 py-2 text-xs text-[#F7F1E5]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[40px] px-4 rounded-lg bg-[#A61C24] text-[#F7F1E5] text-xs font-semibold hover:bg-[#C4242E] transition-colors"
                >
                  {busy ? 'Saving…' : 'Save Entry'}
                </button>
              </form>

              {memories.length === 0 ? (
                <p className="text-xs text-[#CFC4B0] text-center py-4">
                  No entries yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {memories.map((entry) => (
                    <article
                      key={entry.id}
                      className="border border-[#D4B475]/20 bg-[#0B1F15]/55 rounded-xl p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#D4B475]">
                            {entry.kind === 'prayer'
                              ? 'Prayer'
                              : entry.kind === 'tradition'
                                ? 'Yearly Tradition'
                                : 'Memory'}{' '}
                            · {entry.year} · {entry.authorName} ·{' '}
                            {formatTimestamp(entry.createdAt, displayTimezone)}
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#F7F1E5] mt-0.5">
                            {entry.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteJournalEntry(entry.id)}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#CFC4B0]/70 hover:text-[#F7F1E5]"
                          aria-label={`Delete journal entry ${entry.title}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-xs text-[#CFC4B0] leading-relaxed mt-2 whitespace-pre-wrap">
                        {entry.body}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'timeline' && (
            <div className="space-y-3">
              {decorations.length === 0 ? (
                <p className="text-sm text-[#CFC4B0] text-center py-8">
                  Hang ornaments on the tree to build your dated decoration timeline.
                </p>
              ) : (
                decorations.map((dec) => {
                  const info = ORNAMENT_CATALOG.find((c) => c.type === dec.type);
                  return (
                    <div
                      key={dec.id}
                      className="border border-[#D4B475]/20 bg-[#0B1F15]/55 rounded-xl p-4 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs text-[#D4B475]">
                          {info?.label ?? dec.type} · {dec.authorName} ·{' '}
                          {formatMemoryDate(dec.memoryDate, displayTimezone)}
                          {dec.isPrivateWish ? ' · Private Wish' : ''}
                        </div>
                        <p className="text-sm text-[#F7F1E5] mt-1">
                          {dec.message || 'No written note attached.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDecoration(dec.id);
                          onClose();
                        }}
                        className="min-h-[38px] px-3 rounded-lg border border-[#D4B475]/35 text-xs text-[#E5CA94] hover:border-[#D4B475] shrink-0"
                      >
                        Inspect
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'chat' && mode === 'together' && (
            <div className="flex flex-col h-full min-h-[320px]">
              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 pb-4">
                {chats.length === 0 ? (
                  <p className="text-xs text-[#CFC4B0] text-center py-8">
                    {isPeerConnected
                      ? 'Your direct end-to-end encrypted channel is open. Say something warm.'
                      : 'Pair with your partner to exchange live encrypted messages, or leave a note that syncs when you reconnect.'}
                  </p>
                ) : (
                  chats.map((msg) => {
                    const isSelf = msg.senderId === participantId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                            isSelf
                              ? 'bg-[#173828] border border-[#D4B475]/45 text-[#F7F1E5]'
                              : 'bg-[#0B1F15] border border-[#D4B475]/20 text-[#CFC4B0]'
                          }`}
                        >
                          <div className="text-[10px] text-[#D4B475] mb-0.5">
                            {msg.senderName} · {formatTimestamp(msg.timestamp, displayTimezone)}
                          </div>
                          <div>{msg.text}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendChat} className="pt-3 border-t border-[#D4B475]/20 flex gap-2">
                <label htmlFor="private-chat-input" className="sr-only">
                  Private encrypted message
                </label>
                <input
                  id="private-chat-input"
                  type="text"
                  maxLength={500}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Write a private encrypted note…"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B1F15] border border-[#D4B475]/30 px-3.5 text-xs text-[#F7F1E5] placeholder:text-[#CFC4B0]/50 focus:outline-none focus:border-[#D4B475]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#D4B475] text-[#0B1F15] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#E5CA94]"
                  aria-label="Send encrypted message"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
