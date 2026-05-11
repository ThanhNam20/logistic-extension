import Browser from 'webextension-polyfill';
import {
  GET_PO_VALUE_MESSAGE,
  type GetPoValueMessage,
  type PoLookupResponse,
} from '@src/shared/messages';

const TABLE_WRAPPER_SELECTOR = '.po-info-wrapper';
const TABLE_HEADER_SELECTOR = '.el-table__header-wrapper th .cell';
const TABLE_ROW_SELECTOR = '.el-table__body-wrapper tbody tr';
const POLL_ATTEMPTS = 8;
const POLL_DELAY_MS = 400;

function normalizeCellText(text: string | null | undefined): string {
  return text?.replace(/\s+/g, ' ').trim() ?? '';
}

function getPoColumnIndex(wrapper: Element): number {
  const headerCells = wrapper.querySelectorAll<HTMLElement>(TABLE_HEADER_SELECTOR);
  const poHeaderIndex = Array.from(headerCells).findIndex((cell) => {
    return normalizeCellText(cell.textContent) === 'PO#';
  });

  return poHeaderIndex >= 0 ? poHeaderIndex : 1;
}

/**
 * Modified to collect ALL PO values into a single space-separated string
 */
function getPoValuesFromTable(): string | null {
  const wrappers = document.querySelectorAll<HTMLElement>(TABLE_WRAPPER_SELECTOR);
  const poSet = new Set<string>(); // Use a Set to avoid duplicate POs

  for (const wrapper of wrappers) {
    const poColumnIndex = getPoColumnIndex(wrapper);
    const rows = wrapper.querySelectorAll<HTMLTableRowElement>(TABLE_ROW_SELECTOR);

    for (const row of rows) {
      const poCell = row.querySelectorAll<HTMLTableCellElement>('td')[poColumnIndex];
      const value = normalizeCellText(poCell?.textContent);

      if (value) {
        poSet.add(value);
      }
    }
  }

  // Convert Set back to array and join with a space
  return poSet.size > 0 ? Array.from(poSet).join(' ') : null;
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

async function resolvePoValue(): Promise<PoLookupResponse> {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const value = getPoValuesFromTable(); // Calls the updated plural function

    if (value) {
      return {
        status: 'success',
        value,
      };
    }

    if (attempt < POLL_ATTEMPTS - 1) {
      await wait(POLL_DELAY_MS);
    }
  }

  return {
    status: 'not-found',
    message: 'Khong tim thay gia tri PO trong bang PO Info.',
  };
}

Browser.runtime.onMessage.addListener((message: unknown) => {
  const request = message as GetPoValueMessage;

  if (request?.type !== GET_PO_VALUE_MESSAGE) {
    return undefined;
  }

  return resolvePoValue().catch((error) => {
    console.error('Failed to resolve PO value', error);

    return {
      status: 'error',
      message: 'Khong doc duoc du lieu PO tren trang hien tai.',
    } satisfies PoLookupResponse;
  });
});

console.log('content script loaded');
