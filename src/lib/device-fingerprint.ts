// Lightweight stable device fingerprint stored in localStorage.
// Not anti-fraud grade, but good enough for "device limit" enforcement.
const KEY = "wameedh_device_fp";

export function getDeviceFingerprint(): string {
  try {
    let fp = localStorage.getItem(KEY);
    if (!fp) {
      fp = `${crypto.randomUUID()}-${Date.now().toString(36)}`;
      localStorage.setItem(KEY, fp);
    }
    return fp;
  } catch {
    return "unknown-device";
  }
}
