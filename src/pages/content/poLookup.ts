import {
  createPoLookupNotFound,
  createPoLookupSuccess,
  type PoLookupResponse,
} from '@src/shared/messages';
import { getUniquePoValues } from '@pages/content/poTable';

const POLL_ATTEMPTS = 8;
const POLL_DELAY_MS = 400;
const NOT_FOUND_MESSAGE = 'Khong tim thay gia tri PO trong bang PO Info.';

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

export async function resolvePoValue(): Promise<PoLookupResponse> {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const values = getUniquePoValues();

    if (values.length > 0) {
      return createPoLookupSuccess(values.join(' '));
    }

    if (attempt < POLL_ATTEMPTS - 1) {
      await wait(POLL_DELAY_MS);
    }
  }

  return createPoLookupNotFound(NOT_FOUND_MESSAGE);
}
