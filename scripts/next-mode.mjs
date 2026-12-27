// Use the same Next CLI on Windows, macOS and Linux.
const mode = process.argv.splice(2, 1)[0];
if (mode !== "demo" && mode !== "pilot") throw new Error("Invalid mode");
process.env.RESTO_MODE = mode;
await import("next/dist/bin/next");
