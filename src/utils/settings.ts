const EXPERIMENTAL_KEY = 'daily-games:show-experimental';
const PAPER_KEY = 'daily-games:paper-mode';

// localStorage can throw (blocked cookies, private mode, full quota). The
// setting then simply lasts for the current visit only.

function load(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === 'true';
  } catch {
    return fallback;
  }
}

function save(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Not persisted.
  }
}

export const loadShowExperimental = () => load(EXPERIMENTAL_KEY, false);
export const saveShowExperimental = (value: boolean) => save(EXPERIMENTAL_KEY, value);

export const loadPaperMode = () => load(PAPER_KEY, false);
export const savePaperMode = (value: boolean) => save(PAPER_KEY, value);
