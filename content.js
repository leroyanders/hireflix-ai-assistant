(() => {
  const STORAGE_KEY_API = 'hireflix_openai_key';
  const STORAGE_KEY_MODEL = 'hireflix_openai_model';
  const STORAGE_KEY_LANG = 'hireflix_answer_lang';
  const STORAGE_KEY_ENABLED = 'hireflix_enabled';
  const ATTR = 'data-hireflix-ai-processed';

  // Selectors to try for finding question text on Hireflix
  const QUESTION_SELECTORS = [
    '[class*="question-text"]',
    '[class*="question_text"]',
    '[class*="questionText"]',
    '[class*="question-title"]',
    '[class*="questionTitle"]',
    '[class*="interview-question"]',
    '[data-testid*="question"]',
    '[class*="player-question"]',
    '[class*="question-content"]',
    'h1[class*="question"]',
    'h2[class*="question"]',
    'h3[class*="question"]',
    // Fallback: any h1/h2/h3 inside the main content area
    'main h1',
    'main h2',
    '[role="main"] h1',
    '[role="main"] h2',
    // Hireflix uses these patterns
    '.question',
    '[class*="Question"]',
  ];

  let settings = { key: '', model: 'gpt-4o-mini', lang: 'auto', enabled: true };

  function loadSettings() {
    return new Promise(resolve => {
      chrome.storage.sync.get(
        [STORAGE_KEY_API, STORAGE_KEY_MODEL, STORAGE_KEY_LANG, STORAGE_KEY_ENABLED],
        result => {
          settings.key = result[STORAGE_KEY_API] || '';
          settings.model = result[STORAGE_KEY_MODEL] || 'gpt-4o-mini';
          settings.lang = result[STORAGE_KEY_LANG] || 'auto';
          settings.enabled = result[STORAGE_KEY_ENABLED] !== false;
          resolve();
        }
      );
    });
  }

  function isValidQuestion(text) {
    if (!text || text.length < 8) return false;
    // Skip navigational text, labels, etc.
    const skipPatterns = [/^\d+$/, /^(next|back|submit|start|stop|record|continue)$/i];
    return !skipPatterns.some(p => p.test(text.trim()));
  }

  async function fetchAnswer(questionText) {
    if (!settings.key) {
      return '⚠️ API-ключ OpenAI не задан. Откройте настройки расширения.';
    }

    const langInstruction = settings.lang === 'auto'
      ? 'Отвечай на том же языке, что и вопрос.'
      : settings.lang === 'ru'
        ? 'Отвечай на русском языке.'
        : 'Reply in English.';

    const systemPrompt =
      `Ты помощник кандидата на собеседовании. Дай краткий, профессиональный, убедительный ответ на вопрос интервью. ` +
      `Ответ: 3–5 предложений, конкретный, без лишней воды. ` +
      `${langInstruction}`;

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.key}`,
      },
      body: JSON.stringify({
        model: settings.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Вопрос интервью: "${questionText}"` },
        ],
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      const msg = err?.error?.message || `HTTP ${resp.status}`;
      return `⚠️ Ошибка OpenAI: ${msg}`;
    }

    const data = await resp.json();
    return data.choices?.[0]?.message?.content?.trim() || '⚠️ Пустой ответ от API.';
  }

  function createAnswerBlock() {
    const wrap = document.createElement('div');
    wrap.className = 'hfai-answer-wrap';

    const header = document.createElement('div');
    header.className = 'hfai-header';
    header.innerHTML = `
      <span class="hfai-label">✦ AI-подсказка</span>
      <button class="hfai-toggle" title="Скрыть/показать">−</button>
    `;

    const body = document.createElement('div');
    body.className = 'hfai-body';

    const spinner = document.createElement('div');
    spinner.className = 'hfai-spinner';
    spinner.textContent = 'Генерирую ответ…';

    body.appendChild(spinner);
    wrap.appendChild(header);
    wrap.appendChild(body);

    header.querySelector('.hfai-toggle').addEventListener('click', () => {
      const collapsed = body.style.display === 'none';
      body.style.display = collapsed ? '' : 'none';
      header.querySelector('.hfai-toggle').textContent = collapsed ? '−' : '+';
    });

    return { wrap, body, spinner };
  }

  function setAnswerContent(body, spinner, text) {
    spinner.remove();
    const p = document.createElement('p');
    p.className = 'hfai-text';
    p.textContent = text;
    body.appendChild(p);

    // Copy button
    const copy = document.createElement('button');
    copy.className = 'hfai-copy';
    copy.textContent = 'Копировать';
    copy.addEventListener('click', () => {
      navigator.clipboard.writeText(text).then(() => {
        copy.textContent = '✓ Скопировано';
        setTimeout(() => { copy.textContent = 'Копировать'; }, 2000);
      });
    });
    body.appendChild(copy);
  }

  async function processElement(el) {
    if (el.hasAttribute(ATTR)) return;
    el.setAttribute(ATTR, '1');

    const questionText = el.innerText?.trim() || el.textContent?.trim() || '';
    if (!isValidQuestion(questionText)) return;

    const { wrap, body, spinner } = createAnswerBlock();

    // Insert right after the question element
    el.insertAdjacentElement('afterend', wrap);

    try {
      const answer = await fetchAnswer(questionText);
      setAnswerContent(body, spinner, answer);
    } catch (err) {
      setAnswerContent(body, spinner, `⚠️ Ошибка: ${err.message}`);
    }
  }

  function scanPage() {
    if (!settings.enabled) return;
    for (const selector of QUESTION_SELECTORS) {
      try {
        document.querySelectorAll(selector).forEach(el => {
          if (!el.hasAttribute(ATTR)) processElement(el);
        });
      } catch (_) {}
    }
  }

  // Also scan text nodes that look like standalone questions (Hireflix sometimes
  // renders the question directly in a paragraph with no semantic class).
  function scanFallback() {
    if (!settings.enabled) return;
    // Look for large visible text blocks that end with '?'
    const candidates = document.querySelectorAll('p, span, div');
    candidates.forEach(el => {
      if (el.hasAttribute(ATTR)) return;
      if (el.children.length > 2) return; // skip containers
      const text = el.innerText?.trim() || '';
      if (text.endsWith('?') && text.length > 15 && text.length < 500) {
        processElement(el);
      }
    });
  }

  async function init() {
    await loadSettings();

    // Listen for settings changes from popup
    chrome.storage.onChanged.addListener(changes => {
      if (changes[STORAGE_KEY_API]) settings.key = changes[STORAGE_KEY_API].newValue;
      if (changes[STORAGE_KEY_MODEL]) settings.model = changes[STORAGE_KEY_MODEL].newValue;
      if (changes[STORAGE_KEY_LANG]) settings.lang = changes[STORAGE_KEY_LANG].newValue;
      if (changes[STORAGE_KEY_ENABLED] !== undefined)
        settings.enabled = changes[STORAGE_KEY_ENABLED].newValue !== false;
    });

    // Initial scan
    scanPage();
    setTimeout(scanFallback, 1500);

    // Watch for DOM changes (Hireflix is a SPA)
    const observer = new MutationObserver(() => {
      scanPage();
      scanFallback();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  init();
})();
