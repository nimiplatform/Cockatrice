import { COLOR_META, parseManaCostTokens, type CardColor } from '@/core/cards';

interface ManaPipsProps {
  readonly manaCost: string;
  readonly size?: 'xs' | 'sm';
}

function isCardColor(token: string): token is CardColor {
  return (
    token === 'W' ||
    token === 'U' ||
    token === 'B' ||
    token === 'R' ||
    token === 'G' ||
    token === 'C'
  );
}

export function ManaPips({ manaCost, size = 'sm' }: ManaPipsProps) {
  const tokens = parseManaCostTokens(manaCost);
  if (tokens.length === 0) {
    return (
      <span className="inline-flex items-center rounded bg-[var(--ck-surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ck-text-soft)]">
        Land
      </span>
    );
  }

  const dim = size === 'xs' ? 'h-4 w-4 text-[10px]' : 'h-5 w-5 text-[11px]';

  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Mana cost ${manaCost}`}>
      {tokens.map((token, idx) => {
        if (isCardColor(token)) {
          const meta = COLOR_META[token];
          return (
            <span
              key={`${token}-${idx}`}
              title={meta.name}
              style={{
                backgroundColor: meta.hex,
                color: token === 'W' ? '#1c1917' : '#ffffff',
              }}
              className={`inline-flex ${dim} items-center justify-center rounded-full font-bold shadow-sm`}
            >
              {token}
            </span>
          );
        }
        return (
          <span
            key={`${token}-${idx}`}
            className={`inline-flex ${dim} items-center justify-center rounded-full border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] font-bold text-[var(--ck-text)]`}
          >
            {token}
          </span>
        );
      })}
    </span>
  );
}

export function ColorIdentityDots({
  colors,
}: {
  readonly colors: readonly CardColor[];
}) {
  if (colors.length === 0) {
    return (
      <span
        className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)]"
        title="Colorless"
      />
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      {colors.map((color) => (
        <span
          key={color}
          title={COLOR_META[color].name}
          style={{ backgroundColor: COLOR_META[color].hex }}
          className="inline-block h-2.5 w-2.5 rounded-full shadow-xs"
        />
      ))}
    </span>
  );
}
