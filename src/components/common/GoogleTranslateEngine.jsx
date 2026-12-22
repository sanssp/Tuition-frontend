import React, { useEffect } from "react";

const SCRIPT_ID = "google-translate-script";
const CONTAINER_ID = "google_translate_element";

function setGoogleTransCookie(langCode) {
  const value = langCode === "en" ? "" : `/en/${langCode}`;
  const hostname = window.location.hostname;

  if (langCode === "en") {
    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    if (hostname) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${hostname};`;
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${hostname};`;
    }
  } else {
    document.cookie = `googtrans=${value}; path=/;`;
    if (hostname && hostname !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      document.cookie = `googtrans=${value}; path=/; domain=.${hostname};`;
    }
  }
}

export function applyGoogleTranslation(langCode, { isInitial = false } = {}) {
  if (typeof window === "undefined") return;

  setGoogleTransCookie(langCode);

  const tryApply = (attemptsLeft = 20) => {
    const combo = document.querySelector(".goog-te-combo");
    if (combo) {
      if (langCode === "en") {
        // Restore original English cleanly
        if (combo.value !== "" && combo.value !== "en") {
          combo.value = "en";
          combo.dispatchEvent(new Event("change"));
          // Google Translate sometimes keeps translated text until reload when reverting to original language
          if (!isInitial) {
            setTimeout(() => {
              if (document.documentElement.classList.contains("translated-ltr")) {
                window.location.reload();
              }
            }, 350);
          }
        } else if (!isInitial && document.documentElement.classList.contains("translated-ltr")) {
          window.location.reload();
        }
      } else {
        combo.value = langCode;
        combo.dispatchEvent(new Event("change"));
      }
      return;
    }

    if (attemptsLeft > 0) {
      setTimeout(() => tryApply(attemptsLeft - 1), 200);
    }
  };

  tryApply();
}

export function GoogleTranslateEngine() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.googleTranslateElementInit = () => {
      if (
        window.google &&
        window.google.translate &&
        document.getElementById(CONTAINER_ID) &&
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

        // Apply saved language once the widget is ready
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
      document.body.appendChild(script);
    } else if (window.google?.translate) {
      window.googleTranslateElementInit();
    }
  }, []);

  return (
    <div
      id={CONTAINER_ID}
      className="notranslate hidden"
      aria-hidden="true"
    />
  );
}
