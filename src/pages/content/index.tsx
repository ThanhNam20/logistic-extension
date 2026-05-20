import Browser from 'webextension-polyfill';
import {
  createPoLookupError,
  isGetPoValueMessage,
  type PoLookupResponse,
} from '@src/shared/messages';
import { resolvePoValue } from '@pages/content/poLookup';

const LOOKUP_ERROR_MESSAGE = 'Khong doc duoc du lieu PO tren trang hien tai.';

Browser.runtime.onMessage.addListener((message: unknown) => {
  if (!isGetPoValueMessage(message)) {
    return undefined;
  }

  return resolvePoValue().catch((error) => {
    console.error('Failed to resolve PO value', error);

    return createPoLookupError(LOOKUP_ERROR_MESSAGE) satisfies PoLookupResponse;
  });
});
