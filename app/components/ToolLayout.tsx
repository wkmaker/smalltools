/**
 * ToolLayout.tsx
 * ──────────────────────────────────────────────────────────────
 * 全站工具頁面共用佈局元件（純 Tailwind v4 實作）
 *
 * Props:
 *   title        - 主標題（中文，會轉大寫）
 *   subtitle     - 英文副標題（會轉大寫）
 *   description  - 頁面描述文字
 *   accentColor  - 工具主題色（CSS color 字串，如 '#0077ff'）
 *   accentGlow   - 光暈色（rgba 字串，如 'rgba(0,119,255,0.6)'）
 *   children     - 工具主體內容
 *
 * 特性：
 *   - 玻璃擬物化外容器（backdrop-blur、border、shadow）
 *   - 左上角返回按鈕（absolute，hover 變主題色）
 *   - 主標題 + 下方動態彩色發光線條（animate-glow-pulse）
 *   - 副標題、描述文字
 *   - 響應式（手機版 padding 收縮、返回按鈕 static）
 */

'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from '@/app/components/ThemeToggle';
import { CATEGORIES } from '@/app/config/tools';
import { generateBreadcrumbSchema, type BreadcrumbItem } from '@/app/utils/breadcrumbSchema';
import { safeLocalStorage, safeSessionStorage } from '@/app/utils/storage';
import { version as appVersion } from '@/package.json';

export type { BreadcrumbItem };

interface ToolLayoutProps {
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;   // e.g. '#0077ff'
  accentGlow: string;    // e.g. 'rgba(0,119,255,0.6)'
  hideHeader?: boolean;  // 若為 true，隱藏上方標題與描述段落
  hideFooter?: boolean;  // 若為 true，隱藏下方頁尾贊助連結
  hideThemeToggle?: boolean; // 若為 true，隱藏右上角獨立 ThemeToggle
  compactBackBtn?: boolean;  // 若為 true，返回按鈕僅顯示 ICON
  backHref?: string;         // 自訂返回按鈕連結 (例如 '/hourly-rate-calculator/')
  backTitle?: string;        // 自訂返回按鈕提示字彙 (title / aria-label)
  backText?: string;         // 自訂返回按鈕顯示文案
  onBackClick?: (e: React.MouseEvent) => void; // 自訂點擊返回按鈕事件
  containerClassName?: string; // 可選傳入自訂外容器 class
  langSwitchHref?: string;     // 自訂中英文切換連結 (未提供時自動依路由推導)
  langSwitchLabel?: string;    // 自訂中英文切換按鈕文字
  hideLangToggle?: boolean;    // 若為 true，隱藏語系切換按鈕
  extraHeaderControls?: React.ReactNode; // 可選傳入頂欄右側自訂按鈕組
  extraFooterContent?: React.ReactNode;  // 可選傳入頁尾贊助旁邊自訂補充內容
  breadcrumbs?: BreadcrumbItem[]; // 自訂或覆寫麵包屑階層
  children: React.ReactNode;
}

export default function ToolLayout({
  title,
  subtitle,
  description,
  accentColor,
  accentGlow,
  hideHeader = false,
  hideFooter = false,
  hideThemeToggle = false,
  compactBackBtn = false,
  backHref: customBackHref,
  backTitle,
  backText,
  onBackClick,
  containerClassName = '',
  langSwitchHref: customLangSwitchHref,
  langSwitchLabel: customLangSwitchLabel,
  hideLangToggle = false,
  extraHeaderControls,
  extraFooterContent,
  breadcrumbs: customBreadcrumbs,
  children,
}: ToolLayoutProps) {
  const pathname = usePathname();
  const isEn = pathname ? pathname.includes('/en/') || pathname.endsWith('/en') : false;
  const cleanPath = pathname ? pathname.replace(/^\/|\/$/g, '').replace(/\/en$/, '') : '';
  const defaultBackHref = isEn
    ? (cleanPath ? `/en/#tool-${cleanPath}` : '/en/')
    : (cleanPath ? `/#tool-${cleanPath}` : '/');
  const targetBackHref = customBackHref || defaultBackHref;

  // 1. 自動推導或設定語系切換路徑
  const resolvedLangSwitchHref = useMemo(() => {
    if (hideLangToggle) return null;
    if (customLangSwitchHref) return customLangSwitchHref;
    if (!pathname) return null;

    if (pathname === '/' || pathname === '') return '/en/';
    if (pathname === '/en' || pathname === '/en/') return '/';

    if (isEn) {
      const zhPath = pathname.replace(/\/en\/?$/, '/');
      return zhPath.endsWith('/') ? zhPath : `${zhPath}/`;
    } else {
      const trimmed = pathname.replace(/\/$/, '');
      return `${trimmed}/en/`;
    }
  }, [hideLangToggle, customLangSwitchHref, pathname, isEn]);

  const resolvedLangSwitchLabel = customLangSwitchLabel || (isEn ? '繁體中文' : 'English');

  // 1. 動態解析所屬分類、階層麵包屑 (Breadcrumbs) 與同分類相關工具
  const matchedCategory = useMemo(
    () =>
      CATEGORIES.find((cat) =>
        cat.tools.some((t) => {
          const rootHref = t.href.replace(/^\/|\/$/g, '');
          return cleanPath === rootHref || cleanPath.startsWith(`${rootHref}/`);
        })
      ),
    [cleanPath]
  );

  const relatedTools = useMemo(() => {
    if (!matchedCategory) return [];
    const currentSlug = cleanPath.split('/')[0];
    return matchedCategory.tools
      .filter((t) => !t.isExternal && t.href.replace(/^\/|\/$/g, '') !== currentSlug)
      .slice(0, 4);
  }, [matchedCategory, cleanPath]);

  const resolvedBreadcrumbs: BreadcrumbItem[] = useMemo(() => {
    if (customBreadcrumbs && customBreadcrumbs.length > 0) {
      return customBreadcrumbs;
    }
    const homeItem: BreadcrumbItem = {
      name: isEn ? 'Home' : '首頁',
      url: isEn ? '/en/' : '/',
    };

    const items: BreadcrumbItem[] = [homeItem];

    if (matchedCategory) {
      items.push({
        name: isEn ? matchedCategory.labelEn : matchedCategory.label,
        url: isEn ? `/en/?category=${matchedCategory.id}` : `/?category=${matchedCategory.id}`,
      });
    }

    items.push({
      name: title,
      url: pathname || (isEn ? `/${cleanPath}/en/` : `/${cleanPath}/`),
    });

    return items;
  }, [customBreadcrumbs, isEn, matchedCategory, cleanPath, title, pathname]);

  // 2. 記錄最近造訪工具至 LocalStorage (供首頁最近使用工作台存取)
  useEffect(() => {
    if (typeof window === 'undefined' || !cleanPath) return;
    try {
      const storageKey = 'smalltools_recent_tools';
      const raw = safeLocalStorage.getItem(storageKey);
      let recents: string[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            recents = parsed.filter((h): h is string => typeof h === 'string');
          }
        } catch {}
      }
      const toolHref = `/${cleanPath.split('/')[0]}/`;
      if (toolHref && toolHref !== '//') {
        recents = [toolHref, ...recents.filter((h) => h !== toolHref)].slice(0, 8);
        safeLocalStorage.setItem(storageKey, JSON.stringify(recents));
      }
    } catch (e) {}
  }, [cleanPath]);

  return (
    /*
     * 最外層玻璃容器
     * - flex flex-col 明確指定垂直堆疊，確保 description 在 children 之上
     * - max-w-[90%] → 對應原版 glass-container max-width: 90%
     * - padding 對應原版 3.5rem 3rem
     */
    <div
      className={`
        tool-layout-container
        relative z-[1] w-full max-w-[90%] mx-auto
        flex flex-col
        bg-surface-glass border border-border-glass rounded-3xl
        backdrop-blur-[24px] [-webkit-backdrop-filter:blur(24px)]
        shadow-[var(--glass-shadow)]
        px-12 pt-16 pb-14
        max-md:pt-20 max-sm:px-5 max-sm:pt-20 max-sm:pb-10
        max-[768px]:max-w-[98%]
        transition-[max-width,width,padding,margin,border-radius] duration-500 ease-in-out
        ${containerClassName}
      `}
    >
      {/* ── Schema.org BreadcrumbList 結構化資料 ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateBreadcrumbSchema(resolvedBreadcrumbs)),
        }}
      />

      {/* ── 亮暗模式切換與頂欄右側功能按鈕組 ── */}
      <div className="absolute top-6 right-6 z-[20] flex items-center gap-2 max-sm:top-4 max-sm:right-4 max-sm:gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('open-command-palette'));
            }
          }}
          title={isEn ? 'Search tools (Cmd+K / Ctrl+K)' : '搜尋小工具 (Cmd+K / Ctrl+K)'}
          aria-label={isEn ? 'Search tools (Cmd+K / Ctrl+K)' : '搜尋小工具 (Cmd+K / Ctrl+K)'}
          className="inline-flex items-center justify-center gap-1.5 px-3 max-sm:w-[42px] max-sm:px-0 h-[42px] rounded-xl bg-black/[.04] dark:bg-white/[.06] border border-black/10 dark:border-white/10 backdrop-blur-md text-text-sub hover:text-text-main hover:bg-black/[.08] dark:hover:bg-white/[.08] hover:border-black/20 dark:hover:border-white/20 transition-all text-xs font-medium cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width={14} height={14} fill="currentColor">
            <path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5S11.99 14 9.5 14z" />
          </svg>
          <span className="hidden sm:inline">{isEn ? 'Search' : '搜尋'}</span>
          <kbd className="hidden sm:inline px-1.5 py-0.5 text-xs font-mono rounded bg-black/[.04] dark:bg-white/[.08] border border-black/10 dark:border-white/10 text-text-sub">
            ⌘K
          </kbd>
        </button>
        {resolvedLangSwitchHref && !extraHeaderControls && (
          <Link
            href={resolvedLangSwitchHref}
            prefetch={false}
            title={isEn ? 'Switch to Traditional Chinese' : '切換至英文版'}
            aria-label={isEn ? 'Switch to Traditional Chinese' : '切換至英文版'}
            className="relative inline-flex items-center justify-center gap-1.5 h-[42px] px-3.5 max-sm:px-2.5 text-xs font-semibold rounded-xl bg-black/[.04] dark:bg-white/[.06] border border-black/10 dark:border-white/10 text-text-sub hover:text-text-main hover:bg-black/[.08] dark:hover:bg-white/[.08] hover:border-black/20 dark:hover:border-white/20 backdrop-blur-md transition-all duration-300 ease-out hover:scale-105 active:scale-95 select-none"
          >
            <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span className="max-sm:hidden">{resolvedLangSwitchLabel}</span>
            <span className="hidden max-sm:inline font-bold">{isEn ? '中' : 'EN'}</span>
          </Link>
        )}
        {extraHeaderControls}
        {!hideThemeToggle && <ThemeToggle className="max-sm:w-[42px] max-sm:px-0" />}
      </div>

      {/* ── 返回按鈕 ── */}
      <Link
        href={targetBackHref}
        prefetch={false}
        title={backTitle || backText || (isEn ? 'Back to Home' : '返回首頁')}
        aria-label={backTitle || backText || (isEn ? 'Back to Home' : '返回首頁')}
        onClick={(e) => {
          if (onBackClick) {
            e.preventDefault();
            onBackClick(e);
            return;
          }
          if (typeof window !== 'undefined' && pathname) {
            safeSessionStorage.setItem('lastVisitedTool', pathname);
          }
          if (typeof document !== 'undefined' && document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        }}
        className={`
          tool-back-btn
          absolute top-6 left-6 z-[11]
          inline-flex items-center gap-1.5 text-xs font-semibold
          h-[42px] rounded-xl
          ${compactBackBtn ? 'w-[42px] px-0 justify-center' : 'px-3.5 max-sm:w-[42px] max-sm:px-0 max-sm:justify-center'}
          bg-white/[.06] border border-white/10 backdrop-blur-md
          text-text-sub no-underline select-none
          transition-all duration-300 ease-out
          hover:text-text-main hover:border-[var(--tool-accent)] hover:bg-white/[.08]
          hover:shadow-[0_0_12px_var(--tool-glow)]
          hover:scale-105 active:scale-95
          w-fit self-start
          max-sm:top-4 max-sm:left-4
        `}
        style={
          {
            '--tool-accent': accentColor,
            '--tool-glow': accentGlow,
          } as React.CSSProperties
        }
      >
        <svg viewBox="0 0 24 24" width={16} height={16} fill="currentColor"
          className="transition-transform duration-300 group-hover:-translate-x-1 flex-shrink-0">
          <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
        </svg>
        {!compactBackBtn && <span className="max-sm:hidden">{backText || (isEn ? 'Back to Home' : '返回首頁')}</span>}
      </Link>

      {/* ── 主標題 + 描述 (若 hideHeader 為 false 則渲染) ── */}
      {!hideHeader && (
        <>
          {/* ── 階層麵包屑導航列 ── */}
          <nav
            aria-label="Breadcrumb"
            className="tool-breadcrumb flex items-center justify-center gap-x-1.5 gap-y-1 text-xs text-text-sub mb-3 flex-wrap select-none leading-relaxed text-center"
          >
            {resolvedBreadcrumbs.map((crumb, idx) => {
              const isLast = idx === resolvedBreadcrumbs.length - 1;
              return (
                <div key={crumb.url + idx} className="inline-flex items-center gap-1.5 max-w-full">
                  {idx > 0 && (
                    <svg
                      viewBox="0 0 24 24"
                      width={12}
                      height={12}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-text-sub/40 flex-shrink-0"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  )}
                  {isLast ? (
                    <span className="font-medium text-text-main break-words" aria-current="page">
                      {crumb.name}
                    </span>
                  ) : (
                    <Link
                      href={crumb.url}
                      prefetch={false}
                      className="hover:text-text-main transition-colors no-underline text-text-sub inline-flex items-center gap-1 py-0.5"
                    >
                      {idx === 0 && (
                        <svg viewBox="0 0 24 24" width={13} height={13} fill="currentColor" className="flex-shrink-0">
                          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                        </svg>
                      )}
                      <span>{crumb.name}</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="text-center mb-2 mt-1">
            <h1 className="tool-title font-light text-[2.2rem] tracking-[6px] text-text-main uppercase">
              {title}
            </h1>
            <div
              className="w-[80px] h-[2px] mx-auto mt-3 mb-3 animate-glow-pulse"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentGlow}, transparent)`,
                boxShadow: `0 0 8px ${accentGlow}`,
              }}
            />
          </div>

          <p className="tool-subtitle text-sm text-text-sub font-medium tracking-[2px] text-center mt-0 mb-6 uppercase">
            {subtitle}
          </p>

          <p className="tool-description w-full max-w-[800px] self-center text-base font-normal leading-relaxed text-text-sub text-center mb-10">
            {description}
          </p>
        </>
      )}

      {/* ── 工具主體內容（在描述文字之後垂直堆疊） ── */}
      <div className="w-full">
        {children}
      </div>

      {/* ── 同分類相關工具推薦（提升內部連結與跨工具探索） ── */}
      {!hideFooter && matchedCategory && relatedTools.length > 0 && (
        <aside
          aria-label={isEn ? 'Related Tools' : '同分類推薦工具'}
          className="mt-12 pt-8 border-t border-black/10 dark:border-white/[.08] w-full"
        >
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <h2 className="text-sm font-semibold text-text-main inline-flex items-center gap-2 tracking-wide">
              {matchedCategory.icon}
              <span>
                {isEn
                  ? `More in ${matchedCategory.labelEn}`
                  : `更多${matchedCategory.label}工具`}
              </span>
            </h2>
            <Link
              href={isEn ? `/en/?category=${matchedCategory.id}` : `/?category=${matchedCategory.id}`}
              prefetch={false}
              className="text-xs font-medium text-text-sub hover:text-text-main transition-colors no-underline inline-flex items-center gap-1"
            >
              <span>{isEn ? 'View all' : '查看全部'}</span>
              <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {relatedTools.map((tool) => (
              <Link
                key={tool.href}
                href={isEn ? tool.hrefEn : tool.href}
                prefetch={false}
                className="group flex items-start gap-3 p-3.5 rounded-2xl bg-black/[.03] dark:bg-white/[.04] border border-black/10 dark:border-white/10 hover:bg-black/[.06] dark:hover:bg-white/[.08] hover:border-black/20 dark:hover:border-white/25 transition-all no-underline"
              >
                <div className="mt-0.5 shrink-0">{tool.svg}</div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-text-main group-hover:underline truncate">
                    {isEn ? tool.nameEn : tool.name}
                  </div>
                  <p className="text-xs text-text-sub mt-1 line-clamp-2 leading-relaxed">
                    {isEn ? tool.descriptionEn : tool.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </aside>
      )}

      {/* ── 頁尾贊助與自訂連結 (可透過 hideFooter 隱藏) ── */}
      {!hideFooter && (
        <div className="tool-layout-footer mt-12 pt-5 border-t border-white/[.06] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-text-sub">
          <div className="flex items-center gap-2">
            <span>{isEn ? 'Enjoying this tool?' : '喜歡這個小工具嗎？'}</span>
            <a
              href="https://donate.stripe.com/fZufZh4sI3xf4KheFc3ZK00?client_reference_id=smalltools"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-pink-400 hover:text-pink-300 hover:underline font-medium transition-colors"
            >
              <svg viewBox="0 0 24 24" width={12} height={12} fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              {isEn ? 'Sponsor the Author' : '贊助支持作者'}
            </a>
          </div>
          {extraFooterContent && (
            <>
              <span className="text-white/20 hidden sm:inline">•</span>
              <div className="flex items-center gap-1.5">{extraFooterContent}</div>
            </>
          )}
          <span className="text-white/20 hidden sm:inline">•</span>
          <a
            href="https://github.com/wkmaker/smalltools"
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub Repository"
            aria-label="GitHub Repository"
            className="inline-flex items-center gap-1.5 text-text-sub hover:text-text-main transition-colors no-underline font-medium"
          >
            <svg viewBox="0 0 24 24" width={13} height={13} fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>GitHub</span>
          </a>
          <span className="text-white/20 hidden sm:inline">•</span>
          <Link
            href={isEn ? '/privacy/en/' : '/privacy/'}
            className="text-text-sub hover:text-text-main transition-colors no-underline font-medium"
          >
            {isEn ? 'Privacy' : '隱私權說明'}
          </Link>
          <span className="text-white/20 hidden sm:inline">•</span>
          <span className="font-mono opacity-60">v{appVersion}</span>
        </div>
      )}
    </div>
  );
}
