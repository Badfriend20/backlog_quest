import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
export default tseslint.config(
  { ignores: ["v5/src/domain/model.ts", "dist-v5/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ["v5/src/**/*.{ts,tsx}"], languageOptions: { globals: globals.browser } },
  {
    files: ["v5/src/**/*.test.ts", "scripts/v5-*.mjs", "vite.v5.config.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["v5/src/**/*.tsx"],
    plugins: { "react-hooks": reactHooks },
    rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "warn" },
  },
  {
    files: ["scripts/v5-browser.mjs", "scripts/v5-b4-browser.mjs"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  }
);
