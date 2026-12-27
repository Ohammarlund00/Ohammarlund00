# Hugin

Et personligt kommandocenter på dansk: filer og mapper, kalender, opgaver, mål, træning, opskrifter og madplan på én side.

Appen er ren HTML, CSS og JavaScript uden byggetrin og udgives som et Claude-artifact. Den bruger disse funktioner derfra:

| Funktion | Bruges til |
|---|---|
| `db` + `user` | Alt indhold, i brugerens egen private del (`data/users/<id>/lists/…`) |
| `mcp` | Læser Garmin, Google Calendar, Microsoft 365 og athletedata (Apple Kalender) |
| `sample` | Assistenten Hugin |
| `assets` | Uploadede filer og billeder |
| `dictation`, `tts` | Tale til og fra Hugin, hvor det understøttes |

Åbnes `index.html` uden for Claude, gemmes alt kun i browseren, og assistent og forbindelser er slået fra.

- `js/core.js` datalager, navigation, dialoger, opgaver
- `js/kalender.js` kalender, eksterne kilder, .ics-import
- `js/filer.js` mapper og blokeditor
- `js/traening.js` Garmin, mål, træning
- `js/mad.js` opskrifter, madplan, indkøbsliste
- `js/hjem.js` forsiden
- `js/assistent.js` assistent og søgning
- `js/start.js` opstart

Baggrundsfotoet `img/foto.jpg` er ikke med i repoet. Uden det vises den tegnede baggrund `img/baggrund.svg`.
