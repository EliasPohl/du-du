package app.dudu.fullstorage

import android.app.Application
import android.content.Context
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import expo.modules.updates.UpdatesController
import expo.modules.updatesinterface.UpdatesDevLauncherInterface
import java.io.File
import java.io.IOException

/**
 * Damit die App auch auf einem ganz vollen Handy startet: expo-updates öffnet beim Start seine Datenbank, und wenn es dort nichts
 * schreiben kann, stürzt die App ab. Passt nichts mehr aufs Handy, bleibt es darum für diesen einen Start aus. (ADR 0011)
 */
class FullStoragePackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> = listOf(
    object : ApplicationLifecycleListener {
      override fun onCreate(application: Application) {
        if (hasSpace(application)) return
        // „useDeveloperSupport“ heißt hier: ohne Updates, mit dem Stand aus der APK. Einen eigenen Schalter dafür hat expo-updates nicht.
        UpdatesController.initialize(application, useDeveloperSupport = true)
        // Weil expo-dev-client im Projekt steckt, hält sich die App dann für einen Entwickler-Bau und sucht ihre eigenen Dateien nicht mehr
        // in der APK: Stimme und Strichfolge blieben weg. Diese Zeile sagt ihr, wo sie liegen.
        (UpdatesController.instance as? UpdatesDevLauncherInterface)?.setIsUsingEmbeddedAssets(true)
      }
    },
  )

  /** Schreibt zur Probe. Auf die Angabe „frei“ ist kein Verlass: Ein volles Handy nennt noch Platz, den nur Android selbst nutzen darf. */
  private fun hasSpace(context: Context): Boolean {
    val probe = File(context.filesDir, "platz-probe")
    return try {
      probe.writeBytes(ByteArray(PROBE_BYTES))
      true
    } catch (_: IOException) {
      false
    } finally {
      probe.delete()
    }
  }

  private companion object {
    /** Die Datenbank braucht 32 KB zum Öffnen und bis zu 0,5 MB zum Arbeiten. */
    const val PROBE_BYTES = 1024 * 1024
  }
}
