export const GET_PO_VALUE_MESSAGE = 'GET_PO_VALUE' as const;

export type GetPoValueMessage = {
  type: typeof GET_PO_VALUE_MESSAGE;
};

export function createGetPoValueMessage(): GetPoValueMessage {
  return {
    type: GET_PO_VALUE_MESSAGE,
  };
}

export function isGetPoValueMessage(message: unknown): message is GetPoValueMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    (message as { type?: unknown }).type === GET_PO_VALUE_MESSAGE
  );
}

export type PoLookupStatus = 'success' | 'not-found' | 'error';

export type PoLookupSuccessResponse = {
  status: 'success';
  value: string;
};

export type PoLookupNotFoundResponse = {
  status: 'not-found';
  message: string;
};

export type PoLookupErrorResponse = {
  status: 'error';
  message: string;
};

export type PoLookupResponse =
  | PoLookupSuccessResponse
  | PoLookupNotFoundResponse
  | PoLookupErrorResponse;

export function createPoLookupSuccess(value: string): PoLookupSuccessResponse {
  return {
    status: 'success',
    value,
  };
}

export function createPoLookupNotFound(message: string): PoLookupNotFoundResponse {
  return {
    status: 'not-found',
    message,
  };
}

export function createPoLookupError(message: string): PoLookupErrorResponse {
  return {
    status: 'error',
    message,
  };
}
