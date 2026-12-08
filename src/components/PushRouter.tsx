import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { api, NotificationKind } from '@/api';
import { registerForPush } from '@/lib/push';
import { useSession } from '@/store/session';

/**
 * Lives inside the logged-in area (not rendered on web).
 * - Registers this phone for push after login.
 * - A tapped alert opens the right screen: withdrawal request → Pay out, top-up → Top-up history,
 *   anything else → Notifications. It is also marked as read.
 * - An alert that arrives while the app is open refreshes the balance.
 */
export function PushRouter() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    registerForPush().catch(() => {});
    const sub = Notifications.addNotificationReceivedListener(() => {
      useSession.getState().refreshWallet().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!response) return;
    const data = (response.notification.request.content.data ?? {}) as { kind?: NotificationKind; notificationId?: string };
    // Handle each tap once, even if this component mounts again later.
    Notifications.clearLastNotificationResponse();
    if (data.notificationId) api.markNotificationsRead([data.notificationId]).catch(() => {});
    if (data.kind === 'withdrawal_request') router.push('/payout');
    else if (data.kind === 'topup') router.push('/topups');
    else router.push('/notifications');
  }, [response]);

  return null;
}
