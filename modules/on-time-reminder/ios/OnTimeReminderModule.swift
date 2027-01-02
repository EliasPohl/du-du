import ExpoModulesCore
import UserNotifications

/// Expo bindet jeden Termin an die Zeitzone, in der er geplant wurde. Nach einem Flug nach China käme die Erinnerung für 18 Uhr dort mitten in
/// der Nacht, bis jemand die App öffnet. Ohne Zeitzone gilt die Uhrzeit dort, wo das iPhone gerade ist. (ADR 0010)
public class OnTimeReminderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OnTimeReminder")

    AsyncFunction("keepClockTime") { () async throws in
      let center = UNUserNotificationCenter.current()
      for request in await center.pendingNotificationRequests() {
        guard let planned = request.trigger as? UNCalendarNotificationTrigger, !planned.repeats, let date = planned.nextTriggerDate() else { continue }
        // In dem Kalender, den das iPhone benutzt: Manche zählen Monate und Tage anders. Ein Jahr braucht es nicht, geplant wird nur eine Woche.
        let clock = Calendar.current.dateComponents([.month, .day, .hour, .minute], from: date)
        let trigger = UNCalendarNotificationTrigger(dateMatching: clock, repeats: false)
        // Dieselbe Kennung: Der neue Termin ersetzt den alten.
        try await center.add(UNNotificationRequest(identifier: request.identifier, content: request.content, trigger: trigger))
      }
    }
  }
}
