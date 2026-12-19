// Both pages load this script after their download links.
const scriptURL = document.currentScript.src;

function refreshDeskMewDownloads() {
  // Keep the static download link usable if the manifest is offline.
  if (new URL(scriptURL).protocol === "file:") return;
  fetch(new URL("version.json", scriptURL))
    .then(response => response.ok ? response.json() : null)
    .then(release => {
      if (!release?.downloadUrl?.startsWith("https://github.com/lduffy69/deskmew/releases/download/") ||
          !release.downloadUrl.endsWith(".dmg")) return;
      document.querySelectorAll("[data-download-dmg]").forEach(link => {
        link.href = release.downloadUrl;
      });
      if (/^\d+\.\d+\.\d+$/.test(release.version)) {
        document.querySelectorAll("[data-release-version]").forEach(label => {
          label.textContent = "v" + release.version;
        });
      }
    })
    .catch(() => {}); // Keep the direct download embedded in the page.
}

refreshDeskMewDownloads();

// Keep the homepage locale on return even if the release notes
// have to fall back to another language.
function setupDeskMew(I18N, onLanguageChange) {
  const root = document.documentElement;
  const themeBtn = document.getElementById("themeToggle");
  const sunIcon = document.getElementById("themeIconSun");
  const moonIcon = document.getElementById("themeIconMoon");
  const langButtons = document.querySelectorAll("[data-lang-btn]");
  const metaDesc = document.querySelector('meta[name="description"]');
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

  let currentLang = "en";

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || "";
  }

  function applyTheme(dark) {
    root.setAttribute("data-theme", dark ? "dark" : "light");
    sunIcon.style.display = dark ? "block" : "none";
    moonIcon.style.display = dark ? "none" : "block";
  }

  function applyLang(lang, persist = false) {
    currentLang = lang.startsWith("zh") ? "zh" : I18N[lang] ? lang : "en";
    root.setAttribute("lang", t("htmlLang"));
    document.title = t("pageTitle");
    if (metaDesc) metaDesc.setAttribute("content", t("pageDesc"));

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });

    langButtons.forEach((b) => {
      const active = b.dataset.langBtn === currentLang;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (onLanguageChange) onLanguageChange(t);

    // Keep explicit language links working even when storage is disabled.
    document.querySelectorAll("[data-site-link]").forEach((link) => {
      const url = new URL(link.href);
      if (url.protocol === "file:" && url.pathname.endsWith("/")) url.pathname += "index.html";
      url.searchParams.set("lang", lang);
      link.href = url.href;
    });

    if (persist) {
      const url = new URL(location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", currentLang);
        history.replaceState(null, "", url);
      }
      try { localStorage.setItem("deskmew-lang", currentLang); } catch (_) {}
    }
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const locales = ["zh", "zh-Hans", "zh-Hant", "ko", "ja", "en"];
    const q = locales.find(lang => lang.toLowerCase() === params.get("lang")?.toLowerCase());
    if (q) return q;
    try {
      const saved = localStorage.getItem("deskmew-lang");
      if (locales.includes(saved)) return saved;
    } catch (_) {}
    const nav = (navigator.language || "").toLowerCase();
    if (nav.startsWith("ja")) return "ja";
    if (nav.startsWith("zh")) return "zh";
    return "en";
  }

  let theme;
  try { theme = localStorage.getItem("deskmew-theme"); } catch (_) {}
  applyTheme(theme ? theme === "dark" : prefersDark.matches);
  applyLang(detectInitialLang(), false);

  themeBtn.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    applyTheme(dark);
    try { localStorage.setItem("deskmew-theme", root.dataset.theme); } catch (_) {}
  });

  langButtons.forEach((b) => {
    b.addEventListener("click", () => applyLang(b.dataset.langBtn, true));
  });

  return t;
}
