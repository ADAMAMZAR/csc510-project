# Code standard

Version 5. These rules apply to every change in this repository.

## Scaffold

Import this file alone. On the first run in a new repository, before any other work, create the shared files, then the files of one stack section. In a repository that mixes the two languages, generate both stack sections and give the workflow both jobs. Skip a file that already exists with the same content. Ask when the stack is unclear.

The scripts go in `scripts/` and the workflow in `.github/workflows/`. A TypeScript project needs these dev dependencies: eslint, eslint-config-next, typescript-eslint, eslint-plugin-unicorn, prettier, typescript, vitest.

### Shared files

#### .banned-text

```
—
·
text-transform: uppercase
```

#### .gitattributes

```
* text=auto eol=lf
```

#### .gitignore

Create the common block, then append the block of every stack section you generate.

```
# Build output
/build
/dist

# Environment and editors
.env
.env.*
!.env.example
.vscode/
.idea/
.DS_Store
```

### TypeScript stack

#### .gitignore block

Append to the common block:

```
# Node
/node_modules
/.next
/out
*.tsbuildinfo
next-env.d.ts
```

#### .prettierignore

```
AGENTS.md
```

#### .prettierrc

```json
{
  "printWidth": 100
}
```

#### vitest.config.ts

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
```

#### eslint.config.mjs

```mjs
import nextVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";
import unicorn from "eslint-plugin-unicorn";

const component = "FunctionDeclaration[id.name=/^[A-Z]/]";
const anyComponent = `:matches(${component}, ExportNamedDeclaration:has(> ${component}))`;

const baseSyntax = [
  { selector: "TSEnumDeclaration", message: "Use a union type, not an enum." },
  {
    selector:
      ":matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression",
    message: "Use the function keyword for top-level functions.",
  },
  {
    selector: `Program > ${anyComponent} ~ ${anyComponent}`,
    message: "Put one component in each file.",
  },
];

const className =
  ":matches(JSXAttribute[name.name='className'], CallExpression[callee.name=/^(cn|clsx|cva|twMerge)$/])";
const uppercaseClass = "/(^|[\\s:])uppercase(\\s|$)/";
const capitalWord = "/\\b[A-Z]{6,}\\b/";
const textProp = "JSXAttribute[name.name=/^(label|title|placeholder|alt|aria-label)$/]";

const capitalsSyntax = [
  {
    selector: `${className} :matches(Literal[value=${uppercaseClass}], TemplateElement[value.raw=${uppercaseClass}])`,
    message: "Use size, weight or colour, not uppercase.",
  },
  {
    selector: `:matches(JSXText[value=${capitalWord}], JSXElement > JSXExpressionContainer > Literal[value=${capitalWord}], ${textProp} Literal[value=${capitalWord}])`,
    message: "Write UI text in sentence case.",
  },
];

const namedExportsOnly = {
  selector: "ExportDefaultDeclaration",
  message: "Use a named export.",
};

export default tseslint.config(
  ...nextVitals,
  { ignores: ["dist/**", "build/**", ".next/**", "next-env.d.ts"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [...tseslint.configs.strict],
    plugins: { unicorn },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "function", format: ["camelCase", "PascalCase"] },
      ],
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      complexity: ["error", 8],
      "max-depth": ["error", 3],
      "max-lines-per-function": ["error", { max: 30, skipBlankLines: true, skipComments: true }],
      "max-params": ["error", 4],
      "no-console": "error",
      "no-else-return": "error",
      "no-restricted-syntax": ["error", ...baseSyntax, ...capitalsSyntax, namedExportsOnly],
      "prefer-const": "error",
      eqeqeq: "error",
    },
  },
  // Files where the framework requires a default export.
  {
    files: ["src/app/**/*.{ts,tsx}", "app/**/*.{ts,tsx}", "*.config.ts"],
    rules: { "no-restricted-syntax": ["error", ...baseSyntax, ...capitalsSyntax] },
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/features/**"], message: "Shared code cannot import from a feature." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/**", "../**"],
              message: "Import ./file from this feature or @/shared for shared code.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.test.{ts,tsx}"],
    rules: { "max-lines-per-function": "off" },
  },
  {
    files: ["**/*.{js,jsx}"],
    ignores: ["*.config.js"],
    rules: {
      "no-restricted-syntax": ["error", { selector: "Program", message: "Write TypeScript." }],
    },
  },
);
```

In a Vite frontend, remove the `eslint-config-next` import, the `...nextVitals` line and that dev dependency.

#### scripts/check-text.mjs

```mjs
// Fails when a tracked or new file contains text listed in .banned-text.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const skipped = new Set([".banned-text", "AGENTS.md"]);
const banned = readFileSync(".banned-text", "utf8").split(/\r?\n/).filter(Boolean);
const listed = execFileSync("git", [
  "ls-files",
  "-z",
  "--cached",
  "--others",
  "--exclude-standard",
]);
const files = listed
  .toString("utf8")
  .split("\0")
  .filter((file) => file && !skipped.has(file));
let found = 0;
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (text.includes("\0")) continue;
  text.split(/\r?\n/).forEach((line, index) => {
    for (const item of banned.filter((entry) => line.includes(entry))) {
      found += 1;
      process.stderr.write(`${file}:${index + 1}: remove "${item}"\n`);
    }
  });
}
if (found > 0) {
  process.stderr.write(`${found} banned text found. Use a comma, a full stop or a new line.\n`);
  process.exit(1);
}
process.stdout.write("Text check passed.\n");
```

#### .github/workflows/standard.yml

```yaml
name: standard
on:
  push:
    branches: [main]
  pull_request:

jobs:
  typescript:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx prettier --check .
      - run: npx eslint --no-inline-config --max-warnings 0 .
      - run: npx tsc --noEmit
      - run: npm test
      - run: node scripts/check-text.mjs
```

### Python stack

#### .gitignore block

Append to the common block:

```
# Python
__pycache__/
.venv/
*.egg-info/
.pytest_cache/
.ruff_cache/
```

#### ruff.toml

```toml
line-length = 100

[lint]
select = [
  "E", "F", "I", "UP", "B", "SIM",  # correctness, import order, modern syntax
  "N",       # naming: snake_case functions, PascalCase classes
  "ANN",     # every function is typed
  "RET",     # early returns, no useless else
  "BLE",     # no blind `except Exception`
  "T20",     # no print()
  "ERA",     # no commented-out code
  "C901",    # complexity cap
  "PLR0913", # argument-count cap
  "PLR0915", # statement-count cap
  "TID252",  # absolute imports only
]

[lint.per-file-ignores]
"**/cli.py" = ["T20"]

[lint.mccabe]
max-complexity = 8

[lint.pylint]
max-args = 4
max-statements = 25

[lint.flake8-tidy-imports]
ban-relative-imports = "all"
```

#### scripts/check_text.py

```python
"""Fails when a tracked or new file contains text listed in .banned-text."""

import subprocess
import sys
from pathlib import Path

SKIPPED = {".banned-text", "AGENTS.md"}


def list_files() -> list[str]:
    command = ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"]
    listed = subprocess.run(command, capture_output=True, check=True).stdout
    return [file for file in listed.decode().split("\0") if file and file not in SKIPPED]


def find_banned(file: str, banned: list[str]) -> list[str]:
    try:
        text = Path(file).read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return []
    if "\0" in text:
        return []
    lines = text.splitlines()
    return [
        f'{file}:{number}: remove "{item}"'
        for number, line in enumerate(lines, start=1)
        for item in banned
        if item in line
    ]


def main() -> None:
    banned = Path(".banned-text").read_text(encoding="utf-8").splitlines()
    banned = [item for item in banned if item]
    problems = [problem for file in list_files() for problem in find_banned(file, banned)]
    if problems:
        sys.stderr.write("\n".join(problems) + "\n")
        sys.stderr.write(
            f"{len(problems)} banned text found. Use a comma, a full stop or a new line.\n"
        )
        raise SystemExit(1)
    sys.stdout.write("Text check passed.\n")


if __name__ == "__main__":
    main()
```

#### .github/workflows/standard.yml

```yaml
name: standard
on:
  push:
    branches: [main]
  pull_request:

jobs:
  python:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pipx install uv
      - run: uv sync --locked
      - run: uv run ruff check --ignore-noqa .
      - run: uv run ruff format --check .
      - run: uv run pytest
      - run: uv run python scripts/check_text.py
```

When the shared files and the files of the chosen stack sections exist, delete this whole Scaffold section, including this sentence. What remains is the rule set, and it points at the generated files by path.

## Definition of done

Run the block for each language you touched, then the text check. Every command must pass.

Python:

    uv run ruff check --fix --ignore-noqa .
    uv run ruff format .
    uv run pytest

TypeScript:

    npx prettier --write .
    npx eslint --no-inline-config --max-warnings 0 .
    npx tsc --noEmit
    npm test

Text check, in a TypeScript project:

    node scripts/check-text.mjs

Text check, in a Python project:

    uv run python scripts/check_text.py

If a command fails, fix the code. If a command cannot run, say which one and why.

## Protected files

- Do not edit the lint configs, `.banned-text`, `scripts/check*`, the CI workflow or this file unless the task asks for it.
- Do not add `noqa`, `eslint-disable`, `ts-ignore` or `ts-expect-error`.

## Stack

- New web app: Next.js with the App Router. Use Vite only for a frontend with no server code.
- New web code is TypeScript. JavaScript is only for config files.
- Style with Tailwind. Use a `.module.css` file beside the component only for what Tailwind cannot express cleanly, such as complex keyframes.
- Python packages are managed with uv. Never call pip directly.

## Structure

Group by feature. A feature folder holds everything that feature needs.

    src/                          TypeScript
      app/                        routes only, no business logic
      features/
        billing/
          invoice-card.tsx
          invoice-service.ts
          invoice-service.test.ts
      shared/
        components/
        lib/

    src/my_app/                   Python
      billing/
        routes.py
        service.py
        models.py
      shared/
    tests/
      billing/
        test_service.py

- Features may import from `shared`. `shared` never imports from a feature.
- A feature never imports another feature's files. Move what both need to `shared`.
- In TypeScript, import `./file` inside a feature and `@/shared/...` from outside it.
- Never create a `utils`, `helpers`, `common` or `misc` file. Name the file after what it does.
- Keep the repository root for config files and the README.
- Delete unused code, files and dependencies that your change leaves behind.

## Reuse

- Before writing a component or function, search `shared` and the current feature for one that fits.
- UI: make it one reusable component the second time it appears.
- Logic: extract it the third time it appears. At the second, leave the copy and mention it.
- Reused in one feature: keep it in that feature. Reused across features: move it to `shared`.
- One kind of component has one implementation. Add a `variant` prop, not a second `Button`.
- If a shared component needs a third boolean prop, split it instead.

## Naming

- TypeScript files are kebab-case: `invoice-card.tsx`. Python files are snake_case: `invoice_card.py`.
- Components, classes and types are PascalCase in both languages.
- Functions are verb plus noun: `loadInvoice`, `load_invoice`.
- Booleans read as a question: `isPaid`, `has_access`.
- Spell words out: `customer`, not `cust`.

## Functions and files

- Keep a function under 30 lines and 4 parameters. Return early instead of nesting.
- Write top-level TypeScript functions and components with the `function` keyword. Use arrows for callbacks.
- Put one component in each file.
- Use named exports. Default exports are only for files where the framework requires one.
- Put no blank lines inside a function. If it needs sections, split it.
- Keep business logic out of route handlers and components. They call it.

## Errors

- Throw or raise a named error that carries the bad value: `CouponExpiredError(code)`.
- Catch it once, at the edge: the route handler, server action or CLI command turns it into a message.
- Validate input where it enters the system. Trust it after that.
- Never return an empty value to hide a failure.

## Logging and secrets

- Never leave `print` or `console.log` in code. Only a Python `cli.py` may print, because that is its output.
- Log through the `logging` module in Python and one logger in `shared/lib` in TypeScript.
- Read secrets from environment variables. Never commit, log or send one to the browser.
- List every variable name in `.env.example`, without its value.

## Comments

Write a comment only where the code is unclear. Make it one short line that describes what the code does.

Good:

    // Rounds half to even.

Bad:

    // Now we need to make sure the amount is rounded correctly for the user
    // Step 2: Updated to use the new rounding logic as requested

- No "we", "you", "now" or "let's". No step numbers, banners or emoji.
- Never mention the task, the prompt or what changed. That belongs in the commit message.

## Text

These rules cover code, comments, UI text, docs and commit messages.

- Never use an em dash or a middle dot. Use a comma, a full stop or a new line.
- Never write a whole word in capitals for emphasis or style. Write `Create account`, not `CREATE ACCOUNT`, and `Note:`, not `NOTE:`.
- Headings, buttons, labels and badges use sentence case: `Team members`, not `TEAM MEMBERS` or `Team Members`.
- Never use the Tailwind `uppercase` class or `text-transform: uppercase`. Show hierarchy with size, weight or colour.
- Capitals are correct only for acronyms (`API`), constants (`MAX_RETRIES`), environment variables, SQL keywords and names a tool or brand requires.

## Tests

- Every behaviour change ships with a test that fails without it.
- TypeScript tests sit beside the file they test. Python tests mirror the package under `tests/`.
- Name a test after the behaviour: `test_expired_coupon_is_rejected`.
- Mock only the network, the clock and third-party services.

## Working with me

- When these rules do not cover a choice, match the nearby code. If there is none, pick the simplest option.
- End with a list of the choices you made that these rules did not cover.
- Touch only what the task needs. Report other problems, do not fix them.
- Ask before adding a dependency or deleting data.

## Reference example

Python:

```python
def apply_coupon(order: Order, coupon: Coupon, today: date) -> Order:
    if coupon.expires_on < today:
        raise CouponExpiredError(coupon.code)
    discount = order.total * coupon.rate
    return replace(order, total=order.total - discount)
```

TypeScript:

```tsx
import { Button } from "@/shared/components/button";

type InvoiceCardProps = {
  customerName: string;
  isPaid: boolean;
  onRemind: () => void;
};

export function InvoiceCard({ customerName, isPaid, onRemind }: InvoiceCardProps) {
  return (
    <article className="rounded-lg border p-4">
      <h3 className="font-medium">{customerName}</h3>
      {!isPaid && <Button onClick={onRemind}>Send reminder</Button>}
    </article>
  );
}
```

## This project

- Purpose: fill in one sentence.
- Run it: fill in one command.
- Surprises: fill in anything an agent would guess wrong.
