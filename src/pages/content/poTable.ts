const TABLE_WRAPPER_SELECTOR = '.po-info-wrapper';
const TABLE_HEADER_SELECTOR = '.el-table__header-wrapper th .cell';
const TABLE_ROW_SELECTOR = '.el-table__body-wrapper tbody tr';
const DEFAULT_PO_COLUMN_INDEX = 1;

function normalizeCellText(text: string | null | undefined): string {
  return text?.replace(/\s+/g, ' ').trim() ?? '';
}

function getPoColumnIndex(wrapper: ParentNode): number {
  const headerCells = wrapper.querySelectorAll<HTMLElement>(TABLE_HEADER_SELECTOR);
  const poHeaderIndex = Array.from(headerCells).findIndex((cell) => {
    return normalizeCellText(cell.textContent) === 'PO#';
  });

  return poHeaderIndex >= 0 ? poHeaderIndex : DEFAULT_PO_COLUMN_INDEX;
}

function getPoValuesFromWrapper(wrapper: HTMLElement): string[] {
  const poColumnIndex = getPoColumnIndex(wrapper);
  const rows = wrapper.querySelectorAll<HTMLTableRowElement>(TABLE_ROW_SELECTOR);
  const values: string[] = [];

  for (const row of rows) {
    const poCell = row.querySelectorAll<HTMLTableCellElement>('td')[poColumnIndex];
    const value = normalizeCellText(poCell?.textContent);

    if (value) {
      values.push(value);
    }
  }

  return values;
}

export function getUniquePoValues(root: ParentNode = document): string[] {
  const wrappers = root.querySelectorAll<HTMLElement>(TABLE_WRAPPER_SELECTOR);
  const uniqueValues = new Set<string>();

  for (const wrapper of wrappers) {
    for (const value of getPoValuesFromWrapper(wrapper)) {
      uniqueValues.add(value);
    }
  }

  return Array.from(uniqueValues);
}
