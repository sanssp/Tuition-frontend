import React, { useEffect } from "react";

const SCRIPT_ID = "google-translate-script";
const CONTAINER_ID = "google_translate_element";

function setGoogleTransCookie(langCode) {
  const hostname = window.location.hostname;
  const isLocal =
    !hostname ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    /^\d+\.\d+\.\d+\.\d+$/.test(hostname);

  // Always clear stale cookies first to avoid domain-level conflicts on live deployments
  const expire = "expires=Thu, 01 Jan 1970 00:00:00 UTC";
  document.cookie = `googtrans=; ${expire}; path=/;`;
  if (!isLocal) {
    document.cookie = `googtrans=; ${expire}; path=/; domain=${hostname};`;
    document.cookie = `googtrans=; ${expire}; path=/; domain=.${hostname};`;
  }

  if (langCode !== "en") {
    const value = `/en/${langCode}`;
    document.cookie = `googtrans=${value}; path=/; SameSite=Lax`;
    if (!isLocal) {
      document.cookie = `googtrans=${value}; path=/; domain=${hostname}; SameSite=Lax`;
      document.cookie = `googtrans=${value}; path=/; domain=.${hostname}; SameSite=Lax`;
    }
  }
}

export function applyGoogleTranslation(langCode, { isInitial = false } = {}) {
  if (typeof window === "undefined") return;

  setGoogleTransCookie(langCode);

  const tryApply = (attemptsLeft = 40) => {
    const combo = document.querySelector(".goog-te-combo");
    if (combo) {
      if (langCode === "en") {
        if (combo.value && combo.value !== "en") {
          combo.value = "en";
          combo.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (!isInitial) {
          setTimeout(() => {
            if (
              document.documentElement.classList.contains("translated-ltr") ||
              document.documentElement.classList.contains("translated-rtl")
            ) {
              window.location.reload();
            }
          }, 300);
        }
      } else {
        combo.value = langCode;
        combo.dispatchEvent(new Event("change", { bubbles: true }));

        // Mobile fallback: if Google Translate hasn't applied the class shortly after changing,
        // reload so the googtrans cookie triggers translation reliably on load.
        if (!isInitial) {
          setTimeout(() => {
            const isTranslated =
              document.documentElement.classList.contains("translated-ltr") ||
              document.documentElement.classList.contains("translated-rtl");
            if (!isTranslated) {
              window.location.reload();
            }
          }, 900);
        }
      }
      return;
    }

    if (attemptsLeft > 0) {
      setTimeout(() => tryApply(attemptsLeft - 1), 250);
    } else if (!isInitial) {
      // Last-resort fallback for slow mobile networks or delayed script init
      window.location.reload();
    }
  };

  tryApply();
}

export function GoogleTranslateEngine() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.googleTranslateElementInit = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (
        window.google &&
        window.google.translate &&
        container &&
        !document.querySelector(".goog-te-combo")
      ) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: "en,bn,hi",
            autoDisplay: false,
          },
          CONTAINER_ID
        );

        try {
          const saved = localStorage.getItem("appLanguage");
          if (saved && saved !== "en") {
            applyGoogleTranslation(saved, { isInitial: true });
          }
        } catch {
          // ignore storage errors
        }
      }
    };

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    } else if (window.google?.translate) {
      window.googleTranslateElementInit();
    }
  }, []);

  return (
    <div
      id={CONTAINER_ID}
      className="notranslate"
      aria-hidden="true"
      style={{
        position: "fixed",
        left: "-9999px",
        top: 0,
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: 0,
        pointerEvents: "none",
      }}
    />
  );
}
