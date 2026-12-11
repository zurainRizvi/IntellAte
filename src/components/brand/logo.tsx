/**
 * IntellAte logo: an I and an A whose gold crossbar marks it as a letter.
 * The A turns about its own centre into a play button (level with the I),
 * then "IntellAte" is written by a gold cursor and "IntellectualAutomations"
 * is typed underneath. The resting state (no animation, reduced motion, or
 * before CSS loads) is the finished pose, so nothing depends on JavaScript.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={`ia-mark ${className ?? ""}`} viewBox="14 30 154 130" aria-hidden="true" focusable="false">
      <rect x="21" y="39.5" width="16" height="111" fill="currentColor" />
      <g className="ia-turn">
        <g>
          {/* One outline: the two legs, then the base that closes the A into a play button. */}
          <path className="ia-tri" d="M55 140 L100 50 L145 140 Z" fill="none" stroke="currentColor" strokeWidth="13" strokeMiterlimit="10" />
          <path d="M78 112 H122" stroke="var(--accent)" strokeWidth="9" />
        </g>
      </g>
    </svg>
  );
}

export function Logo({ animate = false }: { animate?: boolean }) {
  return (
    <span className={`ia-logo${animate ? " is-animated" : ""}`}>
      <LogoMark />
      <span className="ia-words">
        <span className="ia-name">
          <span>
            Intell<span className="ia-gold">A</span>te
          </span>
        </span>
        <span className="ia-tag">
          <span>IntellectualAutomations</span>
        </span>
      </span>
    </span>
  );
}
