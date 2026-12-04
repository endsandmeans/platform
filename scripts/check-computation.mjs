import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const policy = read("governance/computation.json");
const modelPackage =
  /(?:^|[/@_.-])(?:ai|ai-sdk|openai|anthropic(?:-ai)?|langchain|cohere(?:-ai)?|generative-ai|genai|vertexai|bedrock(?:-runtime)?|ollama|huggingface|transformers|onnxruntime|tensorflow|tesseract|easyocr)(?:$|[/_.-])/i;
const modelEndpoint =
  /api\.(openai|anthropic|cohere|mistral|groq)\.com|generativelanguage\.googleapis\.com|huggingface\.co|openrouter\.ai|\/(chat\/completions|v1\/embeddings|api\/generate)\b/i;
const networkModule =
  /^(?:node:)?(http|https|http2|net|tls|dgram|child_process|worker_threads)$|^(axios|undici|ws|got|node-fetch)(\/|$)/;
const networkApi = new Set([
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "sendBeacon",
]);

export function inspectProductSource(file, source) {
  const failures = new Set();
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isStringLiteralLike(node)) {
      if (modelEndpoint.test(node.text)) failures.add("model service endpoint");
      if (
        (ts.isImportDeclaration(node.parent) ||
          ts.isExportDeclaration(node.parent) ||
          ts.isCallExpression(node.parent)) &&
        (modelPackage.test(node.text) || networkModule.test(node.text))
      )
        failures.add("unregistered network or model module " + node.text);
    }
    if (ts.isIdentifier(node) && networkApi.has(node.text))
      failures.add("unregistered product network call " + node.text);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return [...failures];
}

export function inspectDependencies(manifest, lock) {
  const failures = [];
  const direct = {
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  };
  for (const [name, version] of Object.entries(direct)) {
    if (
      !policy.reviewed_runtime_packages.includes(name) ||
      modelPackage.test(name) ||
      (version.startsWith("npm:") && modelPackage.test(version.slice(4)))
    )
      failures.push("unregistered product dependency " + name);
  }
  for (const [location, metadata] of Object.entries(lock.packages ?? {})) {
    if (!location || metadata.dev === true) continue;
    const name = metadata.name ?? location.split("node_modules/").at(-1);
    if (modelPackage.test(name))
      failures.push("model or OCR dependency " + name);
  }
  return failures;
}

if (path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const failures = inspectDependencies(
    read("package.json"),
    read("package-lock.json"),
  );
  function inspectDirectory(dir) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      if (
        f.name.startsWith(".") ||
        f.name === "node_modules" ||
        f.name === "next-env.d.ts"
      )
        continue;
      const file = path.join(dir, f.name);
      if (f.isDirectory()) inspectDirectory(file);
      else if (f.name === "package.json")
        failures.push(
          ...inspectDependencies(JSON.parse(fs.readFileSync(file, "utf8")), {}),
        );
      else if (/\.(?:[cm]?[jt]sx?)$/.test(file))
        for (const error of inspectProductSource(
          file,
          fs.readFileSync(file, "utf8"),
        ))
          failures.push(path.relative(root, file) + ": " + error);
    }
  }
  inspectDirectory(path.join(root, "apps/web"));
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else
    console.log("Application dependencies and network call sites verified.");
}
