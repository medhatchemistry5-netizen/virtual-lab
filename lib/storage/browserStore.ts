const STORAGE_EVENT = "virtual-lab:storage-updated";

export function readBrowserSnapshot(key: string) {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(key) ?? "";
}

export function subscribeToBrowserSnapshot(key: string, callback: () => void) {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) callback();
  };
  const onLocalUpdate = (event: Event) => {
    if (event instanceof CustomEvent && event.detail === key) callback();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(STORAGE_EVENT, onLocalUpdate);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORAGE_EVENT, onLocalUpdate);
  };
}

export function writeBrowserSnapshot(key: string, value: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, value);
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: key }));
}
