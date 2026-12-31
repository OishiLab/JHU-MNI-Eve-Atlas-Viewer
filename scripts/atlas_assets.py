"""Build region metadata and a pickable surface on a common voxel grid."""
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
import fast_simplification


def region_rows(vol, codes, region):
    boxes = ndi.find_objects(vol,max_label=max(codes))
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
    return rows


def save_surface(mask, path):
    smooth = ndi.gaussian_filter(mask.astype('f'),0.85)
    v,f,_,_ = marching_cubes(smooth,0.48,allow_degenerate=False)
    v,f = fast_simplification.simplify(v,f,target_count=min(len(f)-1,175000))
    v = v.astype('<f4')
    shade = ndi.map_coordinates(ndi.gaussian_filter(smooth,3),v.T,order=1)
    shade = np.clip(1.25-shade,0.38,1).astype('<f4')
    idx = ndi.distance_transform_edt(~mask,return_distances=False,return_indices=True)
    xyz = idx[:,*np.rint(v).astype(int).T]
    offset = np.ravel_multi_index(xyz,mask.shape,order='F').astype('<u4')
    assert mask[tuple(xyz)].all()
    with path.open('wb') as file:
        for buf in (np.array([len(v),len(f)],'<u4'),v,shade,offset,f.astype('<u4')):
            buf.tofile(file)
