# Hot-Trending - Multi-Platform Trending Aggregator

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D14-green?logo=node.js)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](#license)
[![Zero Deps](https://img.shields.io/badge/dependencies-0-brightgreen)](#features)
[![Platforms](https://img.shields.io/badge/platforms-7-orange)](#supported-platforms)

> One-stop aggregation of trending lists from 7 major Chinese platforms. Pure Node.js, zero dependencies.

> 一站式聚合微博、知乎、百度、B站、今日头条、抖音、百度贴吧七大平台热搜/热榜。支持 Web 仪表盘浏览、自动刷新、扫码登录与 JSON 快照导出。纯 Node.js 实现，零第三方依赖，开箱即用。

---

## Features / 特性

- **7-platform trending** — Weibo, Zhihu, Baidu, Bilibili, Toutiao, Douyin, Tieba
- **Web dashboard** — Dark/Light/Fresh themes, pagination, platform filter, detail modal
- **Auto refresh** — 1/3/5/10/30 min intervals
- **QR code & Cookie login** — Bilibili, Weibo, Zhihu QR login; others popup/manual cookie
- **JSON snapshots** — Auto-saves trending_*.json, keeps latest 5
- **Static export** — `node build.js` generates standalone index.html for GitHub Pages
- **Windows launcher** — Double-click `启动.cmd` or silent `start-silent.vbs`
- **Zero dependencies** — Only Node.js built-in modules, no `npm install` needed

---

## Quick Start / 快速开始

### Prerequisites
- [Node.js](https://nodejs.org) >= 14

### 1. CLI mode (fast check)

```
git clone https://github.com/<you>/hot-trending.git
cd hot-trending
node index.js
```

Shows Top 15 per platform in console + saves `trending_*.json`.

### 2. Web server mode (recommended)

```
node server.js
```

Then open `http://localhost:3000`. Auto-refreshes every 5 min. Ctrl+C to stop.

### 3. Windows one-click

| Action | Description |
| --- | --- |
| Double-click `启动.cmd` | Start server + open browser |
| Double-click `start-silent.vbs` | Silent start, opens browser if already running |
| Double-click `stop.cmd` | Stop server |
---

## Project Structure / 项目结构

```
hot-trending/
├── server.js           # Web server + auto-refresh + API
├── platforms.js        # Platform fetchers + QR login + Cookie mgmt
├── index.js            # CLI entry, console output + JSON export
├── app.js              # Frontend logic (render, pagination, filter, themes)
├── style.css           # Styles (dark/light/fresh themes)
├── build.js            # Static export: standalone index.html
├── login.html          # Login management page
├── login_script.js     # Login page frontend (QR + Cookie)
├── launcher.html       # Launcher page
├── cookie-editor.html  # Cookie management standalone page
├── start-silent.vbs    # Windows silent launcher
├── 启动.cmd             # Windows one-click launch
├── stop.cmd            # Windows stop script
├── cookies.json        # Cookie storage (auto-generated)
├── trending_*.json     # Trending snapshots (auto, keep latest 5)
└── docs/
    └── data.json       # Sample data
```

---

## Supported Platforms / 支持平台

| Platform | Data Source | Login Method |
| --- | --- | --- |
| Weibo | `weibo.com/ajax/statuses/hot_band` | QR / Cookie |
| Zhihu | `zhihu.com/api/v4/search/top_search` | QR / Cookie |
| Baidu | `top.baidu.com/board` | Popup / Cookie |
| Bilibili | `api.bilibili.com/ranking/v2` | QR / Cookie |
| Toutiao | `toutiao.com/hot-event/hot-board` | Popup / Cookie |
| Douyin | `douyin.com/aweme/v1/web/hot/search/list` | Popup / Cookie |
| Tieba | `tieba.baidu.com` | Popup / Cookie |

> You can fetch most data without logging in. Login gives more complete results.

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/data` | Latest aggregated data (JSON) |
| GET | `/api/cookies` | Cookie status per platform |
| POST | `/api/cookie/:platform` | Save cookie for platform |
| POST | `/api/auto-capture-all` | Batch save cookies |
| GET | `/api/qr/:platform` | Get QR login code |
| GET | `/api/qr/:platform/poll` | Poll QR login status |
| POST | `/api/login/cookie` | Submit cookie manually |
| GET | `/login` | Login management page |
| GET | `/capture` | Cookie capture page |

---

## Deploy to GitHub Pages

```bash
# Fetch data first
node server.js
# Stop, then export
node build.js
# The generated index.html can be opened directly or deployed to GitHub Pages
```

---

## FAQ / 常见问题

**Q: Some platforms fail to fetch?**
A: Some platforms have anti-crawling or regional restrictions. Login with Cookie improves success rate.

**Q: How to change the port?**
A: Edit the `PORT` variable in `server.js` (default: `3000`).

**Q: Where is data stored?**
A: Each fetch saves `trending_<timestamp>.json`, keeps latest 5, older ones auto-deleted.

**Q: How to view a single platform?**
A: Click the platform tab at the top of the web UI.

---

## License

MIT

---

> If you find this useful, please give it a ⭐ Star!
