const path = require("node:path")
const { createRequire } = require("node:module")
const frontend = createRequire(path.resolve(__dirname, "../frontend/package.json"))
const { ESLint } = frontend("eslint")
const globals = frontend("globals")
const eslint = new ESLint({
  cwd: path.resolve(__dirname, "../backend"),
  overrideConfigFile: true,
  overrideConfig: {
    languageOptions: { sourceType: "commonjs", globals: globals.node },
    rules: { "no-undef": "error" },
  },
})
eslint
  .lintFiles(["{config,controllers,services,utils,routes,models,middleware}/*.js", "server.js"])
  .then((files) => {
    for (const file of files)
      if (file.errorCount) {
        console.error(file.filePath, file.messages)
        process.exitCode = 1
      }
    console.log("Scanned", files.length, "backend source files")
  })
