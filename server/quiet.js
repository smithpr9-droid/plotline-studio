if (!globalThis.__plotlineQuiet) {
  globalThis.__plotlineQuiet = true;
  process.on("warning", (warning) => {
    if (warning.name === "ExperimentalWarning" && /SQLite/i.test(String(warning.message))) return;
    console.warn(warning.stack || warning.message);
  });
}
