import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const expected = JSON.parse(readFileSync(new URL("./browser-expectations-" + process.argv[3] + ".json", import.meta.url)));
const { chromium } = await import("playwright");
const origin = process.argv[2], browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
try {
  console.log("Browser:", browser.version());
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.setDefaultTimeout(4000);
  const errors=[], requests=[];
  page.on("pageerror", error=>errors.push(error.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    requests.push(url.pathname);
    const navigation=route.request().isNavigationRequest();
    const allowed=["/",expected.index, ...expected.publishedReviewed.map(x=>x.path), expected.publishedUnreviewed.path];
    return (navigation ? allowed.includes(url.pathname) : /^\/assets\//.test(url.pathname) || ["/evilMascotTransparentBg.png","/vite.svg"].includes(url.pathname)) ? route.continue() : route.abort();
  });
  const blog=async()=>{
    await page.goto(origin+expected.index);
    await page.getByRole("heading",{level:1,name:/^blog$/i}).waitFor();
  };
  await page.goto(origin+"/");
  const home=page.getByRole("main").getByRole("heading",{level:1}); await home.waitFor(); const homeText=(await home.textContent()).trim(); assert(homeText && !/^(not found|blog)$/i.test(homeText)); console.log("Home positive:",homeText);
  await blog();
  const main=page.getByRole("main"), pending=expected.publishedUnreviewed;
  assert.deepEqual(await main.locator('a[href^="/blog/"]').evaluateAll(links=>links.map(x=>x.getAttribute("href"))),expected.publishedReviewed.map(x=>x.path));
  const d=main.getByText(expected.draft.title,{exact:true});
  await d.waitFor();
  assert.equal(await d.evaluate(x=>!!x.closest("a,[role=link]")),false);
  for(const article of expected.publishedReviewed){
    await main.locator('a[href="'+article.path+'"]').click();
    assert.equal(new URL(page.url()).pathname,article.path);
    await main.getByRole("heading",{name:article.landmark,exact:true}).waitFor();
    await page.reload();
    await main.getByRole("heading",{name:article.landmark,exact:true}).waitFor();
    await main.getByRole("link",{name:/^back to blog$/i}).click();
    await page.getByRole("heading",{level:1,name:/^blog$/i}).waitFor();
    assert.equal(new URL(page.url()).pathname,expected.index);
  }
  const directResponse = await page.goto(origin+pending.path);
  assert.equal(directResponse.status(),200,"local server should serve the SPA shell; this is not an HTTP 404 claim");
  await page.waitForLoadState("load");
  await page.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await page.getByRole("heading",{level:1,name:/^not found$/i}).waitFor();
  const headings = await page.getByRole("heading", {level: 1}).allTextContents();
  assert(headings.every(h => /^not found$/i.test(h.trim())), "unexpected page content on unreviewed direct route: " + headings.join(" | "));
  assert.equal(await page.locator("article").count(),0,"article element at unreviewed route");
  assert.doesNotMatch(await page.title(), /pending|unreviewed|synthetic/i);
  assert.doesNotMatch((await page.locator('meta[name="description"]').getAttribute("content")) ?? "",/pending|unreviewed|synthetic/i);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({reviewed:expected.publishedReviewed.map(x=>x.path),draftUnlinked:true,unreviewedNoLinkOrDetail:true,unreviewedResponseStatus:directResponse.status(),unreviewedHeadings:headings,pageErrors:errors,served:requests}));
} finally { await browser.close(); }
