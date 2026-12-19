import { useEffect, useRef } from 'react';
import { ZarrLayer } from '@carbonplan/zarr-layer';
import { useMap } from '../map-provider';
import { useStore } from '../../store/index';

// This component expects input data in the format:
// Dimensions: {'month': 12, 'band': 3, 'y': ..., 'x': ...}
// Coordinates:
//   * month        (month) int64 1 2 3 4 5 6 7 8 9 10 11 12
//   * band         (band) object 'max' 'mean' 'min'
//   * y            (y) float64 89.92 89.75 89.58 ... -89.58 -89.75 -89.92
//   * x            (x) float64 -179.9 -179.8 -179.6 ... 179.6 179.7 179.9
//   * spatial_ref  int64 0
// Data variables:
//     temp     (band, month, y, x)
//     precip   (band, month, y, x)
const ArrayAndBandRaster = ({ id, setRaster }) => {
  const zarrLayerRef = useRef(null);
  const removed = useRef(false);
  const { map } = useMap();

  const clim = useStore((state) => state.clim)();
  const colormap = useStore((state) => state.colormap)();

  const packageName = useStore((state) => state.packageName);
  const zarrVersion = useStore((state) => state.versionArray[state.versionIndex]);
  const zarrFormat = useStore((state) => state.zarrFormat);
  const rasterFormat = useStore((state) => state.rasterFormat);
  const variable = useStore((state) => state.variable);
  const stat = useStore((state) => state.stat);
  const month = useStore((state) => state.month);
  const source = `https://storage.googleapis.com/zarr-layer-demo/zarr/${packageName}-v${zarrVersion}-${rasterFormat}${
    packageName === 'ndpyramid' || zarrFormat === 'flat' ? '' : '-pyramid'
  }.zarr`;

  useEffect(() => {
    if (!map) return;

    map.on('remove', () => {
      removed.current = true;
    });
  }, [map]);

  useEffect(() => {
    if (!map) return;

    const zarrLayer = new ZarrLayer({
      id: id,
      source: source,
      zarrVersion: zarrVersion,
      variable: variable,
      clim: clim,
      colormap: colormap,
      selector: { band: stat, month: month },
      // selector: { band: stat, month: { selected: month - 1, type: 'index' } },
    });

    map.addLayer(zarrLayer);
    zarrLayerRef.current = zarrLayer;
    setRaster(zarrLayer);

    return () => {
      let layerId = id;
      if (map.getLayer(layerId)) map.removeLayer(layerId);
    };
  }, [map, variable, packageName, zarrVersion, zarrFormat]);

  useEffect(() => {
    if (!map || !zarrLayerRef.current) return;
    let layer = zarrLayerRef.current;

    layer.setSelector({ band: stat, month: month });
    // layer.setSelector({ band: stat, month: { selected: month - 1, type: 'index' } });
  }, [map, variable, month, stat]);

  useEffect(() => {
    if (!map || !zarrLayerRef.current) return;
    let layer = zarrLayerRef.current;

    // change clim and colormap without re-rendering raster
    layer.setClim(clim);
    layer.setColormap(colormap);
  }, [map, clim, colormap]);

  return null;
};

export default ArrayAndBandRaster;
