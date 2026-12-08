import React from 'react';
import { LoreNote } from '../game/types';

interface Props {
  note: LoreNote;
  notesFound: number;
  totalNotes: number;
  onClose: () => void;
}

export const NoteModal: React.FC<Props> = ({ note, notesFound, totalNotes, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-[3px] safe-pad-all pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-lg max-h-[92dvh] border border-[#7c6f58] bg-gradient-to-b from-[#d8ceb5] via-[#cfc3a5] to-[#bfb191] p-5 sm:p-8 [@media(max-height:520px)]:p-4 text-[#221d17] shadow-[0_25px_80px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle dried stain accents */}
        <div
          className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 rounded-full opacity-20 blur-md"
          style={{ background: 'radial-gradient(circle, #5e110e 0%, transparent 72%)' }}
        />
        <div
          className="pointer-events-none absolute bottom-6 left-4 h-20 w-20 rounded-full opacity-15 blur-md"
          style={{ background: 'radial-gradient(circle, #4f3f24 0%, transparent 70%)' }}
        />

        {/* Header stamp */}
        <div className="shrink-0 flex items-start justify-between border-b-2 border-[#3b3328]/70 pb-2.5 [@media(max-height:520px)]:pb-1.5">
          <div>
            <div className="font-mono-doc text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] text-[#6d1f1a]">
              {note.code}
            </div>
            <h3 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-wide text-[#1a1510]">
              {note.title}
            </h3>
          </div>
          <span className="shrink-0 font-mono-doc border border-[#6d1f1a]/60 px-2 py-0.5 text-[9.5px] sm:text-[10px] font-semibold tracking-widest text-[#6d1f1a] -rotate-3">
            ARSIP {notesFound}/{totalNotes}
          </span>
        </div>

        {/* Metadata */}
        <div className="shrink-0 mt-2 flex flex-wrap justify-between gap-2 font-mono-doc text-[10px] sm:text-[11px] text-[#4c4234]">
          <span>{note.date}</span>
          <span>{note.author}</span>
        </div>

        {/* Typewriter body */}
        <div className="doc-scroll touch-scroll-y mt-3 sm:mt-5 flex-1 min-h-0 space-y-3 pr-1 font-mono-doc text-[12px] sm:text-[13px] leading-relaxed text-[#241e17]">
          {note.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {/* Highlight clue box */}
        {note.highlight && (
          <div className="shrink-0 mt-3 sm:mt-5 border-l-4 border-[#7a1e18] bg-[#2a2218]/10 px-3 py-2 font-mono-doc text-[11px] sm:text-[11.5px] font-semibold text-[#5e1712]">
            {note.highlight}
          </div>
        )}

        {/* Footer button */}
        <div className="shrink-0 mt-3.5 sm:mt-6 flex items-center justify-between border-t border-[#3b3328]/35 pt-2.5 sm:pt-3.5">
          <span className="font-mono-doc text-[9.5px] sm:text-[10px] text-[#574c3c]">
            Permainan dijeda saat membaca berkas
          </span>
          <button
            onClick={onClose}
            className="font-mono-doc bg-[#241e18] px-4 py-2 sm:py-1.5 text-xs font-medium tracking-wider text-[#e8dfc9] hover:bg-[#3a3026] active:scale-95 transition cursor-pointer"
          >
            <span className="hidden [@media(pointer:fine)]:inline">[E] </span>TUTUP
          </button>
        </div>
      </div>
    </div>
  );
};
