package app.dudu.ontimereminder

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import expo.modules.notifications.notifications.model.Notification
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate
import expo.modules.notifications.service.interfaces.SchedulingDelegate

/**
 * Plant wie Expo und stellt für jeden einzelnen Termin einen zweiten Wecker dazu.
 * - Der von Expo löst auch aus, wenn das Handy tief schläft (Doze), aber bis zu eine Stunde zu spät.
 * - Der zweite kommt höchstens zehn Minuten zu spät, wartet aber, solange das Handy tief schläft.
 * Wer zuerst kommt, zeigt die Erinnerung und löscht den anderen. Beide brauchen kein Recht für genaue Wecker.
 * https://developer.android.com/develop/background-work/services/alarms
 */
internal class OnTimeScheduling(
  private val context: Context,
  private val expo: SchedulingDelegate = ExpoSchedulingDelegate(context)
) : SchedulingDelegate by expo {
  private val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  override fun scheduleNotification(request: NotificationRequest) {
    expo.scheduleNotification(request)
    // Vor Android 12 plant Expo schon auf die Minute genau.
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) return
    val due = (request.trigger as? DateTrigger)?.nextTriggerDate() ?: return
    alarms.setWindow(AlarmManager.RTC_WAKEUP, due.time, WINDOW, onTime(request.identifier))
  }

  override fun triggerNotification(identifier: String) {
    // Beide Wecker können im selben Augenblick kommen. Nur der erste findet den Termin noch vor.
    val request = synchronized(LOCK) {
      expo.getScheduledNotification(identifier)?.also { if (it.trigger is DateTrigger) removeScheduledNotifications(listOf(identifier)) }
    } ?: return
    if (request.trigger !is DateTrigger) return expo.triggerNotification(identifier)
    // Angezeigt wird sie unter dem Teil vor dem @ (reminderId in src/lib/reminder.ts): Die neue ersetzt in der Leiste die vom Vortag.
    NotificationsService.receive(context, Notification(NotificationRequest(identifier.substringBefore('@'), request.content, request.trigger)))
  }

  /** Nach einem Neustart und nach einem Update sind alle Wecker weg. */
  override fun setupScheduledNotifications() = expo.getAllScheduledNotifications().forEach {
    try {
      scheduleNotification(it)
    } catch (e: Exception) {
      Log.w("on-time-reminder", "Termin ${it.identifier} nicht geplant: ${e.message}")
    }
  }

  override fun removeScheduledNotifications(identifiers: Collection<String>) {
    identifiers.forEach { alarms.cancel(onTime(it)) }
    expo.removeScheduledNotifications(identifiers)
  }

  override fun removeAllScheduledNotifications() = removeScheduledNotifications(expo.getAllScheduledNotifications().map { it.identifier })

  private fun onTime(identifier: String): PendingIntent = PendingIntent.getBroadcast(
    context,
    0,
    Intent(ON_TIME, Uri.fromParts("reminder", identifier, null), context, OnTimeNotifications::class.java),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  companion object {
    const val ON_TIME = "app.dudu.ontimereminder.ON_TIME"

    /** Das kleinste Fenster, das Android ab Version 12 ohne Sonderrecht erlaubt: zehn Minuten */
    private const val WINDOW = 600_000L
    private val LOCK = Any()
  }
}
