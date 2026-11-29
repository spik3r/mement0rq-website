# Article eligibility pilot

An article appears on the blog index and gets a client route only when **all three** facts are true:

1. Its status is the exact string `"published"`.
2. Its page exists in the site model and has Blog as its parent.
3. Its `editoriallyReviewed` field is the JSON boolean `true`. Missing, differently cased, null, numeric and string values do not count.

Drafts remain unlinked placeholders. A published record awaiting review is neither a draft placeholder nor a public article. Opening its unregistered route directly shows the SPA’s generic “Not found” view. This is client-side navigation, not an HTTP 404 guarantee, an access-control boundary, or a way to keep unpublished content out of a downloaded bundle. Keep confidential material out of public assets and source. The flag records an editorial decision; the generator and tests cannot grant approval.

## One rule, two consumers

Edit `publish.model.json`, not the generated files. The Foundry revision pinned in `foundry.json` generates the TypeScript and Go predicates in `generated/`. The React index and router apply the TypeScript policy to the site data. The standalone Go audit reads the same site model and prints eligible IDs in model order. It does not rewrite the site model. The existing site projector separately checks IDs, dates, read times and cross-references.

## Check the rule locally

From the site repository root, with the generator checkout/binary at the revision in `foundry.json`, Go 1.27.4 for the audit, and Node 24:

```sh
foundrygen check --project . --foundry /path/to/pinned/foundry
go -C editorial test -count=1 ./...
go -C editorial run . ../src/react-app/site-model.json
node --test editorial/eligibility.test.mjs
npm run model:check
```

Go and TypeScript both run the fixed input/output cases in `testdata/eligibility.json`. They are deliberately not generated from the policy. A matching generated-file inventory proves there was no drift; it does not prove the rule is right or that the browser uses it.

## Check what a visitor sees, without starting a Worker

Install the locked npm dependencies and the matching Playwright Chromium browser first. With a pre-provisioned matching Chrome headless shell, set `CHROMIUM_EXECUTABLE` to its path. Build **only the production client**, then run the existing loopback browser check:

```sh
node --input-type=module <<'JS'
import { createBuilder } from 'vite';
const builder = await createBuilder({ mode: 'production' });
const client = builder.environments.client;
if (!client || client.config.consumer !== 'client') throw new Error('Missing Vite client environment');
await builder.build(client);
JS
node scripts/verify-site-acceptance.mjs
```

The native smoke test checks the blog index, article bodies, direct links and draft behaviour against a mix of fixed landmarks and projected expectations. For independent evidence, freeze expected routes separately and run a real browser against those literals. In a **disposable checkout**, add a valid published Blog child with its own route/view but a false review flag. Check that its link is absent and its direct path shows “Not found”; then deliberately bypass just the route gate and confirm the same independent check fails. Do not commit the test article to the production model or publish the mutated client.
