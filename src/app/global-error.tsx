"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#FAF6EF", color: "#1B2321", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
          <div style={{ width: "100%", maxWidth: "420px", background: "#FFFFFF", border: "1px solid #DFD6C5", borderRadius: "20px", padding: "28px", textAlign: "center" }}>
            <h1 style={{ fontSize: "22px", fontWeight: 700, margin: "0 0 8px" }}>
              TEWU Hospitality hit an error
            </h1>
            <p style={{ fontSize: "14px", color: "#4B5955", margin: "0 0 18px" }}>
              Please try again or refresh the page.
            </p>
            {error.digest && (
              <p style={{ fontSize: "11px", color: "#4B5955", fontFamily: "monospace", margin: "0 0 18px" }}>
                Ref: {error.digest}
              </p>
            )}
            <button
              type="button"
              onClick={() => reset()}
              style={{ minHeight: "44px", padding: "0 24px", borderRadius: "999px", border: "none", background: "#0E4A46", color: "#FFFFFF", fontSize: "14px", fontWeight: 600, cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
