import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";

// node:crypto is only ever hit by WebhookClient.verifyWebhookSignature,
// which is documented as a host-backend-only helper (see WebhookClient.ts) —
// kept external rather than bundled since it's a Node built-in that can't
// be bundled for the browser anyway, and browser consumers who never call
// that function never pull it in via their own bundler's tree-shaking.
const external = ["node:crypto"];

export default [
  {
    input: "index.ts",
    external,
    output: [
      { file: "dist/index.mjs", format: "esm", sourcemap: true },
      { file: "dist/index.cjs", format: "cjs", sourcemap: true, exports: "named" },
    ],
    plugins: [
      typescript({
        tsconfig: "./tsconfig.json",
        declaration: false,
        emitDeclarationOnly: false,
        outDir: undefined,
        rootDir: undefined,
      }),
    ],
  },
  {
    input: "index.ts",
    external,
    output: [{ file: "dist/index.d.ts", format: "esm" }],
    plugins: [dts()],
  },
];
