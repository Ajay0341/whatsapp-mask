const PRIVACY_CLASS = "meetmask-enabled";
const CONFIG_KEY = "blurConfig";
const CONFIG_FLAGS = [
  "sidebarProfileImage",
  "sidebarContactName",
  "sidebarLastMessage",
  "sidebarMessageTime",
  "sidebarEntireRow",
  "activeChatOnly",
  "chatHeaderProfileImage",
  "chatHeaderContactName",
  "chatMessages",
  "chatEntireArea"
];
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

function setPrivacyMode(enabled) {
  document.documentElement.classList.toggle(PRIVACY_CLASS, Boolean(enabled));
}

function setBlurConfig(config) {
  const merged = {
    ...DEFAULT_BLUR_CONFIG,
    ...(config || {})
  };

  CONFIG_FLAGS.forEach((flag) => {
    document.documentElement.setAttribute(`data-ps-${flag}`, merged[flag] ? "1" : "0");
  });
}

async function syncPrivacyMode() {
  const { privacyMode, [CONFIG_KEY]: blurConfig } = await chrome.storage.local.get([
    "privacyMode",
    CONFIG_KEY
  ]);
  setPrivacyMode(privacyMode);
  setBlurConfig(blurConfig);
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }

  if (changes.privacyMode) {
    setPrivacyMode(changes.privacyMode.newValue);
  }

  if (changes[CONFIG_KEY]) {
    setBlurConfig(changes[CONFIG_KEY].newValue);
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== "privacyModeChanged") {
    return;
  }

  setPrivacyMode(message.privacyMode);
  setBlurConfig(message.blurConfig);
});

syncPrivacyMode();
