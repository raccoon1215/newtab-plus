<p align="center">
  <img src="icons/icon128.png" alt="NewTab Plus logo" width="82">
</p>
<h1 align="center">NewTab Plus</h1>
<p align="center"><strong>Keep Google. Enhance your new tab.</strong></p>
<p align="center">保留真正的 Google 首页，为新标签页增加不限数量的快捷方式与分类管理。</p>
<p align="center">
  <a href="https://github.com/raccoon1215/newtab-plus/releases/latest"><img src="https://img.shields.io/github/v/release/raccoon1215/newtab-plus?label=release" alt="Latest release"></a> · Chrome 104+ · Manifest V3 · Local-first
</p>
<p align="center">
  <a href="README.md"><strong>English</strong></a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>
<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#features">Features</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/raccoon1215/newtab-plus/actions">CI</a> ·
  <a href="https://github.com/raccoon1215/newtab-plus/issues">Report an issue</a>
</p>

---

NewTab Plus is a lightweight Chrome extension for people who like Google's clean homepage but want more room for their shortcuts. Keep Google's own search, Doodles and account controls; organize the rest into pages for work, research, study and leisure. No dashboard clutter, no account impersonation, no extra backend.

![NewTab Plus — Google homepage enhancements and a multi-page shortcut workspace](docs/images/overview.png)

## A closer look

![Organized research shortcuts and dark theme](docs/images/themes-and-pages.png)

*Illustrative UI previews using sample shortcuts and a fictional account avatar, not live screenshots. The real Google homepage varies by account, region and theme.*

## Features

- **Real Google homepage** — Google's own search, account avatar, account menu, apps launcher, and Doodles when available. Content and appearance depend on the signed-in Google account and region.
- **Multiple pages** — organize shortcuts into categories such as Work, Study, Research, and Entertainment.
- **No fixed shortcut limit** — shortcuts wrap into rows and scroll when needed, subject to browser storage and viewport limits.
- **Drag and drop** — reorder shortcuts and categories; move links between categories.
- **Local-first settings** — favicon cache, per-Chrome-profile storage, and portable JSON backups.
- **Light and dark themes** — adapt to the Google homepage.
- **Offline fallback** — open the local management page using the toolbar button.

- **AI homepage compatibility (v1.1.3)**: hide the detected native navigation rail on the enhanced homepage only, align shortcuts to the search box, and provide local management in compact windows.

## Quick Start

1. On this repository page, select **Code → Download ZIP** (or clone using Git), then extract the files to a permanent directory.
2. Open `chrome://extensions` in desktop Chrome (manifest specifies Chrome 104+).
3. Turn on **Developer mode**, then choose **Load unpacked**.
4. Select the directory containing `manifest.json`.
5. Approve the new-tab replacement and Google homepage access if Chrome prompts you.
6. Open a new tab with Ctrl+T (Windows/Linux) or Command+T (macOS).

If Google does not load, open NewTab Plus using its Chrome toolbar icon to manage shortcuts locally.

### Upgrading a previous Raccoon build

Export a JSON backup from the bottom-left of your current new tab. Copy the new files into the **same installed directory** (do not remove or install a new copy), then reload the extension at chrome://extensions. The extension retains the original storage key and accepts existing version-1 backup files. A fresh installation or a different Chrome profile needs an import.

## How it works

The new-tab override navigates to a marked Google homepage. A content script positions a dedicated extension iframe containing categories, shortcuts and editors. Only the marked homepage is enhanced; ordinary search results and Google account pages are not modified. The native browser new-tab page cannot be directly extended by ordinary content scripts, so this uses the real Google website instead.

## Privacy and permissions

| Permission | Purpose |
|---|---|
| storage | Save categories and shortcuts locally. |
| favicon | Use Chrome's cached site icons. |
| www.google.com | Load the enhancement on the dedicated Google homepage. |

No cookies permission, identity permission, telemetry, remote code, or external backend. No reading or copying Google account credentials, and no transfer of shortcut contents to Google. The extension iframe and parent exchange layout, theme, and dialog-state messages only. Following a shortcut navigates to the destination, like any normal browser link. A backup may contain private URLs; share it only with people you trust.

## Known limitations

- Google enhancement requires an internet connection and Google availability. It is not the browser's internal new-tab UI; the address bar shows a web URL.
- Native web account menus and search vary by account, region, and Google updates.
- A new Chrome profile or extension ID has its own storage; use JSON backup and restore.
- Windows Chrome use of v1.1.3 was confirmed by its original user. Four automated regression suites passed; broader browser and account compatibility remains to be tested.

## Development

No build system or third-party JavaScript dependencies are required. Run the tests with Node.js 20 or newer:

```bash
node tests/logic.test.cjs
node tests/enhanced.test.cjs
node tests/ai-layout.test.cjs
node tests/upgrade.test.cjs
```

GitHub Actions also checks syntax and runs these regression suites on pushes and pull requests.

## Contributing

Bug reports, ideas and pull requests are welcome. Before opening a pull request, review [CONTRIBUTING.md](CONTRIBUTING.md) and run the tests above. For a bug, include your Chrome version, operating system, steps to reproduce and the expected behavior. Avoid screenshots or backups containing private information.

NewTab Plus is independent and is not affiliated with Google.

## License

Released under the [MIT License](LICENSE). Google and other third-party brands are the property of their respective owners.
