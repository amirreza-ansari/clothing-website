import type { StateStorage } from "zustand/middleware";

/** Keep the current session usable when the browser blocks persistent storage. */
export const browserStorage: StateStorage = {
  getItem(name) { try { return localStorage.getItem(name); } catch { return null; } },
  setItem(name, value) { try { localStorage.setItem(name, value); } catch { /* Store remains in memory. */ } },
  removeItem(name) { try { localStorage.removeItem(name); } catch { /* Storage may be disabled. */ } },
};
