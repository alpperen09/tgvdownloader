<div align="center">

![tgvdownloader](https://img.shields.io/badge/TGVDOWNLOADER-229ED9?style=for-the-badge&logo=telegram&logoColor=white)
![Chrome](https://img.shields.io/badge/CHROME-116%2B-0078D7?style=for-the-badge&logo=googlechrome&logoColor=white)
![License](https://img.shields.io/badge/LICENSE-GPLv3-2EA043?style=for-the-badge&logo=github&logoColor=white)
![Tests](https://img.shields.io/badge/TESTS-94_PASSED-0EA5E9?style=for-the-badge&logo=javascript&logoColor=white)
![Version](https://img.shields.io/badge/VERSION-v3.4.1-F97316?style=for-the-badge&logo=rocket&logoColor=white)

<h3>tgvdownloader • Batch video downloads and channel transfers for Telegram Web</h3>

<p>
  <a href="#features">Features</a> •
  <a href="#ui-gallery">UI Gallery</a> •
  <a href="#installation">Installation</a> •
  <a href="#usage">Usage</a> •
  <a href="#send-to-channel">Send to Channel</a> •
  <a href="#faq">FAQ</a> •
  <a href="#changelog">Changelog</a> •
  <a href="https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip">Download</a>
</p>

<p>
  <a href="./README.md">Türkçe</a> &nbsp;|&nbsp; <strong>English</strong>
</p>

<br>

<img src="src/icons/128.png" alt="tgvdownloader" width="96">
<br><br>
<a href="https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip"><strong>Download the Chrome extension · v3.4.1 ZIP</strong></a>

</div>

---

## What is tgvdownloader?

**tgvdownloader** is a Chrome extension for Telegram Web. Save a video from the player, download a selection to one folder or send it to your own channel. If Telegram hides the download button, the extension can still save videos that the web player can load.

**Sister project · [Telegram Worker](https://github.com/alpperen09/telegram-worker/blob/main/README.en.md)** — Run Telegram Worker on your server with Docker to archive past videos and automatically copy new ones to your channel without keeping Telegram Web open.

> [!IMPORTANT]
> Only download or share content you have permission to use. Keep the Telegram Web tab open until the operation finishes.

---

## UI Gallery

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <strong>Video selection</strong><br><br>
      <img src="docs/tg331-choose.png" alt="Batch video panel" width="100%">
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Batch progress</strong><br><br>
      <img src="docs/tg331-downloads.png" alt="Download status" width="100%">
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Settings and retries</strong><br><br>
      <img src="docs/tg321-settings.png" alt="Parallel download controls" width="100%">
    </td>
  </tr>
</table>

_These Turkish screenshots show the download controls in the 3.2 and 3.3 series. Version 3.4.1 also includes channel transfer controls._

---

## Features

| Goal | Control | Result |
| --- | --- | --- |
| Save the open video | Blue **Download** button in the player | Saves to Chrome’s default download folder. |
| Save videos selected in Telegram | **Download selected** | Asks for one folder per batch. |
| Browse older posts | **Channel info → Media → Batch videos** | Lists loaded videos and filters out photos, GIFs and duplicates. |
| Archive videos in Telegram | **Send to channel** | Sends to a channel you choose or to Saved Messages. |

---

## Installation

Use **Chrome 116 or later** with an active Telegram Web session. The packaged extension requires neither Tampermonkey nor Node.js.

1. [Download the tgvdownloader v3.4.1 ZIP](https://github.com/alpperen09/tgvdownloader/releases/download/v3.4.1/tgvdownloader-3.4.1.zip) and extract it to a permanent folder.
2. Enter `chrome://extensions` in Chrome’s address bar and turn on **Developer mode**.
3. Click **Load unpacked**. Select the folder that directly contains `manifest.json`.
4. Open or refresh [Telegram Web K](https://web.telegram.org/k/). Click the blue extension icon in the toolbar to check the connection.

> [!TIP]
> **To update**, extract the new package into the same folder. Click the reload icon on the extension card and refresh your open Telegram Web tabs.

## Usage

### Use Telegram’s selection controls

Select videos in a chat or under **Channel info → Media**. Click **Download selected** on the page and pick a folder. This also lets you choose a destination for a single video.

![Three videos selected in Telegram](docs/tg330-selected.png)

### Download a batch from the gallery

1. Open channel info and scroll down the **Media** tab. The extension lists videos as Telegram loads them. Scanning does not start a download.
2. Open the **Batch videos** panel. All ready videos start selected. Clear the checkboxes for any videos you want to skip.
3. Click **Download** and choose a folder for the batch. If a name already exists, the extension adds a suffix such as `(2)` to the new file.
4. Track progress in **Downloads**. If one file fails, click **Retry** to save just that file to the original folder.

### Parallel download settings

| Setting | Range | Default | Effect |
| --- | :---: | :---: | --- |
| Parallel files | 1–6 | 4 | Limits how many files run at once. |
| Parts per video | 1–4 | 4 | Sets the number of parallel requests per video. |

If your connection struggles, lower the concurrent file count first. **Stop batch** cancels pending and active jobs in the current batch. Completed files stay on disk.

[Detailed usage and troubleshooting guide in Turkish](./TOPLU-VIDEO.md)

---

## Send to Channel

In the batch panel, choose a channel where you can post or select **Saved Messages**. Set **Keep video caption** and click **Send to channel**. You can also start a transfer from your Telegram selection or the green button in the video player.

| Method | Available on | Requirements |
| --- | --- | --- |
| **Telegram Web K session** | Web K | Uses your existing Telegram session by default. |
| **Bot API** | Web K and Web A | A bot with permission to post, a bot token and the destination channel ID. |

Web K copies eligible videos within Telegram. When streaming is needed, the extension transfers 512 KiB chunks through memory without creating a temporary video file. **Parts per video** controls parallelism, up to four downloads and four uploads at once.

To use a bot, open **Channel sending settings** in the extension menu. You can also specify a local Bot API server. Keep tokens out of screenshots and issue reports.

---

## FAQ

<details>
<summary><strong>Why are there more detected videos than ready videos?</strong></summary>

Telegram sometimes loads thumbnails before video sources. Wait a moment and scroll the gallery. On [Web A](https://web.telegram.org/a/), you may need to open some videos in the player.
</details>

<details>
<summary><strong>Why is the extension waiting for a connection?</strong></summary>

Activate the Telegram Web tab and refresh it. Check that Chrome has the extension enabled and that the installation folder has not moved. Disable older download scripts running on the same page.
</details>

<details>
<summary><strong>Does Clear delete my files?</strong></summary>

No. It removes detected videos from the selection panel or saved entries from the download history. Files stay on disk. When the list is empty, use **Scan again** to find the visible videos again.
</details>

## Changelog

<details open>
<summary><strong>v3.4.1</strong> — Direct channel transfers</summary>

In-memory transfers through Web K, optional Bot API support, caption preservation and a collapsible channel selector on narrow screens.
</details>

<details>
<summary><strong>v3.3.1</strong> — Batch selection and parallel downloads</summary>

Downloads from Telegram selections, batch progress and controls for parallel downloads.
</details>

> [!NOTE]
> The **language selector** landed on `main` after the v3.4.1 ZIP was published. Build from source to choose Auto, Turkish or English in the extension menu.

---

## Architecture, Tests and Contributions

`src/tel_download.js` detects videos on the Telegram page. `src/bridge.js` connects the page to the extension. `src/downloads.js` handles Chrome downloads and Bot API requests. The toolbar popup lives in `src/popup.js`.

Run these commands from the project directory with Node.js 22 or later. The build creates the `tgvdownloader/` folder you can load in Chrome.

```bash
npm ci
npx playwright-core install chromium --no-shell
npm run check
npm run build
npm test
```

[Developer notes in Turkish](./docs/GELISTIRME.md) • [Report an issue or suggest a feature](https://github.com/alpperen09/tgvdownloader/issues)

### Credits and License

Adapted from [Telegram Media Downloader](https://github.com/Neet-Nestor/Telegram-Media-Downloader) by Nestor Qin and contributors. Distributed under the [GNU General Public License v3.0](./LICENSE).

---

<div align="center">
  <sub>tgvdownloader • Telegram Web • <a href="./README.md">Türkçe Belgeler</a></sub>
</div>
