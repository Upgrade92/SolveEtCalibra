# Zugänglichkeit von Arbeitsplatz, Suche und Editor

[Werkstatt auf Deutsch](https://upgrade92.github.io/SolveEtCalibra/?lang=de) · [Keyboard guide in English](#keyboard-guide) · [Browserfälle](../e2e/accessibility.spec.ts) · [Prüfbericht](VALIDATION.md)

**Prüfstand vom 28.12.2026** · Für UX.03 wurde der Kernweg in Orion GT mit der Tastatur, einem virtuellen Screenreader und automatischen Prüfungen untersucht. [WCAG 2.2, Stufe AA](https://www.w3.org/TR/WCAG22/) ist das Entwicklungsziel. Die Prüfung umfasst weder sämtliche Ansichten noch eine Konformitätsbewertung des Produkts.

## Ohne Maus zum Parameter und zurück

Beginne in einem frischen Browserprofil mit dem synthetischen Projekt **Orion GT**, Variante **Basis**, Steuergerät **ECM_01** und der lokalen Rolle **Kalibrierpilot**. Im Versuch wird nichts gespeichert.

| Schritt | Bedienung | Erwartetes Ergebnis |
| --- | --- | --- |
| 1 | **Tab**, **Eingabe**, **Tab** | **Zum Inhalt** überspringt die Navigation. **Kalibrierung öffnen** hat einen sichtbaren Fokus. |
| 2 | **Strg + K** oder **⌘ + K**, `IdleSpeed` tippen | Das Suchfeld nennt Projekt, Variante, Steuergerät und Tasten. Die Suche meldet einen Treffer. |
| 3 | **↓**, **Eingabe**, **Tab**, **Eingabe** | Über die Überschrift **Kalibrierdaten** und **Zum ausgewählten Parameter** gelangst du zum Rohwert `800`. Der physikalische Bereich beträgt 600 bis 1200 rpm. |
| 4 | Wert durch `842` ersetzen. **Strg + K**, **Escape** | Das Feld erhält den Fokus zurück. `842` bleibt ein Entwurf. |
| 5 | **Strg + K**, `StartSpeed`, **↓**, **Eingabe** | Der zweite Treffer öffnet sich auf seiner Katalogseite. Der erste Entwurf bleibt im Tab erhalten. |
| 6 | Ab der Überschrift mit **Tab** bis **Import**, **Eingabe**, **Escape** | Der Dialog **Import · Basis** beginnt bei **Schließen**. Der Fokus kehrt zu **Import** zurück. |
| 7 | **Umschalt + Tab** bis **Zurück zu Kalibrierdaten**, **Eingabe** | Der Fokus steht wieder im Rohwert von `IdleSpeed` mit `842`. |

**Gegenprobe** · Suche `StartSpeed` erneut. Gehe von der Überschrift mit **Tab** und **Eingabe** zum Rohwert. Probiere nacheinander `999`, eine leere Eingabe und `301`. Die ersten beiden Eingaben ergeben einen Grenzhinweis beziehungsweise eine Aufforderung zur Zahleneingabe. Bei `301` verschwindet die Fehlerkennzeichnung. Die Angabe 100 bis 600 rpm bezieht sich auf den physikalischen Wert. Bei anderen Umrechnungen können Rohwert und physikalischer Wert voneinander abweichen.

## Keyboard guide

Start with **Orion GT**, **Basis**, **ECM_01** in a fresh profile. Leave the changes unsaved.

1. Press **Tab**, **Enter**, **Tab** to skip navigation and reach **Open calibration**.
2. Press **Ctrl + K** or **⌘ + K**, type `StartSpeed` and wait for the result count. Use **Down** and **Enter** to open the result.
3. From **Calibration data**, press **Tab** and activate **Go to selected parameter**. The field identifies `StartSpeed` and the physical range of 100 to 600 rpm.
4. Replace the value with `999`, clear it and enter `301`. Check the warning, the request for a number and the corrected preview. Pause briefly after typing to hear the updated status.
5. Open search again. **Escape** restores the input and the draft. To try a second result, open `IdleSpeed`. From the heading, **Shift + Tab** reaches **Back to Calibration data**. Press **Enter** to return to `301`.
6. In the compact menu, open the privacy dialog. **Escape** returns to the privacy button. A second **Escape** returns to the menu button.

The checks below cover a local Chromium build, manual review of virtual screen reader output and keyboard operation. Native screen reader and browser zoom checks remain open.

## Manuelles Protokoll

**Aufbau** · Linux, Chromium 158.0.8127.0 im Headless-Modus, `@guidepup/virtual-screen-reader` 0.36.0 im Testtab. Der virtuelle Screenreader lief am Dokument der gebauten App. Die Tasten wurden abschnittsweise über Playwright eingegeben. Nach jedem Abschnitt wurden Fokus und Textausgabe des Sprachprotokolls von Hand verglichen. Guidepup gehört nur zur getrennten Prüfumgebung. Es wurde kein Ton abgehört.

Zum Wiederholen die Browserausgabe derselben Guidepup-Version nur im lokalen Playwright-Testtab laden und `virtual.start({ container: document.body })` aufrufen. Nach jedem Abschnitt mindestens die Eingabepause von 350 ms abwarten. Mit `virtual.spokenPhraseLog()` die Ansagen lesen, mit `virtual.clearSpokenPhraseLog()` den Abschnitt abschließen. Für einen neuen Seitenaufruf den virtuellen Screenreader neu starten. Für die unabhängige Wertkontrolle über eine Chromium-Testsitzung `Accessibility.getFullAXTree` abfragen und am fokussierten `spinbutton` die Felder `value`, `description` und `invalid` mit Eingabe und Vorschau vergleichen.

| Durchgang | Beobachtung nach der Korrektur |
| --- | --- |
| DE, 1280 × 900, Arbeitsplatz und Suche | Auf „link, Zum Inhalt“ folgten Hauptinhalt und „button, Kalibrierung öffnen“. Beim Öffnen wechselte die Ansage direkt von „dialog, Werkstatt durchsuchen“ zu „searchbox, Suchbegriff“ mit Orion GT, Basis, ECM_01 und Tastenhilfe. Zuvor wurde die Sprachtaste DE dazwischen angesagt. |
| DE, Editor und zweiter Suchsprung | Der erste Treffer nannte `IdleSpeed`, Leerlaufdrehzahl und `0x00001000`. Am Feld wurden `800` und die Grenzen genannt. Nach der Eingabepause folgte „Vorschau · 842 rpm“. Der Aufruf von `StartSpeed` meldete die Überschrift. |
| DE, Import und Rückkehr | „dialog, Import · Basis“ führte direkt zu „button, Schließen“. Nach **Escape** wurde „button, Import“ angesagt. Über **Zurück zu Kalibrierdaten** war wieder `IdleSpeed` mit `842` fokussiert. |
| EN, 320 × 256, Fehler und Korrektur | Der Treffer nannte „Cranking speed“ und `0x00001014`. Das Feld meldete `290` und 100 bis 600 rpm. Die Statusfolge war „Preview · 999 rpm · Limit exceeded“, „Enter a number.“, „Preview · 301 rpm“. Nach erneuter Suche und **Escape** blieb `301` erhalten. |
| DE, 320 × 480, Menü | Nach **Escape** im Datenschutzdialog wurde der Aufrufer „Daten & Datenschutz“ angesagt. Nach erneutem **Escape** folgte „Menü“ im eingeklappten Zustand. |

**Beobachtete Grenzen** · Bei einer Pause im Suchwort kann bereits die Trefferzahl für einen Teilbegriff ertönen. Beim Fortsetzen ersetzt sie das Ergebnis der neuen Anfrage. Die Vorschau selbst hatte vor der Korrektur mehrere Ansagen pro Ziffer erzeugt. Nach der Änderung erschien beim zügigen Tippen jeweils eine Ansage für den fertigen Wert.

**Gegenprobe am Zahlenfeld** · Guidepup ergänzte nach dem korrekten Rohwert und Bereich „not invalid, 0“. Die Funktion `postProcessLabels` der eingesetzten Version setzt bei `spinbutton` ohne explizites `aria-valuenow` einen Standardwert von 0 ein. Das [native Zahlenfeld](https://www.w3.org/TR/html-aria/#el-input-number) besitzt bereits einen Wert. Über `Accessibility.getFullAXTree` wurden der Wert im Browser und der vom Browser bereitgestellte zugängliche Wert verglichen.

| Feld | Inhalt | Chromium, aktueller Wert | `aria-invalid` |
| --- | --- | --- | --- |
| `IdleSpeed` | `800`, dann `842` | `800`, dann `842` | jeweils `false` |
| `StartSpeed` | `290` | `290` | `false` |
| `StartSpeed` | `999` | `999` | `true` |
| `StartSpeed` | leer | kein Zahlenwert | `true` |
| `StartSpeed` | `301` | `301` | `false` |

Die zusätzliche Null stammt in diesem Versuch aus der Simulation. Wie ein nativer Screenreader das Feld tatsächlich vorliest, bleibt offen. Der physikalische Bereich steht in der Feldbeschreibung. Er darf bei skalierten Parametern nicht als Rohwertgrenze verwendet werden.

## Automatische Prüfung und Sichtkontrolle

Der gezielte Lauf verwendet `npm run build` und anschließend `npm run e2e -- e2e/accessibility.spec.ts`. Für die vollständige Regression folgt `npm run e2e`. axe-core 4.14.1 prüft die verfügbaren Regeln für `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` und `wcag22aa` im Testbrowser. In den sechs geprüften Zuständen Arbeitsplatz, Suchergebnis, fehlerhafter Editorwert, Import, Export und Projekte blieben keine automatisch erkannten Verstöße übrig. Unentschiedene oder manuell zu prüfende Kriterien sind damit offen.

| Farbe auf Hintergrund | Vorher | Nachher |
| --- | --- | --- |
| Unterzeile auf `#f4f6fa` | `#66778d` mit 4,23 ∶ 1 | `#53657c` mit 5,51 ∶ 1 |
| Spaltenkopf auf `#f8f9fb` | `#65768c` mit 4,41 ∶ 1 | `#55667b` mit 5,58 ∶ 1 |
| Warnung auf Weiß | `#b16b0b` mit 4,22 ∶ 1 | `#945408` mit 5,95 ∶ 1 |

Die Verhältnisse sind aus der relativen Leuchtdichte der angegebenen sRGB-Farben berechnet. Die Sichtkontrolle in Chromium umfasste den Arbeitsplatz sowie Treffer, Überschrift, Sprungtaste, Fehler und Korrektur auf engem Raum. Der Fokusring blieb erkennbar. Bei geringer Fensterhöhe ist vertikales Scrollen nötig. Bei niedrigen Fenstern scrollt der Suchdialog als Ganzes.

Die [Reflow-Prüfung](https://www.w3.org/TR/WCAG22/#reflow) verwendete **640 × 512** und **320 × 256 CSS-Pixel**. Diese Abmessungen bilden die verbleibende Fläche bei 200 % und 400 % ausgehend von 1280 × 1024 ab. Ergänzend wurden in DE und EN Arbeitsplatz, Suche und Editor bei je 26 Breiten zwischen 320 und 1440 CSS-Pixeln auf horizontalen Überlauf geprüft. Erzwungene Systemfarben und reduzierte Bewegung wurden in Playwright emuliert.

Für den ergänzenden Breitentest bei 800 CSS-Pixeln Höhe den Arbeitsplatz, die Suche nach `CR-291` und den Direkteinstieg `?view=editor` öffnen. Nach dem Laden der Schriften `scrollWidth` mit `clientWidth` von Dokument, Kopfbereich und geöffnetem Suchdialog vergleichen. Kontrollieren, dass die sichtbaren Bedienelemente der Kopfzeile innerhalb des Fensters liegen. Geprüft wurden 320, 340, 360, 375, 390, 412, 480, 539, 580, 600, 640, 680, 715, 768, 820, 826, 900, 990, 991, 1024, 1136, 1191, 1210, 1280, 1366 und 1440 CSS-Pixel.

## UX.04 · Geführte Änderung

Am 29.12.2026 wurde die [Übung zu CR-291](GUIDED_TRACE.md) separat in Chromium 158.0.8127.0 mit der Tastatur und Guidepup Virtual Screen Reader 0.36.0 geprüft. Die Angaben stammen aus dem ausgewerteten Textprotokoll des virtuellen Screenreaders.

- **Deutsch** · Mit **Tab** zu **04 CDFX-Rückimport**, dann **Eingabe**. Der Fokus springt auf die Frage. Beim ersten Durchgang gab es drei identische Statusmeldungen. Nach der Korrektur folgte auf die Überschrift genau einmal „Schritt 4 · Ist der Rückimport vollständig? · 7/7 Zellen bestätigt“. **winter.cdfx testen** meldete „Falscher Beleg · CDFX · IMP-291“. Nach Auswahl von **return.cdfx prüfen** wurden wieder sieben Zellen bestätigt.
- **Belegdialog** · Beim Öffnen von **return.cdfx** wurden Dialog und **Schließen** gemeldet. **Escape** setzte den Fokus zurück auf **return.cdfx**. Der Browserfall prüft auch einen Schrittwechsel bei geöffnetem Dialog.
- **English** · On **06 Revocation**, selecting A announced “Vehicle A · BENCH-01 · Unaffected” followed by “Review required · B, C”. Selecting C, pressing **Open order CR-291** and then **Return to vehicle C** restored step 6 with C and `BENCH-02` selected. Each action produced one status update.
- **Kontrast** · Nach dem Wechsel zur richtigen CDFX-Datei war die Schrift auf **Weiter** sofort weiß, während der Hintergrund noch hell war. Der Übergang entfällt an dieser Taste. Der berechnete Kontrast der aktivierten Taste stieg im ersten Messpunkt von 1,26 zu 1 auf 6,07 zu 1. Der Browserfall prüft die Hintergrundfarbe direkt bei Freischaltung.
- **Regressionstest** · Ein einzelner Textknoten in der Statusregion vermeidet mehrere Meldungen bei gleichzeitigem Wechsel von Nummer, Frage und Ergebnis. Der [Browserfall](../e2e/guided-trace.spec.ts) zählt die DOM-Änderungen. Er misst keine Audioausgabe.

## Offene Abnahme

Für eine Freigabe mit nativem Screenreader bleiben folgende Prüfungen offen.

- Den obigen Weg in einem Desktopbrowser mit NVDA, VoiceOver oder Orca wiederholen. Werkzeug, Versionen, Sprachausgabe, Modus und Abweichungen pro Schritt protokollieren. Besonders die zusätzliche Null, Dialogwechsel und Eingabepausen prüfen. Orca 48.1 ließ sich in der lokalen Prüfumgebung wegen fehlender Unix-Sockets für die Desktop-Sitzung nicht betreiben.
- Den Browser selbst auf 200 % und 400 % vergrößern. Breite, sichtbaren Fokus, Erreichbarkeit von Schließen und Lesbarkeit der Fehlermeldung im realen Fenster prüfen. Auch Textvergrößerung und das Zusammenspiel mit den Systemeinstellungen prüfen.
- Weitere Arbeitsabläufe wie Vergleich, Freigabe, Fahrzeug, Nachweisansichten, Archiv und Videos einzeln mit Fachanwendern und ihren Hilfsmitteln prüfen. Für jede neue Kernstrecke eine eigene Tastaturfolge und ein Sprachprotokoll führen.

Ein blockierter Schritt, verdeckter Fokus, eine unklare Wertzuordnung oder verlorene Eingaben stoppen die Abnahme des betroffenen Ablaufs. Fehler mit Ausgangszustand und Tastenfolge erfassen und den vollständigen Weg nach der Korrektur erneut durchlaufen.

## Ergänzung zur Werkstatt · 29.12.2026

Die aktive Fachseite trägt `aria-current="page"`. Die zugehörige Gruppe ist beim Wechsel geöffnet. Rollen und Varianten bleiben native Auswahlfelder mit zugänglichem Namen. In Chromium können die Optionen wachsen und mehrzeilig umbrechen. Bei anderen Browsern kann das Betriebssystem die geöffnete Liste zeichnen.

Gesperrte Schaltflächen mit Bedienhinweis sind über **Tab** erreichbar. Der Status `aria-disabled` bleibt gesetzt, bis die Voraussetzung erfüllt ist. Die zugängliche Beschreibung nennt zum Beispiel die erforderliche Rolle oder den fehlenden Kommentar. Bei Fokus, Zeigerkontakt oder Antippen erscheint der Hinweis. **Escape** schließt ihn. Ein gesperrter Klick oder **Eingabe** führt die Aktion nicht aus. Während kurzer Ladevorgänge können Bedienelemente vollständig deaktiviert bleiben.

**Gegenprobe** · Im frischen Orion GT **Prüfen & Freigeben → Prüfung** öffnen. Als Pilot **Review ablehnen** fokussieren. Der Hinweis verweist auf die Prüfstelle. Als Prüfstelle denselben Schritt bei leerem Kommentar wiederholen. Der Hinweis verlangt jetzt eine Begründung. Erst nach Eingabe ist eine Entscheidung möglich. Mit einem schmalen Bildschirm zusätzlich die geöffnete Liste langer Namen und die Position der Hilfe prüfen. [Automatisierte Fälle](../e2e/workshop.spec.ts). Native Screenreader bleiben Teil der manuellen Abnahme.

Bei 320 CSS-Pixeln die englische Rolle **Type Approval Authority** wählen und **Review & release → Tasks** öffnen. Die Suche und die Rollenwahl müssen einzeln erreichbar bleiben. Der Filter **Unfinished 3** muss seinen Text einschließlich der Anzahl als zugänglichen Namen haben. Auf der Tastatur lassen sich die Auswahlfelder mit **Escape** schließen.

## UX.05 · Lernzentrum mit Tastatur und Untertiteln

[Direkter Einstieg](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) · [Anleitung](LEARNING_CENTRE.md) · [Browserfälle](../e2e/learning-centre.spec.ts)

| Aktion | Erwartete Rückmeldung |
| --- | --- |
| Am Arbeitsplatz mit **Tab** zu **Lernzentrum öffnen** und **Eingabe** drücken | Der Link nennt sechs Folgen und vier Kurzvideos. Die Zielüberschrift erhält im selben Tab den Fokus. **Zurück zur Werkstatt** führt zur vorherigen Eingabe oder zum auslösenden Link. |
| Eine Folge oder ein Kurzvideo über die Liste oder auf schmalen Bildschirmen über die Auswahl **Video wählen** aufrufen | Die Anleitung erscheint ohne Filmabruf. Das aktuelle Kapitel ist gekennzeichnet. Die Zeit steht vor dem Kapitelnamen. |
| **Nächstes Kapitel** oder einen Kapiteltitel mit **Eingabe** aktivieren | Titel und Anweisung stehen zusammen in der Statusregion. Ein laufendes Video pausiert genau dort. Die erneute Auswahl startet den Abschnitt wieder am Anfang. |
| **Video abspielen**, pausieren und **DE** oder **EN** wählen | Der Player behält seine Position. Nur die Untertitelspur der gewählten Sprache wird eingeblendet. Der aufgezeichnete Text im Bild bleibt erhalten. |
| **Video schließen** aktivieren | Der Fokus kehrt zu **Video abspielen** zurück. Die Textanleitung bleibt bedienbar. |
| Bei fehlendem Speicher eine Folge sichern | Die Fehlermeldung ist als Warnung ausgezeichnet. Kapitel und Untertiteldatei sind weiterhin erreichbar. |

Die Untertitel enthalten die Handlungsanweisung zum jeweiligen Bild. Es gibt keine Tonspur. Zusätzlich sind die Schritte als Text mit eigener Navigation verfügbar. Native Ansagen, die Bedienung der browserspezifischen Mediensteuerung und der echte Browserzoom müssen im Einsatzumfeld geprüft werden. Dabei auch kontrollieren, ob die Untertitel ein wichtiges Bedienelement im Bild verdecken oder die Kapitelansage mit der Sprachausgabe des Players kollidiert.

## UX.06 · Arbeitsauftrag und Moderation

Die [Anleitung zur Erstnutzung](FIRST_USE.md) verlinkt den neutralen Auftrag und die Moderation getrennt. Für die manuelle Gegenprobe ein leeres Profil und einen Probelauf verwenden.

| Tastaturweg | Erwartung |
| --- | --- |
| **DE** oder **EN** wählen, Auftrag drucken und Druckvorschau schließen | Der Auftrag ist in der gewünschten Sprache lesbar. Die Druckansicht enthält keine Lösungs- oder Moderationshinweise. **Arbeitsplatz öffnen** kündigt den neuen Tab an. |
| In der Moderation die Sprache des Auftrags abweichend von der Oberfläche wählen und **Zeitmessung starten** mit **Eingabe** aktivieren | Der Auftrag trägt seine eigene Sprachkennung. Der Fokus liegt auf der Überschrift der laufenden Sitzung. Die Stoppuhr unterbricht die Sprachausgabe nicht im Sekundentakt. |
| **Irrweg**, **Erster Beleg**, anschließend **Antwort erhalten** oder **Abbruch erfassen** wählen | Jede Marke erscheint mit Zeit in der Liste. Die letzte wird als Status gemeldet. Die Überschrift der Auswertung erhält den Fokus. |
| Eine falsche Freigabe auswählen, Befund ausfüllen und **Sitzung abschließen** aktivieren | Die Warnung ist als Text verfügbar. Der Fokus steht bei der nächsten Sitzung oder am Abschluss. Der Eintrag ist per Tastatur aufklappbar. |
| Protokoll herunterladen und in einem leeren Tab einlesen | Erfolg oder Ablehnung ist als Text erkennbar. Beim erfolgreichen Laden liegt der Fokus auf der Überschrift der wiederaufgenommenen Reihe. |

Vor dem Einsatz mit den vorgesehenen Screenreadern und echtem Browserzoom prüfen. Die automatisierten Kontrollen der Fokusposition und der Seitenstruktur ersetzen diese Gegenprobe nicht.

## P4.34 · Betriebsprobe mit Tastatur

Mit **Strg + K** oder **⌘ + K** nach `INC-291` suchen und den Treffer mit Eingabe öffnen. Die Überschrift erhält den Fokus. **Eskalation verspätet** wählen. Am Regler die linke Pfeiltaste für 180 Sekunden drücken, dann die rechte für 181. Der Status nennt die Sperre und den Schritt auch ohne Farbe. Bei schmalem Bildschirm ersetzt die Auswahl **Übungsfälle** die Schaltflächen. Über **Referenzarchiv öffnen** und Browser-Zurück die Zeitwahl kontrollieren.

[Automatische Prüfung](../e2e/pilot-runbook.spec.ts) mit Tastatur, Fokus, DE/EN, Ereignisliste, schmaler Ansicht und Offline-Übergabe. Die Ausgabe des Reglers und der Statusmeldungen mit nativen Screenreadern bleibt zu prüfen.
