# EASTPORT INTERNATIONAL COLLEGE PORTAL - DEVELOPMENT & SAFETY GUIDELINES

## 🛡️ Zero-Undefined-Reference Development Standard

To prevent runtime errors (such as `Wrench is not defined` or `Module View Recovery` screens), all code additions and modifications must strictly follow this safety architecture before reaching Live Preview.

---

## 1. Development Sequence Checklist

When adding or modifying any component, module, or icon:

1. **Inspect Architecture & Search Component**: Check existing components in `src/components/` before creating new ones.
2. **Import Validation**: Always explicitly import Lucide icons, components, types, and database utilities.
3. **Type Check**: Run `npm run typecheck` (`tsc --noEmit`) to verify zero static compilation or missing reference errors.
4. **Validation Command**: Run `npm run validate` (`npm run typecheck && npm run build`).
5. **Visual & Live Preview Verification**: Test module navigation, refresh, and state retention in Live Preview (`http://localhost:3000`).

---

## 2. Icon Safety & Type-Safe Icon System

- Never rely on global implicit variables for icons or components.
- Always import icons explicitly from `lucide-react`.
- When resolving icons dynamically, use `getSafeIcon(iconInput)` from `src/lib/icons.ts` to ensure invalid icon strings fall back to `HelpCircle` instead of throwing `ReferenceError`.

Example:
```tsx
import { getSafeIcon } from "../lib/icons";
const IconComponent = getSafeIcon(item.icon);
return <IconComponent className="w-5 h-5" />;
```

---

## 3. Available Validation Commands

| Command | Action | Objective |
| :--- | :--- | :--- |
| `npm run typecheck` | `tsc --noEmit` | Validates TypeScript types and detects missing/undefined references. |
| `npm run build` | `vite build && esbuild ...` | Compiles the frontend assets and backend server file. |
| `npm run validate` | `npm run typecheck && npm run build` | Complete pre-commit/pre-deployment static & build validation. |
| `npm run dev` | `tsx server.ts` | Launches the local dev server on port 3000. |

---

## 4. Low-Memory Environment Guidelines (2 GB RAM Support)

- `tsconfig.json` includes explicit `include` (`src/**/*`, `server.ts`) and `exclude` (`node_modules`, `dist`, `build`) options to prevent `tsc` from exhausting memory on low-RAM environments.
- Do not use arbitrary `--max-old-space-size=8192` flags. Rely on incremental build caching.

---

## 5. Async Data & Error Boundary Policy

- Guard optional properties using defensive checks (e.g. `(props.submissions || []).filter(...)`).
- Error Boundaries are a last-resort fallback for unexpected network failures, NOT a substitute for missing imports or syntax bugs. All missing reference errors must be caught at compile time.
