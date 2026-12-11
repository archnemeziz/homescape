# Split-level homes

A garage below an entrance hall can share its floor view without being forced to the same height. A **level** still owns its rooms, items and edits. The floor menu selects which level is active. Click or tap a neighboring wing once to focus it; that first click does not operate a device. Drawing, labels, placement and the inspector use the active wing.

To author a split-level plan, download a single layout from the editor, or start with the example below. Use a new empty home for import: opening a single layout replaces the selected home's layout. Give each wing a unique level ID and name:

- `elevation` is the numbered floor used by the selector. Without a physical height, storeys are 2.8 metres apart, as before.
- `baseHeight` is the optional **absolute** slab height in metres from the home's ground datum, not a displacement from the level below. It can be negative.
- `viewGroup` is an optional nonempty name. Levels with exactly the same group are visible together even when **Show lower floors below** is off. Leave other floors out of the group if they would obscure the view.
- `targetLevelId` on a staircase links its upper end to a higher level ID. Position its landing in the destination and leave passage through walls; setting a height alone does not create stairs or a doorway.

This example shows two visible slabs, with no passage inferred:

```json
{
  "version": 1,
  "levels": [
    {
      "id": "entry", "name": "Entrance", "elevation": 0, "viewGroup": "arrival",
      "rooms": [{ "id": "hall", "name": "Hall", "x": 0, "z": 0, "w": 4, "d": 4, "floor": "wood" }],
      "items": []
    },
    {
      "id": "garage", "name": "Garage wing", "elevation": 0, "baseHeight": -0.75, "viewGroup": "arrival",
      "rooms": [{ "id": "bay", "name": "Garage", "x": 4, "z": 0, "w": 4, "d": 4, "floor": "concrete", "type": "garage" }],
      "items": []
    }
  ]
}
```

The terrain is a flat cutaway below the visible wings, not surveyed or sloped ground. Wall heights remain standard; this models the height of each slab, not custom ceilings. Rooms on different levels do not automatically share walls or openings. Do not duplicate overlapping room volumes just to show one wing on two floors.

Home Assistant sync and multi-home backups use storage schema 9; older clients should not write these plans. A raw single-layout JSON file has no storage-schema guard: use a version supporting split levels to edit it.
