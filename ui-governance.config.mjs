// All source boundaries and owners consumed by ESLint, registry validation and lookup.
export const governance = {
  root: "apps/web",
  tsconfig: "tsconfig.json",
  ignore: ["node_modules", ".next"],
  registries: {
    component: "ui/component-owners.json",
    control: "ui/control-owners.json",
    query: "ui/query-owners.json",
    route: "ui/route-owners.json",
    citation: "ui/citation-owners.json",
  },
  routeDirectory: "app/",
  routeModuleSuffixes: [".tsx", "/route.ts"],
  sourceDirectories: ["app", "ui", "lib"],
  slots: "ui/appearance.ts",
  copy: "ui/copy.ts",
  queryDirectory: "lib/queries/",
  theme: "ui/theme.scss",
  document: "app/layout.tsx",
  vendors: {
    "react-bootstrap": "ui/primitives/bootstrap.ts",
    "next/link": "ui/primitives/bootstrap.ts",
    pg: "lib/queries/client.ts",
    "@viz-js/viz": "ui/patterns/RelationshipGraph.tsx",
    "sanitize-html": "ui/patterns/RelationshipGraph.tsx",
    "react-zoom-pan-pinch": "ui/patterns/RelationshipGraphViewport.tsx",
  },
  allowedAdapters: {
    graphMarkup: "ui/patterns/RelationshipGraphViewport.tsx",
    database: "lib/queries/client.ts",
    appearance: "ui/appearance.ts",
  },
  queryInfrastructure: [
    "lib/queries/client.ts",
    "lib/queries/fragments.ts",
    "lib/queries/types.ts",
  ],
};
