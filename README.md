# Highlight Saver Chrome Extension

A feature-rich productivity extension designed for modern research and data collection. Highlight Saver allows you to capture, manage, and intelligently process text snippets from any webpage with built-in AI support.


## 🚀 Core Features

### 1. Contextual Selection Bubble
- **Instant Save**: Highlight any text on a webpage to see a sleek, glassmorphism-styled floating bubble.
- **Toast Notifications**: Get immediate visual feedback on successful saves.

### 2. AI-Powered Intelligence (Groq and Mistral Integration)
- **Context-Aware Summaries**: The AI doesn't just see your highlight; it analyzes the surrounding paragraph, website domain, and page title to provide extremely accurate insights.
- **Multi-Action Menu**:
    - 📄 **Summarize**: Get a concise 1-2 sentence overview.
    - ❓ **Simplify**: Rephrase complex jargon into simple, easy-to-understand language.
    - 📝 **Key Takeaways**: Generate 3 high-impact bullet points from the text.
- **Custom Model Selection**: Support for Groq and Mistral models from the extension options page.

### 3. Smart Management Popup
- **Live Search**: Filter through your collection in real-time.
- **Go to Source**: Click on any website name to open the original page.
- **Auto-Scroll to Text**: Clicking a highlight link natively scrolls the browser to the exact location of the original text.
- **Data Export**: Download your entire collection as a structured JSON file.

### 4. Visual Persistence
- **Automatic Highlighting**: When you revisit a saved page, your previous highlights are automatically re-applied in a soft purple tint so you never lose track of your research.

## 🛠️ Installation

1.  Clone or download this repository.
2.  Open **Brave** or **Chrome** and navigate to `brave://extensions` (or `chrome://extensions`).
3.  Enable **Developer mode** in the top-right corner.
4.  Click **Load unpacked** and select the `highlight-saver` folder.

## ⚙️ Configuration (AI Support)

To enable the advanced AI summarization and explanation features:

### 1. Obtain a Provider API Key
- Create a **Groq** API key if you want to use Groq models.
- Create a **Mistral** API key if you want to use Mistral models.

### 2. Configure the Extension
- Open your browser's extension manager:
  - **Brave**: Go to `brave://extensions`
  - **Chrome**: Go to `chrome://extensions`
- Find the **Highlight Saver** card and click **Details**.
- Scroll down to the bottom and click **Extension options**.
- In the settings page:
  - **AI Provider**: Choose **Groq** or **Mistral**.
  - **API Key**: Paste the key for the selected provider.
  - **Model Choice**: Select a model available for the selected provider.
- Click **Save Settings**. A green success message will confirm the update.

## 📁 Project Structure

- `manifest.json`: Extension configuration (V3).
- `background.js`: Service worker for API orchestration and shortcuts.
- `content.js/css`: DOM interaction, selection detection, and toast notifications.
- `popup.html/js/css`: The main management interface.
- `options.html/js/css`: Settings and provider/model configuration.

## ⚖️ License

MIT License. Built for personal productivity.
