import { Runner } from './runner.js';
let runner;
self.onmessage = ({ data }) => {
  if (data.type === 'start') { runner = new Runner(data.canvas, (m) => self.postMessage(m), (f) => self.requestAnimationFrame(f)); runner.set(data.state); runner.start(data); }
  else if (data.type === 'stop') { runner?.stop(); self.close(); }
  else runner?.set(data.state);
};
