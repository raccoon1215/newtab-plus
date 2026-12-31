<p align="center">
  <img src="icons/icon128.png" alt="NewTab Plus 图标" width="82">
</p>
<h1 align="center">NewTab Plus</h1>
<p align="center"><strong>保留真正的 Google，只增强新标签页。</strong></p>
<p align="center">轻量、极简、可分类的 Chrome 新标签页增强扩展。</p>
<p align="center">
  <a href="https://github.com/raccoon1215/newtab-plus/releases/latest"><img src="https://img.shields.io/github/v/release/raccoon1215/newtab-plus?label=release" alt="最新版本"></a> · Chrome 104+ · Manifest V3 · 本地优先
</p>
<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.zh-CN.md"><strong>简体中文</strong></a>
</p>
<p align="center">
  <a href="#快速安装">快速安装</a> ·
  <a href="#核心功能">核心功能</a> ·
  <a href="CHANGELOG.md">更新日志</a> ·
  <a href="https://github.com/raccoon1215/newtab-plus/actions">自动测试</a> ·
  <a href="https://github.com/raccoon1215/newtab-plus/issues">问题反馈</a>
</p>

---

NewTab Plus 面向喜欢 Google 首页简洁体验、但需要更多快捷方式的用户。保留真正的搜索框、Doodle 与 Google 账号功能，只为你增加快捷方式及分类页面。不模仿账号弹窗，不做复杂门户，不依赖独立后端。

![NewTab Plus — Google 首页增强与多分类快捷方式](docs/images/overview.png)

## 界面展示

![科研分类与深色主题](docs/images/themes-and-pages.png)

*以上为使用示例快捷方式和虚构头像的界面示意图，并非实机截图。实际 Google 首页随账号、地区及主题变化。*

## 核心功能

- Google 自己的搜索、头像、账号切换、应用九宫格和节日 Doodle（以真实网页功能为准）。
- 左侧任意分类，例如常用、科研、学习、娱乐。
- 快捷方式无固定十个上限，自动换行，空间不足时滚动。
- 分类、快捷方式增删改、拖动排序、跨分类移动。
- 使用 Chrome 本机图标缓存，支持深浅主题。
- 本地保存、JSON 备份与恢复。
- 工具栏图标进入离线备用管理界面。

- **AI 首页兼容（v1.1.3）**：仅在增强新标签页隐藏检测到的原生侧栏，快捷方式与搜索框中心对齐；窄窗口仍可进入本地管理。

## 快速安装

1. 点击仓库右上方 **Code → Download ZIP** 下载源码，解压到固定目录。
2. Chrome 打开 `chrome://extensions`，开启**开发者模式**（清单指定最低 Chrome 104）。
3. 点击「加载已解压的扩展程序」，选择含 `manifest.json` 的目录。
4. 根据 Chrome 的提示确认新标签页更改及 Google 首页访问权限。
5. 按 Ctrl+T 开始使用。

旧 Raccoon 用户：先在旧页面左下角导出 JSON 备份，再用新版文件覆盖原安装目录，在扩展详情页点重新加载。不要删除旧扩展或从另一目录重新安装。旧版存储键和备份格式兼容。

## 工作原理

扩展将新标签页导航到带专用标记的真正 Google 首页。内容脚本仅在该页面添加隔离的扩展 iframe，用于分类、快捷方式及编辑器；普通搜索结果和 Google 账号页面不受影响。

## 隐私与权限

仅请求 storage、favicon 和 Google 首页所需站点访问权限。扩展不采集遥测、不上传快捷方式、不读取账号 Cookie，不仿造登录界面。Google 网页和扩展隔离的 iframe 之间仅传递布局、主题和弹窗状态。备份文件可能含私密网址，请妥善保管。

## 使用限制

增强模式依赖网络；地址栏显示 Google 网页网址，并非 Chrome 内置新标签页。Google 网页功能由账号、区域及官方更新决定。网络不可用时点工具栏 NewTab Plus 图标打开本地管理页。

## 开发

源代码不需要编译，不依赖第三方 JS 库。使用 Node.js 20+ 运行：

```bash
node tests/logic.test.cjs
node tests/enhanced.test.cjs
node tests/ai-layout.test.cjs
node tests/upgrade.test.cjs
```

GitHub Actions 会在提交及 Pull Request 时自动检查语法并运行测试。

v1.1.3 已获原用户 Windows Chrome 实机试用确认，四组自动化回归测试通过；其他浏览器和账号环境尚待进一步验证。

## 参与贡献

欢迎提交 Bug、功能建议和 Pull Request。开发前请阅读 [贡献指南](CONTRIBUTING.md)，提交前运行测试。反馈问题时请提供 Chrome 版本、操作系统、复现步骤和预期表现，并注意截图或备份中的私人信息。

NewTab Plus 为独立项目，与 Google 官方无隶属关系。

## 许可证

本项目采用 [MIT 开源许可证](LICENSE)。Google 和其他第三方品牌归各自权利人所有。
