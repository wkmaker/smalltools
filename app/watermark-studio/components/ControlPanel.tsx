'use client';

import React, { useId, useRef, useState } from 'react';
import type {
  ExportConfig,
  ExportImageFormat,
  LogoWatermarkConfig,
  PositionAnchor,
  TextWatermarkConfig,
  WatermarkPresetId,
} from '../types';
import type { WatermarkTranslation } from '../translations';
import styles from '../watermark-studio.module.css';

type ControlTab = 'text' | 'logo' | 'export';

interface ControlPanelProps {
  t: WatermarkTranslation;
  activePreset: WatermarkPresetId | null;
  onApplyPreset: (presetId: WatermarkPresetId) => void;
  textCfg: TextWatermarkConfig;
  onChangeTextCfg: (patch: Partial<TextWatermarkConfig>) => void;
  logoCfg: LogoWatermarkConfig;
  onChangeLogoCfg: (patch: Partial<LogoWatermarkConfig>) => void;
  onUploadLogo: (file: File) => void;
  onRemoveLogo: () => void;
  exportCfg: ExportConfig;
  onChangeExportCfg: (patch: Partial<ExportConfig>) => void;
}

const PRESET_ORDER: WatermarkPresetId[] = ['id-card', 'copyright', 'confidential', 'exif-stamp'];

const COLOR_SWATCHES = ['#dc2626', '#ffffff', '#0f172a', '#0284c7', '#059669', '#d97706', '#7c3aed'];

const ANCHOR_ORDER: PositionAnchor[] = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export default function ControlPanel({
  t,
  activePreset,
  onApplyPreset,
  textCfg,
  onChangeTextCfg,
  logoCfg,
  onChangeLogoCfg,
  onUploadLogo,
  onRemoveLogo,
  exportCfg,
  onChangeExportCfg,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<ControlTab>('text');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const textAreaId = useId();
  const fontSizeId = useId();
  const fontWeightId = useId();
  const fontFamilyId = useId();
  const textColorPickerId = useId();
  const textHexId = useId();
  const textOpacityId = useId();
  const textRotationId = useId();
  const textStrokeCheckId = useId();
  const strokeColorId = useId();
  const textGapXId = useId();
  const textGapYId = useId();
  const textStaggerId = useId();
  const meshOpacityId = useId();
  const enhancedModeId = useId();
  const textOffsetXId = useId();
  const textOffsetYId = useId();

  const logoScaleId = useId();
  const logoOpacityId = useId();
  const logoRotationId = useId();
  const logoGapXId = useId();
  const logoGapYId = useId();
  const logoStaggerId = useId();
  const logoOffsetXId = useId();
  const logoOffsetYId = useId();

  const exportQualityId = useId();
  const exportSuffixId = useId();

  const insertVariable = (token: string) => {
    const current = textCfg.text;
    const sep = current.length > 0 && !current.endsWith(' ') && !current.endsWith('\n') ? ' ' : '';
    onChangeTextCfg({ text: `${current}${sep}${token}` });
  };

  const handleHexChange = (raw: string) => {
    const cleaned = raw.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
      onChangeTextCfg({ color: cleaned });
    }
  };

  return (
    <div className={`${styles.panelCard} space-y-5`}>
      {/* 一鍵情境範本 */}
      <div className="space-y-2">
        <span className="block text-sm font-semibold text-text-sub">{t.presetsLabel}</span>
        <div className={styles.presetGrid}>
          {PRESET_ORDER.map((pid) => {
            const preset = t.presets[pid];
            const isActive = activePreset === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => onApplyPreset(pid)}
                className={`${styles.presetBtn} ${isActive ? styles.presetBtnActive : ''}`}
                title={preset.desc}
              >
                <div className="text-sm font-semibold text-text-main truncate">{preset.label}</div>
                <div className="text-xs text-text-sub line-clamp-2 mt-0.5 leading-relaxed">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 三頁籤切換 */}
      <div className={styles.tabBar} role="tablist" aria-label={t.presetsLabel}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'text'}
          onClick={() => setActiveTab('text')}
          className={`${styles.tabBtn} ${activeTab === 'text' ? styles.tabBtnActive : ''}`}
        >
          <span>{t.tabText}</span>
          {textCfg.enabled && (
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'logo'}
          onClick={() => setActiveTab('logo')}
          className={`${styles.tabBtn} ${activeTab === 'logo' ? styles.tabBtnActive : ''}`}
        >
          <span>{t.tabLogo}</span>
          {logoCfg.enabled && logoCfg.dataUrl && (
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'export'}
          onClick={() => setActiveTab('export')}
          className={`${styles.tabBtn} ${activeTab === 'export' ? styles.tabBtnActive : ''}`}
        >
          <span>{t.tabExport}</span>
        </button>
      </div>

      {/* 頁籤 1：文字浮水印 */}
      {activeTab === 'text' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-sub leading-relaxed">{t.dualLayerHint}</span>
            <button
              type="button"
              onClick={() => onChangeTextCfg({ enabled: !textCfg.enabled })}
              className={`${styles.secondaryBtn} shrink-0 !py-1.5 !px-3 !text-xs`}
              aria-pressed={textCfg.enabled}
            >
              {textCfg.enabled ? t.layerEnabled : t.layerDisabled}
            </button>
          </div>

          {/* 浮水印文字 + EXIF 變數 */}
          <div className="space-y-2">
            <label htmlFor={textAreaId} className="block text-sm font-medium text-text-sub">
              {t.textLabel}
            </label>
            <textarea
              id={textAreaId}
              rows={2}
              value={textCfg.text}
              onChange={(e) => onChangeTextCfg({ text: e.target.value })}
              placeholder={t.textPlaceholder}
              className={`${styles.textInput} resize-y`}
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-xs text-text-sub mr-1">{t.variablesLabel}</span>
              {[
                { label: t.varToday, token: '{today}' },
                { label: t.varDate, token: '{date}' },
                { label: t.varDateTime, token: '{datetime}' },
                { label: t.varCamera, token: '{camera}' },
                { label: t.varFilename, token: '{filename}' },
              ].map((v) => (
                <button
                  key={v.token}
                  type="button"
                  onClick={() => insertVariable(v.token)}
                  className={styles.varChip}
                >
                  <span>+ {v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 排列模式切換（滿版平鋪 / 網狀格 / 單點定位） */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-text-sub">{t.layoutLabel}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['tile', 'mesh', 'single'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeTextCfg({ layout: mode })}
                  className={`${styles.secondaryBtn} !px-2 !text-xs sm:!text-sm ${
                    textCfg.layout === mode ? styles.presetBtnActive : ''
                  }`}
                >
                  {mode === 'tile' ? t.layoutTile : mode === 'mesh' ? t.layoutMesh : t.layoutSingle}
                </button>
              ))}
            </div>
          </div>

          {/* 強化防去浮水印模式開關卡片 */}
          <label
            htmlFor={enhancedModeId}
            className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
              textCfg.enhancedMode
                ? styles.presetBtnActive
                : 'border-border-glass bg-white/[0.02]'
            }`}
          >
            <input
              id={enhancedModeId}
              type="checkbox"
              checked={textCfg.enhancedMode}
              onChange={(e) => onChangeTextCfg({ enhancedMode: e.target.checked })}
              className="w-4 h-4 mt-0.5 rounded shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-text-main">{t.enhancedModeTitle}</div>
              <div className="text-xs text-text-sub mt-0.5 leading-relaxed">{t.enhancedModeDesc}</div>
            </div>
          </label>

          {/* 色彩選擇（雙模：常用色塊 + 原生取色器 + Hex） */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-text-sub">{t.colorLabel}</span>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeTextCfg({ color: hex })}
                  className={`${styles.swatchBtn} ${
                    textCfg.color.toLowerCase() === hex.toLowerCase() ? styles.swatchBtnActive : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={hex}
                />
              ))}
              <label htmlFor={textColorPickerId} className="sr-only">
                {t.customColorAria}
              </label>
              <input
                id={textColorPickerId}
                type="color"
                value={textCfg.color}
                onChange={(e) => onChangeTextCfg({ color: e.target.value })}
                className="w-7 h-7 rounded-md cursor-pointer bg-transparent border-0"
              />
              <label htmlFor={textHexId} className="sr-only">
                {t.hexInputAria}
              </label>
              <input
                id={textHexId}
                type="text"
                defaultValue={textCfg.color}
                key={textCfg.color}
                onBlur={(e) => handleHexChange(e.target.value)}
                className={`${styles.textInput} !w-24 !py-1 !px-2 font-mono text-sm`}
              />
            </div>
          </div>

          {/* 字體大小 / 透明度 / 旋轉角度 */}
          <div className="grid grid-cols-1 gap-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={fontSizeId} className="font-medium text-text-sub">
                  {t.fontSizeLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>
                  {textCfg.fontSizePct.toFixed(1)}%
                </span>
              </div>
              <input
                id={fontSizeId}
                type="range"
                min={1.5}
                max={14}
                step={0.1}
                value={textCfg.fontSizePct}
                onChange={(e) => onChangeTextCfg({ fontSizePct: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={textOpacityId} className="font-medium text-text-sub">
                  {t.opacityLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>
                  {Math.round(textCfg.opacity * 100)}%
                </span>
              </div>
              <input
                id={textOpacityId}
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={textCfg.opacity}
                onChange={(e) => onChangeTextCfg({ opacity: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={textRotationId} className="font-medium text-text-sub">
                  {t.rotationLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>
                  {textCfg.rotation}°
                </span>
              </div>
              <input
                id={textRotationId}
                type="range"
                min={-180}
                max={180}
                step={1}
                value={textCfg.rotation}
                onChange={(e) => onChangeTextCfg({ rotation: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>
          </div>

          {/* 字重與字型 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={fontWeightId} className="block text-sm font-medium text-text-sub mb-1">
                {t.fontWeightLabel}
              </label>
              <select
                id={fontWeightId}
                value={textCfg.fontWeight}
                onChange={(e) =>
                  onChangeTextCfg({ fontWeight: e.target.value as TextWatermarkConfig['fontWeight'] })
                }
                className={`${styles.textInput} bg-select-bg`}
              >
                <option value="400">{t.fontWeightRegular}</option>
                <option value="600">{t.fontWeightSemiBold}</option>
                <option value="700">{t.fontWeightBold}</option>
                <option value="800">{t.fontWeightExtraBold}</option>
              </select>
            </div>
            <div>
              <label htmlFor={fontFamilyId} className="block text-sm font-medium text-text-sub mb-1">
                {t.fontFamilyLabel}
              </label>
              <select
                id={fontFamilyId}
                value={textCfg.fontFamily}
                onChange={(e) =>
                  onChangeTextCfg({ fontFamily: e.target.value as TextWatermarkConfig['fontFamily'] })
                }
                className={`${styles.textInput} bg-select-bg`}
              >
                <option value="sans">{t.fontSans}</option>
                <option value="serif">{t.fontSerif}</option>
                <option value="mono">{t.fontMono}</option>
              </select>
            </div>
          </div>

          {/* 描邊選項 */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <label htmlFor={textStrokeCheckId} className="flex items-center gap-2 text-sm text-text-sub cursor-pointer">
              <input
                id={textStrokeCheckId}
                type="checkbox"
                checked={textCfg.strokeEnabled}
                onChange={(e) => onChangeTextCfg({ strokeEnabled: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <span>{t.strokeLabel}</span>
            </label>
            {textCfg.strokeEnabled && (
              <div className="flex items-center gap-1.5 shrink-0">
                <label htmlFor={strokeColorId} className="sr-only">
                  {t.strokeColorLabel}
                </label>
                <input
                  id={strokeColorId}
                  type="color"
                  value={textCfg.strokeColor}
                  onChange={(e) => onChangeTextCfg({ strokeColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
            )}
          </div>

          {/* 平鋪／網狀格參數 或 九宮格單點參數 */}
          {textCfg.layout === 'tile' || textCfg.layout === 'mesh' ? (
            <div className="space-y-3 pt-2 border-t border-border-glass">
              {textCfg.layout === 'mesh' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={meshOpacityId} className="text-text-sub font-medium">
                      {t.meshLineOpacityLabel}
                    </label>
                    <span className={`font-mono ${styles.accentText}`}>
                      {Math.round(textCfg.meshLineOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    id={meshOpacityId}
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    value={textCfg.meshLineOpacity}
                    onChange={(e) => onChangeTextCfg({ meshLineOpacity: Number(e.target.value) })}
                    className={styles.rangeInput}
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={textGapXId} className="text-text-sub font-medium">
                      {t.gapXLabel}
                    </label>
                    <span className={`font-mono ${styles.accentText}`}>{textCfg.gapXPct}%</span>
                  </div>
                  <input
                    id={textGapXId}
                    type="range"
                    min={4}
                    max={45}
                    step={1}
                    value={textCfg.gapXPct}
                    onChange={(e) => onChangeTextCfg({ gapXPct: Number(e.target.value) })}
                    className={styles.rangeInput}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={textGapYId} className="text-text-sub font-medium">
                      {t.gapYLabel}
                    </label>
                    <span className={`font-mono ${styles.accentText}`}>{textCfg.gapYPct}%</span>
                  </div>
                  <input
                    id={textGapYId}
                    type="range"
                    min={4}
                    max={45}
                    step={1}
                    value={textCfg.gapYPct}
                    onChange={(e) => onChangeTextCfg({ gapYPct: Number(e.target.value) })}
                    className={styles.rangeInput}
                  />
                </div>
              </div>
              <label htmlFor={textStaggerId} className="flex items-center gap-2 text-sm text-text-sub cursor-pointer">
                <input
                  id={textStaggerId}
                  type="checkbox"
                  checked={textCfg.staggered}
                  onChange={(e) => onChangeTextCfg({ staggered: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <span>{t.staggeredLabel}</span>
              </label>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-border-glass">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="block text-sm font-medium text-text-sub mb-2">{t.anchorLabel}</span>
                  <div className={styles.anchorGrid}>
                    {ANCHOR_ORDER.map((anchor) => (
                      <button
                        key={anchor}
                        type="button"
                        onClick={() => onChangeTextCfg({ anchor })}
                        className={`${styles.anchorDot} ${
                          textCfg.anchor === anchor ? styles.anchorDotActive : ''
                        }`}
                        aria-label={anchor}
                        aria-pressed={textCfg.anchor === anchor}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            textCfg.anchor === anchor ? 'bg-current ' + styles.accentText : 'bg-text-sub/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor={textOffsetXId} className="text-text-sub">
                        {t.offsetXLabel}
                      </label>
                      <span className={`font-mono ${styles.accentText}`}>{textCfg.offsetXPct}%</span>
                    </div>
                    <input
                      id={textOffsetXId}
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={textCfg.offsetXPct}
                      onChange={(e) => onChangeTextCfg({ offsetXPct: Number(e.target.value) })}
                      className={styles.rangeInput}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor={textOffsetYId} className="text-text-sub">
                        {t.offsetYLabel}
                      </label>
                      <span className={`font-mono ${styles.accentText}`}>{textCfg.offsetYPct}%</span>
                    </div>
                    <input
                      id={textOffsetYId}
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={textCfg.offsetYPct}
                      onChange={(e) => onChangeTextCfg({ offsetYPct: Number(e.target.value) })}
                      className={styles.rangeInput}
                    />
                  </div>
                  {(textCfg.offsetXPct !== 0 || textCfg.offsetYPct !== 0) && (
                    <button
                      type="button"
                      onClick={() => onChangeTextCfg({ offsetXPct: 0, offsetYPct: 0 })}
                      className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
                    >
                      {t.resetOffsetBtn}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 頁籤 2：圖片 Logo 浮水印 */}
      {activeTab === 'logo' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-sub leading-relaxed">{t.dualLayerHint}</span>
            <button
              type="button"
              disabled={!logoCfg.dataUrl}
              onClick={() => onChangeLogoCfg({ enabled: !logoCfg.enabled })}
              className={`${styles.secondaryBtn} shrink-0 !py-1.5 !px-3 !text-xs`}
              aria-pressed={logoCfg.enabled}
            >
              {logoCfg.enabled ? t.layerEnabled : t.layerDisabled}
            </button>
          </div>

          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadLogo(file);
              e.target.value = '';
            }}
          />

          {!logoCfg.dataUrl ? (
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className={`${styles.dropzone} w-full`}
            >
              <svg
                className={`w-8 h-8 mx-auto mb-2 ${styles.accentText}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <div className="text-sm font-semibold text-text-main">{t.logoUploadTitle}</div>
              <div className="text-xs text-text-sub mt-1">{t.logoUploadHint}</div>
            </button>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl border border-border-glass bg-white/[0.03]">
              <img
                src={logoCfg.dataUrl}
                alt={logoCfg.fileName || 'Logo'}
                className="w-12 h-12 object-contain rounded-lg p-1 bg-slate-500/20 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-text-main truncate">{logoCfg.fileName}</div>
                <div className="flex gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
                  >
                    {t.logoChangeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveLogo}
                    className={`${styles.secondaryBtn} !py-1 !px-2.5 !text-xs`}
                  >
                    {t.logoRemoveBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Logo 排列模式 */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-text-sub">{t.layoutLabel}</span>
            <div className="grid grid-cols-2 gap-2">
              {(['single', 'tile'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeLogoCfg({ layout: mode })}
                  className={`${styles.secondaryBtn} ${
                    logoCfg.layout === mode ? styles.presetBtnActive : ''
                  }`}
                >
                  {mode === 'tile' ? t.layoutTile : t.layoutSingle}
                </button>
              ))}
            </div>
          </div>

          {/* Logo 縮放 / 透明度 / 旋轉 */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={logoScaleId} className="font-medium text-text-sub">
                  {t.logoScaleLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>{logoCfg.scalePct}%</span>
              </div>
              <input
                id={logoScaleId}
                type="range"
                min={5}
                max={60}
                step={1}
                value={logoCfg.scalePct}
                onChange={(e) => onChangeLogoCfg({ scalePct: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={logoOpacityId} className="font-medium text-text-sub">
                  {t.opacityLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>
                  {Math.round(logoCfg.opacity * 100)}%
                </span>
              </div>
              <input
                id={logoOpacityId}
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={logoCfg.opacity}
                onChange={(e) => onChangeLogoCfg({ opacity: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={logoRotationId} className="font-medium text-text-sub">
                  {t.rotationLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>{logoCfg.rotation}°</span>
              </div>
              <input
                id={logoRotationId}
                type="range"
                min={-180}
                max={180}
                step={1}
                value={logoCfg.rotation}
                onChange={(e) => onChangeLogoCfg({ rotation: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>
          </div>

          {logoCfg.layout === 'tile' ? (
            <div className="space-y-3 pt-2 border-t border-border-glass">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={logoGapXId} className="text-text-sub font-medium">
                      {t.gapXLabel}
                    </label>
                    <span className={`font-mono ${styles.accentText}`}>{logoCfg.gapXPct}%</span>
                  </div>
                  <input
                    id={logoGapXId}
                    type="range"
                    min={6}
                    max={50}
                    step={1}
                    value={logoCfg.gapXPct}
                    onChange={(e) => onChangeLogoCfg({ gapXPct: Number(e.target.value) })}
                    className={styles.rangeInput}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={logoGapYId} className="text-text-sub font-medium">
                      {t.gapYLabel}
                    </label>
                    <span className={`font-mono ${styles.accentText}`}>{logoCfg.gapYPct}%</span>
                  </div>
                  <input
                    id={logoGapYId}
                    type="range"
                    min={6}
                    max={50}
                    step={1}
                    value={logoCfg.gapYPct}
                    onChange={(e) => onChangeLogoCfg({ gapYPct: Number(e.target.value) })}
                    className={styles.rangeInput}
                  />
                </div>
              </div>
              <label htmlFor={logoStaggerId} className="flex items-center gap-2 text-sm text-text-sub cursor-pointer">
                <input
                  id={logoStaggerId}
                  type="checkbox"
                  checked={logoCfg.staggered}
                  onChange={(e) => onChangeLogoCfg({ staggered: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <span>{t.staggeredLabel}</span>
              </label>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-border-glass">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="block text-sm font-medium text-text-sub mb-2">{t.anchorLabel}</span>
                  <div className={styles.anchorGrid}>
                    {ANCHOR_ORDER.map((anchor) => (
                      <button
                        key={anchor}
                        type="button"
                        onClick={() => onChangeLogoCfg({ anchor })}
                        className={`${styles.anchorDot} ${
                          logoCfg.anchor === anchor ? styles.anchorDotActive : ''
                        }`}
                        aria-label={anchor}
                        aria-pressed={logoCfg.anchor === anchor}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            logoCfg.anchor === anchor ? 'bg-current ' + styles.accentText : 'bg-text-sub/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor={logoOffsetXId} className="text-text-sub">
                        {t.offsetXLabel}
                      </label>
                      <span className={`font-mono ${styles.accentText}`}>{logoCfg.offsetXPct}%</span>
                    </div>
                    <input
                      id={logoOffsetXId}
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={logoCfg.offsetXPct}
                      onChange={(e) => onChangeLogoCfg({ offsetXPct: Number(e.target.value) })}
                      className={styles.rangeInput}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor={logoOffsetYId} className="text-text-sub">
                        {t.offsetYLabel}
                      </label>
                      <span className={`font-mono ${styles.accentText}`}>{logoCfg.offsetYPct}%</span>
                    </div>
                    <input
                      id={logoOffsetYId}
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={logoCfg.offsetYPct}
                      onChange={(e) => onChangeLogoCfg({ offsetYPct: Number(e.target.value) })}
                      className={styles.rangeInput}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 頁籤 3：匯出設定 */}
      {activeTab === 'export' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-text-sub">{t.exportFormatLabel}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['png', 'jpeg', 'webp'] as ExportImageFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onChangeExportCfg({ imageFormat: fmt })}
                  className={`${styles.secondaryBtn} uppercase ${
                    exportCfg.imageFormat === fmt ? styles.presetBtnActive : ''
                  }`}
                >
                  {fmt === 'jpeg' ? 'JPG' : fmt}
                </button>
              ))}
            </div>
          </div>

          {exportCfg.imageFormat !== 'png' && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <label htmlFor={exportQualityId} className="font-medium text-text-sub">
                  {t.exportQualityLabel}
                </label>
                <span className={`font-mono font-semibold ${styles.accentText}`}>
                  {Math.round(exportCfg.quality * 100)}%
                </span>
              </div>
              <input
                id={exportQualityId}
                type="range"
                min={0.5}
                max={1}
                step={0.02}
                value={exportCfg.quality}
                onChange={(e) => onChangeExportCfg({ quality: Number(e.target.value) })}
                className={styles.rangeInput}
              />
            </div>
          )}

          <div>
            <label htmlFor={exportSuffixId} className="block text-sm font-medium text-text-sub mb-1">
              {t.exportSuffixLabel}
            </label>
            <input
              id={exportSuffixId}
              type="text"
              value={exportCfg.filenameSuffix}
              onChange={(e) => onChangeExportCfg({ filenameSuffix: e.target.value })}
              placeholder={t.exportSuffixPlaceholder}
              className={styles.textInput}
            />
          </div>

          <div className="p-3 rounded-xl border border-border-glass text-xs text-text-sub leading-relaxed">
            {t.exportPdfNote}
          </div>
        </div>
      )}
    </div>
  );
}
