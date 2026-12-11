# Split-level homes

A garage below an entrance hall can share its floor view without being forced to the same height. A **level** still owns its rooms, items and edits. The floor menu selects which level is active. Click or tap a neighboring wing once to focus it; that first click does not operate a device. Drawing, labels, placement and the inspector use the active wing.

## In the editor

1. In **Edit**, use the floor menu to add and name a floor for each wing. Select the wing whose height you want to change.
2. Open **Split-level settings** in that same menu. Enter the **Slab height from ground**, including a minus sign for a lower slab. You can type an explicit unit, such as `-0.75 m`, then press Enter. **Restore default height** returns to the height derived from the floor number.
3. Use **Show together with** to pick another floor. Both floors, along with any floors already grouped with the one you picked, now appear together. Pick **None** to take the active wing out of the group.
4. To link a staircase, select it on the **lower** floor in Edit, then choose its **Stair destination** in the item inspector. Only higher slabs are offered. If a target is removed or no longer above the stairs, its saved ID is shown as unavailable until you choose a new destination. Nothing is silently relinked.

Height, grouping and stair destination edits support the normal Undo action. If two wings share a view, use the floor menu or click a neighboring wing to focus it before placing or moving anything there.

## Plan files

You can also download a single layout from the editor, or start with the example below. Use a new empty home for import: opening a single layout replaces the selected home's layout. Give each wing a unique level ID and name:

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
