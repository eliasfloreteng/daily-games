const STORAGE_KEY = 'daily-games:show-experimental';

// localStorage can throw (blocked cookies, private mode, full quota). The
// setting then simply lasts for the current visit only.

export function loadShowExperimental(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveShowExperimental(value: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Not persisted.
  }
}
