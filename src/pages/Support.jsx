import React from "react";
import {
  ChevronDown,
  CircleHelp,
  IndianRupee,
  LifeBuoy,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Users,
} from "lucide-react";

const developers = [
  { name: "Sanjit Pal", phone: "+918392056130" },
  { name: "Manjit Pal", phone: "+919382871326" },
];

const faqGroups = [
  {
    title: "Fees & payment records",
    icon: IndianRupee,
    questions: [
      {
        question: "How do I record a fee payment?",
        answer:
          "Open Fees, choose the month, then select Collect for the student. Check the amount and payment mode, add an optional note, and slide to confirm. The payment is added to that student's record for the selected month.",
      },
      {
        question: "Where can I see paid and pending records?",
        answer:
          "On the Fees page, choose the month you want to review and switch between the Pending and Paid tabs. Use the batch selector or search field to narrow the list.",
      },
      {
        question: "How do I share or download a fee receipt?",
        answer:
          "Open Collect for the student. Use Receipt to preview and share it on WhatsApp, or PDF to download or print a receipt. WhatsApp sharing needs a student or parent phone number on the profile.",
      },
    ],
  },
  {
    title: "Students",
    icon: Users,
    questions: [
      {
        question: "How do I add a student?",
        answer:
          "Open Students and select Add Student. Complete the Student Details, Parent & Admission, and Batch & Fees steps, then save. Select the correct batch so the student appears in the right class lists.",
      },
      {
        question: "How do I delete a student?",
        answer:
          "In the Students list, use the delete (trash) action on the student's card and confirm. Deletion removes the student from your roster, so verify the student before confirming.",
      },
      {
        question: "How can I update a student's details?",
        answer:
          "In the Students list, use the edit action on the student's row or card. Update the needed fields and save your changes.",
      },
    ],
  },
  {
    title: "Sharing information",
    icon: Share2,
    questions: [
      {
        question: "How do I share student login details?",
        answer:
          "Open the student's profile and find App Login Credentials. Select Share to preview the WhatsApp message. A student or parent phone number must be saved on the profile.",
      },
      {
        question: "Can I share attendance or progress information?",
        answer:
          "From the student's profile, use Share Report in the attendance section to preview a progress report for WhatsApp. Check the selected recipient and message before sending.",
      },
      {
        question: "What should I check before sharing student information?",
        answer:
          "Verify the parent or student's phone number and review the message preview before sending. Share login credentials only with the intended guardian; do not post private details in public groups.",
      },
      {
        question: "How do I share my tuition profile?",
        answer:
          "Open Settings & Profile and use the Share icon on the profile card to share your tuition details.",
      },
    ],
  },
  {
    title: "Help & contact",
    icon: ShieldCheck,
    questions: [
      {
        question: "What details should I include when reporting a problem?",
        answer:
          "Include the page, the action you took, what you expected, and the error message. A screenshot can help; hide student-sensitive information. Never share passwords or one-time codes.",
      },
    ],
  },
];

function DeveloperCard({ name, phone }) {
  const phoneDigits = phone.replace(/\D/g, "");
  const firstName = name.split(" ")[0];
  const message = encodeURIComponent(`Hi ${firstName}, I need help with Setupclass.`);

  return (
    <article className="surface-card group relative isolate flex min-w-0 flex-col gap-3 overflow-hidden rounded-[24px] p-3 transition-transform duration-300 hover:-translate-y-0.5 sm:gap-4 sm:p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] bg-gradient-to-br from-white/30 via-transparent to-rose-500/[0.06] dark:from-white/[0.06] dark:to-rose-400/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 z-0 h-20 w-20 rounded-full bg-rose-400/20 blur-2xl dark:bg-rose-500/15"
      />
      <div className="relative z-10 flex min-w-0 items-center gap-2">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-[10px] font-heading font-extrabold text-white shadow-[3px_3px_8px_rgba(127,29,29,0.3),-2px_-2px_6px_rgba(255,255,255,0.18)] sm:h-11 sm:w-11 sm:rounded-2xl sm:text-sm">
          {name.split(" ").map((part) => part[0]).join("").toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-[11px] font-bold leading-tight text-zinc-900 dark:text-white sm:text-sm">
            {name}
          </h3>
          <p className="mt-0.5 text-[9px] text-zinc-500 dark:text-zinc-400 sm:text-xs">Developer</p>
        </div>
      </div>

      <p className="relative z-10 whitespace-nowrap rounded-xl border border-white/60 bg-white/50 px-1.5 py-2 text-center font-mono text-[9px] tracking-[-0.04em] text-zinc-700 shadow-[inset_2px_2px_5px_rgba(15,23,42,0.08),inset_-2px_-2px_5px_rgba(255,255,255,0.7)] dark:border-white/[0.06] dark:bg-black/15 dark:text-zinc-300 dark:shadow-[inset_2px_2px_5px_rgba(0,0,0,0.35),inset_-2px_-2px_5px_rgba(255,255,255,0.025)] min-[380px]:text-[10px] sm:px-3 sm:py-2.5 sm:text-xs sm:tracking-normal">
        +{phoneDigits.slice(0, 2)} {phoneDigits.slice(2, 7)} {phoneDigits.slice(7)}
      </p>

      <div className="relative z-10 grid grid-cols-2 gap-1.5 sm:gap-2">
        <a
          href={`tel:${phone}`}
          aria-label={`Call ${name} at ${phone}`}
          className="inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-xl border border-white/70 bg-white/50 px-1 text-[10px] font-semibold text-zinc-700 shadow-[3px_3px_7px_rgba(15,23,42,0.1),-3px_-3px_7px_rgba(255,255,255,0.7)] transition-all hover:text-red-600 active:shadow-inner dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-zinc-200 dark:shadow-[3px_3px_7px_rgba(0,0,0,0.38),-2px_-2px_6px_rgba(255,255,255,0.035)] dark:hover:text-red-400 sm:min-h-11 sm:gap-2 sm:px-2 sm:text-xs"
        >
          <Phone className="h-3 w-3 flex-shrink-0 sm:h-4 sm:w-4" />
          Call
        </a>
        <a
          href={`https://wa.me/${phoneDigits}?text=${message}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Message ${name} on WhatsApp`}
          className="inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500 to-emerald-700 px-1 text-[10px] font-semibold text-white shadow-[3px_3px_8px_rgba(5,150,105,0.28),-2px_-2px_6px_rgba(255,255,255,0.5)] transition-all hover:brightness-105 active:shadow-inner dark:shadow-[3px_3px_8px_rgba(0,0,0,0.4),-2px_-2px_6px_rgba(255,255,255,0.04)] sm:min-h-11 sm:gap-1.5 sm:px-2 sm:text-xs"
        >
          <MessageCircle className="h-3 w-3 flex-shrink-0 sm:h-4 sm:w-4" />
          <span className="min-[380px]:hidden sm:hidden">Chat</span>
          <span className="hidden min-[380px]:inline sm:inline">WhatsApp</span>
        </a>
      </div>
    </article>
  );
}

export default function Support() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-4 pb-32 sm:space-y-7 sm:px-6 lg:px-8 md:py-0">

      <section className="relative isolate overflow-hidden rounded-[28px] border border-white/30 bg-gradient-to-br from-rose-500/95 via-red-600/95 to-rose-800/95 p-5 text-white shadow-[0_18px_38px_rgba(127,29,29,0.28),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-2xl sm:rounded-[30px] sm:p-7 dark:shadow-[0_18px_38px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.2)]">
        <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-48 rounded-full bg-rose-300/20 blur-3xl" />
        <div className="relative flex items-center gap-3 sm:gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-[inset_2px_2px_7px_rgba(255,255,255,0.16),4px_4px_10px_rgba(127,29,29,0.2)] backdrop-blur-xl sm:h-12 sm:w-12">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-heading font-extrabold sm:text-xl">
              How can we help?
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-white/85 sm:text-sm">
              Find quick answers or reach the developer team directly.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="developer-team-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 id="developer-team-heading" className="text-sm font-heading font-extrabold text-zinc-900 dark:text-white sm:text-base">
              Contact the developer team
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Direct help by call or WhatsApp.
            </p>
          </div>
          <span className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 shadow-[inset_1px_1px_3px_rgba(15,23,42,0.06),inset_-1px_-1px_3px_rgba(255,255,255,0.7)] dark:text-emerald-300 dark:shadow-[inset_1px_1px_3px_rgba(0,0,0,0.3),inset_-1px_-1px_3px_rgba(255,255,255,0.025)]">
            <MessageCircle className="h-3 w-3" />
            2 contacts
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {developers.map((developer) => (
            <DeveloperCard key={developer.phone} {...developer} />
          ))}
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <CircleHelp className="w-5 h-5 text-red-500" />
          <h2 id="faq-heading" className="text-base font-heading font-extrabold text-zinc-900 dark:text-white">
            Frequently asked questions
          </h2>
        </div>

        {faqGroups.map((group, groupIndex) => {
          const GroupIcon = group.icon;
          return (
            <div key={group.title} className="surface-card space-y-3 rounded-[24px] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-800 dark:text-zinc-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/10 text-red-600 shadow-[inset_1px_1px_3px_rgba(15,23,42,0.06),inset_-1px_-1px_3px_rgba(255,255,255,0.7)] dark:text-red-400 dark:shadow-[inset_1px_1px_3px_rgba(0,0,0,0.3),inset_-1px_-1px_3px_rgba(255,255,255,0.025)]">
                  <GroupIcon className="h-4 w-4" />
                </span>
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.questions.map((item, index) => (
                  <details key={item.question} open={groupIndex === 0 && index === 0} className="group rounded-2xl border border-transparent transition-colors open:border-white/60 open:bg-white/35 open:shadow-[inset_1px_1px_4px_rgba(15,23,42,0.05),inset_-1px_-1px_4px_rgba(255,255,255,0.7)] dark:open:border-white/[0.06] dark:open:bg-white/[0.025] dark:open:shadow-[inset_1px_1px_4px_rgba(0,0,0,0.25),inset_-1px_-1px_4px_rgba(255,255,255,0.02)]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-3 py-3 text-xs font-semibold text-zinc-800 transition-colors hover:bg-white/35 dark:text-zinc-100 dark:hover:bg-white/[0.03] sm:text-sm [&::-webkit-details-marker]:hidden">
                      <span className="leading-snug">{item.question}</span>
                      <ChevronDown className="h-4 w-4 flex-shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="px-3 pb-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-sm">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
