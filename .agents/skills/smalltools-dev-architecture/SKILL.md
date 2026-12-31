---
name: smalltools-dev-architecture
description: Smalltools 專案專屬的 Next.js App Router 路徑慣例、網址參數雙向狀態連動與 isMountedRef 防護、中央工具註冊與 404 動態推薦、歷史紀錄「呼吸留白」與持續性拖曳上傳 UX。
---

# Smalltools 核心架構與狀態連動規範

> 通用規範見 `C:\PG\skills\frontend-architecture-ui`：三層分離架構、大型模組六分拆解法、**效能與主執行緒防護**（預覽/導出分離、分塊 yield、切片渲染、零拷貝索引、GPU 節流）、**彈出層 Portal 隔離與 JIT 渲染**、**非同步競態防護（AbortController / 8 秒逾時）**。本手冊只列 Smalltools 專屬細節。

---

## 一、 Next.js App Router 檔案組織（專案落地）

通用「三層分離」見全域規範。本專案慣例：

```text
app/[tool-name]/
├── page.tsx                 # SSR：SEO Metadata、Canonical、Schema.org FAQPage JSON-LD
├── en/page.tsx              # 英文語系獨立子路由
├── [ToolName]Client.tsx     # 'use client'，接收 lang?: 'zh-TW' | 'en'
├── [tool-name].module.css   # 亮暗模式特化、Sticky 佈局
└── config/                  # (選用) 靜態 JSON 規則大表
```

* **canonical 網域**：`alternates.canonical` 一律 `https://tools.cjkuo.net/[tool-name]/`；`app/layout.tsx` 設 `metadataBase: new URL('https://tools.cjkuo.net')`，確保相對路徑自動轉絕對網址。
* **靜態資產**：全站圖片與根資產放 `public/`，保證 `output: 'export'` 時 100% 複製到 `out/`。
* **舊版歸檔**：重構完成的舊版獨立 HTML/JS 統一歸檔至根目錄 `legacy/`。
* `page.tsx` 禁止混入 Client 互動狀態。

---

## 二、 網址參數雙向狀態連動與防呆解析原則

### 1. 正向連動（無感更新網址）
* **無感更新網址**：嚴禁使用會引發整頁重新載入的 `window.location.href`。必須使用 `window.history.replaceState(null, '', '?' + params.toString())` 更新網址 Query。
* **防抖同步**：文字輸入時使用 300ms 防抖更新；下拉選單、模式切換等即時事件則立即同步。

### 2. `isMountedRef` 初始化防護 (Hydration Safety)
* **避免覆蓋 URL 參數**：初次掛載讀取 `window.location.search` 進行反向解析與 `setState` 後，必須將 `isMountedRef.current` 標記為 `true`。
* **守衛更新**：正向連動的 `useEffect` 必須確認 `isMountedRef.current === true` 才執行 `replaceState`，徹底防範初次渲染的預設 state 反向覆蓋使用者在 URL 中帶入的 Query 參數。

### 3. 反向解析與安全 Fallback
* 讀取 `window.location.search` 時，必須使用 `safeParse` 或範圍邊界校驗。
* 若參數非法、缺失或超出合理邊界，必須安全回退至預設值，絕不能導致 React Client Hydration 崩潰。
* **商品/模式 Preset 衍生欄位同步還原**：若工具包含會連動多組衍生參數的 Preset 切換（如期貨商品切換 `p=mtx` 會連動點值、原始保證金、維持保證金），初次掛載解析 URL 時必須**先依 `p` 套用該 Preset 的預設衍生值，再以 URL 中明確傳入的個別覆寫參數（如 `im`、`mm`）覆蓋**，避免分享連結載入時仍殘留初始預設商品的保證金數值。

### 4. 工具類型選擇性排除原則 (Selective Exclusion)
* **必須啟用**：包含多欄位參數試算、模擬器、過濾條件的金融理財與計算類工具，必須實作 URL 雙向狀態同步。
* **選擇性不啟用**：純單向輸入輸出、文件/文字轉換、一次性密碼生成或大檔案處理工具（如 Base64、URL 編解碼、密碼產生器、JSON 格式化、SSL 轉換器），應選擇性不啟用 URL 參數雙向連動，保持網址潔淨並消除無謂的同步負擔。

---

## 三、 UI 細部防護大原則

### 1. 歷史紀錄初始載入與「呼吸留白」原則 (Breathing Room)
* 頁面初次載入時，試算看板需即時呈現在畫面上，但**歷史紀錄區塊（若有）預設必須保持隱藏 (空陣列)**。
* **嚴禁在初次掛載的 `useEffect` 中將初始生成結果推送進歷史陣列**，必須僅在使用者手動點擊「重新生成/計算」按鈕時才紀錄舊資料，確保頁面剛開啟時右側保有超過 60% 的清爽留白。

### 2. Textarea 動態自適應高度零 Layout Shift 規範
* 動態計算 `<textarea>` 自適應高度時，嚴禁先將 `style.height = 'auto'` 重置後呼叫 `window.scrollTo`，防範 DOM 瞬間塌陷引發全頁面閃爍與 Layout Shift。應直接讀取 `scrollHeight` 並平滑更新高度。

### 3. 持續性與無縫拖曳上傳原則 (Persistent Drag-and-Drop UX)
* 凡具備檔案處理能力的小工具，載入初始檔案後**絕不可將 Drag & Drop 互動入口完全刪除**。
* 必須支援「全域拖曳感應 Overlay」與「列表底部輕量擴充 Dropzone」，保證使用者在任何操作階段皆能無縫拖曳追加新檔案。
* **多層級拖曳隔離**：當組件同時具備「檔案上傳」與「內部卡片排序」時，必須透過 DataTransfer 類型嚴格隔離，防止排序操作誤觸上傳浮層。
* **全域監聽與拖放區不可重複處理**：拖放區 `onDrop` 處理完會冒泡到 `window` 的全域 `drop` 監聽，全域監聽必須先 `if (e.defaultPrevented) return;`（拖放區已 `preventDefault`），否則拖入一個檔案會被加入兩次。`test:ui` 的 `no-duplicate-drop-handling` 規則會擋下漏寫的情況。 拖放區也**不可呼叫 `stopPropagation()`**，否則全域監聽收不到 `drop`／`dragleave`，全螢幕提示會卡住（`no-drag-stop-propagation` 規則把關）。

### 4. 中央工具註冊與 404 動態推薦機制
* 全站工具由 `app/config/tools-meta.ts`（路由、分類、簡介、`cardClass`）與 `app/config/tool-icons.tsx`（SVG 圖示）登記，`tools.tsx` 只負責合併匯出。
* 404 頁面 (`app/not-found.tsx`) 根據請求路徑自動判斷分類，優先推薦同類型工具，若不足 6 個則隨機補充填滿至 6 個。

---

## 四、 大型複雜工具的專屬單元測試套件 (`tests/engine/[tool].test.mjs`)

大型工具的六分拆解法見全域規範。本專案要求：拆解後必須於 `tests/engine/` 建立獨立單元測試（由 `test:engine` 自動納入；雙語字典與常數檢查另見 `tests/test-og-translations.mjs`、`tests/test-og-constants.mjs`）：

* 測試範疇必須包含：雙語鍵值 100% 對稱性、FAQ 結構格式正確性、色碼 Hex 與尺寸規範完整性。
* 整合至 `package.json` 的 `npm run test` 與 `prebuild` 管線，確保每次 CI/CD 與部署前 100% 通過。

---

## 五、 使用者腳本沙盒（PAC 測試器）

`/pac-tester` 會執行使用者貼上的 PAC 腳本，只在 `public/pac-tester-worker.js` 的獨立 Worker 中執行，`app/pac-tester/engine.ts` 是供測試比對的同步副本。只用 `new Function` 參數遮蔽不足以隔離（`({}).constructor.constructor('return this')()` 可取得真正的全域物件），必須三層並用：

1. **靜態檢查** `findForbiddenPacTokens`：`import()` 屬語法、無法遮蔽或移除，比對原始文字；其餘關鍵字先去除字串與註解再比對，避免主機名稱誤判。`lintPacScript` 與執行前都會檢查。
2. **參數遮蔽** `PAC_FORBIDDEN_GLOBALS`：注意 strict mode 不允許 `eval` 當參數名稱（會 SyntaxError），`eval` 只能靠另外兩層處理。
3. **Worker 環境封鎖** `hardenWorkerScope`：載入時移除網路、程式碼載入與計時 API，並把 `Function` / `AsyncFunction` / `GeneratorFunction` 原型上的 `constructor` 設為 `undefined`；自己要用的 `Function` 必須在封鎖前先存成 `SandboxFunction`。這層只能在專用 Worker 做，不能在主執行緒做（會破壞整個頁面）。

新增或修改沙盒時，要同步修改兩份檔案，並在 `tests/engine/pac-tester-worker.test.mjs` 補上逃逸案例（包含用字串拼接繞過靜態檢查的案例）。
---

## 六、 外部存取與網路健壯性原則 (External Access & Network Robustness)

### 1. Service Worker 同源嚴格隔離
* `public/sw.js` 的 fetch 監聽器開頭**必須強制校驗同源**：`if (url.origin !== self.location.origin) return;`。
* 嚴禁讓 Service Worker 介入任何第三方跨域 API 請求（如 `ipify.org`、DoH 端點等）。若無同源守衛，跨站 API 請求失敗時會被誤判為 HTML 路由並回傳快取的 `offline.html`（HTTP 200），導致前端 `res.json()` 拋出語法解析錯誤崩潰。

### 2. 外部 API 連線生命週期與 AbortController 防護
* **卸載取消**：元件初次掛載觸發外部請求時，`useEffect` cleanup 函式必須主動呼叫 `abortController.abort()`，防止使用者快速切換頁面時背景連線持續耗損頻寬與造成卸載元件 State 更新報錯。
* **狀態碼先行校驗**：呼叫第三方 API 時，解析前必須強制執行 `if (!res.ok) throw new Error(...)`。避免遇上第三方伺服器 429 限流或 CDN 403 阻擋回傳 HTML 頁面時直接觸發 JSON 語法崩潰。
* **重測競態防護 (Race Condition)**：使用者重複點擊「重新檢測」時，必須先取消前次未完成的 `AbortController`，避免延遲返回的舊請求反向覆蓋最新狀態。

### 3. RFC 5280 AIA 端點與 Mixed Content 處理原則
* 依據 RFC 5280 規範，全球 CA 官方之 AIA (`caIssuers`) 端點為防止 TLS 握手驗證陷入遞迴死結，絕大多數**僅監聽純 HTTP (Port 80)**。
* **嚴禁粗暴改寫協定**：切勿在前端程式碼中將 AIA URL 強制 `replace(/^http:\/\/, 'https://')`，這會導致伺服器 443 埠連線拒絕 (`ERR_CONNECTION_REFUSED`)。
* **避開混合內容下載阻擋 (Mixed Content Download)**：HTTPS 網站中點擊 HTTP 下載會受瀏覽器阻擋。最佳實務為「保留真實宣告網址 + 提供複製網址按鈕 + 明確指引使用者右鍵『另存連結為...』」，既遵循安全規範亦不增添終端指令使用門檻。


---

## 七、 活動流程狀態重置與多步驟依賴失效原則 (State Reset & Invalidation Patterns)

### 1. 參數變更時自動重置下游已完成狀態 (Batch Queue Invalidation)
* 在批次處理工具（如 PDF 壓縮、圖片轉檔）中，當使用者於壓縮完成後調整模式 Preset、品質滑桿或解析度時，**必須自動將佇列中已完成（`done`）與錯誤（`error`）的檔案狀態重設為 `ready`**（保留檔案 Buffer，清空壓縮產物）。
* 防止使用者修改參數後點擊批次執行時，被 `if (status === 'done') continue;` 直接跳過並匯出修改前的舊檔案。

### 2. 定時超時與主動中斷之明確引導 (Explicit Timeout Guiding)
* 非同步網路查詢（如 DoH 查詢）設定計時中斷（如 8 秒）時，必須區分「因超時觸發的 abort」與「使用者主動切換條件觸發的 abort」。
* 8 秒超時發生時，**嚴禁以 `if (name === 'AbortError') return;` 靜默掠過**，必須於介面顯示明確的紅色警示或建議切換伺服器，避免畫面一片空白讓使用者無所適從。

### 3. 重置清空與編輯連動過期狀態清理 (Reset & Stale Output Invalidation)
* **清空操作**：點擊「重置 / 清空」或「載入範例」時，除了表單與資料本身，**必須同步清除先前產生的錯誤警示狀態（如 `errorMessage: null`）**，防止紅字持續殘留。
* **腳本與核心參數連動**：在測試器或產生器中（如 PAC 測試器、SSL 憑證產生器），當使用者編輯原始腳本或變更核心簽發參數（模式、演算法、CN、SAN）時，**必須自動清空先前的測試結果與產出卡片**，防範使用者匯出過期的分析報表或下載到不符最新設定的舊憑證。
