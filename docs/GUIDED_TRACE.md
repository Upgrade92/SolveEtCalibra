# CR-291 vom Auftrag zum Pilotarchiv

[Übung öffnen](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=de) · [Open in English](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=en) · [English walkthrough](#english-walkthrough) · [Prüfbericht](VALIDATION.md)

**Welches Fahrzeug muss nach dem Widerruf eines Prüfstandsberichts erneut geprüft werden?** Die entscheidende Angabe ist die verbaute Revision von `ECM_01`. Alle drei Fahrzeuge haben dieses Steuergerät, aber nur zwei verwenden die Winterrevision.

## Start und Rückkehr

Wähle am [Arbeitsplatz](WORKSPACE.md) **Änderung verfolgen**. Alternativ öffne **Pilot & Nachweise → Geführte Änderung** oder suche mit **Strg + K** nach `CR-291` und wähle den Treffer unter **Synthetische Beispiele**. Ein gleichnamiger lokaler Auftrag bleibt ein eigener Treffer.

Der neue Tab zeigt den schreibgeschützten Übungsfall `DEMO-EU / OrionCold`. Ein offener Entwurf im Werkstatt-Tab bleibt dort. Schließe für die Rückkehr den Übungs-Tab und wähle im ursprünglichen Tab **Fortsetzen**. Der Link **Arbeitsplatz** im Übungs-Tab öffnet die Werkstatt dort neu.

## Acht Schritte

| Schritt | Entscheidung oder Gegenprobe | Beleg in der Übung |
| --- | --- | --- |
| 1 · Auftrag | `CR-291` v3 erlaubt `IdleSpeed` und die Startdrehzahl bei −20 °C und 10 V. Zielwerte von 750 bis 1100 rpm sind zulässig. `EgrLimit` bleibt außerhalb des Auftrags. | `trace.json` und `change-plan.json` |
| 2 · Build & A2L | Gehören Software und Parameterbeschreibung zum Build `BLD-291`? Vergleiche beide SHA-256-Werte. Die RXSWIN `OR-COLD-001` allein identifiziert die Dateien nicht eindeutig. | `controller.txt` und `engine.a2l` |
| 3 · Wertänderungen | `IdleSpeed` steigt von 800 auf 900 rpm und `StartSpeed[0]` von 950 auf 1050 rpm. Fünf weitere Zellen bleiben gleich. Ein Rohwertschritt entspricht bei beiden Drehzahlen 0,5 rpm. | `trace.json` und `engine.a2l` |
| 4 · [CDFX-Rückimport](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=return&lang=de) | Wähle **winter.cdfx testen**. Der Ausgangsdatei fehlt die Bindung an `IMP-291` v2. Trotz gleicher Werte sperrt die Führung die Schritte 5 bis 8. **return.cdfx prüfen** bestätigt alle sieben Zellen und hebt die Sperre auf. | `winter.cdfx` und `return.cdfx` |
| 5 · Fahrzeuge | Am 12.12.2026 dokumentiert `QA-07` die Entscheidung `DEC-291` mit `PROOF-291`. B und C teilen die neue Motorrevision. Ihr zweites Steuergerät unterscheidet sich. | `trace.json` mit `BOM-291.2` |
| 6 · [Widerruf](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=withdrawal&vehicle=C&lang=de) | Am 19.12.2026 wird `BENCH-02` widerrufen. Nur B und C brauchen eine neue Prüfung. Vergleiche die historische Entscheidung in Schritt 5 und 6. | `change-plan.json` mit `withdrawal` und `trace.json` mit `decision` |
| 7 · [Pilotübergabe](PILOT_HANDOFF.md) | Sechs Pflichtpunkte sind erfüllt. `FIX-01` schließt `OBS-01`. Bei `DR-01` liegen Wiederanlaufzeit und Datenverlust mit 1080 und 120 Sekunden innerhalb der Ziele von 1800 und 300 Sekunden. | `pilot-handoff.json`, `handoff-records.json` und `pilot-handoff-report.json` |
| 8 · [Archiv](PILOT_ARCHIVE.md) | Zwölf Dateien, sieben Prüfpaare und der bytegleiche Übergabebericht belegen die Wiederholbarkeit. Die Nachprüfung von B und C bleibt offen. | `pilot-archive.json`, `pilot-archive.sha256` und `qualification-kit.json` |

Unter **Belege** öffnet jeder Dateiname einen Dialog. Gekennzeichnete Auszüge zeigen die zum Schritt passenden Felder. Der angegebene SHA-256-Wert gehört zur vollständigen Datei. **Original herunterladen** speichert deren unveränderte Bytes. Die verlinkten Detailansichten öffnen sich separat.

## Vom Fahrzeug zurück zum Auftrag

1. Wähle in Schritt 6 **Fahrzeug C**. Folge `Winter_02` über `BENCH-02` und `IMP-291` zurück zu `CR-291` v3 und `Engineer-12`.
2. **Auftrag öffnen CR-291** führt zu Schritt 1. **Zurück zu Fahrzeug C** führt wieder zu Schritt 6 mit demselben Fahrzeug und dem widerrufenen Bericht.
3. Vergleiche B mit `TCM_01` und C mit `THM_01`. Beide Wege führen zum selben Auftrag.
4. Wähle A. Die Spur endet bei `Serie_01` und `BENCH-01`. Es gibt keinen Sprung zum Winterauftrag. Die [technische Detailansicht](CHANGE_TRACE.md) enthält weitere Gegenproben, etwa eine unzulässige Änderung von `EgrLimit`.

## Bedienung und Grenzen

- **Weiter** und **Zurück** führen zur jeweiligen Überschrift. Die Schrittleiste oder das Auswahlfeld **Schritte** erlaubt den direkten Sprung. Mit **Tab** und **Eingabe** einen Beleg öffnen. **Escape** schließt den Dialog und setzt den Fokus auf den Dateinamen zurück.
- Beim Sprachwechsel bleiben Schritt, Fahrzeug und Dateiauswahl erhalten. Du kannst einen Schritt per Link weitergeben. Ein Link mit unbekanntem Auftrag, widersprüchlicher Auswahl oder zusätzlichem Projektverweis stoppt mit `CONTEXT`. **CR-291 starten** beginnt ausdrücklich von vorn.
- Nach dem vollständigen Laden der Offline-Dateien der Werkstatt ist der Weg ohne Netz verfügbar. Die Führung nutzt das [mitgelieferte Archiv](../examples/e8/pilot-archive.json) und den [zugehörigen Prüfwert](../examples/e8/pilot-archive.sha256). Beide stammen aus derselben Auslieferung. Für einen unabhängigen Empfang muss der Prüfwert über einen getrennten, vertrauenswürdigen Weg vorliegen.
- Alle Daten und Identitäten sind synthetisch. Die Übung enthält keine Fahrzeugverbindung, keine Herstellerprüfung und keine Betriebsfreigabe. Die Belege dokumentieren den damaligen Stand. Eine erfolgreiche Wiederholung hebt den Widerruf nicht auf.

## English walkthrough

Choose [Trace a change](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=en) in the workspace or **Pilot & evidence → Guided change**. The exercise opens in a separate tab and uses the read-only `OrionCold` example. Return to the original tab and choose **Resume** to continue an edit.

1. Check order `CR-291` v3, build `BLD-291` and the two changed cells. Only `IdleSpeed` and `StartSpeed[0]` at −20 °C and 10 V may change.
2. In [CDFX return](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=return&lang=en), choose **Try winter.cdfx**. The values match, but the outgoing file has the wrong digest for `IMP-291`. Choose **Check return.cdfx** to proceed.
3. Compare steps 5 and 6. In [Revocation](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=withdrawal&vehicle=C&lang=en), choose **Open order CR-291**, then **Return to vehicle C**. A uses `BENCH-01` and has no path to this order. B and C both need review after `BENCH-02` is withdrawn. The original decision `DEC-291` remains visible.
4. Review the handoff and archive. Use **Tab** and **Enter** to inspect a file, **Download original** for the full file and **Escape** to return to its button. The hash covers the full file even when the preview shows an excerpt.
5. The bundled archive and digest demonstrate a repeatable check. They come from the same source. A real recipient would need an independently trusted digest. This exercise cannot grant operational approval or clear an outstanding review.
