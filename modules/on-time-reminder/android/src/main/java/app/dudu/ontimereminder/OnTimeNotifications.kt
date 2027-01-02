package app.dudu.ontimereminder

import android.content.Context
import android.content.Intent
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.interfaces.SchedulingDelegate

/**
 * Empfängt die Wecker der Erinnerung anstelle von expo-notifications, damit sie pünktlicher kommt (ADR 0010). Expo schickt alles an den
 * Empfänger mit der höchsten Priorität: Der eigene steht auf -1, dieser auf 0.
 */
class OnTimeNotifications : NotificationsService() {
  override fun getSchedulingDelegate(context: Context): SchedulingDelegate = OnTimeScheduling(context)

  override fun handleIntent(context: Context, intent: Intent) {
    when (intent.action) {
      OnTimeScheduling.ON_TIME -> intent.data?.schemeSpecificPart?.let { getSchedulingDelegate(context).triggerNotification(it) }
      Intent.ACTION_TIMEZONE_CHANGED -> onSetupScheduledNotifications(context, intent)
      else -> super.handleIntent(context, intent)
    }
  }
}
