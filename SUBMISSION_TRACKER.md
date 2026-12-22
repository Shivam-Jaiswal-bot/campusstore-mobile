# Submission tracker — CampusStore (React Native)

Teacher spec: `mrinal1224/React-Native-2028` → `assignments/1.md`–`4.md`. One commit and one annotated
tag (`assignment-N`) per milestone, on `main`.

| Assignment | Commit Created | Pushed | Commit Hash | Test Status |
| --- | --- | --- | --- | --- |
| A1 | ✅ | ✅ (tag on origin) | `b01b835` | Manual (Expo Go + iPhone simulator) |
| A2 | ✅ | ✅ (main + tag verified 2026-12-22) | `2406df8` | Manual + SSR smoke |
| A3 | ✅ | ✅ (main + tag verified 2026-12-22) | `7b54d54` | Manual + SSR smoke; tsc clean |
| A4 | ✅ | ✅ (main + tag verified 2026-12-22) | `14d1d2a` | tsc + lint clean; browser |
| A5 | ✅ | ✅ (main + tag verified 2026-12-22) | `736b537` | Browser: odd/even/empty/invalid states |
| A6 | ✅ | ✅ (main + tag verified 2026-12-22) | `801fa0a` | PGlite: 6/6 constraint tests |
| A7 | ✅ | ✅ (main + tag verified 2026-12-22) | `726dff9` | PGlite: seed idempotent, Q1–Q7 |
| A8 | ✅ | ✅ (main + tag verified 2026-12-22) | `b26ad2b` | PGlite roles + verify-api 6/6 (mock) |
| A9 | ✅ | ✅ (main + tag verified 2026-12-22) | `2a9ac27` | Browser: load/error/retry/empty/config |
| A10 | ✅ | ✅ (main + tag verified 2026-12-22) | `295cc19` | Browser: grid, not-found, 503 |
| A11 | ✅ | ✅ (main + tag verified 2026-12-22) | `ccee058` | Unit tests + browser |
| A12 | ✅ | ✅ (main + tag verified 2026-12-22) | `f1abbd4` | Unit tests + browser |
| A13 | ✅ | ✅ (main + tag verified 2026-12-22) | `36c9d7c` | Unit tests + browser |
| A14 | ✅ | ✅ (main + tag verified 2026-12-22) | `a82fe68` | Unit tests + browser |
| A15 | ✅ | ✅ (main + tag verified 2026-12-22) | `090108f` | 19/19 unit; regression matrix |
| A16 | ✅ | ✅ (main + tag verified 2026-12-22) | `22f8007` | 32/32 unit; browser |
| A17 | ✅ | ✅ (main + tag verified 2026-12-22) | `75a0010` | 39/39 unit; browser (auth mock) |
| A18 | ✅ | ✅ (main + tag verified 2026-12-22) | `6126360` | 46/46 unit; browser (auth mock) |
| A19 | ✅ | ✅ (main + tag verified 2026-12-22) | `449ad09` | 50/50 unit; browser (auth mock) |
| A20 | ✅ | ✅ (main + tag verified 2026-12-22) | `2d8556b` | 50/50 unit; tsc; lint; 22-row matrix |

"Pushed" is updated only after `git ls-remote` confirms the commit and tag on `origin`.

## Needs the student's own accounts or device

- Supabase project: run `database/*.sql`, fill in `.env`, run `scripts/verify-api.mjs`, Postman evidence (A6–A10).
- Supabase Auth: disable "Confirm email" in the dev project; two disposable test accounts (A17–A20).
- Phone / Expo Go: on-device run, force-quit persistence (A19), and the 60–90 s final demo video (A20).
