# Formale Spezifikation · Datenmodell 1

## Universum und Semantik

Sei K die Menge zugelassener, eindeutiger Bezeichner, H die Menge der 64-stelligen SHA-256-Hexwerte und ⊥ ein fehlender Verweis oder Wert. Zahlen sind endliche, durch den jeweiligen Speichertyp darstellbare Rohwerte. −0 normalisiert zu 0. Bytebereiche sind halboffen und liegen in [0,2³²). Kollisionen, unbekannte Schlüssel, gefährliche Objektnamen, NaN, Überläufe und unbekannte Formate führen zur Ablehnung. Zeichenketten werden als UTF-8 kodiert. Sortierung erfolgt lexikografisch nach UTF-16-Codeeinheiten ohne Gebietsschema.

| Typ | Definition |
| --- | --- |
| Project | Name, lokale Benutzer, geordnete Ereignisfolge J und daraus abgeleitete Register |
| User, Role | eindeutiges Kürzel und genau eine Rolle aus Administrator, Calibration Pilot, Calibration Engineer, Type Approval Authority |
| Responsibility | Relation User × (Parameter oder Funktionsgruppe), durch Administrator ersetzt |
| SoftwareA2L | Quelltext und Abbildung S von Parametern auf Adresse, Typ, Bytefolge, Umrechnung, Grenzen, Einheit und Gruppe |
| Dataset | Revisionshash, Variante, Elternhash, Schema-ID, partielle Änderung D und ausstehende Prüfpflicht |
| Variant, DeltaVariant | ID, xCU, optionaler fester Basishash und Head. Ein neuer Zweig hält eine leere Differenz |
| CalibrationComponent | Name, aufsteigende Version, Quellrevision und eindeutige Teilmenge ihrer Schlüssel |
| TemplateVersion | Name, Versionsnummer ab 1, Ereignishash, benannte Quellvariante, feste Quellrevision, nichtleere Menge belegter Schlüssel, Gültigkeitsbereich, Akteur, Zeitpunkt und Kommentar |
| Attribute, Label | benannte Metadaten pro Parameter einschließlich RXSWIN, Regulation Number und Status mit Farbcodierung |
| Comment | nichtleere, getrimmte Begründung eines Ereignisses |
| Task | projektweit eindeutige ID, Variante, Funktionsgruppe, Titel, zuständige Rolle, Ausgangsrevision, Status, ggf. eingereichte Revision und letztes Aufgabenereignis |
| ReviewPolicy | Kennzeichen aus Schema oder Metadaten, offene Prüfpflicht und an den Hash gebundene Entscheidung |
| VehicleRelease | Name und injektive Zuordnung von xCU zu freigegebenem Revisionshash |

Für partielle Abbildungen bedeutet (X ⊕ Y)(k) = Y(k), falls k ∈ dom Y, sonst X(k). Schreibaufrufe arbeiten als reine Zustandsübergänge T(P,e) → P′ oder Fehler. Jeder Fehler erhält P einschließlich J. Zugriff auf unbekannte Referenzen ist ein Fehler. Jede Revision hat genau einen direkten Datenvorgänger oder ist eine Wurzel. Der zweite Merge-Elternteil ist zusätzlich im Kommando belegt. Der erste gemeinsame Datenvorgänger bestimmt die Dreiwege-Basis. Eine erzeugte ID darf kein vorhandenes Objekt überschreiben.

## INV-01 · unveränderliches Journal

**Vorbedingung** Gültiger Akteur, Begründung, gültiger Zeitpunkt und zulässiges Kommando. Sei h₀ = 0⁶⁴. C ist JSON mit rekursiv sortierten Objektschlüsseln, ursprünglicher Arrayreihenfolge und ohne Leerzeichen.

**Nachbedingung** hᵢ = SHA256(UTF8(C(eᵢ))) für den Ereigniskörper mit prev=hᵢ₋₁, Akteur, Zeitpunkt, Kommentar, Kommando und Warnung. Das Kommando bindet neue Struktur oder bereits gehashte Referenzen und Änderungen. J′[0..|J|) = J. Bestehende Revisionsdatensätze bleiben gleich. Review und Release ergänzen nur Entscheidungen. Induktion über J bindet damit sämtliche früheren Strukturen und Werte.

**Fehler** HASH, VALIDATION, STALE oder COMMENT. Replay prüft Hash, Reihenfolge, Autorisierung, Warnung und alle Übergänge neu. Eine vollständig neu berechnete oder gekürzte Kette ist ohne extern verankerten Endhash nicht authentifizierbar.

## INV-02 · adressgebundener Import

**Vorbedingung** S ist am Ziel vorhanden. Die Intervalle Iₖ der Speicherwörter sind paarweise disjunkt. Nur die in A2L.03 definierten Bitfelder dürfen ein identisches Intervall teilen. Datensätze haben korrekte Länge, Start- und Abschlusssemantik und Prüfsumme. Intel HEX verlangt Summe modulo 256 = 0, Motorola Summe inklusive Count und Prüfsumme modulo 256 = 255.

**Nachbedingung** Die empfangenen Adressen bilden eine nichtleere Vereinigung ganzer Iₖ und der in A2L.04 festgelegten geschützten Bereiche. Ein Element wird genau einmal unter seiner Byteordnung dekodiert. Nicht gelieferte Werte bleiben erhalten. Keine direkte Übernahme von Dateiinhalt in SQL oder HTML.

**Fehler** SCHEMA, ADDRESS, CHECKSUM, FORMAT, TYPE. Unbekannte Ablageformen ohne belegbare Adressgrenzen werden gesperrt.

### A2L.01 · Auflösung vor der Adresszuordnung

Für einen [Dateisatz](A2L_INCLUDES.md) ist die Hauptdatei die Wurzel. Jede Kante führt zu genau einer gelieferten Datei relativ zur einbindenden Datei. Alle Dateien müssen erreichbar sein. Gleiche Pfade auch bei unterschiedlicher Großschreibung, Verlassen der Wurzel, ein Ziel im aktiven Pfadstapel oder Überschreiten eines Budgets sperren die Vorschau. Mehrfach besuchte Dateien sind zulässig, sofern jeder Verweis dem passenden Kontext und dem Lesebudget entspricht.

Für jede Quelle gilt `sha256 = SHA256(UTF8(Originaltext))` einschließlich eines vorhandenen BOM. Jede Einbindung wird in Quellreihenfolge mit genau einem LF davor und danach eingesetzt. Ein führendes BOM wird dabei entfernt. Die Deklaration jedes aktiven Parameters verweist auf die Datei und die einbasierte Position seines ursprünglichen Blocks. Für mehrere Module ist genau eines auszuwählen. Die Intervallprüfung und die CDFX-Bindung beziehen sich auf dieses aufgelöste Schema. Ein Fehler erzeugt weder eine Revision noch eine verwendbare Vorschau-ID. Replay muss aus den gespeicherten Originalen dieselbe Reihenfolge, die Prüfsummen und das Schema reproduzieren.

### A2L.02 · Direkte eingebettete Stützstellen

Für [dieses Profil](A2L_STD_AXIS.md) bilden die Speicherpositionen eine Permutation von 1 bis zur Feldanzahl. Ein Achsenfeld hat die feste Länge nᵢ aus `FIX_NO_AXIS_PTS` und der zugehörigen `AXIS_DESCR`. Die Länge von `FNC_VALUES` ist das Produkt aller Achsenlängen. Bei der Basisadresse a gilt für Feld j mit Typbreite wⱼ und Länge mⱼ die Startadresse `b[j] = a + sum(m[i] * w[i] für i < j)`. Feld j belegt [bⱼ, bⱼ + mⱼwⱼ). Jede Adresse muss ohne zusätzliche Füllbytes die angegebene Ausrichtung erfüllen. Die obere Grenze darf 2³² nicht überschreiten. Bei deklarierten Segmenten muss der Datensatz in genau einem Segment enthalten sein.

Für eine fallende Ablage wird der logische Punkt i aus Speicherplatz n−1−i gelesen, andernfalls aus i. Alle logischen physikalischen Punkte müssen innerhalb der Grenzen liegen und streng steigen. Bei einer Bildübernahme müssen alle eingebetteten Punkte jedes berührten Datensatzes vorliegen. Vor Ausgabe einer Patch-Kopie gilt an jeder zugehörigen Achsenadresse die Bytegleichheit des resultierenden Werts mit dem gewählten Stand. Ein nicht zum Schreiben gewähltes Byte bleibt unabhängig davon unverändert.

### A2L.03 · Disjunkte Bitfelder

Sei W das gemäß der Bytefolge dekodierte vorzeichenlose Wort der Breite b. Für jede [Maske](A2L_BIT_MASK.md) Mᵢ gilt `0 < Mᵢ < 2^b`. Alle Felder desselben Worts stimmen in Adresse, Typ und Bytefolge überein. Für i ≠ j gilt `Mᵢ & Mⱼ = 0`. Der Import zählt jedes Wort einmal und verlangt sämtliche Bytes. Die Anzahl der logischen Werte entspricht der Zahl der Felder.

Mit `tᵢ = Mᵢ & -Mᵢ` lautet der Rohwert `rᵢ = (W & Mᵢ) / tᵢ`. Die Umrechnung erfolgt anschließend. Schreibbar sind sichere ganze Zahlen r ≥ 0 mit `(r × tᵢ) & Mᵢ = r × tᵢ`. Lücken werden nicht verdichtet. Für die Vereinigung U aller Feldmasken ist `W & ~U` der festzuhaltende Rest. Bei U kleiner als der Vollmaske ist ein bestätigter Rest auch für den Wert null erforderlich.

Beim Patch bezeichnet B die Vereinigung der gewählten Masken, Z das Original des Patch-Ziels und P die Vereinigung der positionierten Feldwerte. Das Ergebnis `Z′ = (Z & ~B) | P` erfüllt `(Z′ XOR Z) & ~B = 0`. Die Reihenfolge der ausgewählten Felder ist unerheblich. Bei normalen Exporten gilt B = U. Fehlende Originalbits sperren die Ausgabe. Widersprüchliche Restbits sperren den erneuten Import in denselben Stand.

### A2L.04 · Bildabhängige Intervalle

Für jede eingebettete Achse i mit Kapazität Cᵢ gilt `1 ≤ nᵢ ≤ Cᵢ`. Die aktuelle Länge nᵢ ist entweder explizit fest oder der ganzzahlige Wert eines vollständig gelesenen Zählers in der Bytefolge des Objekts. Der physische Abstand in Zellen beträgt für die schnellste Dimension f bei statischer Belegung `s = C_f`, sonst `s = n_f`. Bei Startadresse a des Wertefelds und Zellbreite b hat der aktive Speicherindex j die Adresse `a + b × (⌊j / n_f⌋ × s + j mod n_f)`. Für `ROW_DIR` ist f die X-Achse, für `COLUMN_DIR` bei zwei Dimensionen die Y-Achse.

Die Menge K der Zähler- und Zeigerbytes und die Menge R aller Füll-, Reserve- und inaktiven Bytes sind untereinander und von allen aktiven Iₖ disjunkt. Alle Intervalle des Datensatzes einschließlich der Zeigerziele liegen vollständig in demselben eindeutigen Segment. Jeder Zeiger ist ungleich null und genau einmal aufzulösen. Kein fehlendes Byte wird ersetzt. Der Import von A2L und Bild ist eine einzelne Revision. Das CDFX-Schema bindet `SHA256(canonical({source, plans}))` für das [bildabhängige Profil](A2L_DYNAMIC_LAYOUT.md).

Für den normalen Export E und das Eingangsbild B gilt `E[K ∪ R] = B[K ∪ R]`. Eine Patch-Kopie P des Ziels Z erfordert `Z[K] = B[K]` und vollständige Intervalle. Dann gilt `P[K ∪ R] = Z[K ∪ R]`. Die Auswahl darf nur aktive Wert- oder Achsenbytes umfassen. Abweichungen sperren die Ausgabe.

### A2L.05 · Rückrichtung auf diskreten Rohcodes

Sei D die gesamte Menge der Codes des angegebenen Typs `UBYTE`, `SBYTE`, `UWORD` oder `SWORD`. F bezeichnet `FORMULA`, G die explizite `FORMULA_INV`, ε = 2⁻⁵². Alle berechneten Zwischenergebnisse müssen endlich sein. Für die Vollprüfung gilt bei jedem x in D mit y = F(x) und k = round(G(y)) die folgende Bedingung.

- Für je zwei benachbarte Codes muss die Differenz der Vorwärtswerte stets dasselbe Vorzeichen haben. Ihr Betrag muss größer als 32 ε · max(|y₁|, |y₂|) sein.
- k ist eine sicher darstellbare ganze Zahl, |G(y) − k| ≤ 32 ε · max(1024, |k|) und k = x.
- Die Vorwärtsprobe verlangt |F(k) − y| ≤ 8 ε · max(|F(k)|, |y|).

Ein neuer physikalischer Sollwert y durchläuft dieselbe Rück- und Vorwärtsprobe. Sowohl y als auch F(k) müssen innerhalb der angegebenen Grenzen liegen. Die Speicherprobe verlangt k ∈ D und gegebenenfalls darstellbare Maskenbits. Auch ein direkt eingegebener Rohcode durchläuft die Rückprobe. Die Vollprüfung verwendet alle Codes des Speichertyps, bei Bitfeldern also eine Obermenge des tatsächlich nutzbaren Bereichs.

Fehlt G oder ist der Typ außerhalb des Profils, entsteht kein bestätigbarer Import. Ein fehlerhafter Nachweis stoppt vor der Revision. Das [Formelprofil](A2L_FORMULA.md) legt die syntaktischen und numerischen Grenzen fest.

### A2L.06 · Abdeckung des ausgewählten Moduls

O umfasst die Kalibrierobjekte. Jedem Objekt o ist eine nicht leere Menge gespeicherter Zellen C(o) zugeordnet. Jede Zelle hat genau einen Besitzer. Die Lage einer Zelle allein ist kein eindeutiger Schlüssel, weil Bitfelder dieselbe Adresse teilen dürfen. Der Status von o ist die strengste Einstufung seiner Zellen in der Reihenfolge schreibbar, nur lesbar, abgewiesen.

Der [Abgleich](A2L_COMPATIBILITY.md) verlangt dasselbe Profil, Modul und dieselbe Menge von Pfaden mit Hashes. Für Objekte und für Zellen innerhalb jedes Objekts gilt eine bijektive Zuordnung mit identischen Pflichtmerkmalen. Doppelte Einträge, unbekannter Umfang, Parserabbruch oder fehlende Referenz schließen Prozentwerte aus. Die Zähler jeder Ebene summieren sich bei vollständiger Auflösung zur jeweiligen Gesamtzahl.

Bei vollständiger Übereinstimmung gilt für jede Ebene mit W schreibbaren von N erfassten Einträgen die Prozentangabe floor(1000 · W / N) / 10. Das Ergebnis ist unabhängig von Seitenposition, Sprache und Suchfilter. Für jeden Lauf bleibt der Projektstand unverändert. Eine Bestätigung mit einem früheren Importschlüssel scheitert.

### A2L.07 · Belegung je Segment

Die [Segmentkarte](PARTIAL_IMAGE.md) definiert paarweise disjunkte Intervalle Sᵢ = [aᵢ, aᵢ + nᵢ) im 32-Bit-Adressraum. D enthält alle gelieferten Datenadressen. Jede Adresse kommt höchstens einmal vor und liegt in genau einem Sᵢ. Es gilt min D = a₀ = bestätigte Basis. Zielkennung samt Nullbyte liegt vollständig im vereinbarten Firmwaresegment und entspricht der A2L und der Bestätigung.

Die Schlüssel und Anfangsadressen der Karte bilden exakt die aufgelösten Zellen ab. P ist die Vereinigung ihrer vollständigen Speicherintervalle. Jedes Intervall liegt in einem Kalibriersegment und P ⊆ D. Nur disjunkte Bitmasken desselben Speicherworts dürfen Bytes teilen. Für jedes Sᵢ gilt die disjunkte Zerlegung in Parameter Sᵢ ∩ P, Fremdbytes (Sᵢ ∩ D) ∖ P und Lücken Sᵢ ∖ D. Die drei Anzahlen ergeben nᵢ. Reserven und Steuerfelder bleiben außerhalb von P.

Jeder Fehler stoppt die gesamte Ausgabe. Für Erfolg und Fehler bleiben Projekt, Revisionen und Journal identisch. Die Operation erzeugt keine Übernahmeberechtigung.

### A2L.07b · Explizite BIN-Abbildung

Für eine Datei der Länge N definiert die vorab bestätigte Karte 1 bis 1.024 Blöcke mit Dateiposition oᵢ, Zieladresse tᵢ, Länge lᵢ und SHA-256 hᵢ. Es gilt o₀ = 0, t₀ = bestätigte Basis, 1 ≤ lᵢ ≤ 2²⁰, oᵢ₊₁ = oᵢ + lᵢ, tᵢ₊₁ ≥ tᵢ + lᵢ. Das letzte Dateiende ist genau N ≤ 2²⁵. Jedes Zielintervall [tᵢ, tᵢ + lᵢ) liegt vollständig in einem Sⱼ.

Für 0 ≤ k < lᵢ gilt f(oᵢ + k) = tᵢ + k. f ist total und streng monoton auf [0, N). D ist das Bild von f und unabhängig von den Bytewerten. Vor der Verarbeitung muss SHA-256 über die gelesenen lᵢ Bytes gleich hᵢ sein. Bei jeder Abweichung entfällt der gesamte Befund. Es gelten alle Belegungs- und Identitätsbedingungen aus A2L.07.

### P4.21 · Weitergehende Dateibedingungen

Für ein Feld mit Dimensionen d₀ bis dₙ₋₁ gilt N = ∏ dᵢ. Bei kompakter Ablage hat der Speicherindex j die Adresse a + j · Breite für 0 ≤ j < N. Bei ROW_DIR wird zuerst durch d₀ dividiert und der Rest ist der X-Index. COLUMN_DIR vertauscht für Felder ab zwei Dimensionen die ersten beiden Schritte. Grenzen und zugehörige Achsdefinitionen müssen konsistent sein. Für gemeinsam verwendete Achsen müssen nach Berücksichtigung der Ablagerichtung alle logischen Stützpunkte physikalisch streng steigen. Bei nicht auflösbarer Achse scheitert die Definition, bei mangelhafter Belegung die Freigabe.

Für eine Texttabelle sind die geschlossenen Intervalle paarweise disjunkt. Die Umkehr eines Textes ist nur zulässig, wenn er genau einmal für einen einzelnen Rohwert angegeben ist und vom Default abweicht. Ein Rohwert ohne Zuordnung und ohne Default ist unzulässig.

Bei CDFX muss das aus dem gebundenen Schema S, der Ziel-xCU, den importierten Rohwerten und Metadaten rekonstruierte Dokument der Eingabe byteweise gleichen. Bei Replay muss sein Hash dem Ereignis entsprechen. Werte und Metadaten bilden eine atomare Revision mit gemeinsamer Reviewpflicht. Frühere Freigaben werden nicht übertragen.

Für eine Patch-Kopie sei A die Vereinigung der vollständigen Intervalle aller explizit gewählten Parameter. A muss eine Teilmenge der Adressen des gültigen Originals sein. Die Adressmenge der Kopie ist gleich der des Originals. Innerhalb von A stimmen die gewählten Bits mit dem freigegebenen Stand überein. Für unmaskierte Parameter umfasst die Auswahl sämtliche Bits. Alle übrigen Bits entsprechen dem Original. Nur die betroffenen Datenstellen und ihre Satzprüfsummen dürfen sich im Text ändern. Die Umwandlung einer bereits passenden Datei ist die Identität. Eine fehlende Voraussetzung liefert keine Ausgabedatei.

## INV-03 · Schreibberechtigung

**Vorbedingung** Für alle betroffenen k gilt write(u,k) genau dann, wenn u Pilot oder Administrator ist oder u Engineer mit expliziter Zuweisung k oder Gruppe(k) ist. Eine leere Relation gewährt dem Engineer keine Rechte. Für Rollenzuweisungen ist Administration erforderlich. Schema- und Variantenverwaltung erfolgt durch Pilot oder Administration.

**Nachbedingung** Nur autorisierte Werte werden übernommen. Alle Schlüssel einer Sammeloperation werden vor Übernahme geprüft. Eine Komponente referenziert ihre unveränderliche Quellversion. Anwendung prüft Kompatibilität und Rechte erneut. Approval und Release haben gesonderte Rechte.

**Fehler** FORBIDDEN, UNKNOWN, TYPE. Auch eine einzelne verbotene Änderung verwirft den gesamten Vorschlag.

### Vorlagenübernahme

Pilot oder Administration dürfen eine Version anlegen. Ihre Nummer ist eins plus die Zahl der vorherigen Versionen desselben Namens. Für Version t mit Auswahl Kₜ, Quelle s und Ziel z müssen Vorlagenhash, xCU und bei Gültigkeitsbereich `schema` auch der A2L-Quelltext übereinstimmen. Für jedes k ∈ Kₜ müssen ein Quellwert, ein kompatibler Zielparameter und write(u,k) vorliegen. Kompatibilität umfasst Kennung, Datentyp, Einheit, Faktor, Offset und Umrechnungstabelle. Der physikalische Quellwert muss im geschlossenen Grenzintervall des Ziels liegen. Eine Verletzung verwirft den gesamten Vorgang, auch bei einem im Ziel bereits identischen Rohwert.

Die Änderungsmenge ist M = {k ∈ Kₜ | R(s)(k) ≠ R(z)(k)}. Für M = ∅ wird NO_CHANGE gemeldet. Andernfalls gilt D′ = R(s) eingeschränkt auf M. Die Auswahl und die Quelle bleiben fest. Die Zielmetadaten bleiben erhalten. Ein geschützter Schlüssel in M löst nach INV-07 eine Prüfpflicht aus, wenn die Kennzeichnung auf einer der beiden Seiten vorliegt. Eine offene Prüfpflicht des Ziels bleibt bestehen.

### Zuständigkeit und Aufgabenstatus

Sei G(v,g) die Menge der Schlüssel im aktuellen Schema der Variante v mit Gruppe g. Eine Zuweisung an Pilot oder Engineer setzt G(v,g) ≠ ∅ und write(u,k) für jedes k ∈ G(v,g) voraus. Für die Berechtigung zählt der aktuelle Zustand der Rechte. Ein Aufgabenereignis verändert ausschließlich das Journal und dessen Aufgabenprojektion. Es vergibt keine Rechte und verändert weder den Revisionshash noch die Entscheidungen aus INV-07.

| Ausgang | Schritt | Rolle und Bedingung | Ziel |
| --- | --- | --- | --- |
| Keine Aufgabe | Anlegen | Pilot oder Administrator, freie ID und zulässige Zuweisung | Offen |
| Offen | Starten | Zuständige Rolle mit vollständigen Rechten | In Arbeit |
| In Arbeit | Einreichen | Zuständige Rolle mit vollständigen Rechten | Zur Prüfung mit aktuellem Revisionshash |
| Zur Prüfung | Zurückgeben | Prüfstelle | In Arbeit ohne Einreichung |
| Zur Prüfung | Abschließen | Prüfstelle, gleicher Revisionshash und weiterhin gültige Zuweisung | Erledigt mit eingereichtem Hash |
| Offen, in Arbeit oder zur Prüfung | Eskalieren | Zuständige Rolle, Pilot oder Administrator. In der Prüfung zusätzlich die Prüfstelle | Eskaliert |
| Offen, in Arbeit oder eskaliert | Neu zuweisen | Pilot oder Administrator, zulässige neue Rolle. Dieselbe Rolle nur nach Eskalation | Offen ohne Einreichung |
| Jeder noch laufende Zustand | Abbrechen | Pilot oder Administrator | Abgebrochen |

Alle Schritte erfordern einen Kommentar. Folgeschritte referenzieren die gleiche Variante und den Hash des letzten Aufgabenereignisses. Durch Schemawechsel verlorene Gruppen und entzogene Rechte verhindern reguläre Bearbeitung und Abschluss. Eskalation und Abbruch bleiben möglich. Erledigt und Abgebrochen sind Endzustände. Eine offene Aufgabe ist keine zusätzliche Freigabesperre. Der Abschluss ersetzt keine der bestehenden Prüfungen.

## INV-04 · Dreiwege-Merge

**Vorbedingung** Gemeinsamer Vorfahr und identisches Schema der drei Stände. Seien b,a,c die effektiven Werte inklusive ⊥. Vergleiche erfolgen auf Rohwerten.

| Bedingung in dieser Reihenfolge | Ergebnis |
| --- | --- |
| a = c | a |
| a = b | c |
| c = b | a |
| sonst | Konflikt (b,a,c) |

**Nachbedingung** Für jeden Konflikt wählt ausschließlich der Pilot explizit einen Zweig. Konfliktmenge und Schlüssel der Auflösungen stimmen exakt überein. Das Ergebnis wird gegen den aktuellen Ziel-Head differenziert. Disjunkte Teilmengen partitionieren dom S. Punktweise Auswertung und sortierte Vereinigung sind unabhängig vom Worker-Zeitplan.

**Fehler** BASE, CONFLICT, FORBIDDEN, STALE. Eine erneute Berechnung vor dem Commit verhindert die Übernahme veralteter Vorschauen.

## INV-05 · Migration

**Vorbedingung** Schemawechsel auf gültiges S′. Gleichheit umfasst Schlüssel und kompatible Rohdarstellung samt Umrechnung. Bei unmaskierten Werten ist eine reine Adressverschiebung zulässig. Maskierte Felder verlangen zusätzlich gleiche Bitmaske, Adresse und Bytefolge. Ein Schemawechsel verwirft alle zuvor gespeicherten Restbits.

**Nachbedingung** ADDED = dom S′ ∖ dom S, REMOVED = dom S ∖ dom S′. TYPE_CHANGED umfasst die inkompatiblen gemeinsamen Schlüssel. Die drei Klassen sowie die kompatiblen Schlüssel sind paarweise disjunkt und überdecken die Vereinigung. Nur kompatible Schlüssel erben Werte. Gelöschte oder inkompatible Werte dürfen bei späterer Wiedereinführung nicht wiederauftauchen. Klassen im Journal ausweisen.

**Fehler** SCHEMA oder FORBIDDEN. Fehlende Werte blockieren Release mit INCOMPLETE.

## INV-06 · Prüfung

**Vorbedingung** Physikalischer Wert x = f(raw) ist endlich. Stichprobe sind bis zu 32 frühere, explizit geschriebene und kompatible Vorgängerwerte desselben Parameters, jüngster zuerst. Keine Mischung fremder Einheiten. Ein Schemawechsel beendet die Stichprobe. Reine Metadatenereignisse wiederholen keinen Messwert.

**Nachbedingung** LIMIT bei x < min oder x > max. Ab vier historischen Werten zusätzlich Z bei σ > 0 und |x−μ| > 3σ mit Populationsstreuung. IQR bei x außerhalb [Q₁−1,5·IQR, Q₃+1,5·IQR], IQR = Q₃−Q₁. Für sortierte Werte gilt Qₚ = lineare Interpolation an (n−1)p. Bei IQR = 0 werden Abweichungen markiert. Fehlende Werte liefern MISSING. Vor jedem Release wird neu gerechnet. Nur eine leere Befundmenge darf passieren.

**Fehler** OUTLIER, INCOMPLETE oder TYPE. Befundcodes sind deterministisch. Sie ersetzen die technische Bewertung durch Menschen nicht.

### Ergänzende Variantenprüfung

Für Zielvariante v und eine nicht leere Auswahl anderer Varianten derselben xCU zählt jeder aktuelle Revisionshash höchstens einmal. Den Hash des Ziels ausschließen. Bei mehreren Namen für denselben Stand zählt der lexikografisch erste. Für jeden Zielparameter separat die kompatiblen, vorhandenen, innerhalb ihrer eigenen A2L-Grenzen liegenden physikalischen Referenzwerte bilden. Auf diese Werte dieselbe Quartilsinterpolation und IQR-Grenze wie oben anwenden. Die Intervallgrenzen sind eingeschlossen. Bei fehlendem Zielwert, weniger als vier verwendbaren Referenzen oder nicht endlich darstellbaren Bereichsgrenzen erfolgt keine statistische Wertung.

Diese optionale Auswertung ist ein Lesevorgang. Sie verändert weder die Stichprobe der historischen Prüfung noch die Vorbedingungen der Freigabe. Unterschiedliche Revisionshashes garantieren keine statistische Unabhängigkeit.

## INV-07 · homologationsrelevante Änderung

**Vorbedingung** Regulierte Schlüssel tragen ein Schema-Kennzeichen oder entsprechende Attribute. Auch das Hinzufügen und Entfernen der Kennzeichnung ist prüfpflichtig.

**Nachbedingung** Für regulierte Änderungen enthält dasselbe unveränderliche Ereignis eine CB Warning. Ein Nachfolger erbt offene Pflichten bis zu einer Freigabe. Ein neuer Hash verlangt dann erneut eine Entscheidung. Nur die Prüfstelle darf für den konkreten Hash bestätigen oder ablehnen. Die Entscheidung erfordert eine offene Prüfpflicht und eine Begründung von höchstens 2000 Zeichen mit Inhalt nach dem Trimmen. Einmal entschieden, ist keine zweite Entscheidung für denselben Hash zulässig. Die Ablehnung verweist auf den geprüften Hash und lässt ihn unverändert. Alle Varianten auf genau diesem Hash bleiben gesperrt. Die erste echte Korrektur hat eine andere Revision mit offener Prüfpflicht. Der abgelehnte Vorgänger bleibt im Journal nachweisbar. Nur der Pilot darf nach INV-06 und erfüllter Prüfpflicht freigeben. Ein Fahrzeug bündelt ausschließlich freigegebene Hashes verschiedener xCUs. Warnungen bleiben nach Freigabe erhalten.

**Fehler** REVIEW_REQUIRED, REVIEW_REJECTED, COMMENT, FORBIDDEN, RELEASED oder VEHICLE. Der Review ist eine interne Prozessregel.

## INV-08 · Delta-Auflösung

**Vorbedingung** Der Basishash ist vorhanden und älter. Jede Kette terminiert an einer Wurzel. Migrationsgrenzen folgen INV-05.

**Nachbedingung** R(⊥)=∅. R(r) = compatible(R(parent(r)),Sᵣ) ⊕ Dᵣ. Ein Override ist genau dann gespeichert, wenn er vom übernommenen Wert abweicht. Durch Einsetzen folgt für gleiche S das rechtsüberschreibende Falten entlang des gesamten Pfads. Neue Änderungen der Basis verändern keine historischen Zweige.

**Fehler** BASE, NO_CHANGE, UNKNOWN. Fehlende Vorgänger und zyklische Eingaben werden verworfen.

### Herkunft eines wirksamen Vorlagenwerts

Für jede Variante und jeden Schlüssel ist die Herkunft entweder der Hash einer konkreten Übernahme oder ⊥. Eine Verzweigung erbt die Zuordnung der Basis im Zeitpunkt der Verzweigung. Eine Übernahme belegt nur M mit ihrem Hash. Ein Merge übernimmt für tatsächlich geänderte Schlüssel die Zuordnung des anderen Zweigs. Sonstige Wertänderungen setzen die betroffenen Schlüssel auf ⊥. Eine Migration entfernt die Herkunft gelöschter oder inkompatibler Schlüssel. Unberührte Schlüssel behalten ihre Zuordnung. Numerische Gleichheit allein stellt eine verlorene Herkunft nie wieder her.

Ein Fahrzeugstand verwendet die Zuordnung zum Zeitpunkt seines Journalereignisses. Spätere Änderungen eines Mitglieds beeinflussen diese Auskunft nicht. Bei einer erneuten Übernahme über eine andere Vorlage zählt deren konkretes Ereignis. Eine indirekte Kette inhaltlich ähnlicher Vorlagen wird nicht behauptet.

## Referenzgebundene Fahrzeugstände

Ergänzung zu INV-01 und INV-07. Für eine Auswahl V sei X die Folge der xCU-Kennungen der gewählten Varianten und S die Menge ihrer Kennungen. Das Kommando `vehicle` verlangt Pilot, Kommentar, neue ID, |S| = |X| ≥ 2 und freigegebene Köpfe sämtlicher Elemente aus V. Ein optionaler Verweis `baseline` muss auf einen schon gebündelten Fahrzeugstand B zeigen. Dann gilt zusätzlich S = dom(B). Derselbe Umfang bei vertauschter xCU genügt nicht. Die Auswahl der Varianten und die Revisionshashes dürfen abweichen. Ohne Verweis wird keine Aussage über Vollständigkeit gegenüber einem anderen Fahrzeug getroffen.

Eine gespeicherte Zuordnung verwendet den gewählten Variantennamen aus dem Ereignis und den eingefrorenen Hash zur jeweiligen xCU. Urheberzweig und freigebender Zweig können anders heißen. Die Vorprüfung ist ein Lesevorgang. Erst die Domäne prüft zusätzlich Rolle, ID und Kommentar. Die Sitzung verlangt den erwarteten Journalstand. Ein Fehler erzeugt kein neues Fahrzeug.

Das Manifest M(P,F) wird durch das Journal bis einschließlich F bestimmt. Für jede zulässige Fortschreibung J gilt M(P ⧺ J,F) = M(P,F). Der Dateivergleich prüft die exakten UTF-8-Bytes der kanonischen Darstellung. Die unabhängige CLI prüft vor der Ableitung auch den Rest des vorgelegten Journals. Die Funktion gibt keine Aussage zu Hardware, Ziel-VIN, tatsächlicher ECU-Firmware oder Vertrauenswürdigkeit einer Identität ab.

### E3 · Entscheidungsbedingung für modellgebundene Stände

Ergänzung zu INV-01, INV-03, INV-06 und INV-07. P bezeichnet das letzte aktivierte Modell im Präfix vor dem Fahrzeugereignis, H den SHA-256-Wert seiner kanonischen Darstellung. Nur die Prüfstelle darf P mit Kommentar setzen. Eine Folgeversion verlangt unveränderte Zielkennung und eine strikt höhere Versionsnummer. Jede Alternative muss in mindestens einer widerspruchsfreien Auswahl mit mindestens zwei xCUs erreichbar sein. Eine ausgeschöpfte Suchgrenze verhindert die Aktivierung.

Ohne P gilt der bisherige Pfad nur für Befehle ohne Istbeleg. Mit P ist die Bündelung genau dann zulässig, wenn neben den bisherigen Bedingungen alle folgenden Aussagen gelten.

1. Modellhash, Familie, Typ und Markt des Belegs stimmen mit P überein. Das UTC-Ereignisdatum liegt im geschlossenen Gültigkeitsintervall.
2. Die Pflichtmenge ist Teilmenge von S und S ist Teilmenge der Modellmenge. Jede ausgewählte xCU hat genau eine Istzeile und es gibt keine andere Zeile.
3. Jeder Revisionshash stimmt mit dem gewählten Kopf überein. Die zugelassene Software nennt genau eine passende Hardware, Artefaktprüfsumme und RXSWIN-Zuordnung. Kein belegtes RXSWIN-Revisionsattribut widerspricht ihr.
4. Für jede Regel mit wahrer Quellbedingung muss der Zielstand bei `requires` vorliegen und bei `excludes` fehlen. Die Konjunktion aller Ergebnisse verhindert, dass eine spätere Regel eine Sperre aufhebt.

Die Nachbedingung umfasst die unter H getroffene Entscheidung. Eine Änderung der aktiven Version verändert keine früheren Fahrzeugnachweise. Geprüft werden eingereichte Belege. Eine kontrollierte Herkunft ist außerhalb dieses lokalen Modells sicherzustellen.

## Adressierung lokaler Arbeitsprojekte

Die Speicherabbildung S ordnet einer lokalen ID d genau ein SQLite-Abbild zu. Der feste Eintrag `default` adressiert den bisherigen Stand. Die lokale ID ist unabhängig von Projektname und Ereignishash. Für d ≠ e darf S(d) = S(e) gelten. Eine Worker-Sitzung bindet d bis zu ihrem Ende.

- **Lesen** einer bekannten ID liefert ausschließlich das geprüfte S(d). Unbekannte IDs und fehlende registrierte Abbilder erzeugen einen Fehler. Die Erstanlage ist auf das neue Stammprojekt beschränkt.
- **Speichern** prüft unter der Schreibsperre, ob der beim letzten Öffnen oder Speichern beobachtete Dateihash weiter gilt. Nur dann darf S′ = S ⊕ {d ↦ B} für das geprüfte Folgeabbild B gelten. Alle anderen Einträge bleiben gleich. Eine Ersetzung des vollständigen Journals verlangt zusätzlich eine ausdrückliche Bestätigung.
- **Anlegen** verwendet eine frische ID e ∉ dom S und einen freien lokalen Namen. Der Verzeichniseintrag und S′(e) werden gemeinsam sichtbar. Für jedes d ∈ dom S bleibt S′(d) = S(d). Eine Kopie erhält das vollständige bisherige Journal unverändert. Eine bestätigte Importvorschau kann nur einmal erfolgreich verwendet werden.
- **Abbruch** vor dem Commit lässt S unverändert. Bei Abbruch der Rückmeldung nach dem Commit kann das neue vollständige Projekt bereits sichtbar sein. Ein Neustart muss deshalb das Verzeichnis neu lesen. Ein Benutzer kann anschließend den Stand prüfen.

INV-01 gilt innerhalb jedes übernommenen Journals. Die lokale Zuordnung ist kein übertragbarer Herkunftsnachweis.

## Gebundene Serien und Prüfbelege

**Serienregel.** Die Prüfstelle versioniert je ID beginnend mit 1 in Einzelschritten. Komponente und xCU bleiben fest. Quelle, Schlüssel, Einheit, numerisches Intervall, Einsatzbereich, Ausnahmen, Zuständigkeit und letzter UTC-Tag sind durch das Regelereignis gebunden. Die Zielmenge T entsteht durch Schnitt mit xCU, wörtlichem Namenspräfix und gegebenenfalls Komponentenabhängigkeit, gefolgt vom Abzug begründeter Ausnahmen. Ihre kanonische Darstellung enthält alle Paare (Name, Kopfhash) in aufsteigender Namensfolge.

**Vorbedingung.** Der Serienkopf nennt den aktuellen Journal-Endhash, die gültige Regel und exakt T. Für jedes Ziel gelten die Kompatibilitäts- und Schreibregeln aus INV-03 für sämtliche Schlüssel. Die physischen Zielwerte liegen innerhalb der jeweiligen A2L-Grenzen, die numerische Prüfgröße zusätzlich im geschlossenen Regelintervall. Betroffene Achsen müssen geordnet sein. Mindestens ein Ziel ändert sich. Der Worker verlangt vor der Bestätigung den Abruf aller Vorschauseiten.

**Nachbedingung.** Für D als geordnete Teilfolge der tatsächlich geänderten Ziele enthält das Journal genau 1 + |D| weitere Ereignisse. Jede neue Revision hat den vorherigen Kopf ihres Zweigs als Elternteil. Der Gruppenverweis ist der Hash des Serienkopfs. Alle anderen Köpfe bleiben erhalten. Die Speichertransaktion veröffentlicht den ganzen Folgestand oder keinen Teil davon. Beim Replay nach INV-01 muss die regenerierte Folge vollständig und kanonisch gleich vorliegen.

**Serienstichprobe.** Die Quartile gemäß INV-06 verwenden die kompatiblen, vorhandenen, innerhalb der A2L-Grenzen liegenden Ausgangswerte der Prüfgröße, je Revisionshash einmal. Ab vier Werten entsteht ein Hinweisband. Für bewertbare Zielzweige sind Fehlalarme Hinweise innerhalb der Fachgrenzen und übersehene Verstöße fehlende Hinweise außerhalb dieser Grenzen. Ohne Wertung entsteht weder ein Fehlalarm noch ein übersehener Verstoß. Die fachliche Zielprüfung bleibt unabhängig davon aktiv.

**Pflichtbeleg.** Ohne Vorgabe gilt die bisherige Bedingung. Andernfalls muss der zuletzt zur aktuellen Revision gebundene Bericht zur aktiven Vorgabe, xCU, Prüfstand und Konfiguration passen. Zusätzlich gelten `result = pass`, kein Widerruf und `date ≤ UTC-Tag ≤ until`. Beim Binden ist der SHA-256 der unveränderten UTF-8-Datei mit dem separat angegebenen Wert zu vergleichen. Ein Verstoß sperrt die Bindung. Ein fehlender gültiger Erfolg sperrt Freigabe, neue Bündelung und Patch-Kopie. Ein historischer Fahrzeugbeleg behält die zum damaligen Ereignis gültigen Laufdaten.

## E6 · Sollverhalten des öffentlichen Vertrags

Die folgenden Aussagen sind Bedingungen für eine künftige Implementierung. [Die Tests](../tests/enterprise-contract.test.ts) verwenden synthetische Eingaben. Sie ändern die lokale Journal- und Freigabesemantik nicht.

**Vorgang.** K = (Mandant, Projekt, Vorgangsart, ID). Die Bindung B enthält die geprüfte Person, den bestätigten Standort und den vollständigen validierten Nachrichteninhalt. Vor jedem Zugriff gilt die aktuelle Berechtigung. Scheitert diese, darf die Antwort keine Versions- oder früheren Entscheidungsdaten offenlegen.

**Wiederholung.** Für eine zuvor aufgezeichnete Entscheidung mit Schlüssel K und gleicher Bindung B gilt Antwort′ = Antwort und ΔProjektversion = 0. Das gilt auch nach weiteren gültigen Buchungen. Bei gleicher Kennung und abweichender Bindung folgt nach erfolgreicher Autorisierung `ID_REUSE`. Ohne frühere Entscheidung verlangt der Import die Gleichheit von `expectedVersion` und aktuellem Zähler. Eine Abweichung erzeugt `VERSION_CONFLICT`. Im Erfolgsfall steigt der Zähler genau um eins. Zwei unterschiedliche Anlieferungen mit derselben Ausgangsversion können damit höchstens einen erfolgreichen Übergang auslösen.

**Freigabe.** Eine positive neue Entscheidung verlangt unter anderem gültige Identität und Rechte, getrennte Urheberschaft, übereinstimmenden Stand, bestandene Pflichtprüfungen, die vollständige Bindung aus `x-decision-binding`, aktuellen Zeitpunkt vor `expiresAt` und einen extern erfolgreich geprüften Beleg. Die Entscheidung und der Verbrauch der eindeutigen Challenge bilden einen Übergang. Der Abruf einer früheren Antwort ist kein zweiter Verbrauch. `reject` ist als Entscheidung zulässig. Der Freigabeindex setzt `approve` voraus.

**Beobachtbare Folge für `orion-sites/1`.** Für jeden Schritt i im [vorgegebenen Plan](../contracts/e6/orion-plan.ts) muss die Antwort an Position i zur Operation und zum HTTP-Status passen. Die bisher bestätigte Folge bestimmt die früheren Ergebnisse und den Stand je Mandant und Projekt. Für eine berechtigte Wiederholung mit Ziel j < i müssen Status und validierter Inhalt mit Antwort j übereinstimmen. Die Reihenfolge der JSON-Objektschlüssel ist unerheblich. Bei entzogener Berechtigung gilt die aktuelle Sperre. Nur ein erfolgreicher Erstimport erhöht den Zähler. Der Export an Position 17 verweist auf die Entscheidung an Position 9, auch wenn der Import an Position 12 den Zähler bereits erhöht hat.

Die Folge besteht genau dann, wenn alle 18 Schritte vollständig, geordnet und ohne Abweichung vorliegen. Bei der ersten Abweichung i sind genau i − 1 Schritte bestätigt. Ein späterer Treffer kann den Fehler nicht aufheben. Das Ergebnis gilt für die beobachteten Antworten. Der tatsächliche persistente Zustand des Dienstes ist separat zu belegen.

**Wiederanlauf für `orion-sites/1`.** Voraussetzung sind 18 bestätigte Antworten. Für jede Kombination aus Mandant und Projekt ist der Sollzustand nach Schritt k aus dem Anfangszähler und den bestätigten Erstvorgängen bis einschließlich k abzuleiten. Der Zähler steigt um die Zahl erfolgreicher Erstimporte. Eine Importkennung darf höchstens einmal in der Vereinigung der Erfolgs- und Konfliktlisten vorkommen. Eine Entscheidung hat genau eine Buchung und genau einen passenden Verbrauchseintrag. Eine verbrauchte Challenge darf keiner weiteren Entscheidung zugeordnet sein. Die gespeicherten Prüfwerte binden die Erstantworten einschließlich der endgültigen Konflikte.

Die [vier Auszüge](ENTERPRISE_RECOVERY.md) müssen der Reihe nach die Sollzustände nach den Schritten 9, 9, 11 und 18 zeigen. Bei diesem Ablauf sind die ersten drei Zustände gleich. Am Ende kommt genau ein Import bei Orion hinzu. Verglichen werden identische Schlüssel, Häufigkeiten und Werte ohne Abhängigkeit von der Listenreihenfolge. Eine spätere Übereinstimmung heilt einen früheren Fehler nicht.

## E7 · Profil `orion-alm/1`

Für den [synthetischen Ereignisvertrag](ALM_EVENTS.md) gilt eine feste Zuordnung je Quelle. Der Zustand eines Vorgangs ist das Paar aus letzter Quellversion und Status. Anfangswerte sind `(40, open)` für Jira GT-417 und `(7, open)` für Codebeamer CB-815. Die Projektversion im Prüfnachweis bleibt 8. Sie gehört zu `imp-041` und ist unabhängig von beiden Quellversionen.

1. Prüfe jede Zustellung in Eingabereihenfolge gegen das Schema, die Zuordnung und den E6-Export. Der Rückverweis umfasst Mandant, Projekt, Revision, Import und dessen Version, Entscheidung, Beleg und Nachweishash.
2. Ist die Ereignis-ID bekannt, muss der kanonische Inhalt der vollständigen Meldung mit der ersten bestätigten Meldung übereinstimmen. Gib die damalige Bestätigung zurück. Die Zustände beider Vorgänge bleiben unverändert.
3. Andernfalls muss die Quellversion genau der letzten Version plus eins entsprechen. `from` muss der aktuelle Status sein und `to` dessen direkter Nachfolger in `open` → `in_review` → `verified`. Speichere den neuen Zustand ausschließlich für den betreffenden Vorgang und die Bestätigung unter der Ereignis-ID. Für `verified` gibt es keinen Nachfolger.
4. Die erste Verletzung beendet den Lauf. Nur die davor bestätigten Meldungen zählen. Es gilt `checked = applied + replays`. Ein erfolgreicher Lauf umfasst alle Eingaben, beide Endzustände und genau vier Erstbuchungen. Wiederholungen sind optional.

Kein Ergebnis dieses Profils kann eine Entscheidung im Projektjournal oder eine Fahrzeugfreigabe erzeugen.

## E7 · Profil `bench-ecu/1`

Sei `K` die Schlüsselmenge der elf E4-Zellen und `M` die feste [Zuordnung](../contracts/e7/bench-map.json) von Quell- auf Zielkennungen. Die Vorbedingung lautet `dom(M) = K`. Ferner müssen alle Zielkennungen verschieden sein. Für den [Rundlauf](EXCHANGE_ROUNDTRIP.md) gelten folgende Bedingungen.

1. Übergabe, A2L und Zuordnung müssen zusammenpassen. Die ursprünglichen Dateibytes von Übergabe und Rückmeldung erhalten jeweils eine eigene SHA-256-Prüfsumme. Die Rückmeldung muss auf die festgelegte xCU, Zuordnungsversion, A2L und Übergabe verweisen.
2. In der Rückmeldung muss für jedes `k ∈ K` genau ein Eintrag mit Quellkennung `k` vorliegen. Jede Zielkennung darf nur einmal auftreten. Unbekannte oder zusätzliche Einträge sperren den Vergleich. Die Reihenfolge der Einträge ist unerheblich.
3. Für jede Zelle muss `target = M(k)` gelten. Objektart, Typ, Bytefolge, Adresse, Rohwert, Einheit, Faktor, Offset und Anzeigewert müssen exakt übereinstimmen. Speicherfolge, Dimensionen, Indizes, Achsen und Texttabellen werden in deklarierter Reihenfolge einschließlich ihrer Grenzen, Stützpunkte, Einheiten und Ersatzwerte verglichen.
4. Eine strukturelle Abweichung stoppt vor dem Zellvergleich. Bei gültiger Struktur zählt `checked` die lückenlos bestätigten Zellen in aufsteigender Adressfolge bis zur ersten Abweichung. Erfolg erfordert alle elf Übereinstimmungen.

Der Vergleich ändert keinen Projektzustand. Seine Aussage ist auf die beiden geprüften Artefakte und das feste Testprofil beschränkt.

## E7.2c · Soll, Primärbefund und Zweitbefund

- Für jede Eingabe gilt das Limit von 256 KiB. Der [Sollbefund](../contracts/e7/review-reference.schema.json) und der [Zweitbefund](../contracts/e7/review-reading.schema.json) benötigen jeweils eine getrennte Prüfsumme. Die Referenz bindet die Vereinbarung, der Zweitbefund die Paketbytes. Beide binden dieselben zwei Mitteilungen in derselben Reihenfolge.
- Die Mitteilungen betreffen verschiedene Berichtsprüfsummen und tragen verschiedene Kennungen. Für jede gilt `closedAt < revokedAt < frozenAt < observedAt`. Beide Szenarien verwenden dieselbe Historie. Deren SHA-256-Wert muss auch mit dem Zweitbefund übereinstimmen.
- Die Kennungen für Soll und Gegenprüfung sind verschieden. Sie dürfen nach Umwandlung in Kleinbuchstaben weder mit Empfänger, Auftragseigner, Vorbereiter oder Rückleser noch mit einer historischen Prüf- oder Freigabestelle übereinstimmen. Der Zweitbefund nennt den vereinbarten Prüfer und die zugelassene Leserversion.
- Verglichen werden Zellen über Plan, Version und Zellschlüssel, Freigaben über Fahrzeugkennung und Auswirkungen über Mitteilungskennung. Je Typ und Schlüssel ist genau ein Eintrag pro Verfahren und im Soll erforderlich. Achsen und Indizes sind geordnet. Fahrzeuge, Aufträge, Prüfungen und Freigaben sind pro Seite des Widerrufs duplikatfreie Mengen. Der Betroffenheit eines Auftrags kommt wie in E7.2b Vorrang vor seiner Ausnahme zu.
- Nur vollständige Gleichheit liefert `ok: true` und `findings`. Jeder Widerspruch liefert `ok: false`. Bei einem vergleichbaren Satz enthält `differences` jedes abweichende Feld oder die fehlende Präsenz. Ein vorgelagerter Stopp darf keinen bestätigten Teilbestand ausgeben. `fieldAcceptance` bleibt `open`.

## E7.2b · Vollständigkeit und Widerruf

Für das [Paketprofil](EVIDENCE_PACKAGE.md) gelten `H` und `C` aus E7.2a. Die getrennte Vereinbarung `A` benennt eine Folge eindeutiger Planstände und deren Dateiprüfsummen. Für `n` Planstände gilt `1 ≤ n ≤ 8` und `|files| = |manifest| = 2n + 1`. Die Namensfolgen sind identisch und vollständig vorgegeben. Für jeden Eintrag müssen Version, Zahl der UTF-8-Bytes und `H(Datei)` mit dem erwarteten Eintrag übereinstimmen. `manifestSha256 = C({format, scope, manifest})`. Der Geltungsbereich ist in Vereinbarung, Paket und Entscheidungen gleich.

Pro Plan ist genau eine bestandene Prüfung mit denselben Auftrags-, Berichts- und Revisionsbezügen erforderlich. Jede Fahrzeugkennung kommt im Paket einmal vor. Jede Freigabe bindet `C(Prüfung)` und `C(Fahrzeug)`. Die beiden Rollenkennungen sind verschieden. Prüfung und Freigabe liegen am Planstichtag. Es gilt `readAt ≤ checkedAt < releasedAt ≤ closedAt`. Fehlende oder überzählige Entscheidungen stoppen. `historySha256 = C(history)` in Plan- und Fahrzeugreihenfolge.

Eine Mitteilung muss nach `closedAt` liegen und der getrennten Prüfsumme entsprechen. Die Treffer sind exakt die historischen Pfade mit dem genannten Berichtshash. Die Menge muss nicht leer sein. Mandant, Projekt, Berichtskennung, Version und Revision müssen übereinstimmen. Für jede Kategorie wird die betroffene Menge aus den Treffern projiziert. Ausgenommen ist das Komplement in der Grundmenge der jeweiligen Kennungen. Beide Mengen sind disjunkt. Der Widerruf gibt `REVOKED` und dieselbe Historie aus. Ein ungültiger Eingang liefert weder Historie noch Auswirkungsmengen.

## E7.2a · Eindeutigkeit der Nachweiskette

Für das [Profil E7.2a/1](EVIDENCE_PLAN.md) sei `H` SHA-256 der exakten Bytes und `C(x) = H(UTF8(canonical(x)))` mit [sortierten Objektschlüsseln](../src/digest.ts). Die gesonderte Referenz muss `H(plan.json)` entsprechen. Plan und Quellen stimmen in `(tenantId, projectId, planId, planVersion)` überein. Beide Listen enthalten pro `(kind, id)` genau einen Eintrag. Ihre Schlüsselmengen sind gleich. Für jede Anforderung gilt `(version, sha256) = (record.version, C(record))`. Jeder Beleg führt denselben Mandanten und dasselbe Projekt.

Die geordnete Artenfolge ist `order, build, a2l, delta, readback, bench, vehicle`. Für die ersten sechs Arten beträgt die Kardinalität eins, für die letzte eins bis 32. Jeder Beleg außer dem Auftrag nennt über `parentSha256` den Hash des Vorgängers. Alle Knoten müssen erreichbar sein. Für jedes Fahrzeug gilt `reverse(backward(vehicle)) = forward(order, vehicle)` über alle sieben Knoten.

Die Zielrevision ist `C({tenantId, projectId, buildSha256: C(build), imageSha256: H(image)})`. Der Bericht muss diese Revision, `C(plan.policy)`, Prüfstand, Aufbau und xCU bestätigen. Es gilt `Tag(readAt) ≤ date ≤ asOf ≤ until` mit Ergebnis `pass`. Fahrzeuge stimmen mit Build, Revision und Zielstand überein.

Die Menge der Änderungszeilen entspricht exakt allen geänderten Rohwerten. Jeder geänderte Schlüssel muss mit seiner Einheit im Auftrag liegen, jeder physikalische Zielwert innerhalb des geschlossenen Intervalls. Der Bytevergleich über beide vollständigen Adressmengen schließt weitere Änderungen aus. Der Rückleselauf erfüllt E7.1a für dasselbe Modul und Zielabbild. Ein Fehler schließt sämtliche Pfade aus. `fieldAcceptance = open` bleibt invariant.

## E7.1c · Vollständigkeit des Korpus

Für [E7.1c/1](READBACK_CORPUS.md) sei `n` die Zahl der vorab festgelegten Läufe, `3 ≤ n ≤ 32`. Der separat gesicherte SHA-256-Wert muss die exakten Manifestbytes bestätigen. Laufkennung ohne Beachtung der Großschreibung, Einzelplan- und A2L-Prüfsumme müssen jeweils über alle Positionen eindeutig sein. Jede Position besitzt genau sechs Dateifunktionen gemäß Profil. Werkzeugname, Version und Konfiguration sind für alle Einzelpläne gleich. Es gilt `Planzeit[i] ≤ Korpuszeit < Rücklesezeit[i]`.

Die Quellbytes bestätigen die vereinbarten Prüfsummen. Für jede Position muss `cells[i] = Länge(Einzelplan[i].cells) = Einzelbefund[i].total` gelten. `total = Σ cells[i]` wird vor dem Vergleich festgelegt. Fehlende Pflichtläufe reduzieren keinen Nenner. `passed` zählt positive Einzelbefunde, `checked` die Summe bestätigter Zellen. Ein positiver Gesamtbefund verlangt alle Strukturprüfungen, `passed = n`, `checked = total` und keinen Fehler. Ein Ausgleich zweier gegenläufiger Einzelfehler ist unzulässig. `fieldAcceptance = open` bleibt invariant.

## E7.1b · Vergleich einer Beobachtung mit dem Vollabbild

Für [E7.1b/1](IMAGE_READBACK.md) sei `P` die Menge der geplanten Zellschlüssel, `B` die aus den Originalen rekonstruierten und `R` die zurückgelesenen Schlüssel. Voraussetzung sind eine getrennt verwahrte Planprüfsumme, gebundene Originale, übereinstimmender Kontext und ein späterer Rücklesebeleg einer anderen Kennung. Jeder Schlüssel kommt je Quelle höchstens einmal vor.

- `P = B` und `R ⊆ P` müssen gelten. Für jede Zelle in `P` stimmen Adresse, Breite, Maske, Einheit, Indizes und geordnete Achsen mit `B` überein. Bei einem Verstoß gilt `checked = 0`.
- Bei erfüllten Voraussetzungen zählt `total = |P|`. `checked` zählt die Schlüssel in `R`, bei denen alle genannten Felder sowie Rohwert und physikalische Darstellung exakt mit `B` übereinstimmen. `missing` zählt die Schlüssel in `P` ohne Rücklesung. Weitere Fehlerzähler zählen pro Feld und Zelle höchstens einmal.
- `ok` gilt genau bei erfüllten Voraussetzungen und `checked = total > 0`. Auch dann bleibt `fieldAcceptance = open`. Der Vorgang ändert weder den Projektdatenbestand noch den Entwurf.

## E7.1a · Prüfplan und Rücklesung

Sei H der SHA-256-Wert der unveränderten Dateibytes. Für [Plan P, A2L A, Abbild I, Übergabe U, Beleg B und Erfassung R](TOOL_READBACK.md) gelten folgende Vorbedingungen.

1. Die getrennt vorgelegte Prüfsumme ist H(P). P enthält H(A), H(I) und H(U). B enthält H(P), H(U) und H(R). R nennt H(P) und denselben Lauf.
2. Projekt, Lauf, Prüfbereich, Modul, xCU und Werkzeug einschließlich Version und Konfiguration stimmen zwischen P und B überein. B nennt eine andere Bearbeiterkennung und einen späteren Zeitpunkt.
3. Die Schlüsselmenge K aus P stimmt mit den gespeicherten Zellen des gewählten Moduls und dem vollständigen Abbild überein. Die Zuordnung zu Zielkennungen ist injektiv. Die aus A, I und den in P vereinbarten Metadaten rekonstruierte CDFX muss mit U bytegleich sein.
4. Jede Zeile in R hat einen eindeutigen Schlüssel aus K und eine eindeutige Zielkennung. Das Profil erlaubt keine Ergänzung fehlender Istwerte aus P oder U.

Für jedes k aus K ergibt ein fehlender Eintrag oder eine Abweichung in Zuordnung, Adresse, Rohwert, Indizes, geordneten Achsen, Einheit, Anzeigewert, Qualitätsstatus oder Attributen einen Fehler. `checked` zählt die vollständig übereinstimmenden Zellen. `ok` erfordert erfüllte Vorbedingungen und `checked = total = |K| > 0`. Der erste Befund folgt der Planreihenfolge. `fieldAcceptance = open` bleibt unabhängig vom Ergebnis erhalten.

## E7 · Profil `orion-evidence/1`

Für den [Nachweisindex](QUALIFICATION_EVIDENCE.md) sei R die geordnete Pflichtmenge aus dem separat gelieferten Prüfplan. Jedes Element r aus R verlangt genau einen Verweis mit passender Einsatzgrenze, Fehlwirkung, Erkennung, Testkennung, Ergebnis `pass`, Artefaktkennung und Prüfsumme. Die Prüfsumme muss zugleich dem Digest der fest gebundenen Originaldatei entsprechen. Zusätzliche Einträge sind unzulässig. Die Reihenfolge der eingereichten Zeilen ist unerheblich.

Sei D die Menge direkt verletzter Anforderungen zum gewählten Zeitpunkt. Eine globale Verletzung setzt D auf ganz R. Im Zeitpunkt `revoked` gehört SUMS-03 zu D. Sei A die kleinste Obermenge von D, die mit jedem Vorgänger auch alle von ihm abhängigen Anforderungen enthält. Die Ausgabe nennt A in Planreihenfolge, `matched = |R| − |A|`. Im Referenzfall ist A bei Erfassung leer und nach Widerruf gleich {SUMS-03, SUMS-04}. TQ-01 ist unabhängig von der SUMS-Kette.

`ok` erfordert einen gültigen Auftrag und eine leere Befundliste. Die Auswertung ist auf die Vollständigkeit des synthetischen Profils begrenzt. Es entsteht weder ein Projektzustand noch ein Freigabeereignis.

## E7 · Profil `orion-cold/1`

Die [Vorgabe](../contracts/e7/change-plan.json) fixiert den Kontext, Auftrag und Build, die beiden ECM-Revisionen, die gültige Stückliste, das Werkzeugprofil, die Prüfstandskonfiguration, die historische Entscheidung und ein späteres Ereignis.

**Differenz.** Die Schlüsselmengen beider Datensätze müssen mit allen sieben Adressen der A2L übereinstimmen. Für jeden geänderten Rohwert gilt die genaue Parameteridentität. Bei StartSpeed muss zusätzlich das geordnete Paar aus Kühlmitteltemperatur −20 °C und Batteriespannung 10 V stimmen. Der physikalische Zielwert liegt im abgeschlossenen Intervall [750, 1100] rpm. Ein Verstoß stoppt die Zuordnung vor der Ausgabe eines Fahrzeugpfads.

**Bindung.** H ist SHA-256 über die UTF-8-Bytes der kanonischen JSON-Darstellung. Die Datensatzkennung ist H über die Rohwerttabelle. Die Revision ist H über `{tenantId, projectId, build, datasetSha256}`. Der Archivhash bindet das gesamte Fallobjekt ohne `decision`. Der Prüfplan enthält H über das Entscheidungsobjekt einschließlich Archivhash. Für A2L, Software, beide CDFX-Dateien und den Dateihash der Eingabe gelten die tatsächlichen Bytes.

**Rückwärtssuche.** Jeder Fahrzeugpfad besitzt ein Tripel aus ECM-Revision, Berichtskennung und Berichtshash. Die Treffermenge eines Berichts enthält genau die Fahrzeuge mit demselben Tripel. Aus der PLM-Änderungsmenge und dem Tripel der Freigabe müssen dieselben Ziele folgen. Zur Freigabe ist die Menge der erneut zu prüfenden Fahrzeuge leer. Beim späteren Ereignis ist sie die Treffermenge des widerrufenen Berichts. Im [Referenzfall](CHANGE_TRACE.md) gilt für BENCH-01 die Menge {A}, für BENCH-02 die Menge {B, C}. In beiden Sichten ist `history` gleich. Ein unvollständiges oder widersprüchliches Archiv erzeugt keinen positiven Zuordnungsbefund.

## E7 · Protokoll für sechs Prüffallpaare

**Plan.** Jede Fallkennung kommt in beiden Reihenfolgen genau einmal vor. Für denselben Fall sind die Verfahren verschieden. Je Team und Verfahren gibt es drei Kontrollen und drei Gegenfälle. Jeder Auftrag hat eine Kontrolle und einen Gegenfall mit genau einer sachlichen Abweichung. Der feste Plan einschließlich Reihenfolgen und die separat berechnete Solltabelle sind durch je einen SHA-256-Wert über kanonisches JSON bestimmt.

**Abgabe.** Das [Schema](../contracts/e7/pilot-submission.schema.json) beschreibt eine Teamdatei. Die Prüfsumme umfasst den gesamten Inhalt ohne `submissionSha256`. Die Anwendung verlangt zusätzlich an jeder der zwölf Positionen die zum Team passende Fallkennung und Ansicht, eindeutige Fahrzeuge und `1000 × waitSeconds ≤ elapsedMs`. Die Auswertung erfordert zwei verschiedene Teams mit identischem Versuchscode und Plan. Andernfalls entstehen keine Sollwertzeilen.

**Befund.** Die Zielmenge besteht aus genau den Fahrzeugen, die beide Kennungen für Revision und Bericht tragen. Die übrigen Fahrzeuge sind ausgeschlossen. Die Zielmenge gehört genau einem Stand an. Ein Bericht ist widerrufen, wenn `withdrawnAt ≤ asOf`. Nur eine vollständige Übereinstimmung von Stand, Fahrzeugmenge, Entscheidung und Grund zählt als korrekt. Jeder Abbruch zählt als abgeschlossener, nicht richtiger Eintrag.

**Vergleich.** Nur bei 24 richtigen Zeilen existiert `comparison`. Jede der beiden Medianzeiten ist das arithmetische Mittel der sechsten und siebten Zeit in aufsteigender Reihenfolge. Das Ziel ist genau dann erreicht, wenn `10 × Median(solve) ≤ 7 × Median(baseline)` und `Summe(solve.manual) ≤ Summe(baseline.manual)` gelten. Die Prüfung verwendet Millisekunden vor der Rundung für die Anzeige. [Anleitung](PILOT_CASES.md)

## E7 · Vollständigkeit des Qualifizierungspakets

Die zulässige Prüfbasis ist das Profil `orion-kit/1` des [Prüfplans](../contracts/e7/qualification-plan.json). Das [Schema](../contracts/e7/qualification-kit.schema.json) erlaubt auch unvollständige Entwürfe. Der fachliche Prüfer verlangt zusätzlich den exakten Kontext aus Werkzeug, Version, Konfiguration, lesendem Modus, Auftragskennung und Auftragsversion. Die Felder für unabhängige Prüfung, TCL und Freigabe müssen `null` sein.

**Zuordnung.** Zu jeder vorgegebenen Anforderung gibt es genau eine Analyse mit der vorgesehenen Fehlwirkung, Kontrolle, Gegenprobe und Belegkennung. Der Beleg gehört genau dieser Anforderung. Belegversion, Werkzeugversion und Planprüfsumme stimmen überein. Für Kontrolle und Gegenprobe müssen jeweils Testkennung, Eingabehash, Ergebniscode, Feld und Berichtshash mit der Wiederholung übereinstimmen. Doppelte und fremde Einträge sperren die Gesamtprüfung.

**Vollständigkeit.** Eine Beschreibung ist ausgefüllt, wenn nach Entfernen äußerer Leerzeichen mindestens eine der beiden Sprachfassungen Inhalt hat. `complete` zählt die lokal fehlerfreien Zuordnungen. `ok` erfordert sieben Zuordnungen und eine leere Befundliste. Die Änderung muss alle sieben Kennungen genau einmal enthalten und begründet sein. Auch sieben von sieben korrekten Paaren reichen bei einer offenen Änderung für `ok` nicht aus.

**Bindung.** H ist SHA-256 der UTF-8-Bytes des kanonischen JSON. `planSha256` ist H über den Plan. `basisSha256` ist H über das vorgelegte Paket ohne `change`. Die Hashes der Eingabedateien beziehen sich auf die tatsächlichen Bytes. `reportSha256` ist H über den vollständigen internen Fallbericht vor Hinzufügen der CLI-Versionsnummer. Bei `retest` bleibt `previousBasisSha256` leer. Bei `reuse` müssen frühere und aktuelle Prüfsumme der festgelegten öffentlichen Bewertungsbasis entsprechen. Die unveränderte Begründung der ursprünglichen Wiederholung allein darf keine Übernahme begründen. Die Prüfung aller sieben Paare erfolgt in beiden Fällen. [Durchführung](QUALIFICATION_KIT.md)

## E8 · Lesende Pilotübergabe `orion-handoff/1`

**Eingabe.** Ein begrenztes JSON-Dokument gemäß [Schema](../contracts/e8/pilot-handoff.schema.json). Nur die sechs Punkte des [Prüfplans](../contracts/e8/handoff-plan.json) sind vorgesehen. Unzulässige Eingaben liefern `INPUT`, nicht verifizierbare Referenzdaten `REPLAY`. In beiden Fällen entfällt die Einzelbewertung.

**Einzelprüfung.** Zu jeder Soll-ID gibt es genau eine Zeile. Zuständigkeit, Grenze, Version, Status `checked` und die Kombination aus Beleg-ID, Version und SHA-256 müssen übereinstimmen. Für `RESTORE` bestimmt `drillId` genau einen der hinterlegten Läufe. Nur bei eindeutig zugeordnetem, unverändertem Laufbeleg dürfen Zeiten ausgewiesen werden. Für `point ≤ outage ≤ restored ≤ verified` gelten `verified − outage ≤ 1800` und `outage − point ≤ 300` in Sekunden. Zusätzlich sind eine externe Sicherung und die Identität beider rückgesicherter Dateien erforderlich.

**Gesamtprüfung.** `complete` ist die Anzahl der gültigen Sollzeilen, unabhängig von deren Eingabereihenfolge. `ok` erfordert alle sechs Zeilen, keine zusätzlichen Einträge, passendes Profil, Plan, Kontext und Zielwerte sowie genau den auf `EXIT` bezogenen Eintrag `OBS-01` im Zustand `resolved` mit `FIX-01`. Die Liste `findings` sammelt die erkannten Stopps. Keine spätere gültige Zeile hebt einen früheren Fehler auf.

**Nachbedingung.** Nur `purpose = rehearsal-only` ist möglich. `operatingApproval`, `license` und `independentSignature` sind stets `null`. Die Prüfung verändert keinen Projektzustand. [Beispiele und Ausgaben](PILOT_HANDOFF.md)

## E8 · Rückgabe `orion-archive/1`

**Eingabe.** Archivbytes `A` und optional ein extern vorgegebener Vergleichswert `R`. Das [Profil](../contracts/e8/archive-plan.json) fixiert den Kontext, die geordnete Liste von zehn Deskriptoren und die beiden abschließenden Dateinamen. Es gilt `H(x) = SHA-256(x)` über Bytes und `C(x)` für kanonisches JSON in UTF-8. Wenn `R` vorliegt, muss nach Ausschluss des optionalen Zeilenendes `R = H(A)` gelten. Fehlt `R`, bleibt `receiptMatched = null`.

**Bestand.** `names(files) = names(manifest) = names(plan)` als geordnete Folge mit zwölf verschiedenen Namen. Für jeden Index `i` gilt `Bᵢ = UTF8(files[i].text)` und `manifest[i] = (nameᵢ, |Bᵢ|, H(Bᵢ))`. `manifestSha256 = H(C(manifest))` und `planSha256 = H(C(plan))`. Der zweite Wert muss mit der im Prüfer festgelegten Konstante übereinstimmen. Die ersten zehn Deskriptoren müssen einzeln dem Plan entsprechen.

**Wiederholung.** Auftrag und Qualifizierungspaket bestehen die E7-Prüfungen. Der elfte Eintrag ist ein zulässiger Übungsbogen. Sein Bericht enthält `inputSha256 = H(B₁₁)`. `B₁₂` muss gleich der UTF-8-Ausgabe des erneut ermittelten Berichts mit `version = 1`, zwei Leerzeichen Einrückung und abschließendem LF sein. Jede Verletzung stoppt ohne verwerteten Altbefund.

**Ergebnis.** Erst nach vollständiger Wiederholung entspricht `ok` dem Gesamtbefund des Bogens. Bei `ok = false` nach erfolgreichem Berichtvergleich bleiben `issue.code = BLOCKED` und die ursprünglichen Gründe im wiederholten Bericht erhalten. Aus `complete = 12` und `handoff.complete = 6` folgt keine Freigabe. Die Grenzen der lesenden Pilotübergabe bleiben unverändert.

## E8 · Betriebsprobe `orion-runbook/1`

1. Genau ein UTF-8-Dokument bis 256 KiB gemäß [Schema](../contracts/e8/pilot-runbook.schema.json) verwenden. Der kanonische SHA-256-Wert des [Plans](../contracts/e8/runbook-plan.json) muss mit der im Prüfer festgelegten Fassung und `planSha256` übereinstimmen. Das Dokument kann weder Fristen noch Rollen vorgeben. Die Bindung umfasst die Störung und den vollständigen Auftragskontext.
2. Die Folge `BASELINE → UPDATE_FAILED → STOP → ESCALATE → ROLLBACK → VERIFY` enthält genau sechs Ereignisse, jeweils mit der vorgesehenen Rolle, Empfängerangabe und Werkzeugversion. Die Zeitwerte `t0 … t5` sind strikt aufsteigende nichtnegative sichere Ganzzahlen in Sekunden. Zeitpunkte werden niemals sortiert.
3. Das eingebettete Archiv muss die Prüfung `orion-archive/1` vollständig bestehen und bytegenau zur vorgegebenen Lieferung passen. Ein fachlich gesperrter Bogen bleibt `BLOCKED`. Eine andere gültige Lieferung scheitert an `RECEIPT`.
4. Vom Ausfall `t1` bis Stopp und Eskalation gelten `t2 − t1 ≤ 60` und `t3 − t1 ≤ 180`. Bis zur Nachprüfung gilt `t5 − t1 ≤ 1800`. Der Sicherungsstand erfüllt `t1 − t0 ≤ 300`. Zusätzlich müssen `(t0,t1,t4,t5)` den vier Zeitpunkten in `DR-01` entsprechen. Die Ziel- und Istwerte für RTO und RPO müssen mit der nachgespielten Übergabe übereinstimmen.
5. Nur `BASELINE` und `VERIFY` tragen Belege. Beide binden Phase, Zeit, Störung, Auftragskennung und -version, Werkzeugversion, Archivprüfwert sowie die Werte für Auftrag und Qualifizierungspaket. Für den Ausgang gelten die überprüften Dateibytes, für die Rückkehr die dazu passenden wiederhergestellten Werte. Ein kopierter Beleg scheitert auch bei gleichen Nutzdaten.
6. Nur der Erfolg enthält `completed` und `restoredVersion`. Ein Stopp meldet den Grund und bei einem betroffenen Ereignis dessen einsbasierte Position. Jeder fachliche Befund ist eine Übung. `operatingApproval`, `license` und `independentSignature` sind immer `null`.

## UX.01 · Navigation und Projektbezug

- Am normalen Einstieg erscheint der Arbeitsplatz. `?view=editor` und Projektfragmente `#project=…` starten in der Fachansicht. Die eigenständigen Routen für Übungen und Filme behalten Vorrang.
- Die Variantenzahlen entsprechen den Statusgruppen der Projektübersicht vor der Seitenauswahl. Jeder Statusaufruf setzt den ausgewählten Filter erneut. **Fortsetzen** behält den Zustand der aktuell besuchten Ansicht.
- Die Zahl offener Aufgaben ist `open + doing + review + escalated` über das gesamte aktive Projekt. Dieselbe Menge liefert `tasks` mit `project=true` und `status=active` vor der Seitenauswahl. `done` und `cancelled` sind ausgeschlossen.
- Die Anzeige des Arbeitsplatzes erzeugt keinen fachlichen Schreibvorgang. Ein Sprachwechsel lässt Parameter-IDs, gespeicherte Werte, Revisionshashes und den laufenden Entwurf unverändert. Eingaben aus einem anderen Bearbeitungskontext dürfen niemals als aktueller Entwurf erscheinen.
- Das Menü im geschlossenen Zustand darf keine unsichtbaren Tastaturziele anbieten. Der Sprung zum Inhalt lässt die Projektadresse unverändert.

## UX.02 · Suchergebnisse und Gültigkeit

- `workspaceSearch` ist eine Leseoperation im geöffneten Projekt. Abweichungen von aktiver Variante oder Journalspitze ergeben `STALE`. Im isolierten Winterversuch ist der Zugriff auf den Projektkatalog gesperrt.
- Der Suchtext enthält nach dem Trimmen mindestens ein Zeichen und vor dem Trimmen höchstens 160 UTF-16-Codeeinheiten. Ein unbekannter Bereich oder eine negative oder nicht ganzzahlige Seitenposition ist ungültig. Eine positive Position benötigt einen gewählten Bereich.
- Die Ergebnisgruppen behalten ihre Herkunft. Exakte Kennungen stehen innerhalb der Gruppe vor Präfixen und übrigen Teiltreffern. Katalogpositionen beziehen sich auf die vollständige unsortierte Parameterliste der aktiven Variante. Die Trefferseite kann von der Editorseite abweichen.
- Eine Texteingabe öffnet kein Ziel. Bei mehreren Treffern ist eine Auswahl erforderlich. Synthetische Ziele übernehmen keine lokalen Projektkennungen. Fremde Projekte dürfen erst nach expliziter Auswahl in einem eigenen Tab geöffnet werden.
- Ein gezielt ausgewählter Beleg ist durch den gesamten Ereignishash bestimmt. Anzeige und Druck verwenden dieselbe Gleichheitsprüfung. Ein Kommentar, der den Hash nur zitiert, gehört weiterhin zur Volltextsuche.

## UX.03 · Fokus im aktiven Formular

- Öffnet sich die Suche, erhält das Suchfeld den Fokus. Ein entsperrter Standarddialog startet bei **Schließen**. Abbruch schließt genau eine Ebene. Ein gesperrter Dialog behält seine bestehenden Sperrbedingungen.
- Ein geöffneter Parametertreffer führt zur Seitenüberschrift. Das Eintreffen der Parameterdaten darf diese Position nicht verdecken. Die Sprungtaste führt zum bedienbaren Rohwert oder zum aktiven Reiter der sichtbaren Detailansicht.
- Eine Rückkehr entfernt genau den jüngsten Suchsprung. Das vorherige Feld erhält den Fokus, sofern es noch vorhanden und fokussierbar ist. Andernfalls erhält ihn die Überschrift. Ein ausgeblendetes Formular darf weder die Beschriftung noch das Sprungziel eines aktiven Feldes übernehmen.
- Der Rohwert verweist auf Kennung, physikalischen Bereich, Einheit und aktuelle Vorschau. Die Kennzeichnung als fehlerhaft umfasst eine gelöschte vorhandene Zahl, eine fehlgeschlagene Umrechnung und eine physikalische Bereichsverletzung. Korrektur entfernt den Hinweis. Die Fachlogik für Speichern, Prüfung und Freigabe bleibt maßgeblich.
- Ein Fokuswechsel, eine Statusansage oder eine Eingabe ohne Speichern erzeugen kein Projektkommando. Suchsprünge und die Referenz auf das Ausgangsfeld sind flüchtig.

## UX.04 · Vorwärts- und Rückwärtssuche in derselben Akte

- Nur `guide=CR-291` öffnet eine gültige Führung. Der Einstieg ohne weitere Auswahl bedeutet Auftrag, Fahrzeug B und `return.cdfx`. Unbekannte Aufträge, unbekannte Schritte, doppelte Felder, fremde Routenparameter und Projektfragmente ergeben `CONTEXT` ohne Projektzugriff.
- Die Akte muss den E8-Prüfer einschließlich Prüfwert, Dateiliste, Quellen und wiederholtem Übergabebericht bestehen. Die Auftragsreferenz im Übergabebericht bindet ID, Version und Hash der E7-Akte. Mandant, Projekt, Build, Ausgangs- und Zielstand stimmen überein. Ohne diese Bindung erscheint kein fachliches Ergebnis.
- Die Entscheidung zum Freigabezeitpunkt und die historische Entscheidung nach Widerruf sind kanonisch gleich. Die Nachprüfung entspricht den Fahrzeugen mit der betroffenen Revision und dem widerrufenen Bericht. A hat keinen Auftragspfad. Nur B und C können aus Schritt 5 oder 6 zum Auftrag und gezielt zum Ursprung zurückkehren.
- Für den Rückimport ist der Hash des gewählten Archivbelegs mit dem erwarteten Hash von `IMP-291` zu vergleichen. Bei ungleichem Hash bleiben Schritte 5 bis 8 gesperrt. Die Anzeige bewahrt die Auswahl bei Sprachwechsel und Neuladen. Ein Direktlink mit widersprüchlichem Schritt und Beleg stoppt. Die Übung hat keinen gespeicherten Freigabestatus.
- Eine vollständige Übergabe und ein erfolgreich wiederholter Bericht ändern weder die historische Entscheidung noch die offene Nachprüfung. Sprachauswahl, Navigation, Vorschau und Download erzeugen keine Projektänderung.

## UX.05 und UX.07 · Video, Kapitel und Navigation

- Eine gültige [Adresse](../src/learning/format.ts) bezeichnet genau eine Folge (`learn=01` bis `06`) oder ein Kurzvideo (`film=01` bis `04`). Nur `chapter` und `lang` sind zusätzlich zulässig. Jeder Parameter darf höchstens einmal vorkommen. Fragmente, gemischte Kataloge und unbekannte Schlüssel sperren die Wiedergabe. Ohne Kapitel beginnt das Video bei null.
- Die sechs Folgen umfassen 9, 12, 9, 12, 15 und 12 Kapitel. Kapitel `i` ab null gilt im halboffenen Intervall `[10i, 10(i+1))` in Sekunden. Die 50 Kurzvideokapitel beginnen an den Zeitpunkten des [Katalogs](../src/demos.json) und reichen bis zum nächsten Start oder Filmende, jeweils exklusiv. Zu jedem Schlüssel existieren in beiden Sprachen ein Titel und eine Anweisung. Aus der Anweisung entsteht genau ein Untertitel je Sprache. Vor einem weiteren Kapitel endet der Untertitel bei der letzten Millisekunde des eigenen Abschnitts. Beim Pausieren auf einer Kapitelgrenze darf nur der neue Text sichtbar sein. Der letzte Untertitel endet mit der Folge.
- Pro Video muss genau ein passender Aufnahmeeintrag existieren. Dateiname, positiver Byteumfang, SHA-256 und Fingerabdruck der ausgewählten Quellen sind verpflichtend. Ein abweichender Quellstand sperrt die Veröffentlichung. Ein Zeitfehler über 0,1 Sekunden, eine geänderte Datei oder ein fehlender Decoder verhindert die Wiedergabe. Die geprüfte Textanleitung bleibt bei Medienfehlern bedienbar.
- Öffnen, Lesen, Sprachwechsel und Kapitelwahl vor der Wiedergabe lösen keinen Videoabruf aus. Speichern und Entfernen betreffen jeweils nur das gewählte Video. Eine explizite Kapitelwahl während der Wiedergabe pausiert auch bei Wiederwahl desselben Kapitels. Die natürliche Wiedergabe aktualisiert den Schritt ohne Unterbrechung.
- Das Lernzentrum erteilt keine Berechtigung und erzeugt keinen Projekteintrag. Interne Navigation zu Übungen erhält den laufenden Entwurf im selben Dokument. Nur die Werkstatt darf ihren Projekt-Worker verwenden. Die Rückkehr über den Verlauf darf weder einen weiteren Tab noch eine Speicherung auslösen. Die Übungen mit ALM, Rückimport und Nachweisindex in Folge 06 sind eigenständige Beispiele und dürfen der Akte `CR-291` nicht zugerechnet werden.

## UX.06 · Auswertung der Erstnutzung

- Das Format `SolveEtCalibra/first-use/1` bezeichnet eine geordnete Reihe für `CR-291` und `BENCH-02` mit null bis fünf Sitzungen. Die Kürzel bilden lückenlos den Anfang von P1 bis P5. Jede Sitzung trägt dieselbe Revision wie die Reihe. Nur im Feldmodus ist die Bestätigung pro Sitzung erforderlich und zulässig. `local` schließt den Feldmodus aus.
- Eine Sitzung enthält maximal 128 Zeitmarken mit nicht fallenden ganzzahligen Millisekunden von null bis einschließlich Endzeit. Es gibt höchstens eine erste Belegmarke. Hilfe im Produkt und Moderationshinweis erfordern eine Erläuterung. Nur ein Abbruch hat einen Abbruchgrund. Weg und Befund sind immer erforderlich.
- Eine selbstständige Lösung setzt eine abschließende Antwort, die Belegmarke, genau B und C, einen belegten Rückweg ab B oder C sowie die korrekte Einordnung von `DEC-291` bei offener Nachprüfung voraus. Kein fachlicher Hinweis der Moderation darf erfolgt sein. Selbst gefundene Hilfe, Zeit und Irrwege haben keinen Punktabzug.
- Im Probelauf gilt immer `practice`. In einer Feldreihe hat `stopped` bei einer einzigen falschen Freigabe Vorrang, auch bei Abbruch. Sonst gilt vor der fünften Sitzung `open`. Danach gilt bei mindestens vier selbstständigen Lösungen `reached`, sonst `missed`.
- `SolveEtCalibra/first-use-summary/1` zählt pro Sitzung jeweils höchstens eine selbstständige Lösung, falsche Freigabe, Nutzung von Produkthilfe, Moderationshilfe und einen Abbruch. Irrwege zählen einzeln. Der Kurzbericht ist keine zulässige Eingabe. [Wertung und Dateiprüfung](../src/first-use/study.ts) beruhen auf den Angaben der Moderation.
