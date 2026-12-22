# Submission tracker — CampusStore (React Native)

Teacher spec: `mrinal1224/React-Native-2028` → `assignments/1.md`–`4.md`. One commit and one annotated
tag (`assignment-N`) per milestone, on `main`.

| Assignment | Commit Created | Pushed | Commit Hash | Test Status |
| --- | --- | --- | --- | --- |
| A1 | ✅ | ✅ (tag on origin) | `b01b835` | Manual (Expo Go + iPhone simulator) |
| A2 | ✅ | ⏳ awaiting approval | `2406df8` | Manual + SSR smoke |
| A3 | ✅ | ⏳ awaiting approval | `7b54d54` | Manual + SSR smoke; tsc clean |
| A4 | ✅ | ⏳ awaiting approval | `14d1d2a` | tsc + lint clean; browser |
| A5 | ✅ | ⏳ awaiting approval | `736b537` | Browser: odd/even/empty/invalid states |
| A6 | ✅ | ⏳ awaiting approval | `801fa0a` | PGlite: 6/6 constraint tests |
| A7 | ✅ | ⏳ awaiting approval | `726dff9` | PGlite: seed idempotent, Q1–Q7 |
| A8 | ✅ | ⏳ awaiting approval | `b26ad2b` | PGlite roles + verify-api 6/6 (mock) |
| A9 | ✅ | ⏳ awaiting approval | `2a9ac27` | Browser: load/error/retry/empty/config |
| A10 | ✅ | ⏳ awaiting approval | `295cc19` | Browser: grid, not-found, 503 |
| A11 | ✅ | ⏳ awaiting approval | `ccee058` | Unit tests + browser |
| A12 | ✅ | ⏳ awaiting approval | `f1abbd4` | Unit tests + browser |
| A13 | ✅ | ⏳ awaiting approval | `36c9d7c` | Unit tests + browser |
| A14 | ✅ | ⏳ awaiting approval | `a82fe68` | Unit tests + browser |
| A15 | ✅ | ⏳ awaiting approval | `090108f` | 19/19 unit; regression matrix |
| A16 | ✅ | ⏳ awaiting approval | `22f8007` | 32/32 unit; browser |
| A17 | ✅ | ⏳ awaiting approval | `75a0010` | 39/39 unit; browser (auth mock) |
| A18 | ✅ | ⏳ awaiting approval | `6126360` | 46/46 unit; browser (auth mock) |
| A19 | ✅ | ⏳ awaiting approval | `449ad09` | 50/50 unit; browser (auth mock) |
| A20 | ✅ | ⏳ awaiting approval | `2d8556b` | 50/50 unit; tsc; lint; 22-row matrix |

"Pushed" is updated only after `git ls-remote` confirms the commit and tag on `origin`.

## Needs the student's own accounts or device

- Supabase project: run `database/*.sql`, fill in `.env`, run `scripts/verify-api.mjs`, Postman evidence (A6–A10).
- Supabase Auth: disable "Confirm email" in the dev project; two disposable test accounts (A17–A20).
- Phone / Expo Go: on-device run, force-quit persistence (A19), and the 60–90 s final demo video (A20).
