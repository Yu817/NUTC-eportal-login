# NUTC ePortal 快速登入助手 (NUTC ePortal Quick Login Assistant)

![Version](https://img.shields.io/badge/version-1.3-blue)
![Manifest](https://img.shields.io/badge/Manifest-V3-orange)
![License](https://img.shields.io/badge/license-MIT-green)

這是一款專為 **國立臺中科技大學 (NUTC)** 學生設計的 Chrome 擴充功能。旨在解決校園入口網站 (ePortal) 登入流程繁瑣的問題，透過自動化技術實現「秒速登入」。

## 🌟 核心功能

- **🚀 自動填寫帳密**：支援儲存多組帳號，進入登入頁面後自動帶入。
- **🤖 驗證碼自動辨識**：整合 `ddddocr` 深度學習模型，自動辨識並填入 5 位數驗證碼。
- **⚡ 自動點擊登入**：辨識完成後自動送出表單，無需手動點擊。
- **🎯 學生系統直達**：登入成功後，自動在 SSO 頁面掃描並點擊「學生管理系統」，減少跳轉次數。
- **🗂️ 多帳號管理介面**：美觀且直覺的彈出式介面 (Popup UI)，輕鬆切換或管理不同身分的帳號。

## 🛠️ 技術棧

- **Frontend**: HTML5, CSS3 (Modern Flexbox/Grid, CSS Variables), JavaScript (ES6+).
- **Extension API**: Chrome Extension Manifest V3.
- **Backend Integration**: RESTful API 串接遠端 OCR 伺服器進行圖像辨識。
- **Storage**: 使用 `chrome.storage.local` 進行本地數據持久化。

## 📸 介面預覽

*(建議於此處加入你的 Extension Popup 截圖或操作 GIF)*
- **現代化設計**：採用 Google Font (Inter/Roboto) 與和諧的藍色系漸層風格。
- **流暢動畫**：包含 Toggle 切換動畫與 Hover 回饋。

## ⚙️ 安裝教學

由於本工具尚未上架至 Chrome 線上應用程式商店，請按照以下步驟手動安裝：

1. 下載本專案原始碼並解壓縮。
2. 開啟 Chrome 瀏覽器，進入 `chrome://extensions/`。
3. 開啟右上角的 **「開發者模式」 (Developer mode)**。
4. 點擊左上角的 **「載入解壓縮擴充功能」 (Load unpacked)**。
5. 選擇本專案所在的資料夾即可完成安裝。

## 🔒 安全性聲明

- **本地存儲**：所有帳號與密碼均加密/存儲於使用者的瀏覽器本地空間 (`chrome.storage.local`)，本工具不會將您的密碼上傳至任何第三方伺服器。
- **驗證碼辨識**：僅將驗證碼圖片之 Base64 編碼傳送至 OCR 伺服器進行純文字辨識，辨識完成後立即丟棄。
- **學術用途**：本專案僅供技術交流與學術研究使用，請勿用於非法用途。

## 📄 授權協議

本專案採用 [MIT License](LICENSE) 授權。
