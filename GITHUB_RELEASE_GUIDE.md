# GitHub 版本回溯、云端自动打包与手机端一键更新指南

本项目已为你预置好：
1. **固定正式签名密钥**（`signing/tutor-archive-release.jks`，已加入 `.gitignore`，**绝不会**被误传到 GitHub）。
2. **GitHub Actions 自动打包并发布 Release 流水线**（`.github/workflows/release-apk.yml`）。
3. **App 内置「检查新版本」功能**（在首页右上角设置弹窗中）。

---

## 一、首次上传到 GitHub（只需做一次，3 分钟）

1. 在 GitHub 上新建一个仓库（建议设为 **Public**，这样手机端检查更新和下载 APK 不需要登录鉴权；仓库里不含你的私钥和 API Key，完全安全）。
2. 在本目录打开终端，把代码推上去：
   ```bash
   git remote add origin https://github.com/你的用户名/你的仓库名.git
   git branch -M main
   git push -u origin main
   ```
3. **配置 4 个签名密钥 Secrets**（保证云端打包出来的 APK 与你本机签名一致，手机永远可以覆盖升级不丢数据）：
   进入 GitHub 仓库 → **Settings → Secrets and variables → Actions → New repository secret**，依次添加：
   - `ANDROID_KEYSTORE_BASE64`：复制本机 `signing/ANDROID_KEYSTORE_BASE64.txt` 里的整段文字
   - `ANDROID_KEYSTORE_PASSWORD`：`TutorArchive2026!`
   - `ANDROID_KEY_ALIAS`：`tutorarchive`
   - `ANDROID_KEY_PASSWORD`：`TutorArchive2026!`

---

## 二、以后发新版本（云端自动出包）

以后每次改完功能准备发新版（例如 `v1.3.0`）：
1. 把 `src/lib/appVersion.ts` 里的 `APP_VERSION` 和 `android/app/build.gradle` 里的 `versionCode`（+1）/`versionName` 改成 `1.3.0`。
2. 提交代码并打个版本标签推上 GitHub：
   ```bash
   git add .
   git commit -m "feat: 新增 xxx 功能"
   git tag v1.3.0
   git push origin main --tags
   ```
3. 约 2 分钟后，GitHub Actions 会自动编译正式签名 APK 并发布到仓库的 **Releases** 页面！

---

## 三、手机端一键检查并更新

1. 打开手机上的 **学情档案 App** → 点击首页右上角 **设置**。
2. 在 **「在线检查更新（GitHub）」** 输入框填入你的 `用户名/仓库名`（例如 `zhangsan/tutor-archive`），点击 **保存设置**。
3. 以后每当你发布了新版本，在手机上点一下 **「检查新版本」** → 点 **「立即下载新版本 APK 覆盖更新」**，即可直接在手机上完成升级，全程不丢数据！
