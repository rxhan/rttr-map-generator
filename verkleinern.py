"""Verkleinert JavaScript, CSS und HTML des Kartengenerators (benutzt von einzeldatei.py).

Umbenannt werden nur Namen, die der Code selbst deklariert: Variablen, Parameter, Funktionen, Klassen.
Jeder Name erhält in allen Skripten denselben, eindeutigen Kurznamen. Weil nie zwei Namen denselben
Kurznamen bekommen, bleiben alle Gültigkeitsbereiche erhalten, auch über Skriptgrenzen und in den
Workern. Eigenschaften, Schlüssel, Zeichenketten und Namen des Browsers bleiben unverändert.

Grenzen: keine Klassenfelder, kein eval, kein with. Unerwartete Syntax bricht mit ValueError ab.
"""
import re
from collections import Counter

SCHLUESSELWORT = set("""break case catch class const continue debugger default delete do else extends false finally for
function if in instanceof let new null return static super switch this throw true try typeof var void while yield await
async of get set arguments undefined NaN Infinity eval""".split())
# Namen, die der Browser global bereitstellt. Heißt eine eigene Variable so, bleibt sie unverändert.
BROWSER = set("""addEventListener alert atob blur btoa caches cancelAnimationFrame cancelIdleCallback clearInterval clearTimeout
close closed confirm console constructor cookieStore createImageBitmap crypto customElements decodeURI decodeURIComponent
devicePixelRatio dispatchEvent document encodeURI encodeURIComponent escape event external fetch find focus frameElement
frames getComputedStyle getSelection globalThis hasOwnProperty history importScripts indexedDB innerHeight innerWidth isFinite
isNaN isSecureContext length localStorage location matchMedia moveBy moveTo name navigation navigator open opener origin
outerHeight outerWidth pageXOffset pageYOffset parent parseFloat parseInt performance postMessage print prompt queueMicrotask
removeEventListener reportError requestAnimationFrame requestIdleCallback resizeBy resizeTo scheduler screen screenX screenY
scroll scrollBy scrollTo scrollX scrollY self sessionStorage setInterval setTimeout speechSynthesis status stop
structuredClone toString top unescape valueOf viewport visualViewport window
S2 S2_PARTS""".split())

WORT = re.compile(r"[A-Za-z_$\u00aa-\uffff][\w$\u00aa-\uffff]*")
ZAHL = re.compile(r"0[xXbBoO][\da-fA-F_]+n?|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?n?")
ZEICHEN = re.compile(r">>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--"
                     r"|\+=|-=|\*=|/=|%=|&=|\|=|\^=|<<|>>|\*\*|[{}()\[\];,<>+\-*/%&|^!~?:=.]")
# Nach diesen Wörtern beginnt ein Ausdruck: / ist dann ein regulärer Ausdruck und { ein Objekt
VOR_AUSDRUCK = set("return typeof case in of new delete void throw instanceof yield await const let var default".split())
VOR_BLOCK = {"else", "do", "try", "finally", "catch"}


class Teil:
    __slots__ = ("art", "text", "umbruch", "luecke", "ebene", "paar", "rolle")

    def __init__(self, art, text, umbruch, luecke, ebene):
        self.art = art  # wort, zahl, zeichen, text, vorlage
        self.text = text
        self.umbruch = umbruch  # stand davor ein Zeilenumbruch?
        self.luecke = luecke
        self.ebene = ebene  # umgebende Klammer: block, objekt, klasse, (, [, ${
        self.paar = None  # Index der passenden Klammer
        self.rolle = ""  # name, kurz ({a}), schluessel


def zerlegen(s):
    teile = []
    stapel = []  # (Art, Index der öffnenden Klammer)
    klasse_offen = False
    fall_offen = False  # zwischen case/default und dem Doppelpunkt
    i, n = 0, len(s)
    umbruch = False

    def neu(art, text):
        nonlocal umbruch
        t = Teil(art, text, umbruch, False, stapel[-1][0] if stapel else "block")
        umbruch = False
        teile.append(t)
        return t

    def vorlage(i):
        """Liest festen Text einer Vorlage bis ` oder ${ und gibt (Ende, offen) zurück."""
        while True:
            if s[i] == "\\":
                i += 2
            elif s[i] == "`":
                return i + 1, False
            elif s.startswith("${", i):
                return i + 2, True
            else:
                i += 1

    while i < n:
        c = s[i]
        if c.isspace():
            umbruch = umbruch or c == "\n"
            i += 1
            continue
        if s.startswith("//", i):
            j = s.find("\n", i)
            i = n if j < 0 else j
            continue
        if s.startswith("/*", i):
            j = s.index("*/", i) + 2
            umbruch = umbruch or "\n" in s[i:j]
            i = j
            continue
        vor = teile[-1] if teile else None
        if c in "'\"":
            j = i + 1
            while s[j] != c:
                if s[j] == "\n":
                    raise ValueError("Zeichenkette ohne Ende: " + s[i:i + 40])
                j += 2 if s[j] == "\\" else 1
            neu("text", s[i:j + 1])
            i = j + 1
        elif c == "`":
            j, offen = vorlage(i + 1)
            neu("vorlage", s[i:j])
            if offen:
                stapel.append(("${", len(teile) - 1))
            i = j
        elif c == "}" and stapel and stapel[-1][0] == "${":
            stapel.pop()
            j, offen = vorlage(i + 1)
            neu("vorlage", s[i:j])
            if offen:
                stapel.append(("${", len(teile) - 1))
            i = j
        elif m := WORT.match(s, i):
            w = m[0]
            t = neu("wort", w)
            if not (vor and vor.text in (".", "?.")):
                if w == "class":
                    klasse_offen = True
                elif w in ("case", "default") and t.ebene == "block":
                    fall_offen = True
            i = m.end()
        elif c.isdigit() or (c == "." and i + 1 < n and s[i + 1].isdigit()):
            m = ZAHL.match(s, i)
            neu("zahl", m[0])
            i = m.end()
        elif c == "/" and _regex_moeglich(teile):
            j, menge = i + 1, False
            while menge or s[j] != "/":
                if s[j] == "\n":
                    raise ValueError("Regulärer Ausdruck ohne Ende: " + s[i:i + 40])
                if s[j] == "[":
                    menge = True
                elif s[j] == "]":
                    menge = False
                j += 2 if s[j] == "\\" else 1
            j += 1
            while j < n and s[j].isalpha():
                j += 1
            neu("text", s[i:j])
            i = j
        else:
            m = ZEICHEN.match(s, i)
            if not m:
                raise ValueError("Unbekanntes Zeichen: " + s[i:i + 40])
            z = m[0]
            if z in ")]}":
                art, auf = stapel.pop()
                if {"(": ")", "[": "]"}.get(art, "}") != z:
                    raise ValueError("Klammern passen nicht: " + s[max(0, i - 40):i + 10])
                t = neu("zeichen", z)
                t.paar, teile[auf].paar = auf, len(teile) - 1
            else:
                fallpunkt = z == ":" and fall_offen and (not stapel or stapel[-1][0] == "block")
                t = neu("zeichen", z)
                if fallpunkt:
                    fall_offen = False
                    t.rolle = "fall"
                if z in "([":
                    stapel.append((z, len(teile) - 1))
                elif z == "{":
                    if klasse_offen:
                        art, klasse_offen = "klasse", False
                    else:
                        art = _klammerart(vor)
                    t.rolle = art
                    stapel.append((art, len(teile) - 1))
            i = m.end()
    if stapel:
        raise ValueError("Klammer nicht geschlossen")
    return teile


def _regex_moeglich(teile):
    if not teile:
        return True
    v = teile[-1]
    if v.art == "wort":
        eigenschaft = len(teile) > 1 and teile[-2].text in (".", "?.")
        return v.text in VOR_AUSDRUCK | VOR_BLOCK and not eigenschaft
    if v.art == "vorlage":
        return v.text.endswith("${")
    if v.art != "zeichen":
        return False
    if v.text == "}":
        return teile[v.paar].rolle == "block"
    return v.text not in (")", "]", "++", "--")


def _klammerart(vor):
    if vor is None:
        return "block"
    if vor.art == "wort":
        return "objekt" if vor.text in VOR_AUSDRUCK else "block"
    if vor.art == "vorlage":
        return "objekt"
    if vor.text in (";", "{", "}", ")", "=>") or vor.rolle == "fall":
        return "block"
    return "objekt"


def _rollen(teile):
    """Bestimmt für jedes Wort, ob es ein Name, ein Schlüssel oder eine Kurzform {a} ist."""
    for i, t in enumerate(teile):
        if t.art != "wort":
            continue
        vor = teile[i - 1] if i else None
        nach = teile[i + 1] if i + 1 < len(teile) else None
        vt = vor.text if vor else ""
        nt = nach.text if nach else ""
        if vt in (".", "?."):
            t.rolle = "schluessel"
        elif t.ebene == "klasse":
            # Hier stehen nur Methoden: name(…), get name(…), static async name(…)
            if nt != "(" and t.text not in ("static", "get", "set", "async"):
                raise ValueError("Klassenfelder werden nicht unterstützt: " + t.text)
            t.rolle = "schluessel"
        elif t.ebene == "objekt" and (vt in ("{", ",") or vor.rolle == "zusatz" or vt == "*" and teile[i - 2].text in ("{", ",")):
            if nt in (",", "}", "="):
                t.rolle = "kurz"
            elif nt in (":", "("):
                t.rolle = "schluessel"
            elif t.text in ("get", "set", "async"):
                t.rolle = "zusatz"
            else:
                raise ValueError(f"Unerwartet im Objekt: {t.text} {nt}")
        elif t.text not in SCHLUESSELWORT or t.text in ("of", "get", "set", "async"):
            t.rolle = "name"


def _deklariert(teile):
    """Alle Namen, die der Code selbst anlegt."""
    namen = set()

    def ziel(i):
        """Liest ein Bindungsziel (Name, {…} oder […]) und gibt den Index dahinter zurück."""
        t = teile[i]
        if t.art == "wort":
            namen.add(t.text)
            return i + 1
        if t.text in ("{", "["):
            liste(i)
            return t.paar + 1
        raise ValueError("Unerwartetes Bindungsziel: " + " ".join(x.text for x in teile[i - 3:i + 3]))

    def liste(auf):
        """Elemente zwischen zwei Klammern: Parameter oder zerlegte Objekte und Felder."""
        ende = teile[auf].paar
        objekt = teile[auf].text == "{"
        i = auf + 1
        while i < ende:
            if teile[i].text == ",":
                i += 1
                continue
            if teile[i].text == "...":
                i += 1
            elif objekt and teile[i].text == "[":
                i = teile[i].paar + 2
            elif objekt and teile[i + 1].text == ":":
                i += 2
            i = ziel(i)
            while i < ende and teile[i].text != ",":  # Vorgabewert überspringen
                i = weiter(i)

    def weiter(i):
        t = teile[i]
        if t.art == "zeichen" and t.text in ("(", "[", "{"):
            return t.paar + 1
        if t.art == "vorlage" and t.text.endswith("${"):
            tiefe = 1
            while tiefe:
                i += 1
                if teile[i].art == "vorlage":
                    zu, auf = teile[i].text.startswith("}"), teile[i].text.endswith("${")
                    tiefe += auf - zu
            return i + 1
        return i + 1

    for i, t in enumerate(teile):
        if t.art == "wort" and t.rolle != "schluessel":
            if t.text in ("const", "let", "var"):
                j = i + 1
                while True:
                    j = ziel(j)
                    if j >= len(teile) or teile[j].text != "=":
                        if j < len(teile) and teile[j].text == ",":
                            j += 1
                            continue
                        break
                    j = weiter(j)
                    while j < len(teile):
                        x, v = teile[j], teile[j - 1]
                        if x.text in (",", ";", ")", "]", "}") and x.art == "zeichen" or x.art == "vorlage" and x.text[0] == "}":
                            break
                        if x.umbruch and x.art == "wort" and not (v.art == "zeichen" and v.text not in (")", "]", "}", "++", "--")):
                            break  # neue Anweisung
                        j = weiter(j)
                    if j < len(teile) and teile[j].text == "," and teile[j].art == "zeichen":
                        j += 1
                        continue
                    break
            elif t.text in ("function", "class"):
                j = i + 1
                if teile[j].text == "*":
                    j += 1
                if teile[j].art == "wort" and teile[j].text != "extends":
                    namen.add(teile[j].text)
                    j += 1
                if t.text == "function":
                    liste(j)
            elif t.text == "catch" and teile[i + 1].text == "(":
                liste(i + 1)
        elif t.art == "wort" and t.ebene in ("objekt", "klasse") and teile[i - 1].text not in (".", "?.") and teile[i + 1].text == "(":
            if teile[teile[i + 1].paar + 1].text == "{":
                liste(i + 1)  # Methode
        elif t.art == "zeichen" and t.text == "=>":
            v = teile[i - 1]
            if v.text == ")":
                liste(v.paar)
            else:
                namen.add(v.text)
    return namen


def _kurznamen():
    a = "etnaoirsclduhmpfgybvwkxjqzETNAOIRSCLDUHMPFGYBVWKXJQZ_$"
    yield from a
    for x in a:
        for y in a + "0123456789":
            yield x + y
    raise ValueError("Zu viele Namen")


def _ausgeben(teile, neu):
    out = []
    vor = None
    for t in teile:
        text = t.text
        if t.rolle in ("name", "kurz") and text in neu:
            text = f"{text}:{neu[text]}" if t.rolle == "kurz" else neu[text]
        if vor is not None:
            a, b = out[-1][-1], text[0]
            if t.umbruch and _umbruch_noetig(vor, t):
                out.append("\n")
            elif (_wortig(a) and _wortig(b) and vor.art != "vorlage" and t.art not in ("vorlage", "text")
                  or a in "+-" and a == b
                  or a == "/" and b in "/*"
                  or a == "<" and b == "!"
                  or vor.art == "zahl" and b == "."):
                out.append(" ")
        out.append(text)
        vor = t
    return "".join(out) + "\n"


def _wortig(c):
    return c.isalnum() or c in "_$"


def _umbruch_noetig(vor, t):
    """Der Code hat keine Semikolons. Ein Umbruch entfällt nur, wo sicher keine Anweisung endet."""
    if t.ebene in ("(", "[", "${", "objekt") or t.art == "vorlage" and t.text[0] == "}":
        return False
    if vor.text in ("return", "break", "continue", "throw") and vor.rolle != "schluessel":
        return True
    if vor.art == "zeichen" and vor.text not in (")", "]", "}", "++", "--"):
        return False
    if t.art == "zeichen" and t.text not in ("{", "!", "~", "++", "--"):
        return False
    return True


def js_klein(quellen):
    """Verkleinert mehrere Skripte gemeinsam: {Name: Code} -> {Name: Code}"""
    zerlegt, eigene, zaehler, namen = {}, set(), Counter(), set()
    for datei, code in quellen.items():
        try:
            teile = zerlegt[datei] = zerlegen(code)
            _rollen(teile)
            eigene |= _deklariert(teile)
        except (ValueError, IndexError) as e:
            raise ValueError(f"{datei}: {e}") from e
        for t in teile:
            if t.rolle in ("name", "kurz"):
                namen.add(t.text)
                zaehler[t.text] += 1
    fest = {n for n in namen if n not in eigene or n in BROWSER or n in SCHLUESSELWORT or re.fullmatch(r"on[a-z]+", n)}
    frei = (k for k in _kurznamen() if k not in fest and k not in SCHLUESSELWORT)
    neu = {n: next(frei) for n, _ in sorted(zaehler.items(), key=lambda x: (-x[1], x[0])) if n not in fest}
    return {datei: _ausgeben(teile, neu) for datei, teile in zerlegt.items()}, neu, fest & eigene


def css_klein(s):
    s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s*([{};,>])\s*", r"\1", s)
    s = re.sub(r":\s+", ":", s)
    return s.replace(";}", "}").strip() + "\n"


def html_klein(s):
    teile = re.split(r"(<script>.*?</script>|<style>.*?</style>|<pre[^>]*>.*?</pre>|<textarea[^>]*>.*?</textarea>)", s, flags=re.S)
    for k in range(0, len(teile), 2):
        teile[k] = re.sub(r"\s+", " ", teile[k])
    return "".join(teile)
