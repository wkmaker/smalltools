import type { WatermarkLang, WatermarkPresetId } from './types';

export interface WatermarkFaqItem {
  q: string;
  a: string;
}

export interface WatermarkTranslation {
  title: string;
  subtitle: string;
  description: string;
  privacyBadge: string;
  // 檔案上傳與佇列
  dropTitle: string;
  dropSubtitle: string;
  dropButton: string;
  dropOverlayTitle: string;
  dropOverlaySubtitle: string;
  addMoreFiles: string;
  clearAll: string;
  queueTitle: string;
  queueCount: string;
  sampleBtn: string;
  removeFileAria: string;
  kindImage: string;
  kindPdf: string;
  pagesUnit: string;
  statusReady: string;
  statusProcessing: string;
  statusDone: string;
  statusError: string;
  // 情境一鍵範本
  presetsLabel: string;
  presets: Record<WatermarkPresetId, { label: string; desc: string }>;
  // 分頁與圖層開關
  tabText: string;
  tabLogo: string;
  tabExport: string;
  layerEnabled: string;
  layerDisabled: string;
  dualLayerHint: string;
  // 文字浮水印控制項
  textLabel: string;
  textPlaceholder: string;
  variablesLabel: string;
  varDate: string;
  varDateTime: string;
  varToday: string;
  varCamera: string;
  varFilename: string;
  layoutLabel: string;
  layoutTile: string;
  layoutMesh: string;
  layoutSingle: string;
  enhancedModeTitle: string;
  enhancedModeDesc: string;
  meshLineOpacityLabel: string;
  dragHint: string;
  dragTargetLabel: string;
  fontSizeLabel: string;
  fontWeightLabel: string;
  fontWeightRegular: string;
  fontWeightSemiBold: string;
  fontWeightBold: string;
  fontWeightExtraBold: string;
  fontFamilyLabel: string;
  fontSans: string;
  fontSerif: string;
  fontMono: string;
  colorLabel: string;
  customColorAria: string;
  hexInputAria: string;
  opacityLabel: string;
  rotationLabel: string;
  strokeLabel: string;
  strokeColorLabel: string;
  gapXLabel: string;
  gapYLabel: string;
  staggeredLabel: string;
  anchorLabel: string;
  offsetXLabel: string;
  offsetYLabel: string;
  resetOffsetBtn: string;
  // Logo 浮水印控制項
  logoUploadTitle: string;
  logoUploadHint: string;
  logoChangeBtn: string;
  logoRemoveBtn: string;
  logoScaleLabel: string;
  // 匯出設定
  exportFormatLabel: string;
  exportQualityLabel: string;
  exportSuffixLabel: string;
  exportSuffixPlaceholder: string;
  exportPdfNote: string;
  // 預覽舞台
  previewTitle: string;
  previewEmptyTitle: string;
  previewEmptyDesc: string;
  backdropLabel: string;
  backdropChecker: string;
  backdropLight: string;
  backdropDark: string;
  zoomFit: string;
  zoomOutAria: string;
  zoomInAria: string;
  pdfPrevPageAria: string;
  pdfNextPageAria: string;
  pdfPageIndicator: string;
  exifDetectedLabel: string;
  exifNoData: string;
  exifDateTag: string;
  exifCameraTag: string;
  // 動作按鈕
  downloadCurrentBtn: string;
  batchProcessBtn: string;
  batchZipBtn: string;
  processingBtn: string;
  prv5ShareBtn: string;
  prv5SharingBtn: string;
  prv5ShareZipBtn: string;
  prv5Waiting: string;
  prv5Sent: string;
  prv5FocusBtn: string;
  prv5Blocked: string;
  prv5Timeout: string;
  prv5Closed: string;
  prv5Failed: string;
  // Toast 與錯誤訊息
  toastFilesAdded: string;
  toastPresetApplied: string;
  toastSingleDownloaded: string;
  toastZipDownloaded: string;
  toastCleared: string;
  toastLogoLoaded: string;
  toastSampleLoaded: string;
  errUnsupportedFile: string;
  errPdfEncrypted: string;
  errNoLayerEnabled: string;
  errProcessFailed: string;
  errLogoInvalid: string;
  // FAQ
  faqTitle: string;
  faqSubtitle: string;
  faqItems: WatermarkFaqItem[];
}

export const TRANSLATIONS: Record<WatermarkLang, WatermarkTranslation> = {
  'zh-TW': {
    title: '圖片與 PDF 浮水印大師',
    subtitle: 'IMAGE & PDF WATERMARK STUDIO',
    description:
      '100% 純前端本機運算的圖片與 PDF 雙層浮水印工具。支援證件防盜用斜紋、作品版權、機密文件印記與 EXIF 拍攝資訊自動帶入，可同時疊加文字與 Logo 圖片並一鍵批次打包下載。',
    privacyBadge: '100% 本機處理，檔案不上傳伺服器，也不寫入瀏覽器暫存',
    dropTitle: '拖曳圖片或 PDF 到這裡，或點擊選取檔案',
    dropSubtitle: '支援 JPG、PNG、WebP 與多頁 PDF，可一次選取多檔批次套用',
    dropButton: '選取圖片 / PDF 檔案',
    dropOverlayTitle: '放開滑鼠以加入浮水印佇列',
    dropOverlaySubtitle: '支援 JPG、PNG、WebP 與 PDF 多檔混和拖入',
    addMoreFiles: '追加檔案',
    clearAll: '全部清空',
    queueTitle: '待處理檔案佇列',
    queueCount: '共 {count} 個檔案',
    sampleBtn: '載入範例預覽',
    removeFileAria: '移除檔案',
    kindImage: '圖片',
    kindPdf: 'PDF',
    pagesUnit: '頁',
    statusReady: '就緒',
    statusProcessing: '處理中',
    statusDone: '已完成',
    statusError: '失敗',
    presetsLabel: '一鍵情境範本',
    presets: {
      'id-card': {
        label: '證件防盜用',
        desc: '滿版交錯斜紋＋今日日期，專供身分證／存摺影本申辦用途標示',
      },
      copyright: {
        label: '作品版權',
        desc: '右下角精緻署名與日期，搭配描邊在亮暗畫面都清晰可讀',
      },
      confidential: {
        label: '機密文件',
        desc: '斜角醒目紅字滿版平鋪，適合合約草稿與內部簡報',
      },
      'exif-stamp': {
        label: '攝影 EXIF',
        desc: '自動解析照片 EXIF 拍攝日期與相機型號，無 EXIF 自動以今日補位',
      },
    },
    tabText: '文字浮水印',
    tabLogo: '圖片 Logo',
    tabExport: '匯出設定',
    layerEnabled: '已啟用',
    layerDisabled: '已關閉',
    dualLayerHint: '文字層與 Logo 層可同時開啟，自由組合「滿版斜紋＋角落 Logo」雙層浮水印。',
    textLabel: '浮水印文字（支援多行與動態變數）',
    textPlaceholder: '例如：僅供租屋申辦使用，他用無效 · {today}',
    variablesLabel: '點擊插入動態變數：',
    varDate: '拍攝日期',
    varDateTime: '拍攝時間',
    varToday: '今日日期',
    varCamera: '相機型號',
    varFilename: '原檔名',
    layoutLabel: '排列模式',
    layoutTile: '滿版平鋪',
    layoutMesh: '網狀格',
    layoutSingle: '單點定位',
    enhancedModeTitle: '強化防去浮水印模式',
    enhancedModeDesc: '加入微隨機角度／位置擾動、雙層反差與防偽細紋，大幅降低被 AI 一鍵移除的風險',
    meshLineOpacityLabel: '網狀格線強度',
    dragHint: '單點定位已啟用：可直接在下方畫布按住拖曳移動位置，或用左側九宮格微調',
    dragTargetLabel: '拖曳目標',
    fontSizeLabel: '字體大小',
    fontWeightLabel: '字體粗細',
    fontWeightRegular: '標準',
    fontWeightSemiBold: '中粗',
    fontWeightBold: '粗體',
    fontWeightExtraBold: '特粗',
    fontFamilyLabel: '字型風格',
    fontSans: '黑體',
    fontSerif: '明體',
    fontMono: '等寬',
    colorLabel: '文字顏色',
    customColorAria: '開啟自訂文字顏色選擇器',
    hexInputAria: '輸入十六進位文字色碼',
    opacityLabel: '不透明度',
    rotationLabel: '旋轉角度',
    strokeLabel: '文字外框描邊（提升亮暗對比可讀性）',
    strokeColorLabel: '描邊顏色',
    gapXLabel: '水平間距',
    gapYLabel: '垂直間距',
    staggeredLabel: '交錯磚牆排列（防裁剪拼接）',
    anchorLabel: '九宮格錨點定位',
    offsetXLabel: '水平微調',
    offsetYLabel: '垂直微調',
    resetOffsetBtn: '歸零微調',
    logoUploadTitle: '上傳透明背景 PNG / SVG Logo',
    logoUploadHint: '建議使用透明底 PNG，上傳後自動啟用 Logo 圖層',
    logoChangeBtn: '更換 Logo',
    logoRemoveBtn: '移除 Logo',
    logoScaleLabel: 'Logo 寬度比例',
    exportFormatLabel: '圖片匯出格式（保留原始解析度）',
    exportQualityLabel: '壓縮品質',
    exportSuffixLabel: '輸出檔名後綴',
    exportSuffixPlaceholder: '_watermarked',
    exportPdfNote: 'PDF 檔案將維持 PDF 格式匯出，以透明圖層疊加浮水印並 100% 保留原有向量文字可選取。',
    previewTitle: '即時預覽舞台',
    previewEmptyTitle: '尚未載入圖片或 PDF',
    previewEmptyDesc: '從上方拖曳檔案進來，或點選「載入範例預覽」立即體驗雙層浮水印效果。',
    backdropLabel: '檢視底色',
    backdropChecker: '棋盤格',
    backdropLight: '亮底',
    backdropDark: '暗底',
    zoomFit: '適配',
    zoomOutAria: '縮小預覽',
    zoomInAria: '放大預覽',
    pdfPrevPageAria: '上一頁',
    pdfNextPageAria: '下一頁',
    pdfPageIndicator: '第 {current} / {total} 頁',
    exifDetectedLabel: 'EXIF 資訊',
    exifNoData: '此檔案無 EXIF 拍攝資訊（日期變數將自動帶入今日）',
    exifDateTag: '拍攝時間',
    exifCameraTag: '相機',
    downloadCurrentBtn: '下載目前檔案',
    batchProcessBtn: '批次加上浮水印並打包 ZIP',
    batchZipBtn: '下載全部 ZIP（{count} 檔）',
    processingBtn: '正在處理 ({current}/{total})...',
    prv5ShareBtn: '私密分享至 PRV5',
    prv5SharingBtn: '正在傳送至 PRV5…',
    prv5ShareZipBtn: '打包 ZIP 傳送至 PRV5',
    prv5Waiting: '正在背景生成浮水印並與 PRV5 安全分頁握手，請稍候…',
    prv5Sent: '已透過端對端安全通道送達 PRV5！可直接在該分頁設定密碼與閱後即焚。',
    prv5FocusBtn: '切回 PRV5 分頁',
    prv5Blocked: '瀏覽器攔截了 PRV5 新分頁，請允許本網站開啟彈出視窗後再試。',
    prv5Timeout: '等待 PRV5 回應逾時，請確認新分頁已完成載入後重試。',
    prv5Closed: 'PRV5 分頁在傳送完成前已關閉，未送出檔案。',
    prv5Failed: '傳送檔案至 PRV5 失敗，建議先下載至本機再手動上傳。',
    toastFilesAdded: '已加入 {count} 個檔案至佇列',
    toastPresetApplied: '已套用「{name}」情境範本',
    toastSingleDownloaded: '已匯出並下載：{name}',
    toastZipDownloaded: '已完成 {count} 個檔案並打包下載 ZIP',
    toastCleared: '已清空所有檔案佇列',
    toastLogoLoaded: '已載入 Logo 並啟用圖片浮水印圖層',
    toastSampleLoaded: '已載入範例圖片供即時預覽',
    errUnsupportedFile: '略過不支援的檔案格式，僅支援 JPG、PNG、WebP 與 PDF',
    errPdfEncrypted: '無法處理受密碼保護的加密 PDF，請先解除密碼後再試',
    errNoLayerEnabled: '請至少啟用文字浮水印或上傳圖片 Logo 後再匯出',
    errProcessFailed: '部分檔案處理失敗：{reason}',
    errLogoInvalid: '無法讀取該 Logo 圖片，請改用 PNG、JPG、WebP 或 SVG',
    faqTitle: '常見問題與使用指南',
    faqSubtitle: '關於證件隱私安全、PDF 文字保留與 EXIF 浮水印原理的詳細說明',
    faqItems: [
      {
        q: '拿來幫身分證、健保卡或存摺影本加浮水印安全嗎？檔案會上傳到伺服器嗎？',
        a: '完全安全！本工具採用 100% 純前端本機運算架構：\n\n① 零伺服器上傳：\n所有圖片解碼、Canvas 浮水印繪製、PDF 疊層合併與 ZIP 打包皆在您的瀏覽器記憶體內完成，檔案內容與浮水印文字絕不會傳送至任何伺服器。\n\n② 零瀏覽器殘留：\n為保護敏感證件隱私，本工具刻意不將上傳檔案寫入 localStorage 或 IndexedDB，關閉或重新整理分頁後，記憶體中的影像資料即刻清除。',
      },
      {
        q: '幫證件影本加防盜用浮水印有什麼實務建議？',
        a: '為了兼顧審核辨識度與防盜用效果，建議遵循以下原則：\n\n① 明確寫出用途與日期：\n例如「僅供 OO 銀行開戶申請使用，他用無效 · 2026-12-15」，若後續發生外洩可清楚界定責任歸屬。\n\n② 使用滿版交錯斜紋：\n內建的「證件防盜用」範本採用 -30° 交錯磚牆排列與適中透明度，能覆蓋姓名、字號與照片邊緣，防止有心人士裁切局部或用修圖工具輕易抹除，同時不遮擋審核所需資訊。',
      },
      {
        q: '為 PDF 加上浮水印後，原本的文字還能選取和搜尋嗎？',
        a: '可以！本工具針對 PDF 採用「透明圖層疊加」技術，而非把整頁 PDF 轉成點陣圖：\n\n① 保留 100% 原生向量文字：\n透過 pdf-lib 讀取原始 PDF，將文字與 Logo 浮水印繪製為高清晰透明 PNG 疊加於每頁最上層，原文件的文字、超連結與清晰度皆完整保留。\n\n② 完整支援繁體中文與旋轉交錯：\n由於浮水印層由瀏覽器 Canvas 渲染，繁體中文、日文、特殊符號與透明 PNG Logo 都能精準呈現，不會出現亂碼或方框。',
      },
      {
        q: '支援同時套用「文字浮水印」和「圖片 Logo」雙層浮水印嗎？',
        a: '支援！文字浮水印與圖片 Logo 分屬兩個獨立圖層，可各自開關並獨立調整排列模式、角度、透明度與位置：\n\n① 常見雙層組合：\n您可以將文字層設為低透明度的「滿版斜紋」防止盜圖，同時將 Logo 層設為「單點定位」固定在右下角作為品牌落款。\n\n② 透明背景建議：\nLogo 圖片建議使用透明背景的 PNG 或 SVG，系統會自動依畫布短邊等比縮放，讓不同解析度的照片都維持一致的視覺比例。',
      },
      {
        q: 'EXIF 拍攝日期與相機型號自動帶入是如何運作的？為什麼有些照片沒有偵測到？',
        a: '本工具內建純前端 JPEG EXIF 解析引擎，上傳照片時會自動讀取檔案標頭中的拍攝資訊：\n\n① 支援的動態變數：\n可在文字欄點擊插入 `{date}`（拍攝日期）、`{datetime}`（拍攝日期時間）、`{camera}`（相機廠牌型號）、`{today}`（今日日期）與 `{filename}`（原始檔名）。\n\n② 無 EXIF 時的智慧降級：\n若圖片為 PNG、WebP、截圖或曾被通訊軟體壓縮清除了 EXIF，系統會自動以今日日期補位 `{date}`，並自動清除 `{camera}` 旁多餘的分隔符號，避免出現空白符號。',
      },
      {
        q: '批次處理多張不同尺寸的照片時，浮水印大小會忽大忽小嗎？',
        a: '不會！本工具的字體大小與 Logo 尺寸皆採用「畫布短邊相對百分比」設計：\n\n① 跨解析度一致比例：\n無論佇列中混雜了 4000×3000 的相機原圖、1080×1920 的手機直拍還是 A4 尺寸的 PDF，文字與 Logo 都會自動依各檔案自身尺寸等比縮放，視覺比例始終一致。\n\n② 原解析度無損匯出：\n圖片匯出維持原始像素寬高不縮圖，並可自由選擇 PNG、JPEG 或 WebP 格式與壓縮品質。',
      },
      {
        q: '如果 PDF 有設定開啟密碼，可以在這裡加浮水印嗎？',
        a: '基於安全與格式相容性限制，目前受密碼加密保護的 PDF 無法直接疊加浮水印：\n\n① 處理方式：\n若系統提示該 PDF 受密碼保護，請先在瀏覽器列印成無密碼 PDF 或以原始工具解除密碼保護後，再拖曳至此工具進行浮水印處理。\n\n② 多檔混合批次：\n若批次佇列中同時有圖片與 PDF，匯出 ZIP 時圖片會依您選擇的格式（PNG/JPG/WebP）輸出，PDF 則維持 `.pdf` 格式一併打包。',
      },
    ],
  },
  en: {
    title: 'Image & PDF Watermark Studio',
    subtitle: 'IMAGE & PDF WATERMARK STUDIO',
    description:
      '100% client-side image and PDF watermark tool. Protect ID copies, brand photography, stamp confidential drafts, and auto-insert EXIF shooting dates with dual text + logo layers and batch ZIP export.',
    privacyBadge: '100% local in-browser processing — zero server uploads, zero browser storage residue',
    dropTitle: 'Drag & drop images or PDFs here, or click to select',
    dropSubtitle: 'Supports JPG, PNG, WebP, and multi-page PDF files in batches',
    dropButton: 'Select Image / PDF Files',
    dropOverlayTitle: 'Release to add files to the watermark queue',
    dropOverlaySubtitle: 'Supports mixing JPG, PNG, WebP, and PDF files',
    addMoreFiles: 'Add Files',
    clearAll: 'Clear All',
    queueTitle: 'File Queue',
    queueCount: '{count} file(s)',
    sampleBtn: 'Load Sample',
    removeFileAria: 'Remove file',
    kindImage: 'Image',
    kindPdf: 'PDF',
    pagesUnit: 'pg',
    statusReady: 'Ready',
    statusProcessing: 'Processing',
    statusDone: 'Done',
    statusError: 'Error',
    presetsLabel: 'One-Click Presets',
    presets: {
      'id-card': {
        label: 'ID Protection',
        desc: 'Tiled diagonal pattern with today’s date for ID / document verification copies',
      },
      copyright: {
        label: 'Copyright',
        desc: 'Clean bottom-right signature with outline stroke for high legibility',
      },
      confidential: {
        label: 'Confidential',
        desc: 'Bold red diagonal tile stamp for contracts, drafts, and internal decks',
      },
      'exif-stamp': {
        label: 'EXIF Photo Stamp',
        desc: 'Auto-inserts EXIF camera model and capture date (falls back to today if absent)',
      },
    },
    tabText: 'Text Layer',
    tabLogo: 'Logo Layer',
    tabExport: 'Export',
    layerEnabled: 'Enabled',
    layerDisabled: 'Off',
    dualLayerHint: 'Enable both Text and Logo layers simultaneously for combined tiled text + corner logo watermarks.',
    textLabel: 'Watermark Text (multi-line & dynamic variables)',
    textPlaceholder: 'e.g., FOR VERIFICATION ONLY · {today}',
    variablesLabel: 'Insert dynamic variable:',
    varDate: 'Shot Date',
    varDateTime: 'Shot DateTime',
    varToday: 'Today',
    varCamera: 'Camera',
    varFilename: 'Filename',
    layoutLabel: 'Layout Mode',
    layoutTile: 'Full Tile',
    layoutMesh: 'Mesh Grid',
    layoutSingle: 'Single Anchor',
    enhancedModeTitle: 'Enhanced Anti-Removal Mode',
    enhancedModeDesc: 'Adds deterministic angle/position jitter, contrast outlines & security lines to deter AI watermark removal',
    meshLineOpacityLabel: 'Mesh Grid Line Strength',
    dragHint: 'Single mode active: drag directly on the preview canvas to move, or use the 9-point anchor & sliders',
    dragTargetLabel: 'Drag Target',
    fontSizeLabel: 'Font Size',
    fontWeightLabel: 'Font Weight',
    fontWeightRegular: 'Regular',
    fontWeightSemiBold: 'SemiBold',
    fontWeightBold: 'Bold',
    fontWeightExtraBold: 'ExtraBold',
    fontFamilyLabel: 'Font Family',
    fontSans: 'Sans',
    fontSerif: 'Serif',
    fontMono: 'Mono',
    colorLabel: 'Text Color',
    customColorAria: 'Open custom text color picker',
    hexInputAria: 'Enter hex text color code',
    opacityLabel: 'Opacity',
    rotationLabel: 'Rotation',
    strokeLabel: 'Outline Stroke (improves legibility across light & dark areas)',
    strokeColorLabel: 'Stroke Color',
    gapXLabel: 'Horizontal Gap',
    gapYLabel: 'Vertical Gap',
    staggeredLabel: 'Staggered Brick Pattern (anti-crop)',
    anchorLabel: '9-Point Anchor Position',
    offsetXLabel: 'Horizontal Offset',
    offsetYLabel: 'Vertical Offset',
    resetOffsetBtn: 'Reset Offset',
    logoUploadTitle: 'Upload Transparent PNG / SVG Logo',
    logoUploadHint: 'Transparent PNG recommended; enables the Logo layer automatically',
    logoChangeBtn: 'Change Logo',
    logoRemoveBtn: 'Remove Logo',
    logoScaleLabel: 'Logo Width Scale',
    exportFormatLabel: 'Image Export Format (keeps original resolution)',
    exportQualityLabel: 'Quality',
    exportSuffixLabel: 'Filename Suffix',
    exportSuffixPlaceholder: '_watermarked',
    exportPdfNote: 'PDF files are exported as PDF with a crisp transparent watermark overlay while preserving 100% selectable native text.',
    previewTitle: 'Live Preview Stage',
    previewEmptyTitle: 'No Image or PDF Loaded',
    previewEmptyDesc: 'Drop files above or click "Load Sample" to preview dual-layer watermarks immediately.',
    backdropLabel: 'Backdrop',
    backdropChecker: 'Checker',
    backdropLight: 'Light',
    backdropDark: 'Dark',
    zoomFit: 'Fit',
    zoomOutAria: 'Zoom out preview',
    zoomInAria: 'Zoom in preview',
    pdfPrevPageAria: 'Previous page',
    pdfNextPageAria: 'Next page',
    pdfPageIndicator: 'Page {current} / {total}',
    exifDetectedLabel: 'EXIF Metadata',
    exifNoData: 'No EXIF metadata detected (date variables will fall back to today)',
    exifDateTag: 'Captured',
    exifCameraTag: 'Camera',
    downloadCurrentBtn: 'Download Current File',
    batchProcessBtn: 'Batch Watermark & Download ZIP',
    batchZipBtn: 'Download All ZIP ({count})',
    processingBtn: 'Processing ({current}/{total})...',
    prv5ShareBtn: 'Share Privately via PRV5',
    prv5SharingBtn: 'Sending to PRV5…',
    prv5ShareZipBtn: 'Send ZIP to PRV5',
    prv5Waiting: 'Rendering watermark & handshaking with PRV5 tab…',
    prv5Sent: 'Delivered securely to PRV5! Set a password or burn-after-reading in that tab.',
    prv5FocusBtn: 'Switch to PRV5 Tab',
    prv5Blocked: 'Popup was blocked by your browser. Please allow popups for this site and retry.',
    prv5Timeout: 'Timed out waiting for PRV5 to load. Please retry once the tab finishes loading.',
    prv5Closed: 'The PRV5 tab was closed before transfer completed.',
    prv5Failed: 'Failed to send file to PRV5. Try downloading locally and uploading manually.',
    toastFilesAdded: 'Added {count} file(s) to queue',
    toastPresetApplied: 'Applied "{name}" preset',
    toastSingleDownloaded: 'Exported & downloaded: {name}',
    toastZipDownloaded: 'Processed {count} file(s) and downloaded ZIP',
    toastCleared: 'Cleared all files from queue',
    toastLogoLoaded: 'Logo loaded and Logo layer enabled',
    toastSampleLoaded: 'Loaded sample image for live preview',
    errUnsupportedFile: 'Skipped unsupported file(s). Only JPG, PNG, WebP, and PDF are supported.',
    errPdfEncrypted: 'Password-protected PDFs cannot be watermarked directly. Please unlock it first.',
    errNoLayerEnabled: 'Enable the Text layer or upload a Logo image before exporting.',
    errProcessFailed: 'Some files failed to process: {reason}',
    errLogoInvalid: 'Could not read logo image. Please use PNG, JPG, WebP, or SVG.',
    faqTitle: 'Frequently Asked Questions',
    faqSubtitle: 'Privacy guarantees, selectable PDF text preservation, and EXIF watermarking explained',
    faqItems: [
      {
        q: 'Is it safe to watermark ID cards, passports, or bank documents here? Are files uploaded?',
        a: 'Completely safe! This studio runs 100% client-side in your browser:\n\n① Zero Server Uploads:\nAll image decoding, canvas watermark rendering, PDF overlay merging, and ZIP packaging happen strictly inside your local device memory. Neither your files nor your watermark text ever leave your browser.\n\n② Zero Local Persistence:\nTo protect sensitive ID copies, uploaded files are never written to localStorage or IndexedDB. Closing or refreshing the tab immediately wipes everything from memory.',
      },
      {
        q: 'What are best practices for anti-misuse watermarks on ID copies?',
        a: 'To balance readability for verification with strong misuse deterrence:\n\n① State Purpose & Date Clearly:\nInclude who the copy is for and today’s date (e.g., "FOR RENTAL APPLICATION ONLY · INVALID FOR OTHER USE · 2026-12-15").\n\n② Use Staggered Diagonal Tiling:\nThe built-in "ID Protection" preset applies a -30° staggered brick pattern at moderate opacity across edges and key fields, deterring cropping or cloning while keeping details legible.',
      },
      {
        q: 'Will text in my PDF stay selectable and searchable after adding a watermark?',
        a: 'Yes! Rather than rasterizing your entire PDF into flat images, this tool uses transparent overlay compositing:\n\n① 100% Native Vector Text Preserved:\nUsing pdf-lib, the original PDF structure and vector text remain untouched while a crisp transparent PNG watermark layer is drawn over each page.\n\n② Full Unicode & Logo Support:\nBecause the overlay is rendered via HTML5 Canvas, CJK characters, emojis/symbols, rotated tiles, and transparent PNG logos render identically across every PDF viewer.',
      },
      {
        q: 'Can I combine both a Text watermark and a Logo image at the same time?',
        a: 'Yes! Text and Logo are independent layers that can be toggled on together with separate layout, angle, opacity, and positioning:\n\n① Popular Dual-Layer Setup:\nSet the Text layer to subtle full-page diagonal tiling for anti-theft protection while pinning your Logo layer to the bottom-right corner as a crisp brand mark.\n\n② Transparent Logo Tips:\nUpload a transparent PNG or SVG logo. Its width scales proportionally to the shorter edge of each file so mixed resolutions look consistent.',
      },
      {
        q: 'How does automatic EXIF capture date and camera model insertion work?',
        a: 'A built-in zero-dependency JPEG EXIF parser reads metadata headers directly on your device:\n\n① Supported Dynamic Variables:\nInsert `{date}` (capture date), `{datetime}` (capture date & time), `{camera}` (camera make & model), `{today}` (current date), or `{filename}` (original filename without extension).\n\n② Smart Fallback:\nIf a file is a PNG, WebP, PDF, or social-media photo stripped of EXIF data, `{date}` gracefully falls back to today’s date and any adjacent separators next to an empty `{camera}` are automatically cleaned up.',
      },
      {
        q: 'When batch-processing photos of different resolutions, will watermark sizes stay consistent?',
        a: 'Yes! Both font size and logo width are calculated as a percentage of each file’s shorter edge:\n\n① Consistent Visual Proportion:\nWhether your batch mixes 4000×3000 camera RAW exports, 1080×1920 vertical phone shots, and A4 PDFs, every output keeps the exact same relative visual weight.\n\n② Full-Resolution Export:\nImages export at their original pixel dimensions with your choice of PNG, JPEG, or WebP format and quality.',
      },
      {
        q: 'Can I watermark password-protected PDF files?',
        a: 'Encrypted PDFs that require a password cannot be modified directly in the browser:\n\n① Workaround:\nUnlock or print the document to an unencrypted PDF first, then drop it into this studio to apply your watermark.\n\n② Mixed Batch ZIP Export:\nWhen your queue contains both images and PDFs, batch ZIP export outputs images in your selected format (PNG/JPG/WebP) and keeps PDFs as `.pdf` files in the same archive.',
      },
    ],
  },
};
