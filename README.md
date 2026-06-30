# MeetMask for WhatsApp

A Manifest V3 Chrome extension that blurs WhatsApp Web content whenever Google Meet is open.

## What V1 Does

- Watches for any open `meet.google.com` tab.
- Enables privacy mode while Google Meet is open.
- Blurs WhatsApp Web chat list names, message previews, and visible profile images.
- Includes three modes in the popup:
  - `Auto Mode` (recommended): blur when any Google Meet tab is open.
  - `Always On`: keep blur enabled all the time.
  - `Always Off`: keep blur disabled all the time.
- Updates blur status when tabs are created, removed, updated, activated, and when window focus changes.

## Load In Chrome

1. Open Chrome.
2. Go to `chrome://extensions`.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select this folder:

   `C:\Users\Geek\Documents\New project\privacy-shield-extension`

6. Open `https://web.whatsapp.com`.
7. Open any `https://meet.google.com` tab.

In Auto Mode, WhatsApp Web should blur automatically while Meet is open.

## Notes

- This does not hide native Windows/macOS notification contents.
- WhatsApp Web changes its internal HTML often, so selectors may need updates over time.
- V1 intentionally avoids AI because this problem is best solved with deterministic browser rules.
