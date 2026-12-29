// Render the actual components at publish time. No browser, network, or
// side effects are required to get the page's initial scrollable content.
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file,'utf8');
module.exports = function renderer(design, app) {
  const context = vm.createContext({}, {codeGeneration:{strings:false,wasm:false}});
  const run = (code,filename) => vm.runInContext(code,context,{filename,timeout:5000});
  const runtime=read('properties/vendor/runtime.js');
  const react=runtime.slice(0,runtime.indexOf('react-dom.production.min.js')).split('/*').slice(0,-1).join('/*');
  run(`var window=self=globalThis;
    var location={pathname:'/',search:''};
    var URLSearchParams=class {get(){return null}};
    window.__ASSET_MAP={};
    window.__ASSET=p=>p && (__ASSET_MAP[p.split('/').pop()]||p);`,'env');
  run(react,'react');
  run(read(__dirname+'/react-dom-server-legacy.browser.production.min.js'),'renderer');
  run(design,'design');
  run(read('properties/closed.js'),'closed');
  run(app.slice(0,app.lastIndexOf('ReactDOM.createRoot(')),'app');
  return url => {
    context.location.pathname=url;
    return run('ReactDOMServer.renderToString(React.createElement(App))','page');
  };
};
