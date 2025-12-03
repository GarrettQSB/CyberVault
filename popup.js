// CyberVault
document.addEventListener('DOMContentLoaded', async () => {
  const generateBtn = document.getElementById('generate');
  const passwordField = document.getElementById('password');
  const copyBtn = document.getElementById('copy');
  const saveBtn = document.getElementById('save');
  const fillBtn = document.getElementById('fill');
  const strengthText = document.getElementById('strengthText');

  let currentUrl = "";
  let masterKey = null;

  // Get current site
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url) {
    try { currentUrl = new URL(tab.url).hostname; } catch {}
  }

  function updateStrength(pass) {
    if (!strengthText) return;
    let score = 0;
    if (pass.length >= 16) score += 2;
    if (/[a-z]/.test(pass)) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[!@#$%^&*()_+~]/.test(pass)) score += 2;
    strengthText.textContent = score <= 3 ? "Weak" : score <= 5 ? "Medium" : "Strong";
    strengthText.className = score <= 3 ? "weak" : score <= 5 ? "medium" : "strong";
  }

  async function getMasterKey() {
    if (masterKey) return masterKey;
    masterKey = prompt("Enter your MASTER password:");
    return masterKey;
  }

  function generatePassword() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~";
    let pw = "";
    for (let i = 0; i < 20; i++) pw += chars.charAt(Math.floor(Math.random() * chars.length));
    return pw;
  }

  generateBtn.addEventListener('click', () => {
    const p = generatePassword();
    passwordField.value = p;
    updateStrength(p);
  });

  copyBtn.addEventListener('click', () => {
    if (passwordField.value) {
      navigator.clipboard.writeText(passwordField.value);
      copyBtn.textContent = "Copied!";
      setTimeout(() => copyBtn.textContent = "Copy", 2000);
    }
  });

  saveBtn.addEventListener('click', async () => {
    if (!passwordField.value) return alert("Generate a password first!");
    const master = await getMasterKey();
    if (!master) return;
    try {
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(master), "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: enc.encode("cybervault-salt"), iterations: 100000, hash: "SHA-256" },
        keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
      );
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(passwordField.value));
      await chrome.storage.local.set({ [currentUrl]: { iv: Array.from(iv), encrypted: Array.from(new Uint8Array(encrypted)) } });
      alert(`Saved for ${currentUrl}`);
    } catch { alert("Encryption failed"); }
  });

  if (currentUrl) {
    const data = (await chrome.storage.local.get(currentUrl))[currentUrl];
    if (data) {
      const master = await getMasterKey();
      if (!master) return;
      try {
        const enc = new TextEncoder();
        const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(master), "PBKDF2", false, ["deriveKey"]);
        const key = await crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: enc.encode("cybervault-salt"), iterations: 100000, hash: "SHA-256" },
          keyMaterial, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
        );
        const decrypted = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: new Uint8Array(data.iv) },
          key, new Uint8Array(data.encrypted)
        );
        passwordField.value = new TextDecoder().decode(decrypted);
        updateStrength(passwordField.value);
      } catch { alert("Wrong master password"); }
    }
  }

  fillBtn?.addEventListener('click', async () => {
    if (!passwordField.value) return alert("No password to fill!");
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    chrome.tabs.sendMessage(tab.id, { action: "fillPassword", password: passwordField.value });
    window.close();
  });

  // === VAULT TAB ===
  const siteList = document.getElementById('siteList');
  const countSpan = document.getElementById('count');

  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      if (t.dataset.tab === 'vault') {
        document.getElementById('main-tab').style.display = 'none';
        document.getElementById('vault-tab').style.display = 'block';
        loadSavedSites();
      } else {
        document.getElementById('main-tab').style.display = 'block';
        document.getElementById('vault-tab').style.display = 'none';
      }
    });
  });

  async function loadSavedSites() {
    const all = await chrome.storage.local.get(null);
    const sites = Object.keys(all).filter(k => k.includes('.')).sort();
    countSpan.textContent = sites.length;

    if (sites.length === 0) {
      siteList.innerHTML = '<div style="text-align:center;color:#666;padding:40px 20px">No sites saved yet</div>';
      return;
    }

    siteList.innerHTML = sites.map(site => `
      <div class="site">
        <div class="site-header">
          <div class="site-name">${site}</div>
          <div class="site-actions">
            <button class="reveal-btn" data-site="${site}">View</button>
            <button class="delete-btn" data-site="${site}">Delete</button>
          </div>
        </div>
        <div class="masked">••••••••••••••••</div>
      </div>
    `).join('');

    // === VIEW / HIDE BUTTON ===
    document.querySelectorAll('.reveal-btn').forEach(btn => {
      let timeoutId = null;

      btn.onclick = async () => {
        const site = btn.dataset.site;
        const maskedDiv = btn.closest('.site').querySelector('.masked');

        // If already showing → hide immediately
        if (btn.textContent === "Hide") {
          maskedDiv.textContent = "••••••••••••••••";
          btn.textContent = "View";
          if (timeoutId) clearTimeout(timeoutId);
          return;
        }

        // Otherwise → decrypt and show
        const master = await getMasterKey();
        if (!master) return;

        const data = (await chrome.storage.local.get(site))[site];
        try {
          const enc = new TextEncoder();
          const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(master), "PBKDF2", false, ["deriveKey"]);
          const key = await crypto.subtle.deriveKey(
            { name: "PBKDF2", salt: enc.encode("cybervault-salt"), iterations: 100000, hash: "SHA-256" },
            keyMaterial, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
          );
          const decrypted = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(data.iv) },
            key, new Uint8Array(data.encrypted)
          );
          const plain = new TextDecoder().decode(decrypted);

          maskedDiv.textContent = plain;
          btn.textContent = "Hide";

          // Auto-hide after 6 seconds
          timeoutId = setTimeout(() => {
            maskedDiv.textContent = "••••••••••••••••";
            btn.textContent = "View";
            timeoutId = null;
          }, 6000);

        } catch {
          alert("Wrong master password");
        }
      };
    });

    // === DELETE BUTTON ===
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.onclick = async () => {
        if (confirm(`Permanently delete password for ${btn.dataset.site}?`)) {
          await chrome.storage.local.remove(btn.dataset.site);
          loadSavedSites();
        }
      };
    });
  }
});