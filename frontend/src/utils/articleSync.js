const CHANNEL_NAME = 'esportwiki_articles_sync';
const STORAGE_KEY = 'esportwiki_articles_updated_at';

/**
 * Memberi sinyal ke tab lain (termasuk halaman awal) bahwa daftar artikel publik telah berubah.
 */
export function notifyArticlesUpdated() {
  const ts = Date.now().toString();
  try {
    localStorage.setItem(STORAGE_KEY, ts);
  } catch (_) {}

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'ARTICLES_UPDATED', timestamp: ts });
      ch.close();
    } catch (_) {}
  }
}

/**
 * Berlangganan pembaruan artikel realtime (lintas tab & focus/polling).
 * Mengembalikan fungsi cleanup untuk dilepas saat unmount.
 */
export function subscribeArticlesUpdated(onUpdate, pollIntervalMs = 3000) {
  let channel = null;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data?.type === 'ARTICLES_UPDATED') {
          onUpdate();
        }
      };
    } catch (_) {}
  }

  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY) {
      onUpdate();
    }
  };

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      onUpdate();
    }
  };

  const handleFocus = () => {
    onUpdate();
  };

  window.addEventListener('storage', handleStorage);
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('focus', handleFocus);

  const intervalId = setInterval(() => {
    if (document.visibilityState === 'visible') {
      onUpdate();
    }
  }, pollIntervalMs);

  return () => {
    if (channel) {
      try {
        channel.close();
      } catch (_) {}
    }
    window.removeEventListener('storage', handleStorage);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('focus', handleFocus);
    clearInterval(intervalId);
  };
}
