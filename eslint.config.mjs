import angularEslint from "@angular-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import angularEslintTemplate from "@angular-eslint/eslint-plugin-template";
import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all
});

export default [
    ...compat.extends("eslint:recommended", "plugin:@angular-eslint/recommended").map(config => ({
        ...config,
        files: ["**/*.ts"],
    })),
    {
        files: ["**/*.ts"],

        plugins: {
            "@angular-eslint": angularEslint,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 5,
            sourceType: "script",

            parserOptions: {
                project: ["./tsconfig.json"],
                createDefaultProgram: true,
            },
        },

        rules: {},
    },
    ...compat.extends("plugin:@angular-eslint/template/recommended").map(config => ({
        ...config,
        files: ["**/*.html"],
    })),
    {
        files: ["**/*.html"],

        plugins: {
            "@angular-eslint/template": angularEslintTemplate,
        },

        rules: {},
    },
];