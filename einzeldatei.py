"""Packt den Kartengenerator in eine einzige Datei und eine verkleinerte Fassung: python einzeldatei.py

kartengenerator.html      lesbarer Quelltext, alle Teile eingebettet
kartengenerator.min.html  dasselbe ohne Kommentare und Leerzeichen, mit kurzen Variablennamen
"""
import re
from pathlib import Path

from verkleinern import css_klein, html_klein, js_klein

ORDNER = Path(__file__).resolve().parent
SKRIPT = re.compile(r'<script src="([^"]+)"></script>')


def lies(name):
    return (ORDNER / name).read_text(encoding="utf-8")


def bauen(html, skripte, stil):
    for name, code in skripte.items():
        if re.search(r"</script|<!--", code, re.I):
            raise SystemExit(f"{name} enthält Text, der das Skript in HTML vorzeitig beendet.")
    html, stile = re.subn(r'<link[^>]*href="style\.css"[^>]*>', lambda m: f"<style>\n{stil}</style>", html)
    html = SKRIPT.sub(lambda m: f"<script>\n{skripte[m[1]]}</script>", html)
    if stile != 1 or not skripte or re.search(r'<script[^>]*\ssrc=|<link[^>]*stylesheet', html):
        raise SystemExit("index.html ist anders aufgebaut als erwartet, es wurde nichts geschrieben.")
    return html


# Die Lizenzhinweise müssen mit weitergegeben werden, auch in der verkleinerten Fassung
lizenzen = "\n<!--\n" + lies("LIZENZEN.md").replace("-->", "-- >") + "\n-->\n"
index, stil = lies("index.html"), lies("style.css")
skripte = {name: lies(name) for name in SKRIPT.findall(index)}
klein, neu, _ = js_klein(skripte)

fertig = {
    "kartengenerator.html": bauen(index, skripte, stil),
    "kartengenerator.min.html": html_klein(bauen(index, klein, css_klein(stil))),
}
for name, html in fertig.items():
    ziel = ORDNER / name
    ziel.write_text(html.rstrip() + lizenzen, encoding="utf-8", newline="\n")
    print(f"{name}: {ziel.stat().st_size / 1024:.0f} KB, {len(skripte)} Skripte eingebettet")
print(f"{len(neu)} Variablennamen verkleinert")
