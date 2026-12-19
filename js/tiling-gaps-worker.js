// Keep large reductions and shuffles off the interaction thread. A new
// region, another gap edit, or Cancel can terminate a running worker.
importScripts('tiling-gaps-engine.js');
let sampler;
let lastReport = -Infinity;
function progress(stage, fraction) {
  const now = performance.now();
  if (now - lastReport < 120) return;
  lastReport = now;
  postMessage({status: stage + ' · ' + Math.round(100 * fraction) + '%'});
}
onmessage = ({data}) => {
  try {
    if (data.config) {
      sampler = null;
      sampler = TilingGaps.prepare(data.config, {progress});
    }
    const {possible, N, logP, logZ, logZ0} = sampler;
    const source = possible ? sampler : TilingGaps.prepare({...data.config, gaps: []}, {progress});
    const matching = source.sampleArray();
    postMessage({possible, N, logP, logZ, logZ0, matching}, [matching.buffer]);
  } catch (error) {
    postMessage({error: error.message});
  }
};
