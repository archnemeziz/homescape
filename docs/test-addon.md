# Homescape Test

This fork's `homescape-test` branch is a separate Home Assistant app. Add
`https://github.com/archnemeziz/homescape#homescape-test` to the app store repositories and select **Homescape Test**.
The normal Homescape app can stay installed. Each test release builds the corresponding tag from this fork.

The test app has separate Home Assistant plan and backup keys, browser settings, and a separate floor-plan drafts database.
File import and export use the same format as Homescape. Do not import a newer test plan into an older production app.
Signing in to HA and controlling a real device still use the same HA instance; a test plan is not a device simulator.
The test app starts with indoor residents, pedestrians and children hidden. Personal floor plans, photos and heating traces
do not belong in this repository.

For upstream review, use `feature/shifted-levels` and `feature/floor-heating` independently, not this packaging branch.
Both start at the upstream schema 8 and independently guard their new fields with schema 9. Rebase the second feature after
the first lands and advance its schema. Test release 1 used schema 10. Test release 2 writes schema 11 for optional
foundation strips below a slab and references to exterior elements on neighboring levels. Old layouts do not need new fields.
The outdoor stair shape draws solid masonry steps; it uses the real height to its target level and an optional measured `stepCount`.
Use **Weather > Weather effects** to enable or disable scene weather without changing the entity or the displayed reading.
It starts off in the test edition and remembers the choice in this browser.
