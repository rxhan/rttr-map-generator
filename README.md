# Map generator for The Settlers II and Return to the Roots

Creates fair, playable maps for The Settlers II and
[Return to the Roots](https://www.siedler25.org/) in the browser. Nothing is uploaded.

**Try it online:** https://s25.y1r.nl/kartengenerator

![Island map with harbours, settings on the left, checklist on the right](docs/map.jpg)

Or download `kartengenerator.min.html` and open it. In a copy of this project, open `index.html`;
no installation or build is needed.
The flags in the top right switch between German and English (German manual: `LIESMICH.md`).

1. Choose a preset or settings and roll a map.
2. Save the map and, if needed, the companion script (.lua).
3. Put both files into the RTTR map folder (user folder,
   `Return To The Roots\MAPS`). Map and script must have the same name.

| Expansion | Analysis | Lua script |
|---|---|---|
| [![Territory and military buildings per player](docs/expansion.jpg)](docs/expansion.jpg) | [![Resources and distances per player](docs/analysis.jpg)](docs/analysis.jpg) | [![Settings and preview of the companion script](docs/lua.jpg)](docs/lua.jpg) |

**View an existing map:** “Open map …” or drag a `.swd`/`.wld` into the window.

**Planned game length:** Choose length and skill level under “Players and fairness”. The generator
adjusts map size, enemy distance, stones and ores so that everyone meets at least one enemy by the
end and the supplies last. The pro values come from a
[replay analysis](https://s25.y1r.nl/j/X6_AG0kIB5nf-wGMjJguzg/report/0) and are at the top of
`js/plan.js`. Advanced and beginner use 70 % and 45 % of that pace (estimated).

On island maps, contact by ship counts. For pros it is possible after a little over an hour at the
earliest; for shorter games the generator connects the players by land.

**Military buildings needed:** The “Expansion” view shows for barracks, guardhouse, watchtower,
fortress or mixed how many buildings, materials and soldiers the land needs. The table is in the
right column.

**Moving the map:** When zoomed in, drag the map with the mouse button held down.

**Lua script:** The “Lua script” tab builds the companion script for RTTR: ready-made sets
(harbour protection from the AI, classic, against the AI, tournament, island map, quick game,
build-up phase, peaceful economy) and single switches for presets and locks in the game menu, teams,
AI slots, addons, disabled buildings (all but the headquarters) with later release, starting bonus for
everyone, AI, humans or specific players, or different for each player, and messages. A short summary of the settings is at the top
of the script as a comment. The settings
are stored in the browser and apply to every map. The script skips addons that an older RTTR
version does not know. In English mode, the script’s comments and in-game messages are English.
“Load script …” opens a saved script for editing again, even if values in it were changed by hand. Own
lines the generator does not know are listed, because the newly saved script does not contain them.

**Map from a picture:** Choose a picture under “Picture as template” or drag it into the window.
“Outline” turns the subject into land, “Colours” reads it like a map, “Brightness” suits other
photos. The map code does not contain the picture; save the `.swd` to share it.

**Share a map:** The short map code contains the seed and all settings. To load it, paste the code
into the same field. Older codes without a leading dot still give the same map.

`test.html` checks 60 random settings, `test.html#200` checks 200.

**Single file:** `kartengenerator.html` contains everything and runs on its own, for example to send
it to someone. `kartengenerator.min.html` is the same file minified (no comments or extra
whitespace, short variable names; rules in `verkleinern.py`). After code changes, `python einzeldatei.py` rebuilds both.

## License

GPL-2.0-or-later, see `LICENSE`. File format and building site rules follow
[Merri/settlers2](https://github.com/Merri/settlers2) (MIT), the map analysis comes from
[rttr-replay-analyzer](https://github.com/rxhan/rttr-replay-analyzer). Details: `LIZENZEN.md`.
No graphics or data of the original game are included.
