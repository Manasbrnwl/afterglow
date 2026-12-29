package expo.modules.afterglowmediasessions

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Intentionally empty. Its only job is to be the component the user grants
 * Notification Access to; that grant is what unlocks reading media sessions.
 * Notification contents are ignored.
 */
class AfterglowNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) = Unit
  override fun onNotificationRemoved(sbn: StatusBarNotification?) = Unit
}
