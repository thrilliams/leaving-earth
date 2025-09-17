import pluginJs from "@eslint/js";
import type { Linter } from "eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

export default [
	{ ignores: ["out/**/*"] },
	{ files: ["src/**/*.ts"] },
	{ languageOptions: { globals: { ...globals.browser, ...globals.node } } },
	pluginJs.configs.recommended,
	...tseslint.configs.recommended,
	{
		rules: {
			"@typescript-eslint/no-unused-expressions": [
				"error",
				{ allowTaggedTemplates: true },
			],
		},
	},
	eslintConfigPrettier,
] satisfies Linter.Config[];
