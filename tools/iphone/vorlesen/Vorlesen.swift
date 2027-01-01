import XCTest

/// Öffnet jede Seite aus seiten.txt, lässt Apple prüfen, ob VoiceOver damit etwas anfangen kann, und schreibt mit, was vorgelesen würde.
/// Nichts bricht ab: Erst wird gesammelt, beurteilt danach (wissen/iphone.md).
@MainActor final class Vorlesen: XCTestCase {
  func testSeiten() throws {
    let umgebung = ProcessInfo.processInfo.environment
    let app = XCUIApplication(bundleIdentifier: umgebung["KENNUNG"]!)
    var zeilen: [String] = []
    continueAfterFailure = true
    // Die App läuft schon (probe.sh). launch() würde sie beenden und neu starten, und das dauert auf GitHubs Macs länger, als Xcode darauf wartet.
    app.activate()
    _ = element(app, "HSK 1").waitForExistence(timeout: 180)

    for zeile in try String(contentsOfFile: umgebung["SEITEN"]!, encoding: .utf8).split(separator: "\n") where !zeile.hasPrefix("#") {
      let teile = zeile.split(separator: "|", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespaces) }
      if teile.count > 1, !teile[1].isEmpty { oeffne(URL(string: "\(umgebung["SCHEMA"]!)://\(teile[1])")!) }
      for text in teile.dropFirst(2) {
        let ziel = element(app, text), da = ziel.waitForExistence(timeout: 20)
        zeilen.append("TIPP \(teile[0]) | \(text) | \(da ? "gefunden" : "fehlt")")
        if da { tippe(app, ziel); sleep(4) }
      }
      if teile[0] == "-" { continue }
      zeilen.append("SEITE \(teile[0])")
      // Schriftgrößen prüft Apple nur bei Textfeldern von UIKit, React Native rechnet sie selbst um. Darum ohne .dynamicType.
      do {
        try app.performAccessibilityAudit(for: .all.subtracting(.dynamicType)) { fund in
          let e = fund.element
          zeilen.append("FUND \(teile[0]) | \(fund.compactDescription) | \(e?.label ?? "ohne Element") | \(e.map { "\($0.elementType.rawValue) \(kasten($0.frame))" } ?? "")")
          return true
        }
      } catch { zeilen.append("ABBRUCH \(teile[0]) | \(error)") }
      try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: umgebung["BILDER"]! + "/vorlesen-\(teile[0]).png"))
      if let baum = try? app.snapshot() { zeilen += lies(baum) }
      // Nach jeder Seite sichern: Bricht der Lauf ab, bleibt das Bisherige.
      try? zeilen.joined(separator: "\n").write(toFile: umgebung["ERGEBNIS"]!, atomically: true, encoding: .utf8)
    }
  }

  /// Wie ein Link aus einer anderen App. app.open() startet die App dafür neu, und das dauert auf GitHubs Macs zu lange.
  private func oeffne(_ verweis: URL) {
    XCUIDevice.shared.system.open(verweis)
    let frage = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons.matching(NSPredicate(format: "label IN %@", ["Open", "Öffnen"])).firstMatch
    if frage.waitForExistence(timeout: 5) { frage.tap() }
    sleep(6)
  }

  /// Tippt auch auf etwas weiter unten: erst dorthin wischen. Gilt es dann noch als verdeckt, auf seine Mitte.
  private func tippe(_ app: XCUIApplication, _ ziel: XCUIElement) {
    for _ in 0..<8 where !ziel.isHittable && ziel.frame.midY > app.frame.height * 0.85 { app.swipeUp(velocity: .slow) }
    ziel.isHittable ? ziel.tap() : ziel.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
  }

  private func element(_ app: XCUIApplication, _ anfang: String) -> XCUIElement {
    app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", anfang)).firstMatch
  }

  /// Der Baum, wie VoiceOver ihn bekommt: Art, Beschriftung, Wert, gewählt. Ohne Bildlaufleisten und ohne Texte, die ihre Hülle schon nennt.
  private func lies(_ e: XCUIElementSnapshot, _ tiefe: Int = 0, _ vorher: String = "") -> [String] {
    var text = [e.label]
    if let wert = e.value as? String { text.append("= \(wert)") }
    if e.isSelected { text.append("(gewählt)") }
    if !e.isEnabled { text.append("(gesperrt)") }
    text.removeAll { $0.isEmpty || $0 == "= " }
    let inhalt = text.isEmpty ? "" : "\(e.elementType.rawValue) \(text.joined(separator: " ")) \(kasten(e.frame))"
    let neu = !inhalt.isEmpty && inhalt != vorher && !e.label.contains(" scroll bar, ")
    return (neu ? ["LIEST \(String(repeating: " ", count: min(tiefe, 30)))\(inhalt)"] : []) + e.children.flatMap { lies($0, tiefe + 1, inhalt) }
  }
}

private func kasten(_ r: CGRect) -> String { r.isInfinite || r.isNull ? "[]" : "[\(Int(r.minX)),\(Int(r.minY)) \(Int(r.width))x\(Int(r.height))]" }
