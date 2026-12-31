# JHU-MNI Eve Atlas Viewer

[Open the Atlas Viewer](https://oishilab.github.io/JHU-MNI-Eve-Atlas-Viewer/)

English is the official version. GPT translated the Japanese and Chinese versions.

A static explorer for the JHU-MNI Eve template with OpenMAP-T1 and OpenMAP-D segmentations. Runs entirely in the browser. A local HTTP server serves the static files. No server-side processing, tracking, or upload API is needed.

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

The T1 generator reads the following inputs under the specified OpenMAP-T1 folder.

- `output/V4/JHU_MNI_T1/original/JHU_MNI_T1_N4.nii.gz`
- `output/V4/JHU_MNI_T1/parcellated/JHU_MNI_T1_Type{1,2}_Level{1..5}.nii.gz`
- `level/Level_ROI_Name.csv`, `level/Level_ROI_No.csv` and `level/OpenMAP-T1_multilevel_lookup_table_dictionary.csv`

The input must be on the Eve 181 × 217 × 181, 1 mm RAS grid. Generation validates all ten maps against Type 1 Level 5, then exports one map, an 8-bit preview, a lookup table and a derived surface. Do not substitute a patient scan for this template.

## DTI data

DTI is available on `develop` for local testing. The public viewer and `main` are T1-only. Prepare the T1 data as above or copy the T1 files from `gh-pages/data/` into `public/data/`. Place the Eve files `JHU_MNI_color_FA_rgb24.nii.gz` and `JHU_MNI_170_native.nii.gz` in `source-data/` and run the following commands.

```sh
git clone --branch develop https://github.com/OishiLab/OpenMAP-D.git ../OpenMAP-D
.venv/bin/python scripts/prepare_dti.py ../OpenMAP-D
```

The DTI generator checks the affine and dimensions against the T1 template, validates the 170 native labels and cross-checks the two CSVs with the ten [OpenMAP-D level tables](https://github.com/OishiLab/OpenMAP-D/tree/a81699cc8c5ee79160dee2ac95bf7b62248dd763/level). It writes `dti-regions.json` and `dti-surface.bin`. The original label codes are retained for searches. The descriptive names are viewer annotations.

## Explore

- Switch between T1 and DTI without moving the slices. Color FA, native labels and the DTI surface load on first use. Each modality remembers its own opacity, selection and search during the session. Toggle the eye icon to view the underlying image.

- Choose English, 日本語 or 中文 (Simplified Chinese) in the header. The viewer opens in English and remembers your choice locally. Search region names in any of the three languages. Hover over a result for its original English name, code and label ID.
- Axial and coronal views use radiological orientation. The subject’s left (L) appears on screen right, and the subject’s right (R) appears on screen left. Sagittal views show anterior (A) on screen left. The underlying RAS coordinates are unchanged.
- Click or drag on a slice to change position, scroll to step through slices, or expand a tile. On small screens and touch devices, drag the slider under each slice or tap − / + for one-slice steps. Coordinates are derived from the template affine.
- Switch type and level without moving the crosshairs. In OpenMAP-T1 V4 and later, Type 1 distinguishes cortical gray and white matter. Type 2 combines them. OpenMAP-D has 170 regions for Type 1 and 156 for Type 2 at Level 5. Levels 1–4 share the same definitions across both DTI types. Level 5 is the most detailed.
- Search by code, region name or ID. The list includes all defined labels, with absent regions disabled. Center moves to an interior voxel, which may differ from the centroid.
- Rotate the 3D surface by dragging. Scroll to zoom. Picking uses the nearest vertex of the hit triangle and its associated parenchyma voxel. This smoothed mesh is illustrative. Refer to the slices for voxel boundaries.
- Merge L/R combines corresponding regions into a single list entry with a shared color in slices and 3D. You can search by either original label ID, code or name. A dash indicates that side is missing in the template. Unpaired structures remain unchanged. Switching back restores the original voxel selections.
- Multi-select starts with the current region. Adding or removing regions keeps all three slices and the crosshairs in place. Pick additional rows across searches or click the 3D brain before isolation. Click a checked row or the × beside a selected name to remove it. Click a selected name to jump to it.
- Isolate keeps only the selected labels in color while you navigate. Clearing the selection keeps Isolate active. The slices show only the underlying T1 or color FA and the 3D view stays empty until you select another region or exit Isolate. The viewer extracts a separate contour per label, including deep structures and CSF. All contours share a single scale and coordinate frame. Switching levels remaps the original selected voxels, so overlapping selections at a coarser level can be separated again.
- Keyboard shortcuts are listed in Guide. Intended for research and education.

The browser reads gzip-compressed display bytes (.bin) without NIfTI headers. T1 uses 8-bit grayscale at the viewer window. Labels retain their IDs. Display data can still be downloaded and reconstructed. The slice renderer uses Canvas 2D. Three.js renders the smoothed surface and marching-cubes isolations. All dependencies and fonts are bundled locally.

## Verify and build

Run `node scripts/check.mjs` with Google Chrome installed and the dev server running. Override the address using the `URL` environment variable. Run `npm run build` for the static site in `dist/` and `npm run preview` to preview it. Relative URLs support the GitHub Pages project path `/JHU-MNI-Eve-Atlas-Viewer/`.

**Distribution** — The main branch excludes `public/data/` and `dist/`. GitHub Pages serves the built site, including downloadable images, labels and derived surfaces, from the root of `gh-pages`.

## References

- [OpenMAP-T1](https://github.com/OishiLab/OpenMAP-T1) · [OpenMAP-T1 article and citation information](https://doi.org/10.1002/hbm.70063)
- [NiiVue](https://github.com/niivue/niivue) · [Three.js](https://threejs.org/)
