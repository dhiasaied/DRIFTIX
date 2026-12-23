const TIERS = {
  low: { dpr: 0.75, shadow: 1024, post: false, dust: 60, crowd: 40, aniso: 2 },
  medium: { dpr: 1, shadow: 1024, post: false, dust: 120, crowd: 80, aniso: 4 },
  high: { dpr: 1.6, shadow: 2048, post: true, dust: 220, crowd: 110, aniso: 8 },
};

export const tier = (name) => TIERS[name];

export function detectQuality() {
  const forced = new URLSearchParams(location.search).get('quality');
  if (TIERS[forced]) return forced;
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return 'low';
  }
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'low';
  if (matchMedia('(pointer: coarse)').matches) return (navigator.hardwareConcurrency || 4) >= 8 ? 'medium' : 'low';
  if (/nvidia|geforce|rtx|radeon rx|radeon pro|apple m/i.test(gpu)) return 'high';
  return 'medium';
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
