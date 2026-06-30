const STATE_KEY = "privacyMode";
const MODE_KEY = "mode";
const CONFIG_KEY = "blurConfig";
const MODE_AUTO = "auto";
const MODE_ALWAYS_ON = "always_on";
const MODE_ALWAYS_OFF = "always_off";
const DEFAULT_BLUR_CONFIG = {
  sidebarProfileImage: false,
  sidebarContactName: false,
  sidebarLastMessage: true,
  sidebarMessageTime: true,
  sidebarEntireRow: false,
  activeChatOnly: false,
  chatHeaderProfileImage: false,
  chatHeaderContactName: false,
  chatMessages: false,
  chatEntireArea: false
};

const statusTitle = document.getElementById("status-title");
const meetStatus = document.getElementById("meet-status");
const modeAuto = document.getElementById("mode-auto");
const modeOn = document.getElementById("mode-on");
const modeOff = document.getElementById("mode-off");
const refreshButton = document.getElementById("refresh");
const optionIds = Object.keys(DEFAULT_BLUR_CONFIG);
const optionElements = optionIds.reduce((acc, id) => {
  acc[id] = document.getElementById(id);
  return acc;
}, {});

const modeElements = {
  [MODE_AUTO]: modeAuto,
  [MODE_ALWAYS_ON]: modeOn,
  [MODE_ALWAYS_OFF]: modeOff
};

function setActiveMode(mode) {
  Object.entries(modeElements).forEach(([modeName, element]) => {
    const isActive = modeName === mode;
    element.classList.toggle("active", isActive);
    element.setAttribute("aria-checked", String(isActive));
  });
}

function renderStatus({ privacyMode, meetDetected, mode }) {
  statusTitle.textContent = privacyMode ? "Protection is ON" : "Protection is OFF";
  statusTitle.classList.toggle("on", Boolean(privacyMode));
  statusTitle.classList.toggle("off", !privacyMode);

  if (mode === MODE_AUTO) {
    meetStatus.textContent = meetDetected
      ? "Google Meet tab detected. WhatsApp privacy is active."
      : "No Google Meet tab found. WhatsApp is visible.";
    return;
  }

  if (mode === MODE_ALWAYS_ON) {
    meetStatus.textContent = "Always On is active. WhatsApp is blurred on every tab.";
    return;
  }

  meetStatus.textContent = "Always Off is active. WhatsApp blur is disabled.";
}

function renderOptions(blurConfig) {
  const merged = {
    ...DEFAULT_BLUR_CONFIG,
    ...(blurConfig || {})
  };

  optionIds.forEach((id) => {
    if (optionElements[id]) {
      optionElements[id].checked = Boolean(merged[id]);
    }
  });
}

async function refreshPopup() {
  await chrome.runtime.sendMessage({ type: "refreshPrivacyMode" });

  const { privacyMode, mode, meetDetected, [CONFIG_KEY]: blurConfig } = await chrome.storage.local.get([
    STATE_KEY,
    MODE_KEY,
    "meetDetected",
    CONFIG_KEY
  ]);

  const currentMode = mode || MODE_AUTO;
  setActiveMode(currentMode);
  renderStatus({ privacyMode, meetDetected, mode: currentMode });
  renderOptions(blurConfig);
}

async function setMode(mode) {
  await chrome.runtime.sendMessage({ type: "setMode", mode });
  await refreshPopup();
}

modeAuto.addEventListener("click", () => setMode(MODE_AUTO));
modeOn.addEventListener("click", () => setMode(MODE_ALWAYS_ON));
modeOff.addEventListener("click", () => setMode(MODE_ALWAYS_OFF));
refreshButton.addEventListener("click", refreshPopup);

async function updateBlurConfig() {
  const blurConfig = {};
  optionIds.forEach((id) => {
    blurConfig[id] = Boolean(optionElements[id]?.checked);
  });
  await chrome.runtime.sendMessage({ type: "setBlurConfig", blurConfig });
  await refreshPopup();
}

optionIds.forEach((id) => {
  optionElements[id]?.addEventListener("change", updateBlurConfig);
});

refreshPopup();
