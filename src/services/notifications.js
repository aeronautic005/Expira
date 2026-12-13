import { Platform } from 'react-native';
import { EXPIRY_STATUS, getDaysRemaining, parseLocalDate } from '../utils/expiry';

let nativeNotifications = null;

function getNativeNotifications() {
  if (Platform.OS === 'web') return null;
  if (!nativeNotifications) {
    nativeNotifications = require('expo-notifications');
    nativeNotifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
  return nativeNotifications;
}

/**
 * Formats an hour (0-23) into a readable label like "9:00 AM".
 */
export function formatHourLabel(hour) {
  const h = Number(hour) || 9;
  const period = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${period}`;
}

/**
 * Builds the human-readable Daily Digest copy and per-item upcoming alert schedule.
 * Works identically on mobile and web preview.
 */
export function buildNotificationPlan(items = [], settings = {}) {
  const hour = Number(settings.dailyDigestHour ?? 9);
  const expired = items.filter((i) => i.status === EXPIRY_STATUS.EXPIRED);
  const soon = items.filter((i) => i.status === EXPIRY_STATUS.EXPIRING_SOON);

  let digestTitle = 'Expira Daily Pantry Check';
  let digestBody = 'All items are fresh right now — nothing expiring soon!';

  if (expired.length > 0 && soon.length > 0) {
    digestBody = `${expired.length} expired and ${soon.length} expiring soon. Check your shelves to prevent waste.`;
  } else if (expired.length > 0) {
    digestBody = `${expired.length} ${expired.length === 1 ? 'item has' : 'items have'} expired. Review and clear them out.`;
  } else if (soon.length > 0) {
    digestBody = `${soon.length} ${soon.length === 1 ? 'item expires' : 'items expire'} within your alert window. Plan to use them soon!`;
  }

  // Compute upcoming per-item reminder triggers (lead days, 3 days before, and day of expiry)
  const now = new Date();
  const triggers = [];

  for (const item of items) {
    const expiryDate = parseLocalDate(item.expiry_date);
    const leadDays = Math.max(1, Number(item.alert_days_before ?? settings.defaultAlertDays ?? 7));
    const offsets = Array.from(new Set([leadDays, 3, 0])).filter((d) => d <= leadDays);

    for (const offset of offsets) {
      const triggerDate = new Date(
        expiryDate.getFullYear(),
        expiryDate.getMonth(),
        expiryDate.getDate() - offset,
        hour,
        0,
        0,
        0
      );

      if (triggerDate.getTime() > now.getTime()) {
        const name = item.product?.name || 'An item';
        const loc = item.location?.name ? ` (${item.location.name})` : '';
        const body =
          offset === 0
            ? `${name}${loc} expires today!`
            : `${name}${loc} expires in ${offset} ${offset === 1 ? 'day' : 'days'}.`;

        triggers.push({
          itemId: item.id,
          title: offset === 0 ? 'Expires Today' : 'Expiring Soon',
          body,
          triggerDate,
          daysLeft: getDaysRemaining(item.expiry_date),
        });
      }
    }
  }

  triggers.sort((a, b) => a.triggerDate.getTime() - b.triggerDate.getTime());

  return {
    digest: { title: digestTitle, body: digestBody, hour },
    perItemTriggers: triggers.slice(0, 48), // Stay safely below iOS 64-notification limit
  };
}

export async function requestNotificationPermission() {
  const Notifications = getNativeNotifications();
  if (!Notifications) {
    return { granted: true, platform: 'web' };
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') {
    return { granted: true, platform: Platform.OS };
  }

  const requested = await Notifications.requestPermissionsAsync();
  return { granted: requested.status === 'granted', platform: Platform.OS };
}

/**
 * Cancels stale local notifications and reschedules based on current inventory + settings.
 */
export async function rescheduleExpirationNotifications(items, settings) {
  const plan = buildNotificationPlan(items, settings);
  const Notifications = getNativeNotifications();

  if (!Notifications) {
    return { scheduledCount: settings.notificationsEnabled ? (settings.dailyDigestEnabled ? 1 : plan.perItemTriggers.length) : 0, plan };
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.notificationsEnabled) {
      return { scheduledCount: 0, plan };
    }

    const perm = await requestNotificationPermission();
    if (!perm.granted) {
      return { scheduledCount: 0, plan, permissionDenied: true };
    }

    if (settings.dailyDigestEnabled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: plan.digest.title,
          body: plan.digest.body,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: plan.digest.hour,
          minute: 0,
        },
      });
      return { scheduledCount: 1, plan };
    }

    // Per-item scheduled alerts
    let count = 0;
    for (const trig of plan.perItemTriggers) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: trig.title,
          body: trig.body,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: trig.triggerDate,
        },
      });
      count += 1;
    }

    return { scheduledCount: count, plan };
  } catch (err) {
    console.warn('Notification scheduling skipped:', err?.message || err);
    return { scheduledCount: 0, plan };
  }
}

/**
 * Sends an immediate test notification on mobile, or returns the preview payload on web.
 */
export async function sendTestNotification(items, settings) {
  const plan = buildNotificationPlan(items, settings);
  const payload = {
    title: plan.digest.title,
    body: plan.digest.body,
  };

  const Notifications = getNativeNotifications();
  if (!Notifications) {
    return { delivered: 'web_preview', ...payload };
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    return { delivered: 'denied', ...payload };
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: payload.title,
      body: payload.body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1,
    },
  });

  return { delivered: 'native', ...payload };
}
