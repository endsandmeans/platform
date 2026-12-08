import tsParser from "@typescript-eslint/parser";
import { governance as g } from "./ui-governance.config.mjs";
const web = (file) => g.root + "/" + file;
const rule = (selector, message) => ({ selector, message });

const markup = [
  rule(
    "JSXOpeningElement[name.name=/^(a|input|button|select|textarea|canvas|svg|form|nav|ul|ol|li)$/]",
    "Use a maintained adapter or registered primitive.",
  ),
  rule(
    "JSXAttribute[name.name=/^(className|style|sx|css|bsPrefix|size|variant)$/]",
    "Bind a named appearance slot.",
  ),
  rule(
    "JSXOpeningElement[name.name=/^(Button|FormControl|FormSelect|RouteLink)$/]:not(:has(JSXAttribute[name.name='data-control'])):not(:has(JSXAttribute[name.name='type'][value.value='hidden']))",
    "Interactive controls require a registered pointer.",
  ),
  rule(
    "JSXAttribute[name.name='role'][value.value='button']",
    "Use a maintained interactive control.",
  ),
  rule(
    "VariableDeclarator > Literal.init[value=/^[A-Za-z][A-Za-z ]*$/]",
    "Store user-facing constants in the copy registry.",
  ),
  rule(
    "Property[key.name=/^(className|sx|css|bsPrefix)$/]",
    "Bind presentation through the appearance registry.",
  ),
  rule(
    "CallExpression[callee.name='createElement'], CallExpression[callee.property.name='createElement']",
    "Compose registered components with JSX.",
  ),
  rule(
    "JSXElement > JSXExpressionContainer > BinaryExpression[operator='+'] > Literal[value=/[a-zA-Z]/]",
    "Use the copy registry for formatted values.",
  ),
  rule("JSXText[value=/\\S/]", "Use a named copy key."),
  rule(
    "JSXAttribute[name.name=/^(title|section|description|placeholder|aria-label|aria-description|aria-valuetext|alt)$/] > Literal",
    "Use a named copy key.",
  ),
  rule(
    "JSXExpressionContainer TemplateElement[value.raw=/[a-zA-Z]/]",
    "Reference a formatter in the copy registry.",
  ),
  rule(
    "JSXElement > JSXExpressionContainer > ConditionalExpression > Literal.consequent[value=/[A-Za-z]/], JSXElement > JSXExpressionContainer > ConditionalExpression > Literal.alternate[value=/[A-Za-z]/]",
    "Use a named copy key.",
  ),
  rule(
    "JSXExpressionContainer > Literal[value=/[a-zA-Z0-9]/]",
    "Use registered copy or an attributed data value.",
  ),
  rule(
    "Property[key.name=/^(label|title|description|placeholder|alt)$/] > Literal.value[value=/[a-zA-Z]/]",
    "Put labels and descriptions in the copy registry.",
  ),
  rule(
    "JSXOpeningElement[name.name=/^[a-z]/] JSXAttribute[name.name=/^(onClick|onKeyDown)$/]",
    "Use a maintained interactive control.",
  ),
];
const sql = [
  rule(
    "Literal[value=/\\b(select\\s+(?:distinct|[a-z_0-9*($])|with\\s+(?:recursive|[a-z_]+\\s+as)|insert\\s+into|update\\s+[a-z_.]+\\s+set|delete\\s+from)/i]",
    "Move SQL to a registered query.",
  ),
  rule(
    "TemplateElement[value.raw=/\\b(select|from|join|insert\\s+into|delete\\s+from|update\\s+\\w+\\s+set)\\s+/i]",
    "Move SQL to a registered query.",
  ),
];
const restrictions = [
  ...Object.entries(g.vendors).map(([name, owner]) => ({
    name,
    owner,
    regex: "^" + name + "(?:/|$)",
  })),
  {
    name: "database adapter",
    owner: g.queryDirectory + "**",
    regex: "(?:^|/)(?:db|client)(?:\\.[cm]?[jt]s)?$",
  },
  { name: "theme", owner: g.document, regex: "\\.(?:css|scss|sass|less)$" },
];
const configs = [
  { linterOptions: { noInlineConfig: true } },
  { ignores: ["**/.next/**", "**/node_modules/**", "**/.scratch/**"] },
  {
    files: [web("app/**/*.{ts,tsx}"), web("lib/**/*.{ts,tsx}")],
    rules: { "no-await-in-loop": "error" },
  },
  {
    files: [web("**/*.{ts,tsx,js,jsx,mjs,cjs}")],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
  },
];
// Compose the full restricted-import list for each distinct permission group.
// ESLint replaces rule options when configs overlap.
const groups = [...new Set(restrictions.map((r) => r.owner))];
for (const group of [null, ...groups]) {
  const applies = restrictions.filter(
    (r) =>
      !(
        group === r.owner ||
        (group?.startsWith(g.queryDirectory) &&
          r.owner === g.queryDirectory + "**")
      ),
  );
  const patterns = applies.map((r) => ({
    regex: r.regex,
    message: "Use its registered owner: " + r.owner,
  }));
  configs.push({
    files: group
      ? [web(group.endsWith("**") ? group + "/*.{ts,tsx}" : group)]
      : [web("**/*.{ts,tsx,js,jsx,mjs,cjs}")],
    ignores:
      group === null
        ? groups.map(web)
        : group.endsWith("**")
          ? groups
              .filter((x) => x !== group && x.startsWith(g.queryDirectory))
              .map(web)
          : [],
    rules: { "no-restricted-imports": ["error", { patterns }] },
  });
}
const moduleLoading = rule(
  "ImportExpression, CallExpression[callee.name='require']",
  "Use static imports so the adapter boundary can be checked.",
);
const rawRoute = rule(
  "JSXOpeningElement[name.name=/^[a-z]/]",
  "Routes compose registered components; move DOM into its owner.",
);
const copyLiteral = rule(
  "Literal[value=/[a-zA-Z]\\s+[a-zA-Z]/]:not([value='use client'])",
  "Keep human-readable copy in the copy registry.",
);
const sqlOutside = [
  web("app/**/*.{ts,tsx,js,jsx}"),
  web("ui/**/*.{ts,tsx,js,jsx}"),
  web("lib/**/*.{ts,tsx,js,jsx}"),
];
configs.push({
  files: sqlOutside,
  ignores: [web(g.queryDirectory + "**"), web(g.copy), web(g.slots)],
  rules: { "no-restricted-syntax": ["error", moduleLoading, ...sql] },
});
const unsafe = rule(
  "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  "Render text and native components through React.",
);
const spread = rule("JSXSpreadAttribute", "Routes must pass named properties.");
for (const [files, ignores, extra] of [
  [[web("app/**/*.{tsx,jsx}")], [], [rawRoute, spread, unsafe]],
  [[web("ui/**/*.{tsx,jsx}")], [], [unsafe]],
])
  configs.push({
    files,
    ignores,
    rules: {
      "no-restricted-syntax": [
        "error",
        moduleLoading,
        ...sql,
        ...markup,
        copyLiteral,
        ...extra,
      ],
    },
  });
configs.push({
  files: [
    web("app/**/*.{js,mjs,cjs,jsx,mts,cts}"),
    web("ui/**/*.{js,mjs,cjs,jsx,mts,cts}"),
    web("lib/**/*.{js,mjs,cjs,jsx,mts,cts}"),
  ],
  rules: {
    "no-restricted-syntax": [
      "error",
      rule(
        "Program",
        "Application code must use the registry-checked TypeScript tree.",
      ),
    ],
  },
});
export default configs;

// Presentation localizes values only in its registered formatter. Input validation
// and canonical wire serialization may still use Date and toISOString.
const formatMessage = "Use the registered display formatter.";
const formatRules = ["toLocaleString", "toLocaleDateString", "toLocaleTimeString", "toFixed", "toPrecision"]
  .map(property => ({ property, message: formatMessage }));
const sharedFormatRules = ["error", { object: "Intl", message: formatMessage }, ...formatRules];
configs.push({
  files: [web("**/*.{ts,tsx}")],
  ignores: [web(g.displayFormat)],
  rules: { "no-restricted-properties": sharedFormatRules },
}, {
  files: [web("app/**/*.tsx"), web("ui/**/*.tsx"), web(g.copy)],
  rules: {
    "no-restricted-globals": ["error", { name: "Date", message: formatMessage }],
    "no-restricted-properties": [...sharedFormatRules, { property: "toISOString", message: formatMessage }],
  },
});
