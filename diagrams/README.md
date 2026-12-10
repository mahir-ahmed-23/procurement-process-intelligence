# Process diagrams

| File | Purpose |
| --- | --- |
| [01_reference_process.drawio](01_reference_process.drawio) | Editable reference process for the selected purchasing category. |
| [01_reference_process.svg](01_reference_process.svg) | Standalone preview of the reference process. |
| [02_proposed_monitoring_process.drawio](02_proposed_monitoring_process.drawio) | Editable design for a review and pilot-design process, including correction and revalidation. |
| [02_proposed_monitoring_process.svg](02_proposed_monitoring_process.svg) | Standalone preview of the proposed process. |

Open a `.drawio` file in [diagrams.net](https://app.diagrams.net/) using **Device → Open Existing Diagram**. Both files contain editable nodes, connectors and labels. They are business flowcharts, not executable BPMN models.

The reference map summarises the [published BPI Challenge 2019 process context](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/). It is not a process graph discovered from this dataset. The proposed map is a design recommendation; no implementation, stakeholder approval or operational result is claimed.

The SVG previews and draw.io files share one layout definition. To regenerate them:

```sh
node diagrams/build-diagrams.mjs
```

If you edit a diagram directly in diagrams.net, export its SVG there too. Running the generator overwrites both generated versions with the layout defined in `build-diagrams.mjs`.
