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
