# Tranquora

Your calm podcast coach and planner.

Step 1: the full front-end with demo data stored in the browser. No database or AI yet.

## Run it

```
npm install
npm run dev     # local preview
npm run build   # one self-contained file in dist/index.html
```

## Where things live

- `src/lib/types.ts`: data shapes that map to the future tables `campaigns`, `ideas` and `posts`.
- `src/lib/demo.ts`: Katrina's sample plan (Regulated Resilience).
- `src/lib/coach.ts`: every coach line, by screen and step.
- `src/lib/safety.ts`: the health wording check and platform character limits.
- `src/lib/store.tsx`: app state, saved in the browser (localStorage).
- `src/screens/`: Today, Campaign, Ideas, Calendar. `src/components/`: coach, post editor, shell, UI pieces.

Screens use hash links (`#today`, `#campaign`, `#ideas`, `#calendar`) so the single-file preview works anywhere.
