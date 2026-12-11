# Underfloor heating overlay

The overlay is a reference drawing for one floor, not a thermostat, live sensor or room control.
Draw only the portions the evidence supports: separate runs are never connected automatically.
Approximate drawings are not proof of pipe locations and should not be used to decide where to drill.

1. Start with the [synthetic example](examples/underfloor-heating.json). Use floor-plan coordinates in metres:
   each point is `[x, z]`, in the same axes and origin as room `x` and `z`. Do not include floor elevation.
2. Select the destination floor, enter **Edit**, then open the **Floors** menu and choose **Import heating overlay**.
   The import changes only that floor and shows the overlay immediately. Re-import the file to replace it;
   replacement asks for confirmation, and Undo restores the previous overlay.
3. In **View**, open **Floors** and switch **Underfloor heating** on or off. Only the selected floor is shown.
   In Auto roof mode, the selected floor's roof lifts so you can see which rooms the pipes run through.
   Explicit roof settings and first-person walk mode are unchanged. The visibility preference stays on this
   browser. The drawing itself belongs to the home, so it travels in home exports and normal Home Assistant
   plan sync. It does not create or control HA entities.

The file is JSON with exactly two arrays. Each entry in `runs` is one independent polyline of at least two
points. Each entry in `manifolds` is a marker with numeric `x` and `z`. The orange strokes and teal
branched markers are visible through furniture and do not intercept clicks. To remove an overlay, import
`{"runs":[],"manifolds":[]}`. Floors with no drawing have no visibility switch.

Limits per floor: 1,024 runs, 16,000 total run points, 256 manifolds, finite coordinates between -10,000 and
10,000 metres inclusive. Individual overlay imports must be at most 1,000,000 bytes. When editing a portable
home JSON instead, put the same object under the optional `underfloorHeating` key of the appropriate level.
Older plans without this field need no changes.
