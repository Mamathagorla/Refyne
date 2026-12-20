# Refyne

**Refyne** is a Manifest V3 browser extension that helps improve everyday writing directly in web pages. It offers writing suggestions, text analysis, page summarization, text expansion, and text-to-speech controls, with offline fallback support.

## Features

- **Writing suggestions:** Get suggestions while typing in supported text fields and editable areas.
- **Writing styles:** Choose a tone such as Professional, Casual, Academic, Creative, Concise, Persuasive, or Empathetic.
- **Writing insights:** View details such as word and sentence counts, estimated reading time, tone indicators, readability, and writing tips.
- **Page summarization:** Summarize the main content of the current webpage.
- **Offline fallback:** Use built-in spelling and grammar checks and extractive page summaries when the browser AI features are unavailable.
- **Text expander:** Expand common shortcuts and define custom shortcut-to-text replacements.
- **Text-to-speech:** Listen to text using the browser's speech synthesis support.
- **Quick actions:** Select text and use the Refyne context-menu actions to check it or view writing insights.
- **Usage statistics and controls:** Enable or disable Refyne and view correction-related counters in the popup.

> AI-powered features depend on browser support and availability. Refyne falls back to its local rule-based functionality where supported AI features are unavailable; offline suggestions are more limited than AI rewriting.

## Built With

- JavaScript
- HTML and CSS
- Chrome Extensions API (Manifest V3)
- Chrome Storage API
- Browser AI APIs, where available
- Web Speech API for text-to-speech

## Project Structure

```text
Refyne/
├── background.js
├── content.js
├── manifest.json
├── popup.html
├── popup.js
├── components/
│   ├── ai-engine.js
│   ├── text-analyzer.js
│   └── tooltip-manager.js
├── icons/
│   └── pen.png
└── test.html
```

## Install Locally

Refyne is currently provided as source code on GitHub. You can load it into a Chromium-based browser using Developer Mode.

1. **Clone the repository**
   ```bash
   git clone https://github.com/Mamathagorla/Refyne.git
   cd Refyne
   ```

2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`

3. Turn on **Developer mode**.

4. Select **Load unpacked**.

5. Choose the cloned `Refyne` project folder (the folder containing `manifest.json`).

6. Pin the Refyne icon to your toolbar, open a webpage, and try the writing tools.

## How to Use

1. Open a webpage and type in a supported text field or editable area.
2. When Refyne offers a suggestion, review it before applying it.
3. Open the Refyne toolbar popup to manage the extension, text expander, and text-to-speech settings.
4. Use **Summarize This Page** to generate a summary of the active webpage.
5. Select text on a webpage and right-click to access Refyne's writing check and insights actions.

## Development

After changing the extension's source code:

1. Open `chrome://extensions`.
2. Find Refyne.
3. Click the **Reload** icon.
4. Refresh the webpage you are testing.

For debugging:
- **Background service worker:** Open the service worker inspection link on the Refyne card in the extensions page.
- **Content script:** Open the webpage's Developer Tools console.
- **Popup:** Right-click the Refyne toolbar icon and choose **Inspect popup**.

## Permissions

The extension requests the following permissions in `manifest.json`:

- `storage` — save extension settings and usage counters.
- `activeTab` — interact with the active tab for extension actions.
- `contextMenus` — add Refyne actions to the page selection context menu.
- Host access to `<all_urls>` — run the content script on webpages so writing assistance and page summarization can work across sites.

Review the manifest and source code before installing if you want to understand the access being requested.

## Current Distribution

- **Source code:** [GitHub – Mamathagorla/Refyne](https://github.com/Mamathagorla/Refyne)
- **Installation:** Load unpacked using the steps above.
- **Chrome Web Store:** Not published at this time.

## Contributing

Suggestions and improvements are welcome. Feel free to open an issue or submit a pull request.

## License

No license file is currently included in this repository. Unless a license is added, the source code should not be assumed to be available for reuse under an open-source license.
