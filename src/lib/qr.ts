import QRCode from "qrcode";

export function getReceiptVerifyUrl(publicCode: string): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  return `${base}/receipts/verify/${encodeURIComponent(publicCode)}`;
}

export async function generateReceiptQrDataUrl(publicCode: string): Promise<string> {
  const url = getReceiptVerifyUrl(publicCode);
  return QRCode.toDataURL(url, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0E4A46",
      light: "#FFFFFF",
    },
  });
}
