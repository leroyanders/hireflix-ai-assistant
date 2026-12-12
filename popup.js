const K_API = 'hireflix_openai_key';
const K_MODEL = 'hireflix_openai_model';
const K_LANG = 'hireflix_answer_lang';
const K_ENABLED = 'hireflix_enabled';

const apiKeyInput = document.getElementById('apiKey');
const modelSelect = document.getElementById('model');
const langSelect = document.getElementById('lang');
const saveBtn = document.getElementById('saveBtn');
const statusEl = document.getElementById('status');
const enableToggle = document.getElementById('enableToggle');
const eyeBtn = document.getElementById('eyeBtn');

// Load saved settings
chrome.storage.sync.get([K_API, K_MODEL, K_LANG, K_ENABLED], result => {
  apiKeyInput.value = result[K_API] || '';
  modelSelect.value = result[K_MODEL] || 'gpt-4o-mini';
  langSelect.value = result[K_LANG] || 'auto';
  const enabled = result[K_ENABLED] !== false;
  enableToggle.classList.toggle('on', enabled);
});

// Toggle enable
enableToggle.addEventListener('click', () => {
  const nowOn = !enableToggle.classList.contains('on');
  enableToggle.classList.toggle('on', nowOn);
  chrome.storage.sync.set({ [K_ENABLED]: nowOn });
});

// Show/hide API key
eyeBtn.addEventListener('click', () => {
  apiKeyInput.type = apiKeyInput.type === 'password' ? 'text' : 'password';
});

// Save settings
saveBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  const model = modelSelect.value;
  const lang = langSelect.value;

  if (key && !key.startsWith('sk-')) {
    statusEl.style.color = '#ff6b6b';
    statusEl.textContent = 'Ключ должен начинаться с sk-';
    return;
  }

  chrome.storage.sync.set({ [K_API]: key, [K_MODEL]: model, [K_LANG]: lang }, () => {
    statusEl.style.color = '#6c5ce7';
    statusEl.textContent = '✓ Сохранено';
    setTimeout(() => { statusEl.textContent = ''; }, 2000);
  });
});
