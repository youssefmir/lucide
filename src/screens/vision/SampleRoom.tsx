// A drawn room for the cataract view when there is no camera: a bright window and a lamp for the
// glare, a poster with text for the blur, colours for the tint.

export function SampleRoom() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      {/* Wall and floor */}
      <rect width="400" height="300" fill="#d8cab4" />
      <rect y="228" width="400" height="72" fill="#b07d56" />
      <rect y="226" width="400" height="5" fill="#8c5f3f" />
      {/* Window, the brightest thing in the room */}
      <rect x="26" y="36" width="122" height="150" rx="3" fill="#ffffff" />
      <rect x="34" y="44" width="106" height="134" fill="#e4f2ff" />
      <circle cx="112" cy="78" r="14" fill="#fffdf2" />
      <rect x="84" y="44" width="6" height="134" fill="#ffffff" />
      <rect x="34" y="108" width="106" height="6" fill="#ffffff" />
      <path d="M34 178 L60 150 L80 165 L108 138 L140 170 L140 178 Z" fill="#7fbf7a" />
      {/* Poster with text */}
      <rect x="182" y="46" width="118" height="92" rx="3" fill="#ececec" stroke="#1e293b" strokeWidth="3" />
      <text x="241" y="86" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1e293b" fontFamily="system-ui, sans-serif">
        LUCIDE
      </text>
      <text x="241" y="106" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="system-ui, sans-serif">
        Can you read this line?
      </text>
      <text x="241" y="122" textAnchor="middle" fontSize="7" fill="#475569" fontFamily="system-ui, sans-serif">
        And this smaller one, from afar?
      </text>
      {/* Clock */}
      <circle cx="344" cy="64" r="22" fill="#ececec" stroke="#334155" strokeWidth="3" />
      <path d="M344 64 V50 M344 64 L354 70" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      {/* Floor lamp */}
      <rect x="345" y="122" width="4" height="106" fill="#334155" />
      <rect x="334" y="226" width="26" height="5" rx="2" fill="#334155" />
      <path d="M326 124 L368 124 L358 96 L336 96 Z" fill="#fde68a" />
      <circle cx="347" cy="127" r="8" fill="#ffffff" />
      {/* Sofa with cushions */}
      <rect x="160" y="168" width="160" height="62" rx="12" fill="#0f766e" />
      <rect x="168" y="152" width="144" height="36" rx="10" fill="#14958a" />
      <rect x="178" y="160" width="40" height="26" rx="6" fill="#f97316" />
      <rect x="262" y="160" width="40" height="26" rx="6" fill="#e11d48" />
      {/* Plant */}
      <rect x="54" y="204" width="34" height="26" rx="4" fill="#475569" />
      <path d="M71 204 C60 180 46 176 40 168 C58 170 66 182 71 196 C74 176 84 164 98 160 C90 174 80 186 71 204 Z" fill="#15803d" />
    </svg>
  )
}
