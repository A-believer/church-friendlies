const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

// Load project TypeScript in the standalone Node validation scripts.
function loadProjectModule(filename, overrides = {}) {
  const cache = new Map();
  function load(file) {
    const resolved = path.resolve(file.endsWith(".ts") ? file : file + ".ts");
    if (cache.has(resolved)) return cache.get(resolved);
    const exports = {};
    cache.set(resolved, exports);
    const js = ts.transpile(fs.readFileSync(resolved, "utf8"), {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    });
    new Function("exports", "require", js)(exports, name => {
      if (name in overrides) return overrides[name];
      if (name === "server-only") return {};
      if (name.startsWith(".")) return load(path.resolve(path.dirname(resolved), name));
      return require(name);
    });
    return exports;
  }
  return load(filename);
}
module.exports = { loadProjectModule };
