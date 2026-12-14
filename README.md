# Explore the Department

From the project folder, start a local server.

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Open [Explore the Department](http://127.0.0.1:8765/department-walk.html). Mucha starts outdoors near the south crosswalk. Follow the central avenue north and turn right toward the blue doors of the round-front department. Press **E** on the steps to enter. Press **E** at the ground-floor exit to return to campus. **Restart** brings Mucha back to the south avenue.

Choose **Auto**, **QWERTY** or **AZERTY** under **Options → Keyboard** or while a fight is paused. Auto follows the keyboard layout detected by the browser. The game remembers your choice across maps and fights.

| Action | QWERTY | AZERTY |
| --- | --- | --- |
| Move | WASD or arrows | ZQSD or arrows |
| Show trail | Q or R | A or R |
| Fight movement | A / D | Q / D |
| Jump | W or ↑ | Z or ↑ |
| Magic | Q / E | A / E |

Hold **Shift** to run. Press **Space** to attack. For exam answers use the letters **A**, **B**, **C** and **D** on either keyboard. Inside the department, walk into a staircase entrance and press **E** when the destination appears. Open doors are walk-through.

Press **E** when an **Inspect** prompt appears. Press **E** again, press Escape, or move away to close it. **M** opens the current scene map. **Esc** closes the current panel or opens the pause menu, which has sound, zoom, fullscreen, and restart controls. Reduced-motion settings skip the travel fade and camera look-ahead and keep the lighting steady.

### Map data and runtime

The data files and JPEGs are in `departement map`. Coordinates always refer to source pixels. The ground floor is 2688 × 1516, the first floor is 2688 × 1512, and the second floor is 2630 × 1472.

| Field | Contents |
| --- | --- |
| `floor`, `name`, `background`, `width`, `height` | Floor index starting at zero, display name, JPEG filename, and native dimensions |
| `walk` | Union of walkable polygons |
| `solid`, `nonwalk` | Physical footprints and exclusions. A circle uses one center in `points` and a positive `radius` |
| `cover` | Original-pixel mask polygon plus a `depth` Y value, or two `depthLine` points for an angled anchor |
| `doors` | Trigger polygon and `mode`. Sealed and hinged doors reference a solid's ID in `blocker` |
| `stairs` | Trigger polygon, `source`, `destination`, landing `spawn` ID, arrival `facing`, and `cooldown` in seconds |
| `portals` | Trigger polygon with `destination`, `spawn`, `facing`, and `cooldown` |
| `lights` | Painted light center, radius, and `kind` of `flame` or `screen` |
| `player` | Optional scene values for sprite `scale`, `foot` radius, `walk` and `run` speeds, and base `zoom` |
| `spawns` | One foot position in `points`. Keep the standard `entry` and `east-wing` IDs for their respective entrances |
| `interactions` | Inspection polygon or circle, with text in `detail` |

Each geometry entry has a stable `id`, a display `label`, and native-coordinate `points`. The geometry module indexes walkable edges and obstacles by cell and sweeps the scene's foot circle. Head-on contact stops movement, and oblique contact can slide along the boundary. The renderer builds binary-alpha foreground canvases from the JPEG, caches them, and clips actors using depth anchors, lines, or piecewise `depthPath` curves. The player build loads the shipped geometry directly.

Actors draw in feet order at Manar's reference height. All four characters use the same distance-based gait cycle. Anaghim uses the eight-direction idle, walk and run sprites from `Anaghim_RPG_Character_Package_Overworld_Expanded`.

The shipped doors with visible open leaves are fixed passages. Hinged doors can be configured when matching artwork is available. Provide `patch: {x, y, w, h, open, closed}` on the door, with filenames for two native-size PNG patches in `departement map`. Their dimensions must match the patch rectangle. Set `locked: true` to lock a hinged door, or use `mode: "sealed"` for a permanently closed door painted into a background. The current JPEGs supply no verified open/closed image pairs.

### Architectural and art limits

The east wings are separate components on all three floors. At the right edge of the circular hall and balconies, roughly x=1050–1135 in the native artworks, the painted divider, cylindrical towers and railings contain no credible passage. A player route into those wings needs an approved connection. The small ground-floor room beside the near-west computer lab also has no verified entrance. The original eight northern classroom thresholds remain the intended room entrances at the painted wood inserts. Their open or closed appearance is ambiguous and needs art confirmation. The two first-floor stair pairings remain reciprocal with the adjacent floors and follow the existing inferred layout.

Foreground masks follow the painted silhouettes, with curved depth along the atrium rims and bookshelf runs. The JPEGs bake the lower floors into the ironwork gaps and the floor into fine furniture gaps, so some thin openings cannot be extracted reliably. Source artwork stays at its original dimensions and hashes.

### Developer workspace

Open [the geometry workspace](http://127.0.0.1:8765/developer/) directly when authoring. It supports all four maps, native coordinate inspection, layer toggles, editing, local drafts, and explicit exports. Select an `east-wing` spawn from the Spawns layer and choose **Test movement** to walk the isolated rooms. **F3** toggles preview telemetry and overlays. **E** uses a valid test transition. The public game has no developer controls or wing jumps.

Browser drafts are local to the developer workspace. To ship edits, review the exported JSON and update the appropriate floor data in `departement map`. Campus geometry lives in `department-campus.js`; the developer workspace can import or export an equivalent JSON draft.

Run the geometry and schema regression tests with Node.js from the project folder.

```powershell
node --test department.test.mjs department-campus.test.mjs
```

Older prototypes and reference assets are in [archive](archive/README.md).
