import Browser from 'webextension-polyfill';
import { isSupportedUrl } from '@src/shared/extension';
import {
  createGetPoValueMessage,
  type PoLookupResponse,
} from '@src/shared/messages';

export type PopupViewState = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export type PopupLookupState = {
  viewState: PopupViewState;
  poValue: string;
  statusMessage: string;
};

const LOADING_MESSAGE = 'Dang tai gia tri PO...';
const UNSUPPORTED_URL_MESSAGE = 'Extension chi hoat dong tren ae-sea.apexworkflow.com.';
const SUCCESS_MESSAGE = 'Da doc duoc gia tri PO tu bang PO Info.';
const FALLBACK_NOT_FOUND_MESSAGE = 'Khong tim thay gia tri PO.';
const FALLBACK_ERROR_MESSAGE = 'Khong the doc gia tri PO tu trang hien tai.';
const CONNECTION_ERROR_MESSAGE = 'Khong the ket noi voi content script tren tab hien tai.';

export function createLoadingLookupState(): PopupLookupState {
  return {
    viewState: 'loading',
    poValue: '',
    statusMessage: LOADING_MESSAGE,
  };
}

function createEmptyLookupState(statusMessage: string): PopupLookupState {
  return {
    viewState: 'empty',
    poValue: '',
    statusMessage,
  };
}

function createErrorLookupState(statusMessage: string): PopupLookupState {
  return {
    viewState: 'error',
    poValue: '',
    statusMessage,
  };
}

function mapPoLookupResponse(response: PoLookupResponse | undefined): PopupLookupState {
  if (response?.status === 'success') {
    return {
      viewState: 'success',
      poValue: response.value,
      statusMessage: SUCCESS_MESSAGE,
    };
  }

  if (response?.status === 'not-found') {
    return createEmptyLookupState(response.message || FALLBACK_NOT_FOUND_MESSAGE);
  }

  return createErrorLookupState(response?.message || FALLBACK_ERROR_MESSAGE);
}

export async function fetchCurrentTabPoValue(): Promise<PopupLookupState> {
  const [activeTab] = await Browser.tabs.query({ active: true, currentWindow: true });

  if (!activeTab?.id || !isSupportedUrl(activeTab.url)) {
    return createEmptyLookupState(UNSUPPORTED_URL_MESSAGE);
  }

  try {
    const response = await Browser.tabs.sendMessage(activeTab.id, createGetPoValueMessage()) as PoLookupResponse;
    return mapPoLookupResponse(response);
  } catch (error) {
    console.error('Failed to fetch PO value', error);
    return createErrorLookupState(CONNECTION_ERROR_MESSAGE);
  }
}
