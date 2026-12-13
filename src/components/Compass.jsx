export default function Compass() {
  return (
    <svg className="compass" viewBox="0 0 140 140" aria-hidden="true" focusable="false">
      <circle cx="70" cy="70" r="48" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
      <circle cx="70" cy="70" r="38" fill="none" stroke="var(--gold)" strokeWidth="1" opacity="0.55" />
      <path d="M70 38 L73.5 66.5 L102 70 L73.5 73.5 L70 102 L66.5 73.5 L38 70 L66.5 66.5 Z" fill="currentColor" opacity="0.9" />
      <path
        d="M70 47 L72.5 67.5 L93 70 L72.5 72.5 L70 93 L67.5 72.5 L47 70 L67.5 67.5 Z"
        fill="currentColor"
        opacity="0.45"
        transform="rotate(45 70 70)"
      />
      <circle cx="70" cy="70" r="2.8" fill="var(--gold)" opacity="0.8" />
      <g
        fill="currentColor"
        stroke="var(--parchment)"
        strokeWidth="3"
        paintOrder="stroke"
        fontFamily="EB Garamond, PT Serif, Georgia, serif"
        fontSize="13"
        fontWeight="600"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        <text x="70" y="10">С</text>
        <text x="130" y="70">В</text>
        <text x="70" y="130">Ю</text>
        <text x="10" y="70">З</text>
      </g>
    </svg>
  );
}
