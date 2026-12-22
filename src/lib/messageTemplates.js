const STORAGE_KEY = "tutor_message_lang";

export const MESSAGE_LANGS = [
  { code: "en", label: "EN", desc: "English" },
  { code: "bn", label: "বাংলা", desc: "Bengali" },
  { code: "banglish", label: "Banglish", desc: "Bengali (English letters)" },
  { code: "hi", label: "हिन्दी", desc: "Hindi" },
  { code: "hinglish", label: "Hinglish", desc: "Hindi (English letters)" },
];

export function getSavedMessageLang() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (MESSAGE_LANGS.some((l) => l.code === val)) return val;
  } catch {
    // ignore storage errors
  }
  return "en";
}

export function saveMessageLang(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
}

export function buildAbsentMessage(
  lang,
  { parentName, studentName, batchName, dateLabel, tuitionName },
) {
  const parent = parentName || "Parent";
  const student = studentName || "Student";
  const batch = batchName || "tuition";
  const date = dateLabel || "today";
  const tutor = tuitionName || "Tuition";

  switch (lang) {
    case "bn":
      return `নমস্কার ${parent}, আজ (${date}) ${batch} ক্লাসে ${student} অনুপস্থিত ছিল। সবকিছু ঠিক আছে কি না জানাবেন। ধন্যবাদ — ${tutor}`;
    case "banglish":
      return `Nomoskar ${parent}, aaj (${date}) ${batch} class-e ${student} absent chilo. Sob thik ache kina janaben. Dhonnobad — ${tutor}`;
    case "hi":
      return `नमस्ते ${parent}, आज (${date}) ${batch} क्लास में ${student} अनुपस्थित था/थी। कृपया बताएं कि सब ठीक है या नहीं। धन्यवाद — ${tutor}`;
    case "hinglish":
      return `Namaste ${parent}, aaj (${date}) ${batch} class mein ${student} absent tha/thi. Kripya batayein sab theek hai na? Dhanyavaad — ${tutor}`;
    default:
      return `Hello ${parent}, ${student} was marked absent for ${batch} class today (${date}). Please let us know if everything is okay. — ${tutor}`;
  }
}

export function buildFeeReminderMessage(
  lang,
  { parentName, studentName, amount, upiId, upiLink, tuitionName },
) {
  const parent = parentName || studentName || "Parent";
  const student = studentName || "Student";
  const amt = `₹${amount}`;
  const tutor = tuitionName || "Tuition";

  const upiBlock = (() => {
    if (!upiLink) return "";
    switch (lang) {
      case "bn":
        return `\n\nUPI-এর মাধ্যমে এখনই পেমেন্ট করুন (${upiId}):\n${upiLink}`;
      case "banglish":
        return `\n\nUPI diye ekhoni payment korun (${upiId}):\n${upiLink}`;
      case "hi":
        return `\n\nUPI से तुरंत भुगतान करें (${upiId}):\n${upiLink}`;
      case "hinglish":
        return `\n\nUPI se turant pay karein (${upiId}):\n${upiLink}`;
      default:
        return `\n\nPay instantly via UPI (${upiId}):\n${upiLink}`;
    }
  })();

  switch (lang) {
    case "bn":
      return `নমস্কার ${parent}, ${student}-এর টিউশন ফি বাবদ ${amt} বাকি আছে। দয়া করে সুবিধামতো পরিশোধ করবেন।${upiBlock}\n\nধন্যবাদ — ${tutor}`;
    case "banglish":
      return `Nomoskar ${parent}, ${student}-er tuition fee babod ${amt} baki ache. Doya kore subidhamoto pay kore deben.${upiBlock}\n\nDhonnobad — ${tutor}`;
    case "hi":
      return `नमस्ते ${parent}, ${student} की ट्यूशन फीस ${amt} बकाया है। कृपया जल्द से जल्द भुगतान करें।${upiBlock}\n\nधन्यवाद — ${tutor}`;
    case "hinglish":
      return `Namaste ${parent}, ${student} ki tuition fees ${amt} pending hai. Kripya jaldi clear kar dein.${upiBlock}\n\nDhanyavaad — ${tutor}`;
    default:
      return `Hello ${parent}, this is a gentle reminder regarding the overdue tuition fee for ${student}. The pending balance is ${amt}. Kindly settle it at your earliest convenience.${upiBlock}\n\nThank you — ${tutor}`;
  }
}

export function buildFeeReceiptMessage(
  lang,
  { studentName, amount, month, paymentMode, tuitionName },
) {
  const student = studentName || "Student";
  const amt = `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  const mode = String(paymentMode || "CASH").toUpperCase();
  const tutor = tuitionName || "Tuition";

  switch (lang) {
    case "bn":
      return `পেমেন্ট পাওয়া গেছে ✅\nছাত্র/ছাত্রী: ${student}\nপরিমাণ: ${amt}\nমাস: ${month}\nমাধ্যম: ${mode}\nধন্যবাদ — ${tutor}`;
    case "banglish":
      return `Payment paoa geche ✅\nStudent: ${student}\nAmount: ${amt}\nMonth: ${month}\nMode: ${mode}\nDhonnobad — ${tutor}`;
    case "hi":
      return `भुगतान प्राप्त हुआ ✅\nछात्र/छात्रा: ${student}\nराशि: ${amt}\nमाह: ${month}\nमाध्यम: ${mode}\nधन्यवाद — ${tutor}`;
    case "hinglish":
      return `Payment mil gaya hai ✅\nStudent: ${student}\nAmount: ${amt}\nMonth: ${month}\nMode: ${mode}\nDhanyavaad — ${tutor}`;
    default:
      return `Hello! Payment received ✅\nStudent: ${student}\nAmount: ${amt}\nMonth: ${month}\nMode: ${mode}\nThank you — ${tutor}`;
  }
}

export function buildProgressReportMessage(
  lang,
  { studentName, batchName, monthLabel, attendancePct, presentDays, absentDays, pendingAmount, tuitionName },
) {
  const student = studentName || "Student";
  const batch = batchName || "General";
  const month = monthLabel || "This Month";
  const tutor = tuitionName || "Tuition";
  const hasDue = Number(pendingAmount) > 0;
  const dueAmt = `₹${Number(pendingAmount || 0).toLocaleString("en-IN")}`;

  switch (lang) {
    case "bn":
      return `📊 *${student} — মাসিক প্রগ্রেস রিপোর্ট (${month})*\nব্যাচ: ${batch}\nউপস্থিতি: ${attendancePct}% (${presentDays} দিন উপস্থিত, ${absentDays} দিন অনুপস্থিত)\nফি স্ট্যাটাস: ${hasDue ? `${dueAmt} বাকি` : "পরিশোধিত ✅"}\n\n— ${tutor}`;
    case "banglish":
      return `📊 *${student} — Monthly Progress Report (${month})*\nBatch: ${batch}\nAttendance: ${attendancePct}% (${presentDays} present, ${absentDays} absent)\nFee Status: ${hasDue ? `${dueAmt} baki` : "Paid ✅"}\n\n— ${tutor}`;
    case "hi":
      return `📊 *${student} — मासिक प्रगति रिपोर्ट (${month})*\nबैच: ${batch}\nउपस्थिति: ${attendancePct}% (${presentDays} उपस्थित, ${absentDays} अनुपस्थित)\nफीस स्थिति: ${hasDue ? `${dueAmt} बकाया` : "भुगतान पूर्ण ✅"}\n\n— ${tutor}`;
    case "hinglish":
      return `📊 *${student} — Monthly Progress Report (${month})*\nBatch: ${batch}\nAttendance: ${attendancePct}% (${presentDays} present, ${absentDays} absent)\nFee Status: ${hasDue ? `${dueAmt} pending` : "Paid ✅"}\n\n— ${tutor}`;
    default:
      return `📊 *${student} — Monthly Progress Report (${month})*\nBatch: ${batch}\nAttendance: ${attendancePct}% (${presentDays} present, ${absentDays} absent)\nFee Status: ${hasDue ? `${dueAmt} pending` : "All Paid ✅"}\n\n— ${tutor}`;
  }
}

export function buildCredentialsMessage(
  lang,
  {
    studentName,
    loginId,
    password,
    tuitionName,
    appName = "Setup Class",
    appLink = "https://play.google.com/store/apps/details?id=com.bindatech.setupclass",
  },
) {
  const student = studentName || "Student";
  const tutor = tuitionName || "Tuition";

  switch (lang) {
    case "bn":
      return `নমস্কার! *${tutor}*-এর স্টুডেন্ট অ্যাপে ${student}-এর লগইন তথ্য নিচে দেওয়া হলো:\nApp: ${appName}\nDownload: ${appLink}\n\nলগইন আইডি: ${loginId}\nপাসওয়ার্ড: ${password}\n\nধন্যবাদ — ${tutor}`;
    case "banglish":
      return `Nomoskar! *${tutor}*-er student app-e ${student}-er login details niche dewa holo:\nApp: ${appName}\nDownload: ${appLink}\n\nLogin ID: ${loginId}\nPassword: ${password}\n\nDhonnobad — ${tutor}`;
    case "hi":
      return `नमस्ते! *${tutor}* के स्टूडेंट ऐप में ${student} की लॉगिन जानकारी नीचे दी गई है:\nApp: ${appName}\nDownload: ${appLink}\n\nलॉगिन आईडी: ${loginId}\nपासवर्ड: ${password}\n\nधन्यवाद — ${tutor}`;
    case "hinglish":
      return `Namaste! *${tutor}* ke student app mein ${student} ke login details neeche diye gaye hain:\nApp: ${appName}\nDownload: ${appLink}\n\nLogin ID: ${loginId}\nPassword: ${password}\n\nDhanyavaad — ${tutor}`;
    default:
      return `Hello! Here are the student app login details for ${student} at *${tutor}*:\nApp: ${appName}\nDownload: ${appLink}\n\nLogin ID: ${loginId}\nPassword: ${password}\n\nThank you — ${tutor}`;
  }
}
