# JHU-MNI Eve Atlas Viewer

[Open the Atlas Viewer](https://oishilab.github.io/JHU-MNI-Eve-Atlas-Viewer/)

English is the official version. GPT translated the Japanese and Chinese versions.

A static explorer for the JHU_MNI_T1 template segmented with OpenMAP-T1. Runs entirely in the browser. A local HTTP server serves the static files. No server-side processing, tracking, or upload API is needed.

## Run locally

If `public/data` has already been generated, start the viewer with `npm run dev`. Open the local address printed in the terminal. Chrome or another current WebGL 2 browser is recommended for 3D.

From a fresh checkout, use Node.js 22+, Python 3.13 and a local copy of the OpenMAP-T1 repository with the Eve output. From this directory:

```sh
npm ci
uv venv --python 3.13 .venv
uv pip install --python .venv/bin/python -r scripts/requirements.txt
.venv/bin/python scripts/prepare.py ../OpenMAP-T1
npm run dev
```

The generator reads only the following inputs under the specified OpenMAP-T1 folder:

- `output/V4/JHU_MNI_T1/original/JHU_MNI_T1_N4.nii.gz`
- `output/V4/JHU_MNI_T1/parcellated/JHU_MNI_T1_Type{1,2}_Level{1..5}.nii.gz`
- `level/Level_ROI_Name.csv`, `level/Level_ROI_No.csv` and `level/OpenMAP-T1_multilevel_lookup_table_dictionary.csv`

The input must be on the Eve 181 × 217 × 181, 1 mm RAS grid. Generation validates all ten maps against Type 1 Level 5, then exports one map, the N4 image, a lookup table and a derived surface. Do not substitute a patient scan for this template.

## Explore

The region definitions correspond to OpenMAP-T1 V4 and later.

- Choose English, 日本語 or 中文 (Simplified Chinese) in the header. The viewer starts in the browser language when supported and remembers your choice locally. Search region names in any of the three languages. Hover over a result for its original English name, code and label ID.
- Axial and coronal views use radiological orientation. The subject’s left (L) appears on screen right, and the subject’s right (R) appears on screen left. Sagittal views show anterior (A) on screen left. The underlying RAS coordinates are unchanged.
- Click or drag on a slice to change position, scroll to step through slices, or expand a tile. On small screens and touch devices, drag the slider under each slice or tap − / + for one-slice steps. Coordinates are derived from the template affine.
- Hover over a labeled spot in a slice or the 3D view to see its color, label ID and MNI coordinates at the bottom left, without moving the crosshairs. Elsewhere, the coordinates are those of the crosshairs.
- Switch type and level without moving the crosshairs. Type 1 distinguishes cortical gray and white matter. Type 2 combines them. Level 5 is the most detailed.
- Search by code, region name or ID. The list includes all defined labels, with absent regions disabled. Center moves to an interior voxel, which may differ from the centroid.
- Rotate the 3D surface by dragging. Scroll to zoom. Picking uses the nearest vertex of the hit triangle and its associated parenchyma voxel. This smoothed mesh is illustrative. Refer to the slices for voxel boundaries.
- Merge L/R combines corresponding regions into a single list entry with a shared color in slices and 3D. You can search by either original label ID, code or name. A dash indicates that side is missing in the template. Unpaired structures remain unchanged. Switching back restores the original voxel selections.
- Multi-select starts with the current region. Adding or removing regions keeps all three slices and the crosshairs in place. Pick additional rows across searches or click the 3D brain before isolation. Click a checked row or the × beside a selected name to remove it. Click a selected name to jump to it.
- Isolate keeps only the selected labels in color while you navigate. Clearing the selection keeps Isolate active. The slices stay grayscale and the 3D view stays empty until you select another region or exit Isolate. The viewer extracts a separate contour per label, including deep structures and CSF. All contours share a single scale and coordinate frame. Switching levels remaps the original selected voxels, so overlapping selections at a coarser level can be separated again.
- Keyboard shortcuts are listed in Guide. Intended for research and education.

NiiVue NVImage reads NIfTI files and transforms coordinates. The slice renderer uses Canvas 2D. Three.js renders the smoothed surface and marching-cubes isolations. All dependencies and fonts are bundled locally.

## Verify and build

Run `node scripts/check.mjs` with Google Chrome installed and the dev server running. Override the address using the `URL` environment variable. Run `npm run build` for the static site in `dist/` and `npm run preview` to preview it. Relative URLs support the GitHub Pages project path `/JHU-MNI-Eve-Atlas-Viewer/`.

**Distribution:** `public/data/` and `dist/` are excluded from Git. The built site contains downloadable image, label and derived data. Before publishing, confirm redistribution rights for the template, segmentation, atlas tables and derived surfaces. After clearance, the contents of `dist/` can be uploaded as a GitHub Pages artifact. A checkout without local assets cannot generate the site on its own.

## References

- [OpenMAP-T1](https://github.com/OishiLab/OpenMAP-T1) · [OpenMAP-T1 article and citation information](https://doi.org/10.1002/hbm.70063)
- [NiiVue](https://github.com/niivue/niivue) · [Three.js](https://threejs.org/)
