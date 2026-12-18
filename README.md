# bs-plugin

Custom Backstage plugins (not wired into the local Backstage app until you install them from npm or as a local path).

## Packages

| Folder | npm package |
|--------|-------------|
| `plugins/todos` | `@rohitratannagar/plugin-todos` |
| `plugins/todos-backend` | `@rohitratannagar/plugin-todos-backend` |

## Publish

Publishing is easiest from a checkout that has `@backstage/cli` (e.g. the Backstage monorepo) with packages temporarily linked, **or** after you add `@backstage/cli` here and set up a proper plugin build.

From the Backstage monorepo after linking:

```bash
cd ~/Desktop/backstage
export PATH="$(pwd)/node_modules/.bin:$PATH"

# temporary link for build/publish only
ln -sfn ~/Desktop/bs-plugin/plugins/todos plugins/demo-todos
ln -sfn ~/Desktop/bs-plugin/plugins/todos-backend plugins/demo-todos-backend
yarn install

yarn workspace @rohitratannagar/plugin-todos build
yarn workspace @rohitratannagar/plugin-todos-backend build

cd plugins/demo-todos && npm publish --access public --otp=YOUR_CODE
cd ../demo-todos-backend && npm publish --access public --otp=YOUR_CODE
```

## Install into Backstage (after publish)

```bash
yarn --cwd packages/app add @rohitratannagar/plugin-todos@^0.1.0
yarn --cwd packages/backend add @rohitratannagar/plugin-todos-backend@^0.1.0
```

**Frontend** — `packages/app/src/App.tsx`:
```ts
import todosPlugin from '@rohitratannagar/plugin-todos';
// features: [ ..., todosPlugin ]
```

**Backend** — `packages/backend/src/index.ts`:
```ts
backend.add(import('@rohitratannagar/plugin-todos-backend'));
```
