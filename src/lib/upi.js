export function getTutorProfile() {
  try {
    return JSON.parse(localStorage.getItem("tutorProfile") || "{}");
  } catch {
    return {};
  }
}

export function getTutorUpiId() {
  return String(getTutorProfile().upiId || "").trim();
}

export function getTutorUpiQrImage() {
  return String(getTutorProfile().upiQrImage || "").trim();
}

export function saveTutorUpiQrImage(dataUrl) {
  try {
    const profile = getTutorProfile();
    const updated = { ...profile, upiQrImage: dataUrl || "" };
    localStorage.setItem("tutorProfile", JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export function buildUpiLink({ upiId, name, amount, note }) {
  const cleanUpi = String(upiId || getTutorUpiId() || "").trim();
  if (!cleanUpi) return "";
  const params = new URLSearchParams();
  params.set("pa", cleanUpi);
  if (name) params.set("pn", String(name).trim());
  const num = Number(amount);
  if (Number.isFinite(num) && num > 0) {
    params.set("am", num.toFixed(2));
  }
  params.set("cu", "INR");
  if (note) params.set("tn", String(note).trim());
  return `upi://pay?${params.toString()}`;
}

export function buildUpiQrUrl(upiLink, size = 240) {
  if (!upiLink) return "";
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(
    upiLink
  )}`;
}
