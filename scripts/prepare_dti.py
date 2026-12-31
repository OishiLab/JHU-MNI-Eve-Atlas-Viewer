"""Validate the Eve color FA and native 170-label map and build OpenMAP-D levels."""
import csv
import json
import re
import sys
from pathlib import Path

import nibabel as nib
import numpy as np

from atlas_assets import region_rows, save_surface

root = Path(__file__).resolve().parents[1]
tables = Path(sys.argv[1]) / "level"
data = root / "public/data"
from display import check_grid, save_pixels
source = root / "source-data"
atlas = nib.load(source / "JHU_MNI_170_native.nii.gz")
fa = nib.load(source / "JHU_MNI_color_FA_rgb24.nii.gz")
for image in (atlas, fa):
    check_grid(image)
if int(fa.header["datatype"]) != 128 or atlas.get_data_dtype() != np.uint8:
    raise ValueError("Expected interleaved RGB24 FA and a uint8 label volume")
labels = np.asarray(atlas.dataobj)
if not np.array_equal(np.unique(labels), np.arange(171)):
    raise ValueError("Expected background and all 170 OpenMAP-D labels")


def table(name):
    with (tables / name).open(encoding="utf-8-sig") as file:
        rows = list(csv.DictReader(file))
    if [int(row["Level5"]) for row in rows] != list(range(1, 171)):
        raise ValueError(f"Unexpected source label order in {name}")
    return rows


names = table("Level_ROI_Name.csv")
numbers = table("Level_ROI_No.csv")
# Reuse established display names only for identical codes, never T1 label IDs.
shared = {r["code"]: r["name"] for level in json.loads((data / "t1-regions.json").read_text()).values()
          for r in level["regions"]}
terms = {
    "CerebellarGM": "cerebellar gray matter",
    "CerebellarPeripheralWM": "peripheral cerebellar white matter",
    "CerebellarWM": "cerebellar white matter",
    "BrainstemWM": "brainstem white matter",
    "HemisphereWM": "hemispheric white matter",
    "WM": "white matter",
    "CingulumHippocampal": "cingulum (hippocampus)",
    "Cingulum": "cingulum (cingulate gyrus)",
    "FornixStriaTerminalis": "fornix / stria terminalis",
    "RetrolenticularInternalCapsule": "retrolenticular part of internal capsule",
    "AnteriorLimbInternalCapsule": "anterior limb of internal capsule",
    "PosteriorLimbInternalCapsule": "posterior limb of internal capsule",
    "GenuCorpusCallosum": "genu of corpus callosum",
    "BodyCorpusCallosum": "body of corpus callosum",
    "SpleniumCorpusCallosum": "splenium of corpus callosum",
    "Tapatum": "tapetum",
    "Reticularformation": "reticular formation",
    "OpticNurve-": "optic nerve",
    "SLF-t": "superior longitudinal fasciculus (temporal part)",
    "ICP-cerebellum": "inferior cerebellar peduncle (cerebellum part)",
    "CerebellumBranch-A": "cerebellar branch A",
    "CerebellumBranch-B": "cerebellar branch B",
    "IIIandIVventricle": "third and fourth ventricles",
    "corticofula-cerebellar": "corticofugal–cerebellar fibers",
    "Corticofugal": "corticofugal fibers",
    "Association": "association fibers",
    "Projection": "projection fibers",
    "Commissure": "commissural fibers",
    "Sensory": "sensory fibers",
    "limbic": "limbic fibers",
    "Cranial": "cranial nerves",
    **{f"HypoThalamus_{letter}": f"hypothalamus {letter}" for letter in "ABCDEFG"},
    **{f"LVL_{part}": f"lateral ventricle {part}" for part in ("frontal", "body", "atrium", "occipital", "temporal")},
}


def region(code):
    if code in shared:
        return shared[code]
    # The original codes, including OpticTractRigh, remain available for search.
    side = re.search(r"(_L|_R|Left|left|Right|Righ)$", code)
    stem = code[:side.start()] if side else code
    text = terms.get(stem, re.sub(r"(?<=[a-z])(?=[A-Z])", " ", stem).lower())
    if not side:
        return text.capitalize()
    return ("Left " if side[0] in ("_L", "Left", "left") else "Right ") + text


meta = {}
for kind in (1, 2):
    for level in range(1, 6):
        key = f"Type{kind}_Level{level}"
        lut = [0] + [int(row[key]) for row in numbers]
        codes = dict(zip(lut[1:], (r[key] for r in names)))
        expected = dict((int(i), code) for i, code in
                        (line.split() for line in (tables / f"{key}.txt").read_text().splitlines() if line.strip()))
        if (codes != expected or set(codes) != set(range(1, max(lut) + 1))
                or any(codes[i] != r[key] for i, r in zip(lut[1:], names))):
            raise ValueError(f"Inconsistent level tables for {key}")
        vol = np.asarray(lut, dtype=np.uint8)[labels]
        rows = region_rows(vol, codes, region)
        if len({r["name"] for r in rows}) != len(rows):
            raise ValueError(f"Ambiguous names in {key}")
        meta[key] = dict(lut=lut, regions=rows)
        print(key, len(rows))
tissue = np.array([False] + [r["Type1_Level1"] not in ("Ventricle", "CSF") for r in names])
save_surface(tissue[labels], data / "dti-surface.bin")
(data / "dti-regions.json").write_text(json.dumps(meta, separators=(",", ":")))
save_pixels(data / "dti-color-fa.bin", np.asarray(fa.dataobj))
save_pixels(data / "dti-labels.bin", labels)
