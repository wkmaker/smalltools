export interface UbnFaqItem {
  q: string;
  a: string;
}

export interface UbnTranslation {
  title: string;
  subtitle: string;
  description: string;
  disclaimerTitle: string;
  disclaimerBody: string;
  tabGenerate: string;
  tabValidate: string;
  ruleModeLabel: string;
  ruleModeAny: string;
  ruleModeAnyHint: string;
  ruleModeLegacy: string;
  ruleModeLegacyHint: string;
  ruleModeNewOnly: string;
  ruleModeNewOnlyHint: string;
  prefixLabel: string;
  prefixPlaceholder: string;
  prefixHint: string;
  prefixErrorChars: string;
  prefixErrorLength: string;
  seventhSevenToggle: string;
  seventhSevenHint: string;
  batchCountLabel: string;
  btnGenerate: string;
  btnRegenerate: string;
  btnCopy: string;
  btnCopied: string;
  btnCopyAll: string;
  btnExportTxt: string;
  btnExportCsv: string;
  btnExportJson: string;
  heroBadgeTestOnly: string;
  heroSelectHint: string;
  listTitle: string;
  listCountUnit: string;
  colIndex: string;
  colUbn: string;
  colCompatibility: string;
  colNewRule: string;
  colLegacyRule: string;
  colSeventhSeven: string;
  colAction: string;
  compatBoth: string;
  compatNewOnly: string;
  compatInvalid: string;
  rulePass: string;
  ruleFail: string;
  seventhSevenYes: string;
  seventhSevenNo: string;
  seventhSevenExceptionTag: string;
  validateTitle: string;
  validatePlaceholder: string;
  validateHint: string;
  btnLoadSample: string;
  btnClear: string;
  validateSummaryTotal: string;
  validateSummaryBoth: string;
  validateSummaryNewOnly: string;
  validateSummaryInvalid: string;
  validateEmptyHint: string;
  errEmpty: string;
  errInvalidLength: string;
  errInvalidChars: string;
  errChecksumMismatch: string;
  breakdownTitle: string;
  breakdownSubtitle: string;
  breakdownPosPrefix: string;
  breakdownDigitLabel: string;
  breakdownWeightLabel: string;
  breakdownProductLabel: string;
  breakdownDigitSumLabel: string;
  breakdownSumPrimary: string;
  breakdownSumAlt: string;
  breakdownMod5Label: string;
  breakdownMod10Label: string;
  breakdownSeventhNote: string;
  breakdownEmptyHint: string;
  relatedTestToolsTitle: string;
  relatedIdTool: string;
  relatedCardTool: string;
  toastCopiedSingle: string;
  toastCopiedAll: string;
  toastExported: string;
  toastGenerated: string;
  toastSampleLoaded: string;
  faqTitle: string;
  faqSubtitle: string;
  faqItems: UbnFaqItem[];
}

export const TRANSLATIONS: Record<'zh-TW' | 'en', UbnTranslation> = {
  'zh-TW': {
    title: '台灣統一編號產生器與驗證器',
    subtitle: 'TAIWAN UBN GENERATOR & VALIDATOR',
    description:
      '支援 2023 財政部新制（mod 5）與舊制（mod 10）之台灣營利事業統一編號產生及驗證工具，含自訂前綴、第 7 碼為 7 邊界測試、8 碼加權驗算明細與批次匯出。',
    disclaimerTitle: '【僅供軟體開發與測試使用 — 100% 瀏覽器端運算】',
    disclaimerBody:
      '本工具依財政部公開之統一編號檢查碼演算法於瀏覽器端隨機演算，不會連線查詢真實公司行號，亦不紀錄或儲存任何資料。隨機號碼可能巧合與實際企業相同，請嚴格限用於系統開發、QA 驗證與教學，切勿用於開立真實發票或冒用。',
    tabGenerate: '測試統編產生器',
    tabValidate: '統編驗證與批次檢查',
    ruleModeLabel: '檢核規則模式',
    ruleModeAny: '2023 新制全部（mod 5）',
    ruleModeAnyHint: '包含新舊制皆合法與僅新制合法之所有有效統編',
    ruleModeLegacy: '舊制相容（mod 10）',
    ruleModeLegacyHint: '同時通過舊制與新制，相容尚未升級之老舊系統',
    ruleModeNewOnly: '僅 2023 新制合法（QA 專測）',
    ruleModeNewOnlyHint: '專產「新制通過、舊制拒絕」之號碼，測試系統是否已升級 mod 5',
    prefixLabel: '自訂前綴（選填，最多 6 碼數字）',
    prefixPlaceholder: '例如 2458 或留空完全隨機',
    prefixHint: '可固定前 1 至 6 碼以模擬特定流水號段，支援全形數字自動轉換。',
    prefixErrorChars: '前綴僅能輸入 0–9 阿拉伯數字。',
    prefixErrorLength: '自訂前綴最多僅支援 6 碼數字。',
    seventhSevenToggle: '強制第 7 碼為 7（測試特殊例外規則）',
    seventhSevenHint: '當第 7 碼為 7 時（7×4=28 → 2+8=10 可改取 1），適合驗證例外分支。',
    batchCountLabel: '產生筆數',
    btnGenerate: '立即產生測試統編',
    btnRegenerate: '重新產生',
    btnCopy: '複製',
    btnCopied: '已複製',
    btnCopyAll: '複製全部',
    btnExportTxt: '匯出 TXT',
    btnExportCsv: '匯出 CSV',
    btnExportJson: '匯出 JSON',
    heroBadgeTestOnly: '隨機演算測試統編',
    heroSelectHint: '點擊下方任一列即可切換焦點與下方 8 碼加權驗算明細',
    listTitle: '產生結果清單',
    listCountUnit: '筆',
    colIndex: '#',
    colUbn: '統一編號',
    colCompatibility: '規則相容性',
    colNewRule: '2023 新制 (mod 5)',
    colLegacyRule: '舊制 (mod 10)',
    colSeventhSeven: '第 7 碼為 7',
    colAction: '操作',
    compatBoth: '新舊制皆合法',
    compatNewOnly: '僅 2023 新制合法',
    compatInvalid: '無效統編',
    rulePass: '通過',
    ruleFail: '不通過',
    seventhSevenYes: '是',
    seventhSevenNo: '否',
    seventhSevenExceptionTag: '觸發第 7 碼為 7 例外',
    validateTitle: '單筆或批次輸入統一編號',
    validatePlaceholder: '請輸入 8 碼統一編號（支援換行、逗號、分號或空白分隔多筆，例如 04595257, 04595252, 10458574）',
    validateHint: '自動移除空白與連字號，並將全形數字轉為半形後即時進行新舊制雙重驗算。',
    btnLoadSample: '載入測試範例',
    btnClear: '清空輸入',
    validateSummaryTotal: '總筆數',
    validateSummaryBoth: '新舊皆合法',
    validateSummaryNewOnly: '僅新制合法',
    validateSummaryInvalid: '格式／檢查碼無效',
    validateEmptyHint: '請於上方輸入至少一筆統一編號，或點擊「載入測試範例」查看新舊制與第 7 碼為 7 例外驗算結果。',
    errEmpty: '輸入內容為空',
    errInvalidLength: '長度必須為 8 碼數字',
    errInvalidChars: '僅允許 0–9 純數字',
    errChecksumMismatch: '加權檢查碼不符（2023 新制 mod 5 與舊制 mod 10 皆不整除）',
    breakdownTitle: '8 碼加權檢查碼逐步驗算明細',
    breakdownSubtitle: '官方邏輯乘數：[1, 2, 1, 2, 1, 2, 4, 1]（乘積為二位數時取十位 + 個位）',
    breakdownPosPrefix: '第',
    breakdownDigitLabel: '數字',
    breakdownWeightLabel: '乘數',
    breakdownProductLabel: '乘積',
    breakdownDigitSumLabel: '乘積之和',
    breakdownSumPrimary: '基準加權總和',
    breakdownSumAlt: '第 7 碼取 1 替代總和',
    breakdownMod5Label: '2023 新制 (÷ 5 餘數)',
    breakdownMod10Label: '舊制相容 (÷ 10 餘數)',
    breakdownSeventhNote: '第 7 碼為 7：7×4 = 28 → 2+8 = 10，依法規可再拆為 1+0 = 1（總和減 9），任一總和整除即合法。',
    breakdownEmptyHint: '目前選取的項目非 8 碼純數字，無法展開加權驗算表。',
    relatedTestToolsTitle: '台灣開發測試資料三件套',
    relatedIdTool: '台灣身分證產生器',
    relatedCardTool: '測試信用卡號產生器',
    toastCopiedSingle: '已複製統一編號',
    toastCopiedAll: '已複製全部統一編號',
    toastExported: '已開始下載匯出檔案',
    toastGenerated: '已重新產生測試統一編號',
    toastSampleLoaded: '已載入新舊制與第 7 碼例外範例',
    faqTitle: '常見問題與 2023 新制檢核規則說明',
    faqSubtitle: '深入了解財政部營利事業統一編號邏輯乘數、mod 5 新制差異與 QA 測試建議',
    faqItems: [
      {
        q: '什麼是 2023 年財政部「統一編號檢查碼新制（mod 5）」？跟舊制有什麼差別？',
        a: '台灣營利事業統一編號原本規定 8 碼加權總和必須能被「10」整除，但隨著公司行號數量增加，舊制可用號源逐漸飽和。\n\n財政部已於 2023 年 4 月修訂《營利事業統一編號檢查碼邏輯修正說明》，將檢核除數由「10」放寬為「5」，使可用統編號碼數量倍增。\n\n因此：所有舊制合法統編（mod 10 整除）在新制下依然完全合法；但新核發的統編中，會出現「mod 5 整除、但 mod 10 餘 5」的新制號碼。若系統仍停留在舊版演算法，就會誤擋合法企業的統編。',
      },
      {
        q: '統一編號 8 碼加權檢查碼是如何計算的？',
        a: '台灣統一編號採用固定的 8 碼邏輯乘數 [1, 2, 1, 2, 1, 2, 4, 1]：\n\n① 將統一編號第 1 至第 8 碼依序乘上對應邏輯乘數，得出 8 個乘積。\n\n② 若乘積為二位數，將其「十位數 + 個位數」化為單一數值（稱為乘積之和）。\n\n③ 將 8 個乘積之和全部加總得到總和 S：現行 2023 新制只要 S 能被 5 整除即為合法（舊制則需能被 10 整除）。',
      },
      {
        q: '為什麼第 7 碼為「7」時會有特殊例外規則？',
        a: '第 7 碼的邏輯乘數為 4，當第 7 碼數字是 7 時，乘積為 7 × 4 = 28，十位加個位為 2 + 8 = 10，是唯一會再次出現二位數的情況。\n\n依財政部規則，此時「10」可選擇維持 10，或再拆一次為 1 + 0 = 1（等同於總和 S 減去 9，亦等價於 S + 1 取餘數）。只要基準總和 S 或替代總和 (S - 9) 兩者任一可被 5（舊制為 10）整除，該統一編號即屬合法。',
      },
      {
        q: '「僅 2023 新制合法（QA 專測）」模式有什麼用途？',
        a: '在測試電子發票、電商結帳頁、ERP 或 B2B 客戶建檔表單時，隨機產生的統編有一半機率會落回舊制 mod 10，無法測出系統是否真的完成新制升級。\n\n切換到「僅 2023 新制合法」模式後，本工具會專產「mod 5 整除、但 mod 10 不整除」的測試號碼，搭配「強制第 7 碼為 7」開關，可一鍵驗證前端表單與後端 API 是否完整支援財政部新制。',
      },
      {
        q: '本工具產生的統一編號是真實存在於商工登記的公司嗎？',
        a: '不是。本工具 100% 於瀏覽器端以密碼學安全亂數（CSPRNG）搭配財政部公開檢查碼公式演算，不會連線至經濟部商工登記或財政部資料庫。\n\n【法律與使用免責聲明】由於 8 碼合法統編空間有限，隨機產生的號碼仍有可能巧合與真實企業相同。本工具僅供軟體工程師、QA 測試與教學演算法驗證使用，請勿用於開立真實發票、報稅或冒用他人企業資訊。',
      },
      {
        q: '輸入的統一編號會被上傳到伺服器或儲存在瀏覽器嗎？',
        a: '完全不會。所有產生、批次驗證與檔案匯出（TXT / CSV / JSON）皆在您的瀏覽器記憶體內即時完成，不發送任何網路請求，也不寫入 localStorage 或 IndexedDB，關閉或重新整理分頁即完全清除。',
      },
    ],
  },
  en: {
    title: 'Taiwan UBN (Tax ID) Generator & Validator',
    subtitle: 'TAIWAN UNIFIED BUSINESS NUMBER GENERATOR & VALIDATOR',
    description:
      'Generate and validate 8-digit Taiwan Unified Business Numbers (UBN / Tax ID) with 2023 Ministry of Finance mod-5 rule & legacy mod-10 compatibility, custom prefixes, 7th-digit-7 edge cases, and step-by-step checksum breakdown.',
    disclaimerTitle: '[For Software Development & QA Testing Only — 100% Client-Side]',
    disclaimerBody:
      'Numbers are mathematically generated in your browser using the public Ministry of Finance checksum formula with zero network requests and zero data storage. Random numbers may coincidentally match real registered entities; use strictly for QA, sandbox testing, and education — never for real invoicing or tax filings.',
    tabGenerate: 'UBN Generator',
    tabValidate: 'Validator & Batch Check',
    ruleModeLabel: 'Validation Rule Mode',
    ruleModeAny: '2023 New Rule (All mod 5)',
    ruleModeAnyHint: 'All currently valid UBNs under the 2023 Ministry of Finance standard',
    ruleModeLegacy: 'Legacy Compatible (mod 10)',
    ruleModeLegacyHint: 'Valid under both legacy mod-10 and new mod-5 rules for older systems',
    ruleModeNewOnly: '2023 New Rule Only (QA Edge Test)',
    ruleModeNewOnlyHint: 'Generates numbers accepted by mod 5 but rejected by legacy mod 10',
    prefixLabel: 'Custom Prefix (Optional, up to 6 digits)',
    prefixPlaceholder: 'e.g. 2458 or leave blank for random',
    prefixHint: 'Pin the first 1–6 digits to simulate specific ranges; full-width digits are auto-normalized.',
    prefixErrorChars: 'Prefix must contain digits 0–9 only.',
    prefixErrorLength: 'Custom prefix supports at most 6 digits.',
    seventhSevenToggle: 'Force 7th digit to 7 (Special Exception Case)',
    seventhSevenHint: 'Tests the 7×4=28 → 2+8=10 (or 1+0=1) exception branch in checksum logic.',
    batchCountLabel: 'Batch Size',
    btnGenerate: 'Generate Test UBNs',
    btnRegenerate: 'Regenerate',
    btnCopy: 'Copy',
    btnCopied: 'Copied',
    btnCopyAll: 'Copy All',
    btnExportTxt: 'Export TXT',
    btnExportCsv: 'Export CSV',
    btnExportJson: 'Export JSON',
    heroBadgeTestOnly: 'Randomly Computed Test UBN',
    heroSelectHint: 'Click any row below to inspect its 8-digit weighted checksum breakdown',
    listTitle: 'Generated Results',
    listCountUnit: 'items',
    colIndex: '#',
    colUbn: 'UBN (Tax ID)',
    colCompatibility: 'Compatibility',
    colNewRule: '2023 Rule (mod 5)',
    colLegacyRule: 'Legacy (mod 10)',
    colSeventhSeven: '7th Digit = 7',
    colAction: 'Action',
    compatBoth: 'New & Legacy',
    compatNewOnly: '2023 Rule Only',
    compatInvalid: 'Invalid',
    rulePass: 'Pass',
    ruleFail: 'Fail',
    seventhSevenYes: 'Yes',
    seventhSevenNo: 'No',
    seventhSevenExceptionTag: 'Uses 7th-digit-7 exception',
    validateTitle: 'Single or Batch UBN Validation',
    validatePlaceholder: 'Enter 8-digit Taiwan UBNs separated by newlines, commas, semicolons, or spaces (e.g. 04595257, 04595252, 10458574)',
    validateHint: 'Whitespace and hyphens are stripped automatically; full-width digits are converted before dual-rule verification.',
    btnLoadSample: 'Load Sample Set',
    btnClear: 'Clear',
    validateSummaryTotal: 'Total',
    validateSummaryBoth: 'New & Legacy',
    validateSummaryNewOnly: '2023 Only',
    validateSummaryInvalid: 'Invalid',
    validateEmptyHint: 'Enter at least one 8-digit UBN above or click "Load Sample Set" to inspect dual-rule validation.',
    errEmpty: 'Input is empty',
    errInvalidLength: 'Must be exactly 8 digits',
    errInvalidChars: 'Must contain digits 0–9 only',
    errChecksumMismatch: 'Checksum mismatch (fails both mod 5 and mod 10 rules)',
    breakdownTitle: '8-Digit Weighted Checksum Breakdown',
    breakdownSubtitle: 'Official logic multipliers: [1, 2, 1, 2, 1, 2, 4, 1] (two-digit products are summed as tens + ones)',
    breakdownPosPrefix: '#',
    breakdownDigitLabel: 'Digit',
    breakdownWeightLabel: 'Weight',
    breakdownProductLabel: 'Product',
    breakdownDigitSumLabel: 'Digit Sum',
    breakdownSumPrimary: 'Primary Weighted Sum',
    breakdownSumAlt: 'Alt Sum (7th=7 as 1)',
    breakdownMod5Label: '2023 Rule (mod 5)',
    breakdownMod10Label: 'Legacy Rule (mod 10)',
    breakdownSeventhNote: '7th digit is 7: 7×4 = 28 → 2+8 = 10, which may also be reduced to 1+0 = 1 (sum − 9). Passing either sum is valid.',
    breakdownEmptyHint: 'Selected item is not an 8-digit numeric string; checksum table unavailable.',
    relatedTestToolsTitle: 'Taiwan QA Test Data Suite',
    relatedIdTool: 'Taiwan National ID Generator',
    relatedCardTool: 'Test Credit Card Generator',
    toastCopiedSingle: 'Copied UBN to clipboard',
    toastCopiedAll: 'Copied all UBNs to clipboard',
    toastExported: 'Export file download started',
    toastGenerated: 'Generated new test UBNs',
    toastSampleLoaded: 'Loaded sample UBNs covering new, legacy, and edge cases',
    faqTitle: 'FAQ & 2023 Taiwan UBN Checksum Specification',
    faqSubtitle: 'Learn how the Ministry of Finance mod-5 update, multipliers, and 7th-digit-7 exception work',
    faqItems: [
      {
        q: 'What changed in Taiwan\'s 2023 Unified Business Number (UBN) mod-5 rule?',
        a: 'Historically, Taiwan\'s 8-digit Unified Business Number (UBN / GUI Tax ID) required the weighted checksum sum to be divisible by 10. As available numbers neared exhaustion, the Ministry of Finance revised the validation rule in April 2023.\n\nUnder the current 2023 rule, the divisor was relaxed from 10 to 5, doubling the pool of valid tax IDs. All legacy UBNs divisible by 10 remain valid, while newly issued UBNs may have a weighted sum divisible by 5 but not by 10.',
      },
      {
        q: 'How is the 8-digit Taiwan UBN checksum calculated?',
        a: 'The official algorithm uses the fixed multiplier vector [1, 2, 1, 2, 1, 2, 4, 1]:\n\n1. Multiply each of the 8 digits by its corresponding multiplier.\n\n2. For every two-digit product, sum its tens and ones digits (e.g., 18 becomes 1 + 8 = 9).\n\n3. Sum all 8 resulting values to obtain S. Under the 2023 rule, the UBN is valid if S % 5 === 0 (or S % 10 === 0 under the legacy rule).',
      },
      {
        q: 'Why does the 7th digit being "7" have a special exception?',
        a: 'Position 7 has a multiplier of 4. When digit 7 is 7, the product is 7 × 4 = 28, and summing its digits yields 2 + 8 = 10 — the only case where the digit sum itself is still a two-digit number.\n\nAccording to the official specification, 10 may either stay 10 or be reduced again to 1 + 0 = 1 (equivalent to subtracting 9 from the total sum S). If either S or (S − 9) is divisible by 5 (or 10 for legacy), the UBN is valid.',
      },
      {
        q: 'When should QA engineers use the "2023 New Rule Only" mode?',
        a: 'If you generate random valid UBNs, half will still pass legacy mod-10 validation and will not catch outdated regex or backend validators.\n\nSelecting "2023 New Rule Only" guarantees every generated UBN passes mod 5 while failing legacy mod 10. Combine it with "Force 7th digit to 7" to thoroughly test e-invoice, checkout, and ERP compliance.',
      },
      {
        q: 'Are generated UBNs real registered companies in Taiwan?',
        a: 'No. Every UBN is computed purely in your browser using cryptographically secure randomness (CSPRNG) and the public checksum formula without querying any government registry.\n\n[Legal Disclaimer] Because the 8-digit space is finite, a randomly generated number may coincidentally belong to a real business. Strictly limit usage to software testing, QA automation, and education — never use generated UBNs for real e-invoices or tax filings.',
      },
      {
        q: 'Is any input UBN sent to a server or persisted locally?',
        a: 'Never. All generation, batch validation, and TXT/CSV/JSON exports run exclusively in browser memory with zero network calls and zero localStorage or IndexedDB persistence.',
      },
    ],
  },
};
