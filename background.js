const STATE_KEY = "privacyMode";
const MODE_KEY = "mode";
const MODE_AUTO = "auto";
const MODE_ALWAYS_ON = "always_on";
const MODE_ALWAYS_OFF = "always_off";
const MEET_URL_PATTERN = "https://meet.google.com/*";
const WHATSAPP_URL_PATTERN = "https://web.whatsapp.com/*";
const CONFIG_KEY = "blurConfig";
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

async function getMeetTabs() {
  return chrome.tabs.query({ url: MEET_URL_PATTERN });
}

function computePrivacyMode(mode, isMeetOpen) {
  if (mode === MODE_ALWAYS_ON) {
    return true;
  }

  if (mode === MODE_ALWAYS_OFF) {
    return false;
  }

  return isMeetOpen;
}

async function notifyWhatsAppTabs(privacyMode, mode, isMeetOpen) {
  const { [CONFIG_KEY]: blurConfigFromStorage } = await chrome.storage.local.get(CONFIG_KEY);
  const blurConfig = {
    ...DEFAULT_BLUR_CONFIG,
    ...(blurConfigFromStorage || {})
  };
  const whatsappTabs = await chrome.tabs.query({ url: WHATSAPP_URL_PATTERN });
  const payload = {
    type: "privacyModeChanged",
    privacyMode,
    mode,
    meetDetected: isMeetOpen,
    blurConfig
  };

  await Promise.all(
    whatsappTabs.map((tab) =>
      chrome.tabs.sendMessage(tab.id, payload).catch(() => null)
    )
  );
}

async function recalculatePrivacyMode() {
  const [{ [MODE_KEY]: modeFromStorage }, meetTabs] = await Promise.all([
    chrome.storage.local.get(MODE_KEY),
    getMeetTabs()
  ]);

  const mode = modeFromStorage || MODE_AUTO;
  const isMeetOpen = meetTabs.length > 0;
  const privacyMode = computePrivacyMode(mode, isMeetOpen);

  await chrome.storage.local.set({
    [STATE_KEY]: privacyMode,
    [MODE_KEY]: mode,
    meetDetected: isMeetOpen,
    lastUpdatedAt: Date.now()
  });

  await notifyWhatsAppTabs(privacyMode, mode, isMeetOpen);
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    [STATE_KEY]: false,
    [MODE_KEY]: MODE_AUTO,
    meetDetected: false,
    [CONFIG_KEY]: DEFAULT_BLUR_CONFIG
  });
  recalculatePrivacyMode();
});

chrome.runtime.onStartup.addListener(recalculatePrivacyMode);

chrome.tabs.onCreated.addListener(recalculatePrivacyMode);
chrome.tabs.onRemoved.addListener(recalculatePrivacyMode);
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.status === "complete") {
    recalculatePrivacyMode();
  }
});
chrome.tabs.onActivated.addListener(recalculatePrivacyMode);
chrome.windows.onFocusChanged.addListener(recalculatePrivacyMode);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "refreshPrivacyMode") {
    recalculatePrivacyMode()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "setMode") {
    const allowedModes = [MODE_AUTO, MODE_ALWAYS_ON, MODE_ALWAYS_OFF];
    const nextMode = allowedModes.includes(message.mode) ? message.mode : MODE_AUTO;

    chrome.storage.local
      .set({ [MODE_KEY]: nextMode })
      .then(recalculatePrivacyMode)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "setBlurConfig") {
    const nextConfig = {
      ...DEFAULT_BLUR_CONFIG,
      ...(message.blurConfig || {})
    };

    chrome.storage.local
      .set({ [CONFIG_KEY]: nextConfig })
      .then(recalculatePrivacyMode)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});
