# Homescape Test

This fork's `homescape-test` branch is a separate Home Assistant app. Add
`https://github.com/archnemeziz/homescape#homescape-test` to the app store repositories and select **Homescape Test**.
The normal Homescape app can stay installed. Each test release builds the corresponding tag from this fork.

The test app has separate Home Assistant plan and backup keys, browser settings, and a separate floor-plan drafts database.
File import and export use the same format as Homescape. Do not import a newer test plan into an older production app.
Signing in to HA and controlling a real device still use the same HA instance; a test plan is not a device simulator.
The test app starts with indoor residents, pedestrians and children hidden. Personal floor plans, photos and heating traces
do not belong in this repository.
