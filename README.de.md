# StudyPlanner

[English](README.md) | **Deutsch**

Ein Studienplaner, der dein Modulhandbuch kennt. Du siehst, was du geschafft hast, was noch fehlt und ob dein Plan bis zum Abschluss aufgeht.

![Der Semesterplan: eine Spalte pro Semester, Module nach ECTS gestapelt. Bestandene Module sind gefüllt, geplante weiß. Eine nicht bestandene Prüfung wartet rechts auf den nächsten Versuch.](docs/de/plan.png)

- **Für jede Hochschule.** Lade dein Modulhandbuch hoch, und die App lernt die Regeln deines Studiengangs.
- **Liest deinen Leistungsnachweis** und vergleicht die Summen mit denen des Prüfungsamts.
- **Läuft auf deinem Rechner.** Es gibt kein Konto und keine Website. Dein Plan wird in deinem Browser gespeichert.

Die Bilder zeigen eine erfundene Studentin der BWL in Münster (Prüfungsordnung 2022).

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.18.

```bash
git clone https://github.com/jakobjhartmann/studyplanner-app.git
cd studyplanner-app
npm install
npm start
```

Die App öffnet sich unter http://localhost:3000. Der erste Start dauert etwas länger, weil die App sich dabei baut. Kein Git? Klick oben auf dieser Seite auf **Code** und **Download ZIP**, entpack die Datei und führ die letzten beiden Befehle in dem Ordner aus.

Wenn du [Claude Code](https://claude.com/claude-code) nutzt, kannst du den Ordner auch damit öffnen und sagen, wo und was du studierst. Dann sucht es dein Modulhandbuch und richtet alles ein.

## So funktioniert es

### 1. Studiengang wählen oder Modulhandbuch hochladen

Zwei Studiengänge sind dabei. Für jeden anderen lädst du das Modulhandbuch hoch, dazu die Prüfungsordnung und Notenstatistiken, wenn du sie als PDF hast.

<img src="docs/de/upload.png" width="640" alt="Das Formular mit Feldern für Hochschule und Studiengang und Knöpfen für Modulhandbuch, Ordnung und Notenstatistik">

Claude Code auf deinem Rechner liest die Unterlagen. Bei Psychologie in Leipzig (81 Seiten) hat das rund fünf Minuten gedauert. Alle 28 Module hatten den richtigen Namen und die richtigen ECTS. Danach siehst du, was gelesen wurde, und vergleichst es mit deinem Handbuch, denn eine KI kann eine Zahl falsch abschreiben.

Kein Claude Code? Kopier die Anleitung in ChatGPT oder eine andere KI und öffne die Datei, die du zurückbekommst.

### 2. Leistungsnachweis hochladen

Du siehst jede Zeile, bevor sie in deinen Plan kommt. Die App stellt ihre Summen neben die vom Prüfungsamt. So fällt auf, wenn etwas falsch gelesen wurde.

<img src="docs/de/transcript.png" width="640" alt="Nach dem Lesen des Beispiels: 45 ECTS im Leistungsnachweis, 45 gelesen, darunter jede einzelne Leistung">

Für Münster liest die App das Datenblatt aus dem Prüfungsportal selbst, und nichts verlässt deinen Browser. Bei anderen Hochschulen kann Claude Code es lesen, aber erst, wenn du den Text gesehen und zugestimmt hast. Du kannst auch ohne Leistungsnachweis anfangen und abhaken, was du bestanden hast.

### 3. Semester planen

Ein Modul ist so hoch wie seine ECTS. Du siehst also sofort, wenn ein Semester zu voll wird. Zieh Module dorthin, wo du sie haben willst, oder nimm die Tastatur. Hier bekommt eine nicht bestandene Prüfung ihren nächsten Versuch, und der Plan geht wieder auf:

![Die nicht bestandene Prüfung wird ins Sommersemester gezogen, und der Plan geht auf](docs/de/retake.gif)

### 4. Sehen, was fehlt

Der Abschluss-Check geht jeden Bereich deines Studiums durch: bestanden, geplant, noch offen.

![Der Abschluss-Check: ein Balken pro Bereich mit bestandenen und geplanten Modulen und den fehlenden ECTS](docs/de/degree-check.png)

### 5. Wissen, worauf du dich einlässt

Jedes Modul zeigt, wie die Prüfung bei anderen ausgefallen ist, wenn deine Hochschule das veröffentlicht. Daneben steht, was das Handbuch zu früheren Modulen sagt, im Wortlaut und mit Seitenzahl. Eine Empfehlung ist als solche markiert und gilt in deinem Plan nie als Fehler.

![Die Seite zum Modul Controlling: Notenverteilung und ein Zitat aus dem Handbuch, als Empfehlung markiert](docs/de/module.png)

### 6. Noten durchspielen

Beweg die Regler und sieh, was eine Note mit deiner Endnote macht oder was du für dein Ziel brauchst. Auch Module, die du noch nicht eingeplant hast, zählen mit. Wo die App eine Note annehmen musste, steht das dabei.

![Die Simulation: ein Regler für jedes offene Modul und die erwartete Endnote](docs/de/simulation.png)

## Was die App prüft

| | Anzeige |
|---|---|
| ECTS pro Bereich und insgesamt | fehlende ECTS |
| Nicht bestandene Prüfung ohne nächsten Versuch | Problem |
| Modul, vor dem vorgeschriebene Module oder ECTS fehlen | Problem |
| Semester mit mehr ECTS als im Studienverlaufsplan | Hinweis |
| Modul außerhalb des Semesters, in dem es angeboten wird | Hinweis |
| Vergangenes Modul ohne Ergebnis oder mehr ECTS, als ein Bereich braucht | Hinweis |

**Was sie noch nicht prüfen kann:** Regeln wie „wähle eines dieser Fächer“ oder „mindestens drei Wahlmodule aus der BWL“. Jeder Studiengang nennt, was fehlt, und die App verlinkt diese Liste neben jedem Ergebnis. Ein Studiengang braucht Semester, ECTS pro Bereich und Zahlennoten, bei denen niedriger besser ist. Eingescannte PDFs ohne Text lassen sich nicht lesen.

| Enthalten | Module | Verlaufsplan | Notenstatistik | Termine |
|---|---|---|---|---|
| Münster, B.Sc. Betriebswirtschaftslehre, PO 2022 (Studienbeginn bis SoSe 2026) | 100 | ja | 47 Module | Winter 2026/27 |
| Heidelberg, B.Sc. Informatik, 2015 (geändert 2022) | 117 | ja | nein | nein |

Deiner fehlt? [Füg ihn hinzu](CONTRIBUTING.md) (Englisch), dann können ihn die Nächsten einfach auswählen.

## Wohin deine Daten gehen

- Dein Plan wird in deinem Browser gespeichert und nirgendwohin geschickt.
- Der Server läuft nur auf deinem Rechner und antwortet nur der App.
- Hochgeladene Handbücher gehen über dein eigenes Claude Code an Anthropic. Es kann nur in einem temporären Ordner lesen und schreiben und hat weder Befehle noch Internet, weil in einem PDF Anweisungen versteckt sein könnten.
- Ein Leistungsnachweis geht nur dorthin, wenn du zustimmst. Zeilen, die nach Name, Matrikelnummer, Geburtsdatum oder Anschrift aussehen, werden vorher entfernt. Das erwischt nicht alles. Deshalb siehst du genau den Text, der verschickt wird, und kannst ihn ändern.

## Wer das gemacht hat

Ich bin [Jakob](https://github.com/jakobjhartmann) und studiere BWL in Münster. Ich baue meine Software mit KI-Agenten, und den größten Teil dieses Codes hat Claude Code geschrieben.

Zwei Fehler haben die App geprägt. Eine frühere Version hielt jede Empfehlung im Handbuch für eine Voraussetzung und warnte vor Plänen, die in Ordnung waren. In Münster verlangt die Prüfungsordnung für kein Modul ein anderes, nur 90 LP vor der Bachelorarbeit. Und eine KI hat einmal 7 ECTS aus einer Tabelle übernommen, in der 4 richtig gewesen wären, ohne dass eine automatische Prüfung anschlug. Deshalb zitiert die App das Handbuch und zeigt dir, was gelesen wurde, bevor sie es benutzt.

## Technik und Mitmachen

Aufbau, Befehle und das Format der Studiengänge stehen im [englischen README](README.md#under-the-hood), in [CONTRIBUTING.md](CONTRIBUTING.md) und in [packs/README.md](packs/README.md).

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Sie gilt nicht für die Fakten in `packs/`. Die stammen aus den veröffentlichten Dokumenten der Hochschulen, die in jeder Datei genannt sind. Das Projekt gehört zu keiner Hochschule. Verbindlich ist immer deine Prüfungsordnung.
