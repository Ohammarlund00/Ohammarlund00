# Hugin

En personlig træningsapp på dansk, der viser træningsdata fra Garmin Connect: alle pas med kurver, zoner og omgange, plan, udvikling, rekorder, parathed, belastning, søvn og HRV samt egne mål.

Appen er ren HTML, CSS og JavaScript uden byggetrin og udgives som et Claude-artifact. Den bruger disse funktioner derfra:

| Funktion | Bruges til |
|---|---|
| `db` + `user` | Mål og egne pas, i brugerens egen private del (`data/users/<id>/lists/…`) |
| `mcp` | Læser Garmin (ændrer intet der) |
| `sample` | Assistenten Hugin |
| `dictation`, `tts` | Tale til og fra Hugin, hvor det understøttes |

Åbnes `index.html` uden for Claude, gemmes alt kun i browseren, og assistent og forbindelser er slået fra.

- `js/core.js` datalager, navigation, dialoger
- `js/garmin.js` alle opslag i Garmin (`Q`) og egne pas
- `js/maal.js` mål
- `js/graf.js` grafer
- `js/sider.js` siderne under Overblik, Træning og Form
- `js/pas.js` ét pas og trinene i et planlagt pas
- `js/assistent.js` assistent og søgning
- `js/start.js` opstart

`arkiv/` rummer kalender, filer, mad og de gamle sider fra dengang, Hugin var en alt i ét-app. De indlæses ikke, men data fra dem ligger stadig i databasen.

Baggrundsfotoet `img/foto.jpg` er ikke med i repoet. Uden det vises den tegnede baggrund `img/baggrund.svg`.
