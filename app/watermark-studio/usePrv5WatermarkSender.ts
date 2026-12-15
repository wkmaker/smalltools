'use client';

/**
 * usePrv5WatermarkSender.ts
 * ──────────────────────────────────────────────────────────────
 * 將加上浮水印的圖片、PDF 或批次 ZIP 透過 postMessage 跨視窗握手送往 PRV5 私密分享。
 *
 * 避開瀏覽器 Popup Blocker 設計：
 * - 在使用者點擊事件同步當下立即呼叫 window.open(PRV5_OPEN_URL, '_blank')。
 * - 同時在背景 Web Worker 平行渲染浮水印成品 File。
 * - 當「PRV5 回報 PRV5_READY」與「浮水印 File 渲染完成」兩者皆就緒時（不限先後順序），
 *   立刻以嚴格鎖定的 event.origin 送出 SMALLTOOLS_FILE 酬載。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PRV5_FILE_MESSAGE_TYPE,
  PRV5_HANDSHAKE_TIMEOUT_MS,
  PRV5_OPEN_URL,
  isTrustedPrv5Ready,
} from '@/app/screen-capture/engine';

export type Prv5ShareStatus =
  | 'idle'
  | 'waiting'
  | 'sent'
  | 'blocked'
  | 'timeout'
  | 'closed'
  | 'failed';

export function buildWatermarkPrv5Payload(file: File) {
  return {
    type: PRV5_FILE_MESSAGE_TYPE,
    source: 'smalltools' as const,
    tool: 'watermark-studio' as const,
    file,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
  };
}

export function usePrv5WatermarkSender() {
  const [status, setStatus] = useState<Prv5ShareStatus>('idle');
  const winRef = useRef<Window | null>(null);
  const readyOriginRef = useRef<string | null>(null);
  const preparedFileRef = useRef<File | null>(null);
  const sentRef = useRef(false);
  const sessionIdRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const listenerRef = useRef<((e: MessageEvent) => void) | null>(null);

  const teardown = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (closedPollRef.current) clearInterval(closedPollRef.current);
    timeoutRef.current = null;
    closedPollRef.current = null;
    if (listenerRef.current) window.removeEventListener('message', listenerRef.current);
    listenerRef.current = null;
  }, []);

  useEffect(() => teardown, [teardown]);

  const tryDispatch = useCallback(
    (sessionId: number) => {
      if (sessionId !== sessionIdRef.current || sentRef.current) return;
      const win = winRef.current;
      const origin = readyOriginRef.current;
      const file = preparedFileRef.current;
      if (!win || !origin || !file) return;

      try {
        win.postMessage(buildWatermarkPrv5Payload(file), origin);
        sentRef.current = true;
        setStatus('sent');
      } catch (err) {
        console.error('[watermark-studio] 傳送檔案至 PRV5 失敗', { size: file.size, err });
        setStatus('failed');
      }
      teardown();
    },
    [teardown]
  );

  /**
   * 必須在使用者點擊事件中同步呼叫，確保 window.open 不被瀏覽器攔截
   */
  const sendWithProducer = useCallback(
    async (produceFile: () => Promise<File | null>) => {
      teardown();
      const sessionId = ++sessionIdRef.current;
      sentRef.current = false;
      readyOriginRef.current = null;
      preparedFileRef.current = null;

      const win = window.open(PRV5_OPEN_URL, '_blank');
      if (!win) {
        winRef.current = null;
        setStatus('blocked');
        return;
      }
      winRef.current = win;
      setStatus('waiting');

      const onMessage = (event: MessageEvent) => {
        if (sessionId !== sessionIdRef.current || sentRef.current) return;
        if (!isTrustedPrv5Ready(event, winRef.current)) return;
        readyOriginRef.current = event.origin;
        tryDispatch(sessionId);
      };
      listenerRef.current = onMessage;
      window.addEventListener('message', onMessage);

      timeoutRef.current = setTimeout(() => {
        if (sessionId !== sessionIdRef.current || sentRef.current) return;
        teardown();
        setStatus('timeout');
      }, PRV5_HANDSHAKE_TIMEOUT_MS);

      closedPollRef.current = setInterval(() => {
        if (sessionId !== sessionIdRef.current || sentRef.current) return;
        if (winRef.current?.closed) {
          teardown();
          setStatus('closed');
        }
      }, 1000);

      try {
        const file = await produceFile();
        if (sessionId !== sessionIdRef.current) return;
        if (!file) {
          teardown();
          setStatus('failed');
          return;
        }
        preparedFileRef.current = file;
        tryDispatch(sessionId);
      } catch {
        if (sessionId !== sessionIdRef.current) return;
        teardown();
        setStatus('failed');
      }
    },
    [teardown, tryDispatch]
  );

  const focusPrv5 = useCallback(() => {
    if (winRef.current && !winRef.current.closed) winRef.current.focus();
  }, []);

  const resetPrv5 = useCallback(() => {
    sessionIdRef.current++;
    teardown();
    sentRef.current = false;
    readyOriginRef.current = null;
    preparedFileRef.current = null;
    winRef.current = null;
    setStatus('idle');
  }, [teardown]);

  return { status, sendWithProducer, focusPrv5, resetPrv5 };
}
