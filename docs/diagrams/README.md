# Documentation diagrams

The redrawn figures in the senior project documentation are generated from code in this folder.

| File | Figure |
|------|--------|
| `f22_architecture.svg` | Figure 2.2: High-Level Architecture of the Proposed System |
| `f23_use_cases.svg` | Figure 2.3: Top-Level Use Case Diagram |
| `f32_subsystems.svg` | Figure 3.2: Subsystem Decomposition |
| `f33_components.svg` | Figure 3.3: Component Diagram |
| `f34_deployment.svg` | Figure 3.4: Production Deployment Diagram |
| `f35_er.svg` | Figure 3.5: Entity-Relationship Diagram |

`figs.py` holds the diagram definitions and `diag.py` the small SVG drawing helper (Python standard library only).

Regenerate the SVG files and PNG renders (the PNG step uses Microsoft Edge in headless mode):

```
python figs.py <output-folder>              # all figures
python figs.py <output-folder> f35          # one figure
```

The ER diagram follows the migrations in `server/src/db/migrations`; update `f35()` in `figs.py` when the schema changes.
