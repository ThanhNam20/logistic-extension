import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Browser from 'webextension-polyfill';
import {
  GET_PO_VALUE_MESSAGE,
  type PoLookupResponse,
} from '@src/shared/messages';

type ViewState = 'idle' | 'loading' | 'success' | 'empty' | 'error';

const TARGET_HOST = 'ae-sea.apexworkflow.com';

function isSupportedUrl(url?: string): boolean {
  if (!url) {
    return false;
  }

  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname === TARGET_HOST && parsedUrl.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function Popup() {
  const [viewState, setViewState] = useState<ViewState>('idle');
  const [poValue, setPoValue] = useState('');
  const [statusMessage, setStatusMessage] = useState('Dang tai gia tri PO...');
  const [copyMessage, setCopyMessage] = useState('');

  const loadPoValue = useCallback(async () => {
    setViewState('loading');
    setStatusMessage('Dang tai gia tri PO...');
    setCopyMessage('');

    try {
      const [activeTab] = await Browser.tabs.query({ active: true, currentWindow: true });

      if (!activeTab?.id || !isSupportedUrl(activeTab.url)) {
        setPoValue('');
        setViewState('empty');
        setStatusMessage('Extension chi hoat dong tren ae-sea.apexworkflow.com.');
        return;
      }

      const response = await Browser.tabs.sendMessage(activeTab.id, {
        type: GET_PO_VALUE_MESSAGE,
      }) as PoLookupResponse;

      if (response?.status === 'success' && response.value) {
        setPoValue(response.value);
        setViewState('success');
        setStatusMessage('Da doc duoc gia tri PO tu bang PO Info.');
        return;
      }

      if (response?.status === 'not-found') {
        setPoValue('');
        setViewState('empty');
        setStatusMessage(response.message ?? 'Khong tim thay gia tri PO.');
        return;
      }

      setPoValue('');
      setViewState('error');
      setStatusMessage(response?.message ?? 'Khong the doc gia tri PO tu trang hien tai.');
    } catch (error) {
      console.error('Failed to fetch PO value', error);
      setPoValue('');
      setViewState('error');
      setStatusMessage('Khong the ket noi voi content script tren tab hien tai.');
    }
  }, []);

  useEffect(() => {
    void loadPoValue();
  }, [loadPoValue]);

  useEffect(() => {
    if (!copyMessage) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setCopyMessage('');
    }, 1800);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [copyMessage]);

  const canCopy = viewState === 'success' && Boolean(poValue);

  const valueCardClasses = useMemo(() => {
    const baseClasses = 'rounded-2xl border p-4 shadow-sm';

    if (viewState === 'success') {
      return `${baseClasses} border-emerald-300 bg-emerald-50`;
    }

    if (viewState === 'error') {
      return `${baseClasses} border-rose-300 bg-rose-50`;
    }

    return `${baseClasses} border-stone-200 bg-stone-50`;
  }, [viewState]);

  const handleCopy = useCallback(async () => {
    if (!poValue) {
      return;
    }

    try {
      await navigator.clipboard.writeText(poValue);
      setCopyMessage('Da copy gia tri PO.');
    } catch (error) {
      console.error('Failed to copy PO value', error);
      setCopyMessage('Copy that bai. Thu lai giup minh.');
    }
  }, [poValue]);

  return (
    <div className="min-h-full bg-[linear-gradient(180deg,#fffdf8_0%,#f4efe2_100%)] text-stone-900">
      <div className="flex min-h-full flex-col gap-4 p-4">
        <header className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-700">
            PO Capture
          </p>
          <h1 className="text-xl font-semibold">PO Info</h1>
          <p className="text-sm text-stone-600">
            Doc gia tri tu cot <code>#PO</code> tren ae-sea.apexworkflow.com.
          </p>
        </header>

        <section className={valueCardClasses}>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
            Current Value
          </p>
          <div className="mt-3 rounded-xl bg-white/80 p-3 ring-1 ring-black/5">
            <p className="break-all font-mono text-sm leading-6 text-stone-900">
              {poValue || 'Chua co gia tri PO de hien thi.'}
            </p>
          </div>
          <p className="mt-3 text-sm text-stone-600">{statusMessage}</p>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => void loadPoValue()}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!canCopy}
            className="rounded-xl bg-stone-900 px-3 py-2 text-sm font-medium text-white transition enabled:hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            Copy
          </button>
        </div>

        <footer className="min-h-5 text-sm text-stone-600">
          {copyMessage}
        </footer>
      </div>
    </div>
  );
}
