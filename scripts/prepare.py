"""Generate private viewer assets from one OpenMAP-T1 V4 Eve export."""
from pathlib import Path
import csv, json, re, sys
from display import check_grid, save_pixels
import numpy as np
import nibabel as nib
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
import fast_simplification

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]) if len(sys.argv) > 1 else root.parent / 'OpenMAP-T1'
case = source / 'output/V4/JHU_MNI_T1'
out = root / 'public/data'
out.mkdir(parents=True, exist_ok=True)

def table(name):
    with (source/'level'/name).open(encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))

names = table('Level_ROI_Name.csv')
numbers = table('Level_ROI_No.csv')
dictionary = {r['Label']: r['Region'] for r in table('OpenMAP-T1_multilevel_lookup_table_dictionary.csv')}
assert [int(r['Level5']) for r in numbers] == [int(r['Level5']) for r in names] == list(range(1,281))

# Type 2 combines cortical parcels with adjacent white matter. Reuse the
# associated cortical names for its short labels, e.g. SF_L and PrC_R.
for row in names:
    if row['Type1_Level2'].startswith('CerebralCortex') and int(row['Level5']) <= 56:
        dictionary.setdefault(row['Type2_Level5'], dictionary[row['Type1_Level5']])

groups = {
    'MCP_cb':'Middle cerebellar peduncle (cerebellar part)',
    'CSF':'CSF', 'CerebralNucli':'Cerebral nuclei','BasalGang':'Basal ganglia',
    'IFG':'Inferior frontal gyrus','OG':'Orbital gyri','FrontSul':'Frontal sulcus',
    'ParietSul':'Parietal sulcus','CentralSul':'Central sulcus',
    'SylAntInsularSul':'Sylvian and anterior insular sulci',
    'ant_DPWM':'Anterior deep white matter','post_DPWM':'Posterior deep white matter',
    'inf_DPWM':'Inferior deep white matter','CerebellumGM':'Cerebellar gray matter',
}

def region(code):
    side = re.search(r'_([LR])(?:_|$)',code)
    stem = re.sub(r'_[LR](?=_|$)','',code)
    label = groups.get(stem, dictionary.get(code, stem))
    label = re.sub(r'(?i)(?:[ _](?:left|right|l|r)|(?<=matter)(?:left|right))$','',label)
    label = re.sub(r'(?<=[a-z])(?=[A-Z])',' ',label).replace('_',' ')
    label = ' '.join(label.split()).lower()
    label = label.replace('orbitralis','orbitalis').replace('tapatum','tapetum').replace('substancia','substantia')
    label = label.replace('longitidinal','longitudinal').replace('iiird','third').replace('ivth','fourth')
    label = re.sub(r'\bwm\b','white matter',label)
    label = re.sub(r'\b(mcp|lv|csf)\b',lambda m:m[0].upper(),label)
    if side:
        label = ('Left ' if side[1]=='L' else 'Right ') + label
    return label[:1].upper()+label[1:]

base = case/'parcellated/JHU_MNI_T1_Type1_Level5.nii.gz'
mri = case/'original/JHU_MNI_T1_N4.nii.gz'
ref = nib.load(base)
assert np.allclose(ref.affine[:3,:3], np.eye(3)) and ref.shape == (181,217,181)
def read(path):
    im = nib.load(path)
    assert im.shape == ref.shape and np.allclose(im.affine,ref.affine), path
    return np.asanyarray(im.dataobj)

labels = read(base)
check_grid(ref)
gray = np.clip(np.rint(read(mri).astype(np.float64) * 255 / 530), 0, 255)
meta = {}
for kind in (1,2):
    for level in range(1,6):
        key = f'Type{kind}_Level{level}'
        lut = [0]+[int(r[key]) for r in numbers]
        codes = dict(zip(lut[1:], (r[key] for r in names)))
        assert all(codes[i]==r[key] for i,r in zip(lut[1:],names))
        vol = read(case/f'parcellated/JHU_MNI_T1_{key}.nii.gz')
        assert np.array_equal(np.asarray(lut,dtype=np.uint16)[labels],vol)
        boxes = ndi.find_objects(vol,max_label=max(lut))
        rows = []
        for i,box in enumerate(boxes,1):
            point = bounds = None
            if box:
                mask = vol[box] == i
                # Jump to an interior voxel, even for curved or disconnected structures.
                d = ndi.distance_transform_edt(np.pad(mask,1))[1:-1,1:-1,1:-1]
                pts = np.argwhere(d==d.max())
                center = np.array(ndi.center_of_mass(mask))
                point = pts[np.argmin(((pts-center)**2).sum(1))]+[s.start for s in box]
                point = point.tolist()
                assert vol[tuple(point)] == i
                bounds = [[s.start,s.stop] for s in box]
            rows.append(dict(id=i,code=codes[i],name=region(codes[i]),point=point,bounds=bounds))
        assert len({r["name"] for r in rows}) == len(rows), key
        meta[key] = dict(lut=lut,regions=rows)
        print(key,len(rows),sum(bool(r['point']) for r in rows))

# Render a smoothed parenchymal surface. Each vertex retains a real source voxel
# for relabeling and picking, independent of the current atlas hierarchy.
tissue = np.array([False]+[not r['Type1_Level2'].startswith(('Ventricle','Sulcus','Subarachnoid_Cisterns')) for r in names])
mask = tissue[labels]
smooth = ndi.gaussian_filter(mask.astype('f'),0.85)
v,f,_,_ = marching_cubes(smooth,0.48,allow_degenerate=False)
v,f = fast_simplification.simplify(v,f,target_count=min(len(f)-1,175000))
v = v.astype('<f4')
shade = ndi.map_coordinates(ndi.gaussian_filter(smooth,3),v.T,order=1)
shade = np.clip(1.25-shade,0.38,1).astype('<f4')
idx = ndi.distance_transform_edt(~mask,return_distances=False,return_indices=True)
xyz = idx[:,*np.rint(v).astype(int).T]
offset = np.ravel_multi_index(xyz,ref.shape,order='F').astype('<u4')
assert mask[tuple(xyz)].all()
with (out/'t1-surface.bin').open('wb') as file:
    for buf in (np.array([len(v),len(f)],'<u4'),v,shade,offset,f.astype('<u4')):
        buf.tofile(file)
(out/'t1-regions.json').write_text(json.dumps(meta,separators=(',',':')))
save_pixels(out/'t1-grayscale.bin', gray.astype(np.uint8))
save_pixels(out/'t1-labels.bin', labels.astype('<u2'))
