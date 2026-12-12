# Hireflix AI Assistant

A Chrome extension that automatically detects interview questions on [Hireflix](https://hireflix.com) and displays ChatGPT-generated answers directly below each question.

![Chrome MV3](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-ChatGPT-10a37f?logo=openai&logoColor=white)

## Features

- Finds questions automatically — watches the DOM via `MutationObserver` (works with Hireflix's SPA navigation)
- Injects a styled answer block right below each question
- One-click **Copy** button for each answer
- Collapsible answer panels (stay out of the way if you don't need them)
- Configurable model, language, and API key via the popup

## Installation

> No web store listing — load it unpacked in developer mode.

1. Download or clone this repo
2. Open Chrome → `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the `hireflix-extension/` folder
5. The ✦ icon will appear in your toolbar

## Setup

1. Click the ✦ toolbar icon
2. Paste your **OpenAI API key** (`sk-…`)
   - Get one at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
3. Choose a model and answer language
4. Click **Save**

## Models

| Model | Speed | Cost per question |
|---|---|---|
| `gpt-4o-mini` | Fast | ~$0.0001 |
| `gpt-4o` | Smart | ~$0.002 |
| `gpt-3.5-turbo` | Fastest | ~$0.00005 |

`gpt-4o-mini` is recommended — cheap and accurate enough for interview answers.

## How it works

1. The content script runs on every `*.hireflix.com` page
2. It scans for question elements using 15+ CSS selectors and a `?` fallback heuristic
3. Each new question text is sent to the OpenAI Chat Completions API
4. The response is rendered in an animated block inserted after the question element

## File structure

```
hireflix-extension/
├── manifest.json   # Chrome MV3 manifest
├── content.js      # DOM scanner + OpenAI API calls
├── styles.css      # Answer block styles
├── popup.html      # Settings UI
├── popup.js        # Settings logic
└── icons/
    └── icon.svg
```

## Troubleshooting

**Answers don't appear** — open the popup and confirm the extension is enabled and your API key is saved.

**Error 401** — invalid OpenAI key.

**Error 429** — rate limit hit; wait a moment and reload.

**Question not detected** — Hireflix may have updated their DOM. Open DevTools, inspect the question element, and add its CSS class to the `QUESTION_SELECTORS` array in `content.js`.

## License

MIT
