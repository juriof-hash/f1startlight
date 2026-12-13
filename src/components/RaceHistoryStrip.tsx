import React from 'react';
import { Trash2 } from 'lucide-react';
import { formatRaceTime, type RaceRecord, type WinnerTag } from '../engine/f1Sequence';

interface RaceHistoryStripProps {
  records: RaceRecord[];
  onSetWinner: (id: string, winner: WinnerTag) => void;
  onClearHistory: () => void;
}

const WINNER_LABELS: Record<Exclude<WinnerTag, null>, string> = {
  son: '아들 승',
  dad: '아빠 승',
  tie: '무승부',
};

export const RaceHistoryStrip: React.FC<RaceHistoryStripProps> = ({
  records,
  onSetWinner,
  onClearHistory,
}) => {
  if (records.length === 0) {
    return null;
  }

  const sonWins = records.filter((r) => r.winner === 'son').length;
  const dadWins = records.filter((r) => r.winner === 'dad').length;
  const ties = records.filter((r) => r.winner === 'tie').length;

  return (
    <section
      aria-label="최근 경주 기록"
      data-testid="race-history"
      className="w-full max-w-4xl mx-auto rounded-xl bg-[#13161C] border border-white/[0.08] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-sm font-bold text-zinc-200">최근 경주 기록</h2>
          <span className="text-xs text-zinc-400 font-mono tabular-nums">
            총 {records.length}라운드 · 아들 {sonWins}승 · 아빠 {dadWins}승
            {ties > 0 ? ` · 무승부 ${ties}` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="min-h-[36px] px-2.5 py-1 rounded-md text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>기록 지우기</span>
        </button>
      </div>

      <ul className="divide-y divide-white/[0.06] mt-1">
        {records.slice(0, 6).map((record) => (
          <li
            key={record.id}
            className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono tabular-nums text-xs text-zinc-500 w-12 shrink-0">
                #{record.round}
              </span>
              <span className="font-mono tabular-nums font-bold text-zinc-100">
                {formatRaceTime(record.elapsedMs)}초
              </span>
              <span className="text-xs text-zinc-500 hidden sm:inline">
                · 출발 대기 {(record.holdMs / 1000).toFixed(2)}초
              </span>
            </div>

            <div
              role="group"
              aria-label={`${record.round}라운드 우승자 선택`}
              className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0B0D11] border border-white/[0.06]"
            >
              {(['son', 'dad', 'tie'] as const).map((tag) => {
                const isSelected = record.winner === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSetWinner(record.id, isSelected ? null : tag)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? tag === 'son'
                          ? 'bg-emerald-600 text-white'
                          : tag === 'dad'
                            ? 'bg-[#E10600] text-white'
                            : 'bg-zinc-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {WINNER_LABELS[tag]}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
