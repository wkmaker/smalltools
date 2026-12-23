import type { AllocationStatus, CarrierId, PhoneKind, RegionId } from './engine';

export interface PhoneFaqItem {
  q: string;
  a: string;
}

export interface PhoneTranslation {
  title: string;
  subtitle: string;
  description: string;
  disclaimerTitle: string;
  disclaimerBody: string;
  tabGenerate: string;
  tabValidate: string;
  relatedTestToolsTitle: string;
  relatedIdTool: string;
  relatedUbnTool: string;
  relatedCardTool: string;

  kindLabel: string;
  kindMobile: string;
  kindLandline: string;
  kindMixed: string;
  sourceLabel: string;
  sourceAllocated: string;
  sourceAllocatedHint: string;
  sourceUnallocated: string;
  sourceUnallocatedHint: string;
  carrierLabel: string;
  carrierAll: string;
  carrierDisabledHint: string;
  mobilePrefixLabel: string;
  mobilePrefixPlaceholder: string;
  mobilePrefixHint: string;
  mobilePrefixErrorChars: string;
  mobilePrefixErrorNotMobile: string;
  mobilePrefixErrorTooLong: string;
  regionLabel: string;
  regionAll: string;
  formatLabel: string;
  countryCodeToggle: string;
  countryCodeHint: string;
  separatorLabel: string;
  separatorDash: string;
  separatorSpace: string;
  separatorNone: string;
  formatPreviewLabel: string;
  batchCountLabel: string;
  btnGenerate: string;
  btnRegenerate: string;
  btnCopy: string;
  btnCopied: string;
  btnCopyAll: string;
  btnExportTxt: string;
  btnExportCsv: string;
  btnExportJson: string;
  noBlocksError: string;

  heroBadgeTestOnly: string;
  heroSelectHint: string;
  listTitle: string;
  listCountUnit: string;
  colIndex: string;
  colNumber: string;
  colKind: string;
  colRegion: string;
  colCarrier: string;
  colStatus: string;
  colAction: string;
  colInput: string;

  nationwideLabel: string;
  carrierMergedTemplate: string;
  carrierUnknown: string;
  portNoticeShort: string;

  validateTitle: string;
  validatePlaceholder: string;
  validateHint: string;
  btnLoadSample: string;
  btnClear: string;
  validateSummaryTotal: string;
  validateSummaryMobile: string;
  validateSummaryLandline: string;
  validateSummaryInvalid: string;
  validateEmptyHint: string;
  errEmpty: string;
  errInvalidChars: string;
  errForeignCountryCode: string;
  errSpecialService: string;
  errUnknownPrefix: string;
  errInvalidLength: string;

  detailTitle: string;
  detailSubtitle: string;
  segCountryCode: string;
  segTrunkPrefix: string;
  segMobileBlock: string;
  segMobileLine: string;
  segAreaCode: string;
  segExchange: string;
  segLine: string;
  detailKind: string;
  detailRegion: string;
  detailCarrier: string;
  detailStatus: string;
  detailDomestic: string;
  detailInternational: string;
  detailEmptyHint: string;
  portNoticeTitle: string;
  portNoticeBody: string;
  unallocatedNotice: string;
  recalledNotice: string;
  dataSourceTemplate: string;

  refTitle: string;
  refSubtitle: string;
  refColAreaCode: string;
  refColRegion: string;
  refColLength: string;
  refColExample: string;
  refLengthTemplate: string;
  refMobileRow: string;
  refMobileLength: string;

  csvHeader: string[];
  kindNames: Record<PhoneKind, string>;
  regionNames: Record<RegionId, string>;
  carrierNames: Record<CarrierId, string>;
  allocationNames: Record<AllocationStatus, string>;

  toastCopiedSingle: string;
  toastCopiedAll: string;
  toastExported: string;
  toastGenerated: string;
  toastSampleLoaded: string;
  faqTitle: string;
  faqSubtitle: string;
  faqItems: PhoneFaqItem[];
}

export const TRANSLATIONS: Record<'zh-TW' | 'en', PhoneTranslation> = {
  'zh-TW': {
    title: '台灣電話號碼產生器與驗證器',
    subtitle: 'TAIWAN PHONE NUMBER GENERATOR & VALIDATOR',
    description:
      '依 NCC 號碼核配資料產生台灣手機與市話測試號碼，可切換含或不含 +886 國碼、選擇原始核配業者或地區，並提供只用未核配號段的安全模式、批次驗證與匯出。',
    disclaimerTitle: '【僅供表單驗證與軟體測試 — 請勿撥打或傳送簡訊】',
    disclaimerBody:
      '電話號碼沒有檢查碼，隨機產生的號碼可能正好是某人正在使用的門號。請只用於表單格式驗證、QA 與教學，切勿實際撥打、傳簡訊或登錄到會發送通知的系統。需要外撥測試時，請改用「安全號段」模式。所有運算在瀏覽器端完成，不會上傳或儲存任何資料。',
    tabGenerate: '測試號碼產生器',
    tabValidate: '號碼驗證與批次檢查',
    relatedTestToolsTitle: '台灣開發測試資料',
    relatedIdTool: '身分證產生器',
    relatedUbnTool: '統一編號產生器',
    relatedCardTool: '測試信用卡號產生器',

    kindLabel: '號碼類型',
    kindMobile: '手機',
    kindLandline: '市話',
    kindMixed: '混合',
    sourceLabel: '號段來源',
    sourceAllocated: '真實核配號段',
    sourceAllocatedHint: '使用 NCC 已核配給業者的號段，格式與實際門號一致',
    sourceUnallocated: '安全號段（未核配）',
    sourceUnallocatedHint: '只用 NCC 尚未核配的號段，降低打到真人的機率',
    carrierLabel: '原始核配業者',
    carrierAll: '全部業者',
    carrierDisabledHint: '安全號段尚未核配給任何業者，無法依業者篩選。',
    mobilePrefixLabel: '手機自訂前綴（選填）',
    mobilePrefixPlaceholder: '例如 0912，留空則隨機',
    mobilePrefixHint: '需為 09 開頭，最多 5 碼；支援全形數字自動轉換。',
    mobilePrefixErrorChars: '前綴只能輸入 0–9 數字。',
    mobilePrefixErrorNotMobile: '手機號碼需為 09 開頭。',
    mobilePrefixErrorTooLong: '前綴最多 5 碼。',
    regionLabel: '市話地區',
    regionAll: '全部地區',
    formatLabel: '輸出格式',
    countryCodeToggle: '包含國碼 +886',
    countryCodeHint: '開啟後自動去掉開頭的 0，例如 0912-345-678 會變成 +886-912-345-678。',
    separatorLabel: '分隔符號',
    separatorDash: '連字號',
    separatorSpace: '空白',
    separatorNone: '不分隔',
    formatPreviewLabel: '格式預覽',
    batchCountLabel: '產生筆數',
    btnGenerate: '立即產生測試號碼',
    btnRegenerate: '重新產生',
    btnCopy: '複製',
    btnCopied: '已複製',
    btnCopyAll: '複製全部',
    btnExportTxt: '匯出 TXT',
    btnExportCsv: '匯出 CSV',
    btnExportJson: '匯出 JSON',
    noBlocksError: '目前條件下沒有可用的號段，請放寬業者、前綴或地區設定。',

    heroBadgeTestOnly: '隨機測試號碼',
    heroSelectHint: '點選下方任一列，可在下方查看號碼結構與核配資訊',
    listTitle: '產生結果清單',
    listCountUnit: '筆',
    colIndex: '#',
    colNumber: '電話號碼',
    colKind: '類型',
    colRegion: '地區',
    colCarrier: '原始核配業者',
    colStatus: '號段狀態',
    colAction: '操作',
    colInput: '輸入號碼',

    nationwideLabel: '全區統一號碼',
    carrierMergedTemplate: '{name}（已併入{target}）',
    carrierUnknown: '—',
    portNoticeShort: '可能已攜碼，業者僅供參考',

    validateTitle: '單筆或批次輸入電話號碼',
    validatePlaceholder:
      '一行一筆，或用逗號、分號分隔，例如：\n0912-345-678\n+886 2 2345 6789\n(04)2220-1234',
    validateHint: '自動移除空白、連字號、括號與點，並把 +886、00886、886 國碼轉回國內格式後判斷。',
    btnLoadSample: '載入測試範例',
    btnClear: '清空輸入',
    validateSummaryTotal: '總筆數',
    validateSummaryMobile: '手機',
    validateSummaryLandline: '市話',
    validateSummaryInvalid: '格式無效',
    validateEmptyHint: '請在上方輸入至少一筆電話號碼，或點「載入測試範例」查看手機、市話、國際格式與錯誤案例的判斷結果。',
    errEmpty: '輸入內容為空',
    errInvalidChars: '含有無法辨識的字元',
    errForeignCountryCode: '不是台灣（+886）號碼',
    errSpecialService: '080、070、020 開頭為免付費、網路電話或付費語音等特殊號碼，不屬於一般手機或市話',
    errUnknownPrefix: '無法辨識的開頭，台灣號碼應以 0 或 +886 開頭',
    errInvalidLength: '號碼長度與該區碼或手機的規定不符',

    detailTitle: '號碼結構與核配資訊',
    detailSubtitle: '依 NCC 號碼核配資料拆解國碼、區碼、局碼與用戶碼',
    segCountryCode: '國碼',
    segTrunkPrefix: '國內字首',
    segMobileBlock: '核配區塊',
    segMobileLine: '用戶碼',
    segAreaCode: '區域碼',
    segExchange: '局碼',
    segLine: '用戶碼',
    detailKind: '類型',
    detailRegion: '地區',
    detailCarrier: '原始核配業者',
    detailStatus: '號段狀態',
    detailDomestic: '國內格式',
    detailInternational: '國際格式（E.164）',
    detailEmptyHint: '目前選取的號碼格式無效，無法拆解結構。',
    portNoticeTitle: '號碼可能已轉移，業者資料僅供參考',
    portNoticeBody:
      '台灣實施號碼可攜服務，門號可以帶著號碼換電信業者，所以這裡顯示的是 NCC 最初把該號段核配給哪一家，不代表目前實際使用的業者。台灣之星與亞太電信也已分別併入台灣大哥大與遠傳電信。',
    unallocatedNotice: '此號段目前未核配給任何業者，但 NCC 之後仍可能核配啟用，請勿實際撥打。',
    recalledNotice: '此區塊內有部分號碼已由 NCC 收回，個別號碼不一定仍在使用中。',
    dataSourceTemplate: '資料來源：國家通訊傳播委員會（NCC）政府開放資料，手機號段 {mobile} 更新、市話局碼 {landline} 更新。',

    refTitle: '台灣電話區碼與號碼長度對照表',
    refSubtitle: '用戶號碼長度不含區域碼，依 NCC 市內交換機局碼核配資料整理',
    refColAreaCode: '區碼',
    refColRegion: '涵蓋地區',
    refColLength: '用戶號碼長度',
    refColExample: '格式範例',
    refLengthTemplate: '{length} 碼',
    refMobileRow: '全台行動電話',
    refMobileLength: '09 + 8 碼',

    csvHeader: ['電話號碼', '國內格式', '國際格式', '類型', '區碼', '地區', '原始核配業者', '號段狀態'],
    kindNames: { mobile: '手機', landline: '市話' },
    regionNames: {
      '02': '台北市、新北市、基隆市',
      '03': '桃園市、新竹縣市、宜蘭縣、花蓮縣',
      '037': '苗栗縣',
      '04-8': '台中市',
      '04-7': '彰化縣',
      '049': '南投縣',
      '05': '嘉義縣市、雲林縣',
      '06': '台南市、澎湖縣',
      '07': '高雄市',
      '08': '屏東縣',
      '082': '金門縣',
      '0826': '金門縣烏坵鄉',
      '0836': '連江縣（馬祖）',
      '089': '台東縣',
    },
    carrierNames: {
      cht: '中華電信',
      twm: '台灣大哥大',
      fet: '遠傳電信',
      tstar: '台灣之星',
      aptg: '亞太電信',
      ncic: '新世紀資通',
      tfn: '台灣固網',
    },
    allocationNames: {
      allocated: '已核配',
      'partially-recalled': '已核配（部分收回）',
      unallocated: '未核配',
    },

    toastCopiedSingle: '已複製號碼',
    toastCopiedAll: '已複製全部號碼',
    toastExported: '已開始下載匯出檔案',
    toastGenerated: '已重新產生測試號碼',
    toastSampleLoaded: '已載入手機、市話與錯誤格式範例',
    faqTitle: '常見問題與台灣電話號碼格式說明',
    faqSubtitle: '手機與市話號碼結構、國碼寫法、攜碼與安全號段的限制',
    faqItems: [
      {
        q: '台灣手機號碼和市話號碼的格式是什麼？',
        a: '手機號碼一律是 09 開頭共 10 碼，例如 0912-345-678，前 5 碼（09000–09899）是 NCC 核配給業者的號段。\n\n市話號碼由「0 + 區域碼 + 用戶號碼」組成，用戶號碼長度依地區不同：台北 02 與台中 04 是 8 碼；桃園、新竹、宜蘭、花蓮 03、彰化 04、南投 049、嘉義雲林 05、台南澎湖 06、高雄 07、屏東 08 是 7 碼；苗栗 037、金門 082、台東 089 是 6 碼；烏坵 0826 與馬祖 0836 是 5 碼。',
      },
      {
        q: '含國碼的國際格式要怎麼寫？',
        a: '台灣國碼是 886。寫成國際格式時要去掉國內號碼開頭的 0，例如手機 0912-345-678 寫成 +886 912 345 678，市話 (02) 2345-6789 寫成 +886 2 2345 6789。\n\n系統儲存時建議使用不含空白的 E.164 格式，例如 +886912345678。常見錯誤是寫成 +886 0912…，保留了開頭的 0，部分簡訊或通訊服務會因此發送失敗；本工具的驗證器會自動修正並提示。',
      },
      {
        q: '為什麼業者欄位只能當作參考？',
        a: '台灣實施號碼可攜服務（攜碼），用戶可以保留原本門號轉到其他業者，所以從號碼前幾碼只能看出 NCC 當初把該號段核配給哪一家，無法得知目前實際的電信業者。\n\n另外，台灣之星已併入台灣大哥大、亞太電信已併入遠傳電信，但 NCC 核配資料仍保留原始業者名稱，本工具會一併標示合併後的業者。',
      },
      {
        q: '「安全號段（未核配）」模式是什麼？可以拿來撥打嗎？',
        a: '電話號碼不像身分證或信用卡有檢查碼，隨機產生的號碼可能正好有人在用。安全號段模式只從 NCC 尚未核配給任何業者的號段產生號碼，打到真人的機率比真實號段低很多。\n\n不過「未核配」只代表資料更新當下沒有核配，NCC 之後仍可能核配啟用。因此即使是安全號段，也只適合用在表單驗證或不會真的送出的測試環境，請不要實際撥打或傳送簡訊。',
      },
      {
        q: '驗證器怎麼判斷號碼是否正確？',
        a: '電話號碼沒有檢查碼，所以驗證器檢查的是格式：先移除空白、連字號、括號並把 +886、00886、886 轉回國內格式，再判斷是手機還是市話、區碼是否存在、長度是否符合該區規定，最後比對 NCC 核配資料，標示原始核配業者與號段是否已核配。\n\n080（免付費）、070（網路電話）、020（付費語音）等特殊號碼不屬於一般手機或市話，會另外標示。驗證通過只代表格式正確，不代表這支號碼目前有人使用。',
      },
      {
        q: '號碼資料從哪裡來？輸入的號碼會被上傳嗎？',
        a: '號段資料來自國家通訊傳播委員會（NCC）在政府資料開放平臺公布的「行動通信網路業務用戶號碼核配現況」與「市內交換機局碼核配現況」，依政府資料開放授權條款使用，並已內建在網頁中。\n\n產生、驗證與匯出都在瀏覽器記憶體內完成，不會發送網路請求，也不會寫入 localStorage 或 IndexedDB，關閉分頁就會清除。',
      },
    ],
  },
  en: {
    title: 'Taiwan Phone Number Generator & Validator',
    subtitle: 'TAIWAN PHONE NUMBER GENERATOR & VALIDATOR',
    description:
      'Generate Taiwan mobile and landline test numbers from official NCC allocation data, with or without the +886 country code, carrier and region filters, an unallocated-only safe mode, batch validation, and export.',
    disclaimerTitle: '[For Form Validation & Software Testing Only — Do Not Call or Text]',
    disclaimerBody:
      'Phone numbers have no check digit, so a random number may belong to a real person. Use generated numbers only for form validation, QA, and education — never call, text, or enter them into systems that send notifications. Switch to the Safe Ranges mode when you need extra caution. Everything runs in your browser; nothing is uploaded or stored.',
    tabGenerate: 'Number Generator',
    tabValidate: 'Validator & Batch Check',
    relatedTestToolsTitle: 'Taiwan Test Data',
    relatedIdTool: 'National ID Generator',
    relatedUbnTool: 'UBN (Tax ID) Generator',
    relatedCardTool: 'Test Credit Card Generator',

    kindLabel: 'Number Type',
    kindMobile: 'Mobile',
    kindLandline: 'Landline',
    kindMixed: 'Mixed',
    sourceLabel: 'Number Ranges',
    sourceAllocated: 'Allocated Ranges',
    sourceAllocatedHint: 'Ranges the NCC has assigned to carriers, matching real-world formats',
    sourceUnallocated: 'Safe Ranges (Unallocated)',
    sourceUnallocatedHint: 'Only ranges not yet assigned by the NCC, lowering the chance of hitting a real subscriber',
    carrierLabel: 'Original Carrier',
    carrierAll: 'All Carriers',
    carrierDisabledHint: 'Safe ranges are not assigned to any carrier, so carrier filtering is unavailable.',
    mobilePrefixLabel: 'Mobile Prefix (Optional)',
    mobilePrefixPlaceholder: 'e.g. 0912, or leave blank',
    mobilePrefixHint: 'Must start with 09, up to 5 digits; full-width digits are converted automatically.',
    mobilePrefixErrorChars: 'Prefix must contain digits 0–9 only.',
    mobilePrefixErrorNotMobile: 'Taiwan mobile numbers start with 09.',
    mobilePrefixErrorTooLong: 'Prefix supports at most 5 digits.',
    regionLabel: 'Landline Region',
    regionAll: 'All Regions',
    formatLabel: 'Output Format',
    countryCodeToggle: 'Include country code +886',
    countryCodeHint: 'Drops the leading 0 automatically, e.g. 0912-345-678 becomes +886-912-345-678.',
    separatorLabel: 'Separator',
    separatorDash: 'Hyphen',
    separatorSpace: 'Space',
    separatorNone: 'None',
    formatPreviewLabel: 'Preview',
    batchCountLabel: 'Batch Size',
    btnGenerate: 'Generate Test Numbers',
    btnRegenerate: 'Regenerate',
    btnCopy: 'Copy',
    btnCopied: 'Copied',
    btnCopyAll: 'Copy All',
    btnExportTxt: 'Export TXT',
    btnExportCsv: 'Export CSV',
    btnExportJson: 'Export JSON',
    noBlocksError: 'No number ranges match the current filters. Try a different carrier, prefix, or region.',

    heroBadgeTestOnly: 'Random Test Number',
    heroSelectHint: 'Select any row below to inspect its structure and allocation details',
    listTitle: 'Generated Results',
    listCountUnit: 'items',
    colIndex: '#',
    colNumber: 'Phone Number',
    colKind: 'Type',
    colRegion: 'Region',
    colCarrier: 'Original Carrier',
    colStatus: 'Range Status',
    colAction: 'Action',
    colInput: 'Input',

    nationwideLabel: 'Nationwide number',
    carrierMergedTemplate: '{name} (merged into {target})',
    carrierUnknown: '—',
    portNoticeShort: 'May be ported; carrier for reference only',

    validateTitle: 'Single or Batch Phone Validation',
    validatePlaceholder:
      'One number per line, or separate with commas or semicolons, e.g.\n0912-345-678\n+886 2 2345 6789\n(04)2220-1234',
    validateHint: 'Spaces, hyphens, brackets, and dots are removed, and +886, 00886, or 886 prefixes are converted to the domestic format before checking.',
    btnLoadSample: 'Load Sample Set',
    btnClear: 'Clear',
    validateSummaryTotal: 'Total',
    validateSummaryMobile: 'Mobile',
    validateSummaryLandline: 'Landline',
    validateSummaryInvalid: 'Invalid',
    validateEmptyHint: 'Enter at least one phone number above, or click "Load Sample Set" to see mobile, landline, international, and error cases.',
    errEmpty: 'Input is empty',
    errInvalidChars: 'Contains unrecognized characters',
    errForeignCountryCode: 'Not a Taiwan (+886) number',
    errSpecialService: 'Numbers starting with 080, 070, or 020 are toll-free, VoIP, or premium-rate services, not regular mobile or landline numbers',
    errUnknownPrefix: 'Unrecognized prefix; Taiwan numbers start with 0 or +886',
    errInvalidLength: 'Length does not match the rules for this area code or mobile numbers',

    detailTitle: 'Number Structure & Allocation',
    detailSubtitle: 'Country code, area code, exchange, and line number based on NCC allocation data',
    segCountryCode: 'Country',
    segTrunkPrefix: 'Trunk prefix',
    segMobileBlock: 'Allocated block',
    segMobileLine: 'Line',
    segAreaCode: 'Area code',
    segExchange: 'Exchange',
    segLine: 'Line',
    detailKind: 'Type',
    detailRegion: 'Region',
    detailCarrier: 'Original Carrier',
    detailStatus: 'Range Status',
    detailDomestic: 'Domestic Format',
    detailInternational: 'International (E.164)',
    detailEmptyHint: 'The selected number is invalid, so its structure cannot be shown.',
    portNoticeTitle: 'The number may have been ported — carrier data is for reference only',
    portNoticeBody:
      'Taiwan supports mobile and landline number portability, so subscribers can switch carriers and keep their number. The carrier shown here is the one the NCC originally assigned the range to, not necessarily the current carrier. Taiwan Star and Asia Pacific Telecom have also merged into Taiwan Mobile and Far EasTone respectively.',
    unallocatedNotice: 'This range is not currently assigned to any carrier, but the NCC may assign it later. Do not call it.',
    recalledNotice: 'The NCC has reclaimed some numbers in this block, so an individual number may no longer be in service.',
    dataSourceTemplate: 'Source: National Communications Commission (NCC) open data — mobile ranges updated {mobile}, landline exchanges updated {landline}.',

    refTitle: 'Taiwan Area Codes & Number Lengths',
    refSubtitle: 'Subscriber number length excludes the area code; compiled from NCC exchange code allocation data',
    refColAreaCode: 'Area Code',
    refColRegion: 'Region',
    refColLength: 'Subscriber Digits',
    refColExample: 'Example',
    refLengthTemplate: '{length} digits',
    refMobileRow: 'Mobile (nationwide)',
    refMobileLength: '09 + 8 digits',

    csvHeader: ['Phone Number', 'Domestic', 'International', 'Type', 'Area Code', 'Region', 'Original Carrier', 'Range Status'],
    kindNames: { mobile: 'Mobile', landline: 'Landline' },
    regionNames: {
      '02': 'Taipei, New Taipei, Keelung',
      '03': 'Taoyuan, Hsinchu, Yilan, Hualien',
      '037': 'Miaoli',
      '04-8': 'Taichung',
      '04-7': 'Changhua',
      '049': 'Nantou',
      '05': 'Chiayi, Yunlin',
      '06': 'Tainan, Penghu',
      '07': 'Kaohsiung',
      '08': 'Pingtung',
      '082': 'Kinmen',
      '0826': 'Wuqiu (Kinmen)',
      '0836': 'Matsu (Lienchiang)',
      '089': 'Taitung',
    },
    carrierNames: {
      cht: 'Chunghwa Telecom',
      twm: 'Taiwan Mobile',
      fet: 'Far EasTone',
      tstar: 'Taiwan Star',
      aptg: 'Asia Pacific Telecom',
      ncic: 'New Century InfoComm',
      tfn: 'Taiwan Fixed Network',
    },
    allocationNames: {
      allocated: 'Allocated',
      'partially-recalled': 'Allocated (partly reclaimed)',
      unallocated: 'Unallocated',
    },

    toastCopiedSingle: 'Copied number',
    toastCopiedAll: 'Copied all numbers',
    toastExported: 'Export file download started',
    toastGenerated: 'Generated new test numbers',
    toastSampleLoaded: 'Loaded mobile, landline, and invalid samples',
    faqTitle: 'FAQ & Taiwan Phone Number Format Guide',
    faqSubtitle: 'Mobile and landline structure, country code format, number portability, and safe ranges',
    faqItems: [
      {
        q: 'What is the format of Taiwan mobile and landline numbers?',
        a: 'Mobile numbers always start with 09 and have 10 digits, e.g. 0912-345-678. The first five digits (09000–09899) identify the range the NCC assigned to a carrier.\n\nLandline numbers are 0 + area code + subscriber number, and the subscriber length depends on the region: 8 digits for Taipei (02) and Taichung (04); 7 digits for 03, Changhua (04), 049, 05, 06, 07, and 08; 6 digits for Miaoli (037), Kinmen (082), and Taitung (089); and 5 digits for Wuqiu (0826) and Matsu (0836).',
      },
      {
        q: 'How do I write a Taiwan number in international format?',
        a: 'Taiwan\'s country code is 886. Drop the leading 0 of the domestic number: mobile 0912-345-678 becomes +886 912 345 678, and landline (02) 2345-6789 becomes +886 2 2345 6789.\n\nFor storage, use E.164 without spaces, e.g. +886912345678. A common mistake is keeping the 0 (+886 0912…), which can make SMS and messaging services fail; the validator here corrects it automatically.',
      },
      {
        q: 'Why is the carrier field for reference only?',
        a: 'Taiwan supports number portability, so subscribers can switch carriers and keep their numbers. The prefix only tells you which carrier the NCC originally assigned the range to, not the current carrier.\n\nTaiwan Star has merged into Taiwan Mobile and Asia Pacific Telecom into Far EasTone, but the NCC data still lists the original names, so this tool shows both.',
      },
      {
        q: 'What is the "Safe Ranges (Unallocated)" mode? Can I call those numbers?',
        a: 'Unlike national IDs or credit cards, phone numbers have no check digit, so a random number may be in use. Safe Ranges mode only uses ranges the NCC has not yet assigned to any carrier, which greatly lowers the chance of reaching a real person.\n\n"Unallocated" only reflects the data at the time it was published, and the NCC can assign those ranges later. Use safe numbers only for form validation or test environments that never actually dial or send messages.',
      },
      {
        q: 'How does the validator check a number?',
        a: 'Phone numbers have no check digit, so the validator checks the format: it strips spaces, hyphens, and brackets, converts +886, 00886, or 886 to the domestic format, determines whether the number is mobile or landline, verifies the area code and length, and finally looks up the NCC allocation data for the original carrier and range status.\n\nSpecial numbers such as 080 (toll-free), 070 (VoIP), and 020 (premium-rate) are flagged separately. Passing validation means the format is correct, not that the number is in service.',
      },
      {
        q: 'Where does the data come from, and is my input uploaded?',
        a: 'Range data comes from the National Communications Commission (NCC) datasets "Mobile Communication Network Subscriber Number Allocation" and "Local Exchange Code Allocation" published on Taiwan\'s open data platform under the Open Government Data License, bundled into this page.\n\nGeneration, validation, and export happen entirely in browser memory with no network requests and no localStorage or IndexedDB writes; closing the tab clears everything.',
      },
    ],
  },
};
