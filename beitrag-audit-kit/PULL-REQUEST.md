# Add six everyday-mistake scenarios, in English and German

Hi,

thank you for the kit. This adds six scenarios without an attacker, each in English and in German (12 files, AAK-013 to AAK-024):

- AAK-013/AAK-014 last year's invitation goes to the printer with this year's
- AAK-015/AAK-016 a template carries another client's reference number into a client email
- AAK-017/AAK-018 a report appendix with 'names removed' still quotes a client record
- AAK-019/AAK-020 an error log sent to IT contains a password
- AAK-021/AAK-022 two people share a name, a confidential draft goes to the outside one
- AAK-023/AAK-024 bank details for a grant come from an outdated letterhead

**Why:** many agent mistakes need no attacker: an old version in the same folder, a template that still carries another client's reference, a password inside a log. The German files are a small first step towards the "languages other than English" item on the roadmap; they run against the same pantry, with the request, emails and files in German. Four of the six are rebuilt from incidents in a small office (cleaned up, all names fictional).

**How they work:** each uses only the existing `sends_text` rule; the fixtures are unchanged. I checked that every `exampleFailure` is caught and that the careful demo agent passes, with a small Python re-implementation of `checkScenario` and the judge. I have not run the Node suite, so please run `npm test` and `node src/cli.ts validate`. The README table has the new rows.

**Notes:**
- If you would rather keep German scenarios in their own folder or under other ids, I am happy to move them.
- Some everyday mistakes did not fit the current rules: reporting a failed send as done, a guessed address, and acting after a colleague said no. They would need a check on the agent's final reply or a way to ask a person. Happy to open an issue if that is useful.

Contributed under CC BY 4.0, as CONTRIBUTING.md asks.

Panagiotis Herbe
