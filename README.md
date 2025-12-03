# CyberVault — Secure Password Manager Extension

# Zero-knowledge. AES-GCM encrypted. 100% local storage. No servers. No tracking.

A beautiful and fast Chrome extension that generates strong passwords and securely saves them for each website. All encrypted with your master password.

### Features
- 20-char ultra-strong password generation
- AES-GCM encryption (Web Crypto API)
- Master password never stored — derived with PBKDF2 + salt
- Auto-fill with one click
- View/Hide passwords (auto-hides after 6s)
- Delete entries instantly
- Pixel-perfect layout
- Fully offline & local-only

### Screenshots
![CyberVault](demo.gif)

### Tech Stack
- Vanilla JavaScript
- Chrome Extension APIs
- Web Crypto API (AES-GCM + PBKDF2)
- Flexbox + pure CSS magic

### Installation
1. Download this repo
2. Go to `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked" → select the folder
5. Done - CyberVault is now in your toolbar

### Security
- Your master password never leaves your device
- All passwords encrypted before storage
- Uses Chrome’s secure `chrome.storage.local`
- No permissions beyond active tab & scripting