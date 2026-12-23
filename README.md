# 🛠️ Smalltools - 現代化極簡線上工具庫

<p align="center">
  <strong>繁體中文</strong> | <a href="./README.en.md">English</a>
</p>

[![Online Tools](https://img.shields.io/badge/Online%20Tools-tools.cjkuo.net-00f0ff?style=for-the-badge&logo=vercel)](https://tools.cjkuo.net/)
[![Donate Stripe](https://img.shields.io/badge/Donate-Stripe-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://donate.stripe.com/fZufZh4sI3xf4KheFc3ZK00?client_reference_id=smalltools)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4.3.5-06B6D4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)

**Smalltools** 是一個集結金融理財試算、網路與安全診斷、文件圖片處理、開發者實用工具及生活時間應用的免費線上工具庫。

👉 **正式線上部署網站：[https://tools.cjkuo.net/](https://tools.cjkuo.net/)**

---

## ✨ 專案特色

* 🎨 **亮暗雙主題與毛玻璃 UI 美學 (Light/Dark Mode & Glassmorphism)**：全面支援深色與明亮模式切換（支援手動切換與隨系統自動同步）。深色模式採用質感極致純黑背景（`#030305`）結合霓虹微光；明亮模式提供清爽高對比的極簡毛玻璃視覺，兼具視覺美感與長時閱讀舒適度。
* 🔒 **零隱私疑慮 (Client-side Privacy First)**：所有運算（含 PDF 壓縮、圖片轉檔處理、密碼產生、憑證轉換與金融計算）100% 於使用者瀏覽器端本地完成，檔案與敏感數據絕不上傳至任何伺服器。
* ⚡ **靜態超速載入與非阻塞運算 (SSG & Non-Blocking Yielding)**：使用 Next.js App Router `output: 'export'` 靜態導出，結合 AWS S3 + CloudFront CDN 全球加速；高負載運算採用非同步時間片釋放與防抖技術，確保介面 60fps 滑順不卡死。
* 🔗 **網址參數雙向同步 (URL State Sync)**：輸入資料即時無感同步至 URL Query 參數，方便複製網址隨時分享、備份計算結果或加入書籤。
* ⚡ **全域快捷搜尋彈窗 (Command Palette `Cmd + K` / `Ctrl + K`)**：支援在全站任何頁面隨時喚出 Spotlight 搜尋面板，即時模糊搜尋 45+ 小工具與分類，並支援切換主題、雙語切換等快捷指令。
* ⭐ **我的常用工具與最近使用工作台 (Favorites & Recent Tools)**：首頁支援一鍵釘選常用小工具與自動記錄最近使用歷程，資料 100% 留存於使用者瀏覽器本地 `localStorage`，兼顧便利與隱私。
* 💾 **智慧分級本地儲存與防重整復原 (`IndexedDB` & Zero-Persistence Security)**：針對螢幕錄影、圖片處理、PDF 壓縮、日曆分割與大型文本比對，透過非同步 `IndexedDB` 自動暫存二進位 `Blob` 與草稿，重整分頁不遺失心血並可隨時一鍵清除；同時對密碼產生、HAR 封包脫敏、SSL 憑證轉換等敏感工具嚴格執行「純記憶體零寫入」紅線。
* 🧭 **階層式麵包屑、相關工具內鏈與 Schema.org (Breadcrumb, Related Tools & Structured Data)**：全站工具頁配置流暢毛玻璃麵包屑（`首頁 > 分類 > 工具名稱`）與底部同分類相關工具推薦，並自動注入 `BreadcrumbList`、`WebApplication`、`FAQPage` JSON-LD 結構化資料，提升搜尋結果呈現品質。
* 🌐 **多語言支援 (i18n Ready)**：全站支援繁體中文（預設）與英文介面動態切換，兼具 SEO 結構化資料與語意標籤。
* 📱 **全平台響應式設計 (Responsive Design)**：針對桌面端、平板與行動裝置深度優化，支援手機版「多欄表格自動自適應為直式小卡片」、橫向凍結表格與手勢互動，打造零橫向捲動的行動端流暢體驗。

---

## 🛠️ 收錄工具一覽
 
### 🏦 金融理財 (Finance)
* **[複利計算機](https://tools.cjkuo.net/compound-interest/)** (`/compound-interest`) - 支援單筆與定期定額、年/月利率、快速情境帶入、通膨折現實質購買力、72 法則翻倍估算與 CSV 報表匯出，透過動態堆疊圖表呈現財富增長軌跡。
* **[信貸計算機](https://tools.cjkuo.net/personal-loan/)** (`/personal-loan`) - 支援本息/本金平均攤還與實質年利率 (APR) 估算。
* **[車貸計算機](https://tools.cjkuo.net/car-loan/)** (`/car-loan`) - 支援車價與自備款成數試算、寬限期設定與月付金分析。
* **[房貸計算機](https://tools.cjkuo.net/mortgage-loan/)** (`/mortgage-loan`) - 支援自備款連動、寬限期試算與多段式階梯利率設定。
* **[股票質押維持率計算機](https://tools.cjkuo.net/pledge-calculator/)** (`/pledge-calculator`) - 支援張/股單位切換、台股連續跌停板天數預警、質押年利率與每月利息負擔試算、0%~60% 大盤大跌壓力測試，以及追加現股擔保品/還本/補繳現金三合一補救方案與摘要報告複製。
* **[台股期貨槓桿與逆風點數估算器](https://tools.cjkuo.net/futures-calculator/)** (`/futures-calculator`) - 支援大台/小台/微台與自訂規格、多空雙向切換、座艙雙欄式風險指標儀表板、容許逆風幅度與漲跌停板天數複利換算、0%~60% 逆風壓力測試、入金回補/平倉減碼雙方案試算與摘要報告複製。

### 💼 職場與生活 (Workplace & Life)
* **[薪資、勞保、健保、預扣稅計算機](https://tools.cjkuo.net/my-salary-calculator/)** (`/my-salary-calculator`) - 查表比對勞健保、勞退與預扣稅金額，呈現員工實領薪資與雇主總營運成本。
* **[真實時薪計算器](https://tools.cjkuo.net/hourly-rate-calculator/)** (`/hourly-rate-calculator`) - 扣除通勤時間、無酬加班與額外支出，精準計算每小時生命真實淨收益，並以含年終的名目年薪與真實時薪雙 PR 對照全台薪資排行，可下載 IG 限動結果卡片。
* **[離職時間與預告期計算機](https://tools.cjkuo.net/resignation-calculator/)** (`/resignation-calculator`) - 依台灣勞基法第 16 條、第 38 條與勞退條例第 12 條精準計算法定預告天數、離職生效日、最後在職日、台灣國定假日（2025–2027）排休扣除、特休代金與勞退新制資遣費試算，支援互動式排休月曆、月底破月薪資與健保歸屬建議、`.ics` 行事曆匯出與多情境離職信範本。
* **[孕期與產檢假計算機](https://tools.cjkuo.net/pregnancy-calculator/)** (`/pregnancy-calculator`) - 支援 LMP、預產期、超音波 CRL 與試管推算，精算 40 週 9 大產檢里程碑（含公費/自費標記）、5 階段孕期自我準備與待產包 Check List、胎兒成長尺寸，並整合台灣勞基法試算 7 天產檢假、2027 新制 14 週產假、育嬰留停 8 成薪與勞保生育給付。
* **[宮縮計時器](https://tools.cjkuo.net/contraction-timer/)** (`/contraction-timer`) - 按一下開始、再按一下停止，以最近 5 次宮縮滑動視窗中位數精算頻率、持續秒數、規律程度與已維持時長，並提供 6 小時 ECharts 雙軸趨勢圖、螢幕常亮與一鍵複製狀態小抄。資料僅存本機、6 小時自動清除。
* **[胎動計數器](https://tools.cjkuo.net/kick-counter/)** (`/kick-counter`) - 寶寶有動就按！支援「數滿 10 次法」與「1 小時定時法」雙模式，自動依 2 分鐘門檻智能判定連環踢，精算有效胎動波數與總次數、達標耗時活力走勢、螢幕常亮與防慌報備小抄。資料僅存本機。

### 💻 開發輔助 (Developer Tools)
* **[Base64 編碼/解碼](https://tools.cjkuo.net/base64/)** (`/base64`) - 支援文字即時雙向編解碼（UTF-8 不亂碼）、檔案拖曳編碼與多媒體預覽。
* **[URL 編碼/解碼](https://tools.cjkuo.net/url/)** (`/url`) - 支援 URI/URIComponent 模式，具備 Query 參數表格即時解析與雙向編輯。
* **[安全密碼生成器](https://tools.cjkuo.net/password/)** (`/password`) - 密碼學安全強隨機數生成工具 (CSPRNG)，支援排除易混淆字元與強度評估。
* **[JSON 格式化與美化器](https://tools.cjkuo.net/json/)** (`/json`) - 支援即時語法 Lint 驗證定位、多縮排格式美化、樹狀檢視與單行壓縮。
* **[SSL 憑證格式轉換器](https://tools.cjkuo.net/ssl-converter/)** (`/ssl-converter`) - 支援 PFX/P12, PEM, DER 雙向轉換、金鑰雜湊匹配檢查與到期警示。
* **[HAR 敏感資料清理工具](https://tools.cjkuo.net/har-cleaner/)** (`/har-cleaner`) - 專業純前端 HAR 封包脫敏與瘦身神器！支援自動清除 Cookie、Authorization 標頭、Bearer JWT、API 密鑰、敏感 Query 與 POST Payload，並可精準清理肥大二進位媒體酬載，100% 本地記憶體運算不外傳。
* **[Epoch 時間戳記轉換](https://tools.cjkuo.net/epoch/)** (`/epoch`) - 支援秒與毫秒自動判定，即時在台北時間、UTC、美西時區之間雙向轉換。
* **[CA / 伺服器憑證產生器](https://tools.cjkuo.net/cert-generator/)** (`/cert-generator`) - 純前端自簽憑證產生工具，支援純自簽或 CA + 伺服器兩種模式、RSA/ECDSA/Ed25519 金鑰演算法與 PEM/DER/PKCS#12 輸出格式，適合本地開發與內部測試 HTTPS 環境。
* **[檔案雜湊計算與校驗工具](https://tools.cjkuo.net/checksum-verifier/)** (`/checksum-verifier`) - 拖曳檔案計算 MD5/SHA-1/SHA-256/SHA-512/CRC32，可直接丟入官方校驗清單檔案（sha256sum、CHECKSUMS、.sfv 等）自動比對是否相符，100% 本機運算。
* **[台灣身分證產生器](https://tools.cjkuo.net/taiwan-id-generator/)** (`/taiwan-id-generator`) - 純前端台灣國民身分證與新／舊式居留證統一證號產生及驗證工具，支援 26 縣市與性別篩選、批次匯出 TXT/CSV/JSON 與加權檢查碼逐步拆解，專為軟體開發與測試打造。
* **[測試信用卡號產生器](https://tools.cjkuo.net/credit-card-generator/)** (`/credit-card-generator`) - 純前端隨機測試信用卡號產生與 Luhn 演算法驗證工具，支援 6 大發卡組織多選、自訂 BIN 前綴、批次匯出與金流沙盒測試卡速查（僅為隨機測試號碼，並非實際可用信用卡）。
* **[台灣統一編號產生器](https://tools.cjkuo.net/taiwan-ubn-generator/)** (`/taiwan-ubn-generator`) - 純前端台灣營利事業統一編號產生及驗證工具，支援 2023 財政部新制（mod 5）與舊制（mod 10）切換、專測新制邊界碼、第 7 碼為 7 例外測試、自訂前綴、批次匯出與 8 碼加權檢查碼逐步拆解。
* **[台灣電話號碼產生器](https://tools.cjkuo.net/taiwan-phone-generator/)** (`/taiwan-phone-generator`) - 依 NCC 號碼核配資料產生台灣手機與市話測試號碼，可切換含或不含 +886 國碼、依原始核配業者（可能已攜碼，僅供參考）或地區篩選、只用未核配號段的安全模式，並支援批次驗證、區碼對照表與 TXT/CSV/JSON 匯出。

### 🌐 網路維運 (Network Utilities)
* **[DIG 網路診斷工具](https://tools.cjkuo.net/dns-dig/)** (`/dns-dig`) - 支援 Cloudflare / Google 加密 DoH 切換、即時發送 DIG 請求查詢 A, CNAME, MX, TXT 等記錄。
* **[IP 檢測助手](https://tools.cjkuo.net/ip-detector/)** (`/ip-detector`) - 支援 IPv4/IPv6 雙棧偵測、Cloudflare / Mullvad 節點查詢與公有雲連線延遲診斷。
* **[DNS HTTPS 紀錄設定產生器](https://tools.cjkuo.net/https-dns-generator/)** (`/https-dns-generator`) - 線上 DNS HTTPS (Type 65 / RFC 9460) 紀錄產生器與 DNS 代管商填寫對照指南。
* **[IP 子網段計算器](https://tools.cjkuo.net/ip-calculator/)** (`/ip-calculator`) - 快速計算 IPv4 / CIDR 網段資訊、可用 IP 列表與極速 TXT/CSV 導出，並支援搜尋特定 IP 是否落在該網段範圍內。
* **[PAC 規則產生器](https://tools.cjkuo.net/pac-generator/)** (`/pac-generator`) - 視覺化 PAC (Proxy Auto-Config) 代理自動配置腳本產生工具。支援 IPv4/IPv6 (isInNetEx) 雙棧網段、公司內網偵測 (dnsResolve)、代理節點池與故障轉移 Fallback 容錯鏈，可匯入既有 PAC 腳本逆向還原規則，並可一鍵匯出 Data URI 與下載 `.pac` 檔案。
* **[PAC 測試與除錯器](https://tools.cjkuo.net/pac-tester/)** (`/pac-tester`) - 純前端 PAC 沙盒執行與模擬除錯工具。支援單一網址深度 Trace、批量網址回歸測試與 CSV 報表匯出、IPv6 擴充模擬及 Mock DNS 虛擬環境。
* **[HAR 檔案解析與檢視器](https://tools.cjkuo.net/har-viewer/)** (`/har-viewer`) - 純前端本機 HAR 1.2 封包解析與網路除錯工具！支援 7 階段瀑布流時間軸、虛擬滾動列表、網域/埠號/HTTP 協定與伺服器 IP 分析面板、標頭與 JSON 回應美化、圖片安全預覽、慢請求與異常診斷，以及一鍵複製 cURL 與匯出篩選後 HAR。

### 📄 圖片與文件 (Media & Documents)
* **[OG 圖片產生器](https://tools.cjkuo.net/og-generator/)** (`/og-generator`) - 專業 Open Graph 與社群封面圖片產生器，支援 4 款精緻模板、純前端 2x 視網膜超採樣、自訂 Logo 與特色背景圖、多比例自動適應及 PNG/JPEG/WebP/SVG 高速匯出。
* **[光影裁剪 - 萬能圖片處理大師](https://tools.cjkuo.net/image-processor/)** (`/image-processor`) - 支援視覺化裁切、尺寸調整、jSquash WebAssembly 轉檔壓縮與多檔批次打包。
* **[圖片與 PDF 浮水印大師](https://tools.cjkuo.net/watermark-studio/)** (`/watermark-studio`) - 100% 純前端圖片與 PDF 雙層浮水印工具，支援證件防盜用斜紋、字間連線網狀格、強化防去水印模式、文字＋Logo 雙層疊加、EXIF 拍攝資訊自動帶入、背景 Web Worker 批次打包 ZIP 與 PRV5 私密分享。
* **[PDF 頁面組合器](https://tools.cjkuo.net/pdf-processor/)** (`/pdf-processor`) - 純前端 PDF 合併、拖曳頁面排序、單頁 90° 旋轉與頁面刪除。
* **[PDF 壓縮大師](https://tools.cjkuo.net/pdf-compressor/)** (`/pdf-compressor`) - 針對 PDF 內嵌點陣圖深度壓縮與降採樣，保持向量文字清晰並大幅減少檔案體積。
* **[兩份文件比對工具](https://tools.cjkuo.net/diff-checker/)** (`/diff-checker`) - 純本機文本差異比對工具，支援 Split 雙窗格與 Unified 混合比對模式。
* **[文字處理助手](https://tools.cjkuo.net/text-utility/)** (`/text-utility`) - 支援大小寫轉換、空白字元清理，並即時統計字元數、中英文字數與總行數。

### 🎲 生活娛樂 (Life & Entertainment)
* **[極簡線上螢幕錄影工具](https://tools.cjkuo.net/screen-capture/)** (`/screen-capture`) - 100% 瀏覽器本地執行、免安裝無浮水印！支援麥克風與系統音即時混音、MP4/WebM 錄製，預設 1080p 上限並可切換原始解析度或 720p，還能透過安全握手通道直接傳送至 PRV5 私密分享。
* **[日曆切割助手](https://tools.cjkuo.net/calendar-split/)** (`/calendar-split`) - 純前端 Google 行事曆 `.ics` 大檔案分割神器！支援 RFC 5545 規範、VTIMEZONE 完整繼承、多種檔案大小與筆數分割模式及一鍵 ZIP 打包下載。
* **[Designer QR Code 產生器](https://tools.cjkuo.net/qr-generator/)** (`/qr-generator`) - 支援碼體與定位點樣式自訂、漸層色彩設定與置中 Logo 嵌入。
* **[目標計時器](https://tools.cjkuo.net/time/)** (`/time`) - 全螢幕極簡數位時鐘與目標計時器，支援多種時間格式與主題色設定。
* **[幸運轉盤抽獎小工具](https://tools.cjkuo.net/lucky-wheel/)** (`/lucky-wheel`) - 支援轉盤與擬真拉霸機雙模式、尾牙雙抽獎項池、多人連抽、免傳檔快速貼上名單、不在場放棄回補重抽、網址分享轉盤、CSV 核銷報表匯出與全螢幕舞台空白鍵操控。
* **[吹牛骰子搖骰器](https://tools.cjkuo.net/liars-dice/)** (`/liars-dice`) - 專為酒吧派對吹牛遊戲打造！具備防作弊計時器、中央手勢窺視、歷史 5 次紀錄、全螢幕舞台、擬真物理音效與手機觸覺震動。

---

## 🗓️ 未來規劃 (Roadmap)

以下為規劃中、尚未實作的工具構想，依品質與實際需求排優先序上線，不綁定固定週期：

* **PWA 圖標產生器**：上傳單張圖片，一鍵產生 Android / Web 應用所需的各尺寸圖標與 `manifest.json`。
* **郵件路徑解析器**：貼上 Email 原始標頭，視覺化解析 `Received` 轉送路徑與延遲。

---

## 💻 技術棧 (Tech Stack)

* **核心框架**：[Next.js 16 (App Router)](https://nextjs.org/) + [React 19](https://react.dev/) + [TypeScript 6](https://www.typescriptlang.org/)
* **樣式與 UI**：[Tailwind CSS v4 (CSS-first 模式)](https://tailwindcss.com/) + Vanilla CSS Custom Tokens（具備完整的亮暗模式 CSS 變數與主題切換機制）
* **客戶端運算庫**：`bignumber.js`（金融高精度定點運算）、`echarts`（互動式趨勢與堆疊圖表）、`pdf-lib` / `pdfjs-dist`（PDF 合併與點陣圖壓縮）、`diff`（文字比對）、`qr-code-styling`（向量 QR 生成）；重型加密與雜湊庫 `node-forge`、`@peculiar/x509`、`hash-wasm` 全面採按需動態載入（Dynamic Import）以降低首屏體積
* **佈署與品質架構**：AWS S3 + CloudFront CDN + CloudFormation (`infra/site.yml`、`infra/bootstrap.yml`) + GitHub Actions OIDC 自動化部署與 PR CI 品質把關（`.github/workflows/ci.yml`）

---

## 🚀 本地開發與建置指南 (Getting Started)

### 前置需求
* Node.js >= 22.0.0
* npm >= 10.0.0

### 1. 安裝套件依賴
```bash
npm install
```

### 2. 啟動本地開發伺服器
```bash
npm run dev
```
開啟瀏覽器訪問 `http://localhost:3000` 即可預覽網站與即時熱重載 (HMR)。

### 3. 建置靜態導出 (SSG Export)
```bash
npm run build
```
建置完成後，靜態網頁資產將自動生成於 `out/` 目錄中，可直接託管於任何靜態網頁伺服器（如 AWS S3、GitHub Pages、Cloudflare Pages 等）。

### 4. 執行自動化檢查與測試 (Quality Assurance & SEO Tests)
```bash
# 執行全套自動化測試（UI / SEO / FAQ / OG / i18n / 42 工具核心引擎單元測試）
npm test

# 單獨執行各類稽核與單元測試
npm run test:ui       # UI 設計規範與 WCAG 亮暗模式色彩對比
npm run test:seo      # SEO 深度稽核（Metadata、Canonical、Hreflang、Schema.org、Sitemap）
npm run test:faq      # FAQ 結構化資料覆蓋率
npm run test:og       # OG 產生器翻譯與常數檢查
npm run test:i18n     # 全站中英雙語字典對稱驗證
npm run test:engine   # 全站 42 工具核心引擎單元測試（100% 覆蓋）
npm run audit:aria    # ARIA 無障礙按鈕與標籤稽核

# 執行 TypeScript 型別檢查與 ESLint 靜態檢查
npx tsc --noEmit
npm run lint
```

---

## 🎯 SEO 與搜尋引擎最佳化架構 (SEO & Schema.org Standards)

Smalltools 具備完善的企業級 SEO 架構，確保全站所有工具與頁面在 Google、Bing 及各大搜尋引擎具備極高的收錄品質與點擊轉換率 (CTR)：

1. **🏷️ 完整 Meta 標籤與社交卡片 (Metadata & Social Cards)**：
   - 每項工具均配置專屬語意化 `title`、`description`、`keywords`。
   - 完整支援 Open Graph (`og:image`, `og:title`, `og:description`, `og:type`) 與 Twitter Large Card 預覽。
2. **🌐 權威網址與多語系標記 (Canonical & Hreflang / Alternates)**：
   - 全站統一採用 `trailingSlash: true` 格式標準（例如 `https://tools.cjkuo.net/base64/`）。
   - 雙語系頁面全面配置 `alternates.languages`（`zh-TW`、`en` 以及 `x-default` 預設國際語言指向英文版）。
3. **📊 豐富結構化資料 (Schema.org JSON-LD Rich Snippets)**：
   - **`WebApplication` / `SoftwareApplication`**：定義應用程式類別、作業系統相容性與免費價格（Price 0 TWD）。
   - **`FAQPage`**：全站 42 個工具均配備 7~9 則專業問答，於 Google 搜尋結果呈現問答手風琴展開卡片。
   - **`WebSite`**：首頁配置 SearchAction 搜尋框結構化資料。
4. **🗺️ 靜態 Sitemap 與 Robots.txt (Automated Sitemap & Indexing)**：
   - `app/sitemap.ts` 自動生成包含 42 項工具中文版、英文版、首頁以及全台時薪 PR 排名動態頁面之完整網站地圖。
   - `robots.txt` 明確規範允許檢索範圍並正確導向 `sitemap.xml`。
5. **🛡️ 建置與 PR 自動化品質守門員 (Prebuild & CI Gatekeeper)**：
   - 每次執行 `npm run build` 時自動觸發 `prebuild`，且所有合併至 `main` 的 PR 都會執行 `.github/workflows/ci.yml`（含 `tsc --noEmit`、`lint`、`npm test`、`audit:aria`）；若有任何工具遺漏 SEO 標記、未配置 FAQ、雙語缺鍵或違反 UI 規範，將自動阻斷合併與建置。

---

## 🏗️ 部署說明 (Deployment)

本專案正式環境部署於 **Cloudflare + AWS CloudFront + AWS S3** 高性能託管架構，自動對應網域 **[https://tools.cjkuo.net/](https://tools.cjkuo.net/)**。

* **架構流向**：`Cloudflare (Edge CDN / DNS)` ➔ `AWS CloudFront (CDN)` ➔ `AWS S3 (源站)`
* **源站存取控制**：CloudFront 以 Origin Access Control（OAC，SigV4 簽章）讀取 S3 REST 端點，目錄索引改寫與測試環境 Basic Auth 由同一支 CloudFront Function 處理。
* **自動化 CI/CD**：推送 `main` 觸發「部署 smalltools」（`.github/workflows/deploy.yml`），其他分支觸發「部署測試站」（`deploy-staging.yml`，所有分支共用一個測試站，加 Basic Auth 與 noindex），兩者共用 `deploy-site.yml`：以 CloudFormation 建立 / 更新資源 → 靜態建置 → 同步 S3 → 清除 CloudFront 快取。
* **智慧過濾部署**：具備智慧檔案變動偵測 (`dorny/paths-filter`) 與 `paths-ignore` 機制。若僅修改說明文件或程式碼完全未變動，會自動跳過打包與 AWS 快取刷新；在 Actions 頁手動執行則一律部署。

### AWS 帳號與權限隔離

所有資源放在靜態網站共用帳號（與 cj-blog、pdways 同帳號）的 `us-east-1`（CloudFront 使用的 ACM 憑證只能建在這裡），堆疊為 `smalltools-site`（正式站）與 `smalltools-staging`（測試站）。

* 各站的部署角色彼此碰不到：GitHub 部署角色只能操作自己的堆疊與 S3 儲存區；CloudFormation 執行角色對 CloudFront 發佈與 ACM 憑證只能動帶本站 `site-stack` 標籤的資源，CloudFront 函式以名稱前綴限制，所以各站堆疊名稱不可互為前綴。
* 正式站部署角色只信任 `main` 分支；測試站角色信任所有分支，但只能動測試站資源。
* 已知殘餘風險：CloudFront 來源存取控制（OAC）與回應標頭政策在 IAM 無法以標籤或名稱限制，同帳號其他網站的執行角色理論上改得到。

### 首次部署

1. 本機以該帳號的管理員身分登入 AWS CLI 並登入 `gh`，執行 `bash infra/bootstrap.sh`：建立部署角色，並自動寫入儲存庫變數 `AWS_DEPLOY_ROLE_ARN`、`AWS_CFN_EXEC_ROLE_ARN`、`AWS_STAGING_DEPLOY_ROLE_ARN`、`AWS_STAGING_CFN_EXEC_ROLE_ARN`。可重複執行。
2. 測試站需要 Repository Secrets `STAGING_BASIC_AUTH_USER`、`STAGING_BASIC_AUTH_PASS`，沒設定時部署直接中斷。
3. 推送後先以堆疊輸出的 CloudFront 預設網域驗收。

### 儲存庫變數

| 變數 | 用途 |
| :--- | :--- |
| `SITE_DOMAIN` | 正式網域（`tools.cjkuo.net`）。設定後會申請 ACM 憑證，首次部署會停在等待 DNS 驗證：到 ACM 主控台（us-east-1）把驗證 CNAME 加到 Cloudflare（僅 DNS），驗證 CNAME 要一直留著 ACM 才能自動續期。 |
| `SITE_CERT_DOMAIN` | 選用根網域（`cjkuo.net`）。設定後憑證改申請「根網域 + 萬用子網域」，與 cj-blog 等同帳號同網域的憑證共用同一筆驗證 CNAME，Cloudflare 已有該筆記錄就會立即通過，不用另外驗證。測試站共用此變數。 |
| `SITE_ATTACH_DOMAIN` | `true` 才把網域與憑證掛上發佈；預設 `false`，讓網域從其他帳號搬入前可以先完成憑證驗證。 |
| `STAGING_DOMAIN` | 選用，測試站自訂網域；設定即直接掛上。 |

### 從其他 AWS 帳號切換正式網域

CloudFront 的同一個網域不能同時掛在兩個發佈上，跨帳號搬移時舊發佈必須先拿掉網域，期間會短暫停機（數分鐘）：

1. 設 `SITE_DOMAIN=tools.cjkuo.net`、`SITE_CERT_DOMAIN=cjkuo.net`、`SITE_ATTACH_DOMAIN` 不設，部署並完成憑證驗證，以 CloudFront 預設網域驗收。
2. 在舊帳號把舊發佈的 Alternate domain name 拿掉，等狀態變回 Deployed。
3. 設 `SITE_ATTACH_DOMAIN=true`，在 Actions 頁手動執行「部署 smalltools」。
4. Cloudflare 把 `tools.cjkuo.net` 的 CNAME 改指向新發佈的 `DistributionDomainName`（維持代理）。
5. 驗收無誤後，刪除舊帳號的舊堆疊與 S3 儲存區（儲存區設了 Retain，要另外手動刪）。

---

## ☕ 贊助與支持 (Support & Donation)

如果您覺得 **Smalltools** 對您的工作或生活有所幫助，歡迎透過 Stripe 贊助支持作者，您的支持是持續維護與開發更多精緻小工具的最大動力！

👉 **[透過 Stripe 贊助支持作者 ☕](https://donate.stripe.com/fZufZh4sI3xf4KheFc3ZK00?client_reference_id=smalltools)**

---

## 📄 授權條款 (License)

本專案採用 **GNU General Public License v3.0 (GPL-3.0)** 條款開源，版權所有 © 2026 CJ Kuo (Plume Intel LLC)。

你可以自由使用、修改與分發本專案，惟任何基於本專案之衍生作品或公開部署服務，皆必須以同等的 GPL-3.0 條款完整公開原始碼，並保留原始作者之版權宣告與出處。

完整授權內容請參閱專案根目錄之 [LICENSE](./LICENSE) 檔案或 [GNU 官方網站](https://www.gnu.org/licenses/gpl-3.0.html)。

---

## ⚠️ 免責聲明 (Disclaimer)

本專案提供之各項工具（包含但不限於財務、薪資、房貸、網路與檔案處理工具）及其數據結果僅供技術交流與個人參考，不構成任何專業財務、法律或工程建議。

使用者於實際決策前應自行核對權威機構數據，原作者與 Plume Intel LLC 不對任何因使用本服務所生之直接或間接損失承擔法律責任。

---

<p align="center">
  <sub>Smalltools Current Version: <b>v1.34.0</b> (Updated: 2026-11-25)</sub>
</p>
