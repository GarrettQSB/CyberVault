// content.js – runs on every website
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fillPassword") {
    const inputs = document.querySelectorAll('input[type="password"]');
    if (inputs.length > 0) {
      inputs[0].value = request.password;
      inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
      inputs[0].dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
});