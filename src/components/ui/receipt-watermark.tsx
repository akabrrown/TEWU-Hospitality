export function EncryptedWatermarkLayer({
  watermarkText,
  digestHex,
}: {
  watermarkText: string;
  digestHex: string;
}) {
  const microCode = digestHex.slice(0, 8);
  const patternId = `tewu-sec-${microCode.toLowerCase()}`;
  const arcTopId = `tewu-arc-top-${microCode.toLowerCase()}`;
  const arcBottomId = `tewu-arc-bot-${microCode.toLowerCase()}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
    >
      {/* Fine institutional stationery inner frame */}
      <div className="absolute inset-3 rounded-[10px] border border-[#C8A252]/25" />

      {/* Subtle banknote-style diagonal micro-line SVG pattern */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={patternId}
            width="140"
            height="140"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-28)"
          >
            <line x1="0" y1="0" x2="140" y2="0" stroke="#0E4A46" strokeWidth="0.6" />
            <line x1="0" y1="70" x2="140" y2="70" stroke="#C8A252" strokeWidth="0.5" strokeDasharray="3 5" />
            <text
              x="12"
              y="40"
              fill="#0E4A46"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              letterSpacing="2.2"
            >
              TEWU·{microCode}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Center Guilloché Security Seal Rosette */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox="0 0 300 300"
          className="h-[270px] w-[270px] opacity-[0.07]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <path
              id={arcTopId}
              d="M 52,150 A 98,98 0 1,1 248,150"
              fill="none"
            />
            <path
              id={arcBottomId}
              d="M 248,150 A 98,98 0 1,1 52,150"
              fill="none"
            />
          </defs>

          {/* Concentric security rings */}
          <circle cx="150" cy="150" r="138" fill="none" stroke="#0E4A46" strokeWidth="1.5" />
          <circle cx="150" cy="150" r="131" fill="none" stroke="#C8A252" strokeWidth="1" strokeDasharray="2 4" />
          <circle cx="150" cy="150" r="118" fill="none" stroke="#0E4A46" strokeWidth="0.8" />
          <circle cx="150" cy="150" r="80" fill="none" stroke="#0E4A46" strokeWidth="1" />
          <circle cx="150" cy="150" r="73" fill="none" stroke="#C8A252" strokeWidth="0.8" strokeDasharray="4 4" />

          {/* Geometric rosette petals */}
          {[0, 30, 60, 90, 120, 150].map((deg) => (
            <ellipse
              key={deg}
              cx="150"
              cy="150"
              rx="108"
              ry="34"
              fill="none"
              stroke="#0E4A46"
              strokeWidth="0.55"
              transform={`rotate(${deg} 150 150)`}
            />
          ))}

          {/* Curved seal lettering */}
          <text
            fill="#0E4A46"
            fontSize="11"
            fontWeight="700"
            letterSpacing="4.5"
            fontFamily="system-ui, sans-serif"
          >
            <textPath href={`#${arcTopId}`} startOffset="50%" textAnchor="middle">
              TEWU HOSPITALITY · ACCRA
            </textPath>
          </text>
          <text
            fill="#0E4A46"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="3.2"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            <textPath href={`#${arcBottomId}`} startOffset="50%" textAnchor="middle">
              VERIFIED · {microCode}
            </textPath>
          </text>

          {/* Center monogram */}
          <text
            x="150"
            y="148"
            textAnchor="middle"
            fill="#0E4A46"
            fontSize="26"
            fontWeight="700"
            letterSpacing="6"
            fontFamily="system-ui, sans-serif"
          >
            TEWU
          </text>
          <text
            x="150"
            y="167"
            textAnchor="middle"
            fill="#C8A252"
            fontSize="8"
            fontWeight="700"
            letterSpacing="3"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {watermarkText.split(" · ")[0]}
          </text>
        </svg>
      </div>
    </div>
  );
}
