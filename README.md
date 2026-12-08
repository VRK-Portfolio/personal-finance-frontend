# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Styling

Tailwind CSS v4 is processed by the `@tailwindcss/vite` plugin in `vite.config.ts`.
`src/index.css` imports Tailwind before HeroUI styles so HeroUI's `@apply`
directives generate component spacing and other utility styles.
Keep the plugin enabled for both development and production builds.
The registration logo follows the sidebar's `dark:` variant: `public/logo.png`
in light mode and `public/logo-dark.png` in dark mode.
Inputs and input groups in `src/styles/input.css` use light/dark gray borders.
Invalid input groups use HeroUI's danger color for the border to match the
validation outline and focus ring. HeroUI continues to handle disabled states.

## Routes

- `/`: Existing home page with a link to login.
- `/login`: Login form using React Hook Form's `register` (without `Controller`)
  and `zodResolver`. The schema and inferred values type live in
  `src/@types/login.type.ts`. Zod errors drive HeroUI's invalid state and
  field messages; native validation is disabled so it cannot bypass the resolver.
  `useLoginSubmit` in `src/pages/login/login.logic.ts` initializes the mutation
  hook during component rendering, then submits validated values from its handler.
  `src/main.tsx` provides a shared Query Client. Login disables submission while
  pending and displays a message if the request fails.
- `/register`: Uses `registerSchema` in `src/@types/register.type.ts` through
  `zodResolver` and `handleSubmit`, without `Controller`. The HeroUI Form uses
  `validationBehavior="aria"` to disable native submission blocking. Each
  TextField receives its Zod invalid state and message, including password
  confirmation errors. Valid values reach `useRegister`; request failures
  appear in an alert and submission is disabled while pending.

Routing uses React Router with `BrowserRouter` in `src/main.tsx`.
Define paths and page components in `src/routes.ts`; `src/App.tsx` renders
that configuration using `useRoutes`. Keep page UI in `src/pages/`.
Production hosting must serve `index.html` for client-side routes such as `/login`.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
