import { TOTP, Secret } from "otpauth";
import QRCode from "qrcode";

// TOTP RFC 6238 via otpauth — secret stocké chiffré en base (lib/crypto).

const ISSUER = "Veilleurs de Sion";

export function generateTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

function buildTotp(secretBase32: string, label: string) {
  return new TOTP({
    issuer: ISSUER,
    label,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(secretBase32),
  });
}

export function verifyTotp(secretBase32: string, code: string, label = "user"): boolean {
  const cleaned = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(cleaned)) return false;
  const totp = buildTotp(secretBase32, label);
  const delta = totp.validate({ token: cleaned, window: 1 });
  return delta !== null;
}

/** URL otpauth:// à encoder en QR code pour les applis d'authentification. */
export function buildOtpAuthUrl(secretBase32: string, accountName: string): string {
  return buildTotp(secretBase32, accountName).toString();
}

export async function buildQrDataUrl(secretBase32: string, accountName: string): Promise<string> {
  return QRCode.toDataURL(buildOtpAuthUrl(secretBase32, accountName), {
    margin: 1,
    width: 240,
    color: { dark: "#071b4a", light: "#ffffff" },
  });
}
