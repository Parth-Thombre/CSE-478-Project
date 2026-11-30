# Life After reference

`lifeafter/` contains the complete source archive of https://github.com/the-pudding/lifeafter (main), obtained from GitHub's codeload archive on November 30, 2026. It is kept intact as a study reference. Its own LICENSE and README apply; in particular its README reserves use of The Pudding's logos and fonts. The separate user-supplied archive is also available one directory above this project, at `../lifeafter-main/`.

The local AITA application does not execute or serve the reference application as part of its runtime. There are no copied reference analytics or survey findings in the AITA journey.

## Source study → adaptation

| Life After source, under src/components/lifedeath | AITA implementation |
| --- | --- |
| Main.lifedeath.svelte: persistent scene and walk/topdown camera flight | experience/journey.js: createWorld, setView, shared render loop |
| people/crowdSimulation.js: stable people, interpolated layout destinations | setLayout: stable figure indices, eased destinations, walking limbs |
| people/nearbyPanels.js and personSummary.js: nearby-person inspection | projected figure picking, hover panels; real sampled attributes only |
| story/storyBeats.js: stateful text beats and inline charts | eight explicitly navigable chapters, case-dependent verdict text, D3 chart overlays |
| story/StoryChart.svelte: small charts supporting the current narrative | exact aggregate verdict bars and age distribution within narration |
| room/roomShell.js: environment enclosing the data | original procedural courtroom, columns, bench, aisle and balance scale |
| Minimap.lifedeath.svelte and ControlPanel.svelte | overview minimap, aerial/walk toggle, topic and age filters |

AITA is not the Global Flourishing Study: it has verdict labels, not individual votes or repeated observations of people. The adaptation therefore does not invent vote shares, longitudinal movement, demographics or causal predictions. The age chapter explicitly explains its switch from proportional units to sampled records.

The MVP uses procedural block figures and direct instanced WebGL, not Life After's rigged models, sound, collision engine, narration recordings or Svelte build. More detailed models, collision-aware free walking, custom ambient sound and authored voiceover remain possible later enhancements. The existing D3 evidence library supplies the broader set of visualization techniques required by the course.
