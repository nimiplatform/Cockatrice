import { useMemo, useState } from 'react';
import { BarChart3, Calculator, PieChart } from 'lucide-react';
import { getCardById } from '@/core/cards';
import {
  computeColorPipBreakdown,
  computeDeckStats,
  computeHypergeometricTable,
  countSuccessesForCategory,
  type DeckRecord,
  type HypergeometricCategory,
} from '@/core/deck';

interface AnalyticsViewProps {
  readonly deck: DeckRecord;
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function probCellTone(prob: number): string {
  if (prob >= 0.8) return 'bg-emerald-500/20 text-emerald-300';
  if (prob >= 0.55) return 'bg-amber-500/20 text-amber-300';
  if (prob >= 0.25) return 'bg-sky-500/15 text-sky-300';
  return 'bg-[var(--ck-surface-subtle)] text-[var(--ck-text-soft)]';
}

export function AnalyticsView({ deck }: AnalyticsViewProps) {
  const [category, setCategory] = useState<HypergeometricCategory>('lands');
  const [onTheDraw, setOnTheDraw] = useState(false);

  const stats = useMemo(() => computeDeckStats(deck), [deck]);
  const colorBreakdown = useMemo(() => computeColorPipBreakdown(deck), [deck]);
  const target = useMemo(
    () => countSuccessesForCategory(deck, category),
    [deck, category],
  );
  const hyperRows = useMemo(
    () =>
      computeHypergeometricTable({
        deckSize: stats.mainboardCount,
        successCount: target.count,
        onTheDraw,
        maxTurn: 6,
      }),
    [stats.mainboardCount, target.count, onTheDraw],
  );

  const maxBucket = Math.max(1, ...stats.curve.map((b) => b.total));

  // Build SVG Donut arcs for Color Pips
  const donutRadius = 56;
  const circumference = 2 * Math.PI * donutRadius;
  const activeSegments = colorBreakdown.segments.filter((s) => s.pips > 0);
  let cumulativeOffset = 0;

  return (
    <div className="h-full overflow-y-auto bg-[var(--ck-bg-deep)] p-4 lg:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-3.5">
            <div className="text-[11px] font-medium text-[var(--ck-text-soft)]">
              Mainboard / Sideboard
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ck-text)]">
              {stats.mainboardCount}{' '}
              <span className="text-sm font-medium text-[var(--ck-gold)]">
                / {stats.sideboardCount} SB
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-3.5">
            <div className="text-[11px] font-medium text-[var(--ck-text-soft)]">
              Average Mana Value
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ck-text)]">
              {stats.averageCmc.toFixed(2)}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-3.5">
            <div className="text-[11px] font-medium text-[var(--ck-text-soft)]">
              Land Ratio
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--ck-text)]">
              {stats.landCount}{' '}
              <span className="text-xs font-normal text-[var(--ck-text-soft)]">
                (
                {stats.mainboardCount > 0
                  ? `${((stats.landCount / stats.mainboardCount) * 100).toFixed(0)}%`
                  : '0%'}
                )
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-3.5">
            <div className="text-[11px] font-medium text-[var(--ck-text-soft)]">
              Spell Mix
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-[var(--ck-text)]">
              {stats.creatureCount} Cr · {stats.instantSorceryCount} I/S ·{' '}
              {stats.otherSpellCount} Oth
            </div>
          </div>
        </div>

        {/* Charts Row: Mana Curve SVG Bar Chart + Color Pip SVG Pie Chart */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Mana Curve SVG Bar Chart */}
          <section className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[var(--ck-gold)]" />
                <h2 className="text-sm font-bold text-[var(--ck-text)]">
                  Mana Curve Histogram
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[var(--ck-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#c82333]" />
                  Creatures
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#dfaa3f]" />
                  Non-Creatures
                </span>
              </div>
            </div>

            <svg
              viewBox="0 0 420 190"
              role="img"
              aria-label="Mana Curve Bar Chart"
              className="w-full"
            >
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 152 - ratio * 124;
                return (
                  <line
                    key={ratio}
                    x1="28"
                    y1={y}
                    x2="404"
                    y2={y}
                    stroke="var(--ck-border)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                );
              })}

              {stats.curve.map((bucket, idx) => {
                const x = 36 + idx * 52;
                const barW = 36;
                const totalH = (bucket.total / maxBucket) * 124;
                const creatureH = (bucket.creatures / maxBucket) * 124;
                const spellH = Math.max(0, totalH - creatureH);

                return (
                  <g key={bucket.label}>
                    {/* Creatures (bottom) */}
                    {creatureH > 0 && (
                      <rect
                        x={x}
                        y={152 - creatureH}
                        width={barW}
                        height={creatureH}
                        rx={spellH > 0 ? 0 : 4}
                        fill="#c82333"
                      />
                    )}
                    {/* Non-creature Spells (stacked top) */}
                    {spellH > 0 && (
                      <rect
                        x={x}
                        y={152 - totalH}
                        width={barW}
                        height={spellH}
                        rx="4"
                        fill="#dfaa3f"
                      />
                    )}
                    <text
                      x={x + barW / 2}
                      y={146 - totalH}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--ck-text)"
                    >
                      {bucket.total}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={172}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="var(--ck-text-muted)"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </section>

          {/* Color Pip Pie Chart */}
          <section className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieChart className="h-4 w-4 text-[var(--ck-gold)]" />
                <h2 className="text-sm font-bold text-[var(--ck-text)]">
                  Color Pip Demand vs. Land Sources
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[var(--ck-text-soft)]">
                {colorBreakdown.totalPips} pips · {colorBreakdown.totalSources} sources
              </span>
            </div>

            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <svg
                viewBox="0 0 160 160"
                role="img"
                aria-label="Color Pip Distribution Pie Chart"
                className="h-40 w-40 shrink-0"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={donutRadius}
                  fill="none"
                  stroke="var(--ck-border)"
                  strokeWidth="22"
                />
                {activeSegments.map((seg) => {
                  const dash = seg.pipShare * circumference;
                  const offset = cumulativeOffset;
                  cumulativeOffset += dash;
                  return (
                    <circle
                      key={seg.color}
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.hex}
                      strokeWidth="22"
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 80 80)"
                    />
                  );
                })}
                <text
                  x="80"
                  y="76"
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="800"
                  fill="var(--ck-text)"
                >
                  {colorBreakdown.totalPips}
                </text>
                <text
                  x="80"
                  y="93"
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--ck-text-soft)"
                >
                  Mana Pips
                </text>
              </svg>

              <div className="w-full flex-1 space-y-2">
                {colorBreakdown.segments.map((seg) => (
                  <div
                    key={seg.color}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: seg.hex }}
                        className="h-3 w-3 rounded-full"
                      />
                      <span className="font-semibold text-[var(--ck-text)]">
                        {seg.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="text-[var(--ck-text-muted)]">
                        {seg.pips} pips ({Math.round(seg.pipShare * 100)}%)
                      </span>
                      <span className="text-[var(--ck-gold)]">
                        {seg.landSources} src ({Math.round(seg.sourceShare * 100)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Exact Hypergeometric Probability Table */}
        <section className="rounded-xl border border-[var(--ck-border)] bg-[var(--ck-surface)] p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[var(--ck-gold)]" />
                <h2 className="text-sm font-bold text-[var(--ck-text)]">
                  Exact Hypergeometric Draw Probability Table (Turns 1–6)
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[var(--ck-text-soft)]">
                Exact sampling without replacement: <span className="font-mono">N = {stats.mainboardCount}</span>{' '}
                cards in deck, <span className="font-mono">K = {target.count}</span>{' '}
                hits for <strong>{target.label}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Hypergeometric target category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as HypergeometricCategory)
                }
                className="ck-input px-2.5 py-1.5 text-xs font-medium"
              >
                <optgroup label="Deck Categories">
                  <option value="lands">Lands ({stats.landCount})</option>
                  <option value="early_plays">Early Plays (CMC ≤ 2)</option>
                  <option value="creatures">Creatures ({stats.creatureCount})</option>
                  <option value="interaction">Interaction &amp; Removal</option>
                </optgroup>
                <optgroup label="Specific Card in Deck">
                  {deck.mainboard.map((entry) => {
                    const card = getCardById(entry.cardId);
                    if (!card) return null;
                    return (
                      <option key={card.id} value={`card:${card.id}`}>
                        {card.name} ({entry.qty}x)
                      </option>
                    );
                  })}
                </optgroup>
              </select>

              <div className="inline-flex rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-bg-deep)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOnTheDraw(false)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    !onTheDraw
                      ? 'bg-[var(--ck-brand)] text-white'
                      : 'text-[var(--ck-text-muted)]'
                  }`}
                >
                  On the Play
                </button>
                <button
                  type="button"
                  onClick={() => setOnTheDraw(true)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    onTheDraw
                      ? 'bg-[var(--ck-brand)] text-white'
                      : 'text-[var(--ck-text-muted)]'
                  }`}
                >
                  On the Draw
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ck-border)] text-[11px] uppercase tracking-wider text-[var(--ck-text-soft)]">
                  <th className="px-3 py-2">Turn</th>
                  <th className="px-3 py-2">Cards Seen</th>
                  <th className="px-3 py-2">Expected</th>
                  <th className="px-3 py-2">P(≥ 1)</th>
                  <th className="px-3 py-2">P(≥ 2)</th>
                  <th className="px-3 py-2">P(≥ 3)</th>
                  <th className="px-3 py-2">P(≥ 4)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ck-border)] font-mono">
                {hyperRows.map((row) => (
                  <tr key={row.turn} className="hover:bg-[var(--ck-surface-hover)]">
                    <td className="px-3 py-2 font-sans font-bold text-[var(--ck-text)]">
                      Turn {row.turn}
                    </td>
                    <td className="px-3 py-2 text-[var(--ck-text-muted)]">
                      {row.cardsSeen}
                    </td>
                    <td className="px-3 py-2 text-[var(--ck-gold)]">
                      {row.expected.toFixed(2)}
                    </td>
                    {[row.atLeast1, row.atLeast2, row.atLeast3, row.atLeast4].map(
                      (prob, idx) => (
                        <td key={idx} className="px-3 py-2">
                          <span
                            className={`inline-block min-w-[60px] rounded-md px-2 py-0.5 text-center font-semibold ${probCellTone(prob)}`}
                          >
                            {formatPct(prob)}
                          </span>
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
