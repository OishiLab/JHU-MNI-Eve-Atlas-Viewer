"""Export headerless, gzip-compressed display bytes in x-fastest order."""
import gzip
import numpy as np


def check_grid(image):
    affine = np.eye(4)
    affine[:3, 3] = [-90, -108, -90]
    if image.shape != (181, 217, 181) or not np.allclose(image.affine, affine):
        raise ValueError("Expected the 1 mm RAS Eve grid")


def save_pixels(path, pixels):
    if pixels.dtype not in (np.dtype("u1"), np.dtype("<u2")) and pixels.dtype.names != ("R", "G", "B"):
        raise ValueError("Expected uint8, little-endian uint16 or RGB24")
    path.write_bytes(gzip.compress(pixels.tobytes(order="F"), compresslevel=6, mtime=0))
