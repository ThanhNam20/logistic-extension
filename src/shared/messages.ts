export const GET_PO_VALUE_MESSAGE = 'GET_PO_VALUE' as const;

export type GetPoValueMessage = {
  type: typeof GET_PO_VALUE_MESSAGE;
};

export type PoLookupStatus = 'success' | 'not-found' | 'error';

export type PoLookupResponse = {
  status: PoLookupStatus;
  value?: string;
  message?: string;
};
