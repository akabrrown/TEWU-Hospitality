export function EncryptedWatermarkLayer({
  watermarkText,
  digestHex,
}: {
  watermarkText: string;
  digestHex: string;
}) {
  const rows = [0, 1, 2, 3, 4, 5, 6];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
    >
      {/* Subtle diagonal encrypted HMAC security watermark grid */}
      <div className="absolute -inset-24 flex flex-col justify-around gap-8 -rotate-[24deg] opacity-[0.065]">
        {rows.map((row) => (
          <div
            key={row}
            className="flex items-center justify-around gap-10 whitespace-nowrap font-mono text-[11px] font-bold tracking-[0.22em] text-[#0E4A46]"
          >
            <span>{watermarkText}</span>
            <span>ENC:{digestHex.slice(0, 16)}</span>
            <span>{watermarkText}</span>
            <span>ENC:{digestHex.slice(16, 32)}</span>
          </div>
        ))}
      </div>

      {/* Center security emblem watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.04]">
        <div className="h-56 w-56 rounded-full border-[6px] border-double border-[#0E4A46] flex flex-col items-center justify-center text-center p-4">
          <span className="font-heading text-2xl font-bold tracking-[0.25em] text-[#0E4A46]">
            TEWU
          </span>
          <span className="mt-1 font-mono text-[10px] tracking-[0.2em] text-[#0E4A46]">
            AUTHENTICATED
          </span>
        </div>
      </div>
    </div>
  );
}
