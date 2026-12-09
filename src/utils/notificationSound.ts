// Web Audio iOS-style notification chime & Browser Push Notification helpers

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore autoplay resume rejection before direct gesture
    });
  }
}

export function playNotificationChime(variant: 'default' | 'urgent' | 'success' = 'default'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerTones = () => {
    const now = ctx.currentTime;
    const notes =
      variant === 'urgent'
        ? [
            { freq: 880, start: 0, dur: 0.16, gain: 0.32 },
            { freq: 1174.66, start: 0.12, dur: 0.2, gain: 0.35 },
            { freq: 880, start: 0.27, dur: 0.2, gain: 0.28 },
          ]
        : variant === 'success'
          ? [
              { freq: 587.33, start: 0, dur: 0.16, gain: 0.28 },
              { freq: 880, start: 0.1, dur: 0.3, gain: 0.32 },
            ]
          : [
              // Crisp iOS Tri-tone inspired chime (G5 -> B5 -> D6)
              { freq: 783.99, start: 0, dur: 0.17, gain: 0.26 },
              { freq: 987.77, start: 0.09, dur: 0.19, gain: 0.3 },
              { freq: 1174.66, start: 0.18, dur: 0.38, gain: 0.28 },
            ];

    notes.forEach((n) => {
      try {
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const harmGain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);

        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(n.freq * 2, now + n.start);

        gainNode.gain.setValueAtTime(0.0001, now + n.start);
        gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.014);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

        harmGain.gain.setValueAtTime(0.0001, now + n.start);
        harmGain.gain.exponentialRampToValueAtTime(n.gain * 0.28, now + n.start + 0.014);
        harmGain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur * 0.85);

        osc.connect(gainNode);
        harmonic.connect(harmGain);
        gainNode.connect(ctx.destination);
        harmGain.connect(ctx.destination);

        osc.start(now + n.start);
        harmonic.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.03);
        harmonic.stop(now + n.start + n.dur + 0.03);
      } catch {
        // Ignore audio scheduling error
      }
    });
  };

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(triggerTones)
      .catch(() => {
        // Browsers block audio before first user gesture
      });
  } else {
    triggerTones();
  }
}

export type BrowserNotificationPermissionState = NotificationPermission | 'unsupported';

const BROWSER_PUSH_STORAGE_KEY = 'mdt_browser_push_enabled';

export function getBrowserPushEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(BROWSER_PUSH_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setBrowserPushEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BROWSER_PUSH_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota/privacy mode error
  }
}

export function isBrowserNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): BrowserNotificationPermissionState {
  if (!isBrowserNotificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermissionState> {
  if (!isBrowserNotificationsSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function showBrowserNotification(params: {
  title: string;
  body: string;
  tag?: string;
  icon?: string;
  onlyWhenBackground?: boolean;
  onClick?: () => void;
}): boolean {
  if (!isBrowserNotificationsSupported()) return false;
  if (!getBrowserPushEnabled()) return false;
  if (Notification.permission !== 'granted') return false;

  const onlyBg = params.onlyWhenBackground ?? true;
  if (onlyBg && typeof document !== 'undefined') {
    const isWindowActive = !document.hidden && document.hasFocus();
    if (isWindowActive) return false;
  }

  try {
    const notification = new Notification(params.title, {
      body: params.body,
      tag: params.tag,
      icon: params.icon || '/favicon.ico',
      dir: 'auto',
    });
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore focus restriction
      }
      params.onClick?.();
      notification.close();
    };
    window.setTimeout(() => {
      try {
        notification.close();
      } catch {
        // Ignore
      }
    }, 8000);
    return true;
  } catch {
    return false;
  }
}
