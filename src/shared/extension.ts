export const TARGET_ORIGIN = 'https://ae-sea.apexworkflow.com';

export function isSupportedUrl(url?: string): boolean {
  if (!url) {
    return false;
  }

  try {
    return new URL(url).origin === TARGET_ORIGIN;
  } catch {
    return false;
  }
}
