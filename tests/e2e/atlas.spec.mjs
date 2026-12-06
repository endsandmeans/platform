import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const id = (n) =>
  n
    .toString(16)
    .padStart(32, "0")
    .replace(/^(........)(....)(....)(....)(............)$/, "$1-$2-$3-$4-$5");
const demo = process.env.ATLAS_TEST_MODE === "demo";
const unavailable = process.env.ATLAS_TEST_MODE === "unavailable";

async function checkNetworkNavigation(page, link, verifyDestination, activate = () => link.click()) {
  const control = await link.getAttribute("data-control");
  const target = new URL(await link.getAttribute("href"), page.url());
  target.searchParams.sort();
  const matches = (href) => {
    const url = new URL(href);
    url.searchParams.delete("_rsc");
    url.searchParams.sort();
    return url.pathname === target.pathname && url.search === target.search;
  };
  const activation = await link.evaluateHandle(element => {
    const observed = {clicked:false};
    element.addEventListener("click", () => { observed.clicked = true; }, {capture:true, once:true});
    return observed;
  });
  const requests = [];
  const recordRequest = request => {
    if (new URL(request.url()).pathname === target.pathname) requests.push(request);
  };
  page.on("request", recordRequest);
  try {
    await activate();
    await verifyDestination();
  } catch (error) {
    console.error("Network navigation", {
      control,
      activation: await activation.jsonValue().catch(() => null),
      destinationCommitted: matches(page.url()),
      requests: requests.map(request => ({
        matchesDestination: matches(request.url()), type: request.resourceType(),
        status: request.existingResponse()?.status(),
        responseStartMs: request.timing().responseStart, responseEndMs: request.timing().responseEnd,
        failure: request.failure()?.errorText,
      })),
    });
    throw error;
  } finally {
    page.off("request", recordRequest);
    await activation.dispose();
  }
}

const paths = unavailable
  ? []
  : ["/", "/?view=research", "/races", "/search?q=Relay", "/methodology", "/entity/unavailable"];
if (demo)
  paths.push(
    "/entity/" + id(2),
    "/funding-tree/" + id(18001),
    "/races?contest=" + id(18301),
    "/campaign/" + id(5),
    "/network?focus=" + id(2),
    "/evidence/" + id(202),
    "/source/" + id(102) + "?assertion=" + id(202),
    "/methodology?metric=gross_known&campaign=" + id(5) + "&currency=USD",
  );

if (!unavailable) test("public entry opens race selection, pattern records and the research controls", async ({page}) => {
  await page.goto("/");
  const home = page.url();
  const unsupported = new URL(home);
  unsupported.searchParams.set("chain_order_version","999");
  await page.goto(unsupported.href);
  await expect(page.locator('[data-control="open-available-edition"]')).toBeVisible();
  await page.goto(home);
  const entry = page.locator('[data-ui="PublicDiscovery"]');
  await expect(entry.getByRole("heading").first()).toHaveText("Find your race");
  await expect(entry.locator('[data-control="open-editorial-explainer"]')).not.toHaveCount(0);
  const patterns = entry.locator('[data-control="open-public-pattern-records"]');
  await expect(patterns).toHaveCount(demo ? 5 : 0);
  if (demo) {
    await patterns.first().click();
    await expect(page.locator('[data-ui="PatternLedger"]')).toBeVisible();
    await page.goBack();
  } else {
    await expect(entry).toContainText("synthetic filings");
    await expect(entry.locator('[data-ui="PublicChainSummary"]')).toHaveCount(0);
  }
  await entry.locator('[data-control="open-public-research-records"]').click();
  await expect(page.locator("#research-records")).toBeInViewport();
  if (demo) {
    await page.goBack();
    await expect(entry.locator('[data-ui="PublicChainSummary"]').first()).toBeAttached();
    await entry.locator('[data-control="open-contest"]').first().click();
    await expect(page.locator('[data-ui="RacePage"]')).toBeVisible();
  }
});

if (demo) test("find a contest and verify the filed position and spending source", async ({page}) => {
  await page.goto("/races");
  await page.getByLabel("State",{exact:true}).selectOption("VT");
  await page.getByLabel("District",{exact:true}).selectOption("00");
  await page.getByRole("button",{name:"Find your race"}).click();
  await expect(page.locator('[data-control="open-contest"]')).toHaveCount(1);
  await page.locator('[data-control="open-contest"]').click();
  const race=page.locator('[data-ui="RacePage"]');
  await expect(race).toContainText("66.55 USD");
  await expect(race).toContainText("Matches the publisher control");
  await expect(race).toContainText("51.35 USD");
  await expect(race.locator('[data-ui="CommitteeReceiptTrace"]').first()).toBeVisible();
  await expect(race).toContainText("Dates show timing only");
  const rendered=await race.innerText();
  for (const day of ["2026-11-02","2026-11-04"]) {
    await page.goto("/races?contest="+id(18301)+"&as_of="+day);
    expect(await race.innerText()).toBe(rendered);
  }
  const ledger=page.locator("#contest-spending-filings");
  await expect(ledger).toContainText("Oppose");
  await ledger.locator('[data-control="inspect-value-source"]').first().click();
  await expect(page.locator("#contest-filing")).toContainText("EX-01");
  await expect(page.locator("#contest-filing")).toContainText("SYN-A");
});

if (!unavailable) test("open a cited explainer from the methods catalog", async ({page}) => {
  await page.goto("/methodology");
  await page.getByRole("link", {name:"Earmarked contributions and pooled funds",exact:true}).click();
  const article=page.locator("#mechanism-explainers");
  await expect(article.getByRole("heading")).toHaveText("Earmarked contributions and pooled funds");
  await expect(article.locator('[data-control="open-explainer-reference"]').first()).toHaveAttribute("href",/fec.gov/);
  expect((await new AxeBuilder({page}).include("#mechanism-explainers").analyze()).violations).toEqual([]);
});

if (demo) test("compare published focus codes and follow the scoped transfer count", async ({ page }) => {
  const scope = "/network?focus=" + id(2) + "&from=2025-04-01&to=2025-04-01&depth=2";
  await page.goto(scope);
  const table = page.locator('[data-ui="RelationshipTable"]');
  const marker = n => table.locator("tr").filter({ has: page.locator('a[href^="/evidence/' + id(n) + '?"]') })
    .locator('[data-ui="FocusComparison"]');
  await expect(marker(202)).toHaveAttribute("data-crosswalk-version","1");
  await expect(marker(202)).toContainText("1 of 5 documented transfers");
  await expect(marker(203)).toContainText("same stated focus");
  await expect(marker(205)).toContainText("no stated focus");
  const codeSource = await marker(202).locator('[data-control="inspect-value-source"]').first().getAttribute("href");
  await marker(202).locator('[data-control="inspect-calculation-records"]').click();
  await expect(page.locator('[data-control="open-calculation-record"]')).toHaveCount(5);
  await expect(page).toHaveURL(/from=2025-04-01/);
  await page.goto(codeSource);
  await expect(page.locator(new URL(page.url()).hash)).toContainText("B29");
  await page.goto(scope + "&category=funds");
  await expect(marker(202)).toContainText("not enough records to compare");
});

if (demo) test("source and calculation citations carry the footer release across navigation", async ({ page }) => {
  await page.goto("/?view=research");
  const footer = page.locator("footer [data-version]").last();
  const version = await footer.getAttribute("data-version");
  expect(version).toMatch(/^em1-[0-9a-f]{24}$/);
  for (const marker of await page.locator('main [data-ui="SourceMarker"]:has(a)').all())
    await expect(marker.locator("[data-version]")).toHaveAttribute("data-version",version);
  await page.locator('[data-control="open-footer-methodology"]').click();
  await expect(page.locator('main [data-ui="PublishedDataVersion"]').last()).toHaveAttribute("data-version",version);
  await expect(footer).toHaveAttribute("data-version",version);
});

if (demo) test("a directory order and network ranking open their registered definitions", async ({page}) => {
  await page.goto("/?view=research");
  const order=page.locator('[data-control="open-metric-definition"][href*="metric=name_order"]');
  await order.click();
  await expect(page.locator('[data-ui="MetricDefinitionFields"]')).toContainText("Entity name order");
  await expect(page.locator('[data-ui="MetricDefinitionFields"]')).toContainText("Limitations");
  await page.goto("/?order=documented_transfers");
  await page.locator('[data-control="open-ranking-methodology"]').click();
  await expect(page.locator('[data-ui="MetricDefinitionFields"]')).toContainText("Documented transfers");
  await expect(page.locator('[data-ui="MetricDefinitionFields"]')).toContainText("Method v1");
  await page.goto("/methodology?metric=documented_transfers&metric_version=999");
  await expect(page.getByText("Calculation unavailable")).toBeVisible();
});

for (const path of paths)
  test("route accessibility " + path, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const response = await page.goto(path);
    expect(response.status()).toBe(path.endsWith("/unavailable") ? 404 : 200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path === "/") {
      const contrast = await page.locator('[data-slot="masthead"] input[type="search"]').evaluate(input => {
        // Rasterize the translucent field before comparing its placeholder to the background.
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const luminance = () => {
          const channels = Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3).map(value => {
            const normalized = value / 255;
            return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
          });
          return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
        };
        for (const element of [input.closest("header"), input]) {
          context.fillStyle = getComputedStyle(element).backgroundColor;
          context.fillRect(0, 0, 1, 1);
        }
        const background = luminance();
        context.fillStyle = getComputedStyle(input, "::placeholder").color;
        context.fillRect(0, 0, 1, 1);
        const foreground = luminance();
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    }
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.map((v) => ({
        rule: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    expect(errors).toEqual([]);
  });

if (demo)
  test("keyboard search, filters, graph zoom and full source citation", async ({
    page,
  }, testInfo) => {
    await page.goto("/?view=research");
    const control = (name) =>
      page.locator('[data-control="' + name + '"]').first();
    await page.keyboard.press("Tab");
    await expect(control("skip-to-research")).toBeFocused();
    await control("search-query").focus();
    await page.keyboard.type("Relay");
    await page.keyboard.press("Tab");
    await expect(control("submit-atlas-search")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/search\?q=Relay/);
    await page.goto("/network?focus=" + id(2));
    await control("filter-relationship-type").focus();
    await page.keyboard.press("f");
    await expect(control("filter-relationship-type")).toHaveValue("funds");
    for (const name of [
      "filter-geography",
      "filter-geographic-role",
      "filter-start-date",
    ]) {
      await page.keyboard.press("Tab");
      await expect(control(name)).toBeFocused();
    }
    await control("apply-relationship-filters").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(url =>
      url.searchParams.get("category") === "funds" &&
      url.searchParams.get("scope") === "anchor-network" &&
      Boolean(url.searchParams.get("data_version")));
    const diagramToggle = control("toggle-network-diagram");
    const zoomIn = control("zoom-network-in");
    const zoomOut = control("zoom-network-out");
    if (testInfo.project.name.startsWith("mobile")) {
      await expect(diagramToggle).toBeVisible();
      await diagramToggle.check();
      await expect(diagramToggle).toBeChecked();
    }
    await expect(zoomIn).toBeVisible();
    await expect(zoomIn).toBeEnabled();
    await zoomIn.focus();
    await expect(zoomIn).toBeFocused();
    await zoomIn.press("Space");
    await expect(zoomOut).toBeEnabled();
    await page.keyboard.press("Shift+Tab");
    await expect(zoomOut).toBeFocused();
    await zoomOut.press("Enter");
    await expect(zoomOut).toBeDisabled();
    const table = page.locator('[data-ui="RelationshipTable"]');
    await table
      .locator('[data-control="open-relationship-subject"]')
      .first()
      .focus();
    await page.keyboard.press("Shift+Tab");
    await expect(
      table.locator('[data-control="inspect-value-source"]').first(),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/source\/.*assertion=/);
    await expect(
      page.getByText("Page, section or record locator"),
    ).toBeVisible();
    await expect(page.getByText(/^Line \d+(; Line \d+)+$/)).toBeVisible();
  });

if (demo)
  test("calculation marker opens the exact financial basis", async ({
    page,
  }, testInfo) => {
    await page.goto("/campaign/" + id(5));
    const gross = page
      .locator('[data-ui="BoundaryFinancialMetrics"]:not([data-slot="headlineFigures"]) dt')
      .filter({ hasText: "Gross transfers" })
      .locator("..")
      .filter({ hasText: "205.25" });
    await expect(gross).toContainText("Partial");
    const link = gross.getByRole("link", { name: "Underlying records" });
    if (testInfo.project.use.hasTouch) await link.tap();
    else await link.click();
    await expect(
      page.getByText("Sum the known signed decimal amounts once per current transfer identity where either endpoint is inside.", {exact:true}),
    ).toBeVisible();
    await expect(page.getByText("100.00 USD", { exact: true })).toHaveCount(2);
    await expect(page.getByText("5.25 USD", { exact: true })).toHaveCount(1);
  });

if (!unavailable)
  test("coverage count reconciles with its paginated records and versioned method", async ({
    page,
  }) => {
    await page.goto("/?view=research");
    const metric = page
      .locator("dt")
      .filter({ hasText: /^records$/ })
      .locator("..");
    const value = await metric.locator("dd").innerText();
    const count = Number.parseInt(value);
    await metric.getByRole("link", { name: "Underlying records" }).click();
    await expect(
      page.getByText(
        "Count of source versions permitted for display to this reader.",
      ),
    ).toBeVisible();
    let actual = 0;
    for (;;) {
      const records = page.locator('[data-control="open-calculation-record"]');
      actual += await records.count();
      const next = page.locator('[data-control="next-calculation-records"]');
      if (!(await next.count())) break;
      const destination = new URL(await next.getAttribute("href"), page.url())
        .href;
      await Promise.all([page.waitForURL(destination), next.click()]);
      await expect(
        page.locator('[data-control="open-calculation-record"]').first(),
      ).toBeVisible();
    }
    expect(actual).toBe(count);
  });
if (!demo && !unavailable)
  test("public reader can inspect each available source and evidence view", async ({
    page,
  }) => {
    await page.goto("/?view=research");
    const evidence = page
      .locator('[data-control="inspect-relationship-evidence"]')
      .first();
    if (!(await evidence.count())) {
      await expect(
        page.getByText("No published relationships match this view."),
      ).toBeVisible();
      return;
    }
    const entity = await page
      .locator('[data-control="open-relationship-subject"]')
      .first()
      .getAttribute("href");
    await evidence.click();
    await expect(
      page
        .locator('[data-ui="RecordFields"]')
        .getByText("Evidence class", { exact: true }),
    ).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
    await page.locator('[data-control="inspect-value-source"]').first().click();
    await expect(page.getByText("Open original source file")).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
    await page.goto(entity);
    await page.locator('[data-control="explore-profile-network"]').click();
    await expect(page).toHaveURL(/\/network\?focus=/);
    await expect(
      page.locator('[data-ui="NetworkDepthNavigation"]'),
    ).toBeVisible();
    await expect(page).toHaveTitle(/^Ends & Means \| Research atlas.*Connections do not establish coordination, control or intent\.$/);
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
  });

if (unavailable)
  test("database error boundary offers a keyboard-operable retry", async ({
    page,
  }) => {
    await page.goto("/?view=research");
    await expect(
      page.getByRole("heading", { name: "Research data unavailable" }),
    ).toBeVisible();
    const retry = page.locator('[data-control="retry-research-request"]');
    await retry.focus();
    await page.keyboard.press("Enter");
    await expect(retry).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
  });

if (demo)
  test("unrecognized metric renders the registered fallback", async ({
    page,
  }) => {
    await page.goto("/methodology?metric=__proto__");
    await expect(page.getByText("Calculation unavailable")).toBeVisible();
  });

if (demo)
  test("inspect graph evidence, reopen a shared URL and close with the keyboard", async ({
    page,
  }) => {
    const base = "/network?focus=" + id(2) + "&depth=2&category=funds";
    await page.goto(base);
    const toggle = page.locator('[data-control="toggle-network-diagram"]');
    if (await toggle.isVisible()) await toggle.check();
    const edge = page.locator('[data-control="inspect-network-edge"]').first();
    const destination = await edge.getAttribute("href");
    await edge.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new URL(destination, page.url()).href);
    const panel = page.locator('[data-ui="NetworkInspector"]');
    await expect(
      panel.getByRole("link", { name: "Open full evidence record" }),
    ).toBeVisible();
    await expect(
      panel.locator('[data-ui="RecordFields"] [data-control="inspect-value-source"]'),
    ).toHaveCount(1);
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
    await page.reload();
    await expect(panel.getByText("Claim", { exact: true })).toBeVisible();
    const select = panel.locator("select");
    await select.selectOption("entity." + id(2));
    await select.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(
      panel.getByRole("link", { name: "Open full profile" }),
    ).toBeVisible();
    await panel.getByRole("link", { name: "Close inspection" }).click();
    await expect(select).toBeFocused();
    await expect(page).toHaveURL(
      /category=funds.*focus=.*depth=2.*#network-inspector-select/,
    );
    await page.goBack();
    await expect(
      panel.getByRole("link", { name: "Open full profile" }),
    ).toBeVisible();
    await page.goto(base + "&inspect=claim." + id(999));
    await expect(
      panel.getByText("This record is outside the current network view."),
    ).toBeVisible();
    await expect(panel.locator('[data-ui="RecordFields"]')).toHaveCount(0);
  });

if (demo)
  test("expand a filtered branch, reload it and collapse back to the original records", async ({
    page,
  }) => {
    const base =
      "/network?focus=" +
      id(2) +
      "&depth=1&category=funds&inspect=entity." +
      id(1);
    await page.goto(base);
    const table = page.locator('[data-ui="RelationshipTable"]');
    const members = table.locator(
      '[data-control="inspect-relationship-evidence"]',
    );
    const before = await members.evaluateAll((items) =>
      items.map((a) => a.getAttribute("href")),
    );
    const caption = page.locator('[data-slot="graphCaption"]');
    await expect(caption).toContainText("All evidence classifications");
    await expect(caption).not.toContainText("Expanded at");
    const extra = "/evidence/" + id(205);
    expect(before.map(href => new URL(href, page.url()).pathname)).not.toContain(extra);
    await checkNetworkNavigation(page, page.locator('[data-control="expand-network-branch"]'),
      () => expect(table.locator('a[href^="' + extra + '?"]')).toBeVisible());
    await page.reload();
    await expect(table.locator('a[href^="' + extra + '?"]')).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(caption).toBeVisible();
    await expect(caption).toContainText("Expanded at Vellquoin Seedworks");
    await expect(caption).toContainText("up to 2 degrees from the anchor");
    await page.emulateMedia({ media: "screen" });
    await expect(table.getByText("member of", { exact: true })).toHaveCount(0);
    await page.locator('[data-control="collapse-network-branch"]').click();
    await expect(table.locator('a[href^="' + extra + '?"]')).toHaveCount(0);
    await expect(caption).not.toContainText("Expanded at");
    expect(
      await members.evaluateAll((items) =>
        items.map((a) => a.getAttribute("href")),
      ),
    ).toEqual(before);
  });

if (demo)
  test("trace two documented transfers, inspect their evidence and clear the highlight", async ({
    page,
  }) => {
    await page.goto("/network?focus=" + id(1) + "&depth=2&category=funds");
    const trace = page.locator('[data-ui="NetworkPathTrace"]');
    await trace
      .getByLabel("Trace from the focus entity to")
      .selectOption(id(3));
    await trace
      .getByLabel("Relationships to follow")
      .selectOption("outgoing-transfers");
    await trace.getByRole("button", { name: "Find path" }).click();
    const summary = trace.locator('[data-ui="PublicChainSummary"]');
    await expect(summary.locator('[data-control="inspect-chain-token"]')).toHaveCount(8);
    await expect(summary.locator('[data-control="open-metric-definition"]')).toHaveCount(2);
    await expect(summary.locator('[data-control="inspect-chain-token"]').nth(1)).toHaveAttribute("href", new RegExp(id(202)));
    const steps = trace.locator('[data-control="inspect-network-path-step"]');
    await expect(steps).toHaveCount(2);
    const drawing = page.locator('[data-ui="RelationshipGraph"]');
    await expect(drawing.locator("g.network-path-edge")).toHaveCount(2);
    await expect(
      trace.locator('[data-slot="pathEdgeMeta"] [data-control="inspect-value-source"]'),
    ).toHaveCount(2);
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
    ).toEqual([]);
    await expect(trace.locator('[data-slot="pathNode"] [data-ui="StatedPurpose"]')).toHaveCount(3);
    const collisions = await drawing.locator(".visx-network-link").evaluateAll(groups => {
      const labels = groups.flatMap(group => [...group.querySelectorAll("text")].map(text => text.getBBox()));
      return groups.flatMap(group => {
        const path = group.querySelector("path").getAttribute("d");
        const points = [...path.matchAll(/[ML]([-\d.]+),([-\d.]+)/g)].map(match => match.slice(1).map(Number));
        return points.slice(1).filter(([x, y], index) => {
          const [lastX, lastY] = points[index];
          return labels.some(box =>
            Math.min(x, lastX) < box.x + box.width && Math.max(x, lastX) > box.x &&
            Math.min(y, lastY) < box.y + box.height && Math.max(y, lastY) > box.y);
        });
      });
    });
    expect(collisions).toEqual([]);
    await checkNetworkNavigation(page, steps.first(), () =>
      expect(
        page
          .locator('[data-ui="NetworkInspector"]')
          .getByRole("link", { name: "Open full evidence record" }),
      ).toHaveAttribute("href", new RegExp("^/evidence/" + id(202) + "\\?")));
    await expect(steps).toHaveCount(2);
    await trace.getByRole("link", { name: "Clear path" }).click();
    await expect(steps).toHaveCount(0);
    await expect(drawing.locator("g.network-path-edge")).toHaveCount(0);
    await page.goto(
      "/network?focus=" +
        id(1) +
        "&depth=2&category=funds&traceTo=" +
        id(3) +
        "&traceMode=incoming-transfers",
    );
    await expect(trace.getByText(/No path in this direction/)).toBeVisible();
  });

if (!unavailable)
  test("network export uses the reader's filtered table and includes only cited public fields", async ({
    page,
    request,
  }) => {
    const restricted = id(214),
      withheldSource = id(104);
    if (!demo) {
      const hidden = await request.get("/api/v1/network?focus=" + id(2));
      expect(hidden.status()).toBe(404);
      await page.goto("/?view=research");
      await expect(
        page.locator('[data-control="download-network-records"]'),
      ).toHaveCount(0);
      return;
    } else
      await page.goto(
        "/network?focus=" +
          id(2) +
          "&category=funds&depth=2&traceMode=incoming-transfers&traceTo=" +
          id(1),
      );
    const control = page.locator('[data-control="download-network-records"]');
    await expect(control).toBeVisible();
    const rows = page.locator(
      '[data-ui="RelationshipTable"] [data-control="inspect-relationship-evidence"]',
    );
    const expected = await rows.evaluateAll((items) =>
      items.map((a) => new URL(a.href).pathname.split("/").at(-1)),
    );
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      control.click(),
    ]);
    expect(download.suggestedFilename()).toBe("ends-and-means-network-v1.json");
    const response = await request.get(await control.getAttribute("href"));
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    const data = await response.json();
    expect(data.dataset).toBe(demo ? "synthetic" : "public_record");
    expect(data.schema_version).toBe(1);
    const shared = new URL(data.view.href,"http://example.invalid");
    expect(data.methodology.stated_focus_rate.crosswalk_version).toBe("1");
    expect(shared.searchParams.get("focus_crosswalk_version")).toBe(data.methodology.stated_focus_rate.crosswalk_version);
    expect(shared.searchParams.get("focus_rate_scope")).toBe(data.methodology.stated_focus_rate.scope);
    expect(data.methodology.mechanism_labels.map(label=>label.metric+"."+label.version).join(",")).toBe(new URL(data.view.href,"http://example.invalid").searchParams.get("label_versions"));
    expect(data.methodology.transfer_diagram.version).toBe("1");
    expect(new URL(data.view.href,"http://example.invalid").searchParams.get("attribute_scope")).toBe(data.methodology.organization_attributes.distribution_scope);
    expect(new URL(data.view.href,"http://example.invalid").searchParams.get("distribution_scope")).toBe(data.methodology.transfer_diagram.distribution_scope);
    expect(data.view.partial).toBe(true);
    expect(data.methodology.version).toBe("1");
    const order = data.methodology.ordering.find(entry => entry.metric === "export_order");
    const method = new URL(order.href, page.url());
    expect([order.version, method.pathname, method.hash]).toEqual(["1","/methodology","#calculation-method"]);
    expect(method.searchParams.get("metric_version")).toBe("1");
    expect(method.searchParams.get("data_version")).toBe(data.data_version);
    expect(data.relationships.map((r) => r.id)).toEqual(expected);
    const sources = new Set(data.sources.map((s) => s.source_id));
    for (const r of data.relationships) {
      expect(sources.has(r.source_id)).toBeTruthy();
      expect(r.citations.length).toBeGreaterThan(0);
      for (const c of r.citations) {
        expect(sources.has(c.source_id)).toBeTruthy();
        expect(c.locator).toBeTruthy();
      }
    }
    for (const s of data.sources) {
      expect(s.license).toBeTruthy();
      expect(s.attribution).toBeTruthy();
      expect(s.reuse_conditions.export_allowed).toBe(true);
      expect(s.reuse_conditions.personal_data).toBeTruthy();
      expect(s.terms_url).toBeTruthy();
      expect(s).not.toHaveProperty("original");
      if (demo) expect(s.original_url).toBeNull();
    }
    expect(JSON.stringify(data)).not.toContain(restricted);
    expect(sources.has(withheldSource)).toBeFalsy();
    if (demo) {
      expect(data.view.trace.assertion_ids).toEqual([id(202)]);
      expect(
        data.relationships.find((r) => r.id === id(205)).amount,
      ).toBeNull();
      expect(data.relationships.find((r) => r.id === id(202)).amount).toBe(
        "100.00",
      );
    }
  });

if (demo)
  test("reopening a ranked download preserves eligible records and evidence classes", async ({request}) => {
    const url = "/api/v1/network?focus=" + id(4) + "&basis=documented&order=documented_transfers";
    const response = await request.get(url);
    expect(response.status()).toBe(200);
    const packet = await response.json();
    const shared = response.headers()["content-location"];
    expect(shared).toBe(packet.view.href);
    const query = new URL(shared, "http://localhost").searchParams;
    expect(query.get("basis")).toBe("documented");
    expect(query.get("order")).toBe("documented_transfers");
    expect(packet.view.basis).toBe("documented");
    expect(packet.view.order).toBe("documented_transfers");
    expect(packet.relationships.length).toBeGreaterThan(0);
    expect(packet.relationships.every(r => r.classification === "documented" && !r.challenged)).toBe(true);
    expect(await (await request.get(shared)).json()).toEqual(packet);

    const mixed = await (await request.get("/api/v1/network?focus=" + id(4))).json();
    expect(mixed.view.basis).toBe("all");
    expect(mixed.view.order).toBeNull();
    expect(mixed.relationships.some(r => r.classification === "reported")).toBe(true);
  });

if (demo)
  test("transaction search opens the cited claim and retains its relationship filter", async ({
    page,
  }) => {
    await page.goto("/search?q=g1&category=funds");
    const result = page.locator('[data-control="open-search-result"]');
    await expect(result).toHaveCount(1);
    await expect(result).toHaveAttribute("href", new RegExp("^/evidence/" + id(202) + "\\?"));
    await result.click();
    const source = page
      .locator('[data-control="inspect-value-source"]')
      .first();
    await expect(source).toHaveAttribute("href", /source\/.+assertion=/);
    await source.click();
    await expect(
      page.getByText("Page, section or record locator"),
    ).toBeVisible();
    await page.goto("/search?q=g1&category=member_of");
    await expect(
      page.getByText("No published records match", { exact: false }),
    ).toBeVisible();
  });

if (demo)
  test("organization amounts reconcile to directional records with source locators", async ({
    page,
  }) => {
    await page.goto("/entity/" + id(2));
    const direction = { has: page.getByRole("heading", { name: "Received · USD" }) };
    const headline = page.locator('[data-slot="headlineFigures"] [data-ui="MetricGroup"]').filter(direction);
    const received = page
      .locator('[data-slot="researchSection"] [data-ui="MetricGroup"]').filter(direction);
    await expect(headline).toContainText("105.25");
    await expect(received).toContainText("105.25");
    await received
      .locator('[data-control="inspect-calculation-records"]')
      .first()
      .click();
    const records = page.locator('[data-control="open-calculation-record"]');
    await expect(records).toHaveCount(2);
    await expect(records.first()).toHaveAttribute(
      "href",
      new RegExp("^/evidence/" + id(202) + "\\?"),
    );
    await records.first().click();
    const detail = page.locator('[data-ui="ResearchSection"]').filter({
      has: page.getByRole("heading", { name: "Documented transfer" }),
    });
    await expect(detail).toContainText("100.00 USD");
    await expect(detail).toContainText("2025-04-01");
    await expect(detail).toContainText("G1");
    await detail.locator('[data-control="inspect-value-source"]').click();
    await expect(page.getByRole("definition").filter({hasText: /^Line 202$/})).toBeVisible();
    await page.goto("/entity/" + id(4));
    await received
      .locator('[data-control="inspect-calculation-records"]')
      .last()
      .click();
    await expect(records).toHaveCount(1);
    await expect(records).toHaveAttribute("href", new RegExp("^/evidence/" + id(205) + "\\?"));
  });

if (demo)
  test("network discovery changes its metric, depth, period and geographic scope", async ({
    page,
  }) => {
    await page.goto("/?view=research");
    const anchors = page.locator('[data-control="open-ranked-network"]');
    const anchor = anchors.first();
    await expect(anchor).toBeVisible();
    const original = await anchors.allTextContents();
    await page
      .getByRole("link", { name: "Documented transfers", exact: true })
      .click();
    await expect(page).toHaveURL(/order=documented_transfers/);
    await expect(
      page.getByText(/Documented transfers · 1 degree/),
    ).toBeVisible();
    expect(await anchors.allTextContents()).not.toEqual(original);
    await page
      .locator('[data-control="set-network-depth"]')
      .filter({ hasText: "2 degrees" })
      .click();
    await expect(anchor).toHaveAttribute("href", /depth=2/);
    await page
      .locator('[data-control="filter-geography"]')
      .selectOption({ label: "Fictional North" });
    await page
      .locator('[data-control="filter-geographic-role"]')
      .selectOption("funding_origin");
    await page.locator('[data-control="apply-relationship-filters"]').click();
    await expect(anchors).toHaveCount(2);
    await expect(page).toHaveURL(/place=00000000-0000-0000-0002-000000000002/);
    await expect(page.getByText(/fictional · FC-N/)).toBeVisible();
    await anchor.click();
    await expect(
      page.getByRole("heading", {
        name: "Transfers across the displayed network boundary",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("100.00", { exact: false }).first(),
    ).toBeVisible();
    const metric = page
      .locator(
        '[data-ui="BoundaryFinancialMetrics"] [data-control="inspect-calculation-records"]',
      )
      .first();
    await metric.click();
    await expect(
      page.locator('[data-control="open-calculation-record"]'),
    ).toHaveCount(1);
    await page.goto("/?order=documented_transfers&from=2026-01-01");
    await expect(anchors).toHaveCount(0);
    await expect(
      page.getByText("No anchor has a qualifying record in this scope."),
    ).toBeVisible();
  });

if (!demo && !unavailable)
  test("a reader with no declared campaigns can discover any available documented networks", async ({
    page,
  }) => {
    await page.goto("/?view=research");
    await expect(
      page.getByRole("heading", { name: "Networks by anchor" }),
    ).toBeVisible();
    const rows = page.locator('[data-control="inspect-relationship-evidence"]');
    if (await rows.count()) {
      const anchor = page
        .locator('[data-control="open-ranked-network"]')
        .first();
      await expect(anchor).toHaveAttribute("href", /basis=documented/);
      await anchor.click();
      await expect(
        page.getByRole("heading", {
          name: "Transfers across the displayed network boundary",
        }),
      ).toBeVisible();
    } else
      await expect(
        page.getByText("No anchor has a qualifying record in this scope."),
      ).toBeVisible();
  });

if (demo)
  test("literal objective search opens the quoted field and its versioned source", async ({
    page,
  }) => {
    await page.goto("/search?q=tidal%20archive");
    await expect(page.locator('[data-slot="recordDetail"] [data-ui="StatedPurpose"]')).toContainText(
      "We maintain the fictional tidal archive in its original order."
    );
    const result = page.locator('[data-control="open-search-result"]');
    await expect(result).toHaveCount(1);
    await result.click();
    const objectives = page.locator('[data-ui="StatedObjectives"]');
    await expect(objectives).toContainText(
      "“We maintain the fictional tidal archive in its original order.”",
    );
    await objectives.locator('[data-control="inspect-value-source"]').click();
    await expect(page).toHaveURL(/source\/.*#objective-entry-1$/);
    await expect(page.locator("#objective-entry-1")).toContainText(
      "objective_entries[0]",
    );
    await page.goto("/entity/" + id(2));
    await expect(objectives).toContainText("SR-8 · Register access");
    await expect(objectives).toContainText(
      "The register assigns this code to projects that publish a finding aid.",
    );
    await page.goto("/entity/" + id(3));
    await expect(objectives).toContainText("Not disclosed");
    await page.goto("/entity/" + id(4));
    await expect(objectives).toContainText("Not collected");
    await page.goto("/search?q=oceanic%20repository");
    await expect(result).toHaveCount(0);
  });

if (demo)
  test("official timelines and attributed beneficiaries keep funding separate", async ({
    page,
  }) => {
    for (const path of ["/entity/" + id(2), "/campaign/" + id(5)]) {
      await page.goto(path);
      const timeline = page.locator('[data-ui="OfficialEventTimeline"]');
      await expect(timeline).toContainText("Dates show timing only.");
      await expect(timeline).toContainText("2025-04-24");
      await expect(
        page.locator('[data-ui="MetricGroup"]').first(),
      ).toBeVisible();
      const benefit = page.locator('[data-ui="BeneficiaryStatements"]');
      await expect(benefit).toContainText(
        "potentially benefits from · secondary",
      );
      await expect(benefit).toContainText("reported");
      await benefit.locator('[data-control="inspect-value-source"]').click();
      await expect(page.locator("#beneficiary-entry-1")).toContainText(
        "may benefit",
      );
    }
    await page.goto("/entity/" + id(2));
    const events = page.locator('[data-ui="OfficialEventTimeline"] li');
    await expect(events).toHaveCount(2);
    await expect(events.first()).toContainText("2025-04-24");
    await expect(events.last()).toContainText("2025-03-02");
    await events
      .last()
      .locator('[data-control="inspect-value-source"]')
      .click();
    await expect(page.locator("#event-entry-2")).toContainText(
      "official_events[1]",
    );
  });

if (demo)
  test("a historical name opens the current profile and retains its original source field", async ({
    page,
  }) => {
    await page.goto("/search?q=Orvindle%20Reading%20Room");
    const result = page.locator('[data-control="open-search-result"]');
    await expect(result).toHaveCount(1);
    await expect(result).toHaveText("Orvindle Relay");
    await expect(
      page.getByText("Historical name · Orvindle Reading Room"),
    ).toBeVisible();
    const row = page.getByRole("listitem").filter({ has: result });
    const currentName = row.locator('[data-control="open-search-result"] + [data-ui="CitedValue"] a');
    const oldName = row.locator('[data-slot="recordDescription"] + [data-ui="CitedValue"] a');
    const entityType = row.locator('[data-slot="recordLabel"] [data-control="inspect-value-source"]');
    const currentHref = await currentName.getAttribute("href");
    expect(currentHref).not.toBe(await oldName.getAttribute("href"));
    for (const [marker, expected] of [[currentName, "Orvindle Relay"], [oldName, "Orvindle Reading Room"], [entityType, "organization"]]) {
      await marker.click();
      await expect(page).toHaveURL(/#attribute-entry-/);
      const field = page.locator(new URL(page.url()).hash);
      await expect(field).toContainText(expected);
      await page.goBack();
    }
    await result.click();
    const historical = page
      .locator('[data-ui="EntityAttributes"] li')
      .filter({ hasText: "Orvindle Reading Room" });
    await expect(historical).toContainText("Historical name");
    await historical.locator('[data-control="inspect-value-source"]').click();
    await expect(page).toHaveURL(/source\/.*#attribute-entry-/);
    const target = await page.evaluate(
      () => document.querySelector(location.hash)?.textContent,
    );
    expect(target).toContain("Orvindle Reading Room");
    expect(target).toContain(".name");
  });

if (!unavailable) test("shared context stays visible in print and neutral in previews", async ({page}) => {
  await page.goto("/?depth=2&category=funds&from=2020-01-01&as_of=2026-01-15");
  const url = new URL(page.url());
  const share = page.locator('[data-control="share-research-view"]');
  expect(new URL(await share.getAttribute("href"), page.url()).href).toBe(url.href);
  expect(url.searchParams.get("as_of")).toBe("2026-01-15");
  for (const selector of ["title", 'meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]']) {
    const tag = page.locator(selector);
    const label = selector === "title" ? await tag.textContent() : await tag.getAttribute("content");
    expect(label).toContain("documented, reported, inferred, disputed and unknown");
    expect(label).toContain("Connections do not establish coordination, control or intent");
  }
  if (demo) {
    await expect(page.locator('[data-ui="RelationshipTable"] caption')).toContainText("2026-01-15");
    await page.emulateMedia({media:"print"});
    const caption = page.locator('[data-ui="RelationshipGraph"] [data-slot="graphCaption"]');
    await expect(caption).toBeVisible();
    for (const part of ["2 degrees","2020-01-01","funds","Documented, unchallenged evidence. Anchor ranking by","Dashed arrows","unknown",url.searchParams.get("data_version"),"Connections do not establish"]) {
      await expect(caption).toContainText(part);
    }
    await page.goto("/entity/" + id(4));
    await expect(page.locator('[data-slot="graphCaption"]')).toContainText("All evidence classifications");
    await expect(page.locator('[data-slot="graphCaption"]')).not.toContainText("All documented relationships");
    await expect(page.locator('[data-control="inspect-graph-edge"][aria-label*="reported"]').first()).toBeVisible();
  }
});

if (demo) test("explorer directions, selection and table totals work without JavaScript", async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled:false, viewport:testInfo.project.use.viewport, colorScheme:testInfo.project.use.colorScheme });
  try {
    const page = await context.newPage();
    await page.goto("/network?focus=" + id(2) + "&depth=2");
    await page.getByRole("link", {name:"Who funded this?"}).click();
    expect(new URL(page.url()).searchParams.get("traceMode")).toBe("incoming-transfers");
    await expect(page.locator('[data-slot="explorerOrientation"]')).toContainText("Trace money received by Orvindle Relay");
    const toggle = page.locator('[data-control="toggle-network-diagram"]');
    if (await toggle.isVisible()) {
      await expect(page.locator("#explorer-diagram")).toBeHidden();
      await toggle.check();
    }
    await page.getByRole("link", {name:"Orvindle Relay",exact:true}).and(page.locator('[data-control="inspect-network-node"]')).click();
    await page.reload();
    const panel = page.locator('[data-slot="explorerDetails"]');
    await expect(panel.getByText("Transfers in this view · USD")).toBeVisible();
    await expect(panel.locator("dt").filter({hasText:/^Received$/}).locator("..")).toContainText("105.25 USD");
    await expect(panel.locator("dt").filter({hasText:/^Sent$/}).locator("..")).toContainText("100.00 USD");
    const table = page.locator('[data-ui="RelationshipTable"]');
    const rows = await table.locator("tbody tr").allTextContents();
    expect(rows.some(row => row.includes("100.00 USD") && row.includes("Orvindle Relay"))).toBe(true);
    await expect(panel.getByRole("link",{name:"Open full profile"})).toHaveAttribute("href",new RegExp(id(2)));
    await page.emulateMedia({media:"print"});
    await expect(page.locator('[data-slot="graphCaption"]')).toBeVisible();
    await page.emulateMedia({media:"screen"});
    await page.goto("/network?focus=" + id(1) + "&depth=2&category=funds&inspect=entity." + id(4));
    await expect(panel.locator("dt").filter({hasText:/^Received$/}).locator("..")).toContainText("No known amount");
    await expect(panel.locator("dt").filter({hasText:/^Sent$/}).locator("..")).toContainText(/0(?:\.00)? USD/);
  } finally { await context.close(); }
});

if (demo) test("a saved trail reopens its steps and focus isolates links without changing the selection", async ({page}) => {
  const base="/network?focus="+id(1)+"&depth=2&category=funds";
  await page.goto(base);
  const toggle = page.locator('[data-control="toggle-network-diagram"]');
  if(await toggle.isVisible()) await toggle.check();
  const chosen=page.locator('[data-control="inspect-network-node"][aria-label="Orvindle Relay"]');
  const current=page.url();
  await chosen.focus();
  await expect(chosen).toBeFocused();
  await expect(page.locator('g[data-muted="true"] path').first()).toBeAttached();
  expect(page.url()).toBe(current);
  await page.keyboard.press("Enter");
  const crumb = page.locator('[data-ui="NetworkTrail"] a');
  await expect(crumb).toHaveCount(2);
  expect(new URL(page.url()).searchParams.get("trail")).toBe([id(1),id(2)].join("."));
  await page.reload(); await expect(crumb.last()).toHaveText("Orvindle Relay");
  await crumb.first().click(); await expect(crumb).toHaveCount(1);
  const search=page.locator('[data-control="search-visible-nodes"]');
  await search.fill("Orvindle Relays");
  const select=page.locator('[data-control="select-network-record"]');
  await expect(select).toHaveValue("entity."+id(3));
  await page.locator('[data-control="inspect-selected-network-record"]').click();
  await expect(page.locator('[data-control="open-inspected-network-entity"]')).toHaveAttribute("href",new RegExp(id(3)));
  await expect(page.locator('[data-ui="RelationshipTable"] a').first()).toBeVisible();
});

if (demo) test("diagram widths and publisher purposes stay on their cited filing lines", async ({ page }, testInfo) => {
  await page.goto("/network?focus=" + id(1) + "&depth=2");
  const mobile = testInfo.project.use.isMobile;
  const toggle = page.locator('[data-control="toggle-network-diagram"]');
  if (mobile) await toggle.check();
  const graphNode = n => page.locator('[data-ui="RelationshipGraphDrawing"] g[data-node="' + id(n) + '"]');
  await expect(graphNode(1).locator('[data-slot="diagramObjective"] text')).toHaveCount(2);
  await expect(graphNode(1).locator("a")).toHaveAccessibleDescription(/tidal archive in its original order/);
  await expect(graphNode(3).locator('[data-slot="diagramObjective"]')).toHaveCount(0);
  await page.goto("/network?focus=" + id(18001) + "&depth=3");
  if (mobile) await toggle.check();
  const group = page.locator('[data-ui="SmallTransferGroup"]');
  await expect(group).toContainText("1 smaller transfer");
  await group.locator("summary").click();
  await expect(group).toContainText("1 USD");
  const expand = group.locator('[data-control="toggle-smaller-transfer-lines"]');
  const expandedUrl = new URL(await expand.getAttribute("href"), page.url()).href;
  await checkNetworkNavigation(page, expand, () => expect(page).toHaveURL(expandedUrl));
  if (mobile) await toggle.check();
  const drawing = page.locator('[data-ui="RelationshipGraphDrawing"]');
  const line = n => drawing.locator('[data-control="inspect-network-edge"][href*="' + id(n) + '"]');
  await expect(line(18101)).toContainText("Index grant");
  await expect(line(18101)).not.toContainText("synthetic guide");
  await expect(line(18102)).toContainText("Publication");
  await expect(line(18102)).toHaveAccessibleName(/Print the synthetic guide/);
  await expect(line(18104).locator("..")).toHaveAttribute("data-amount-band","undisclosed");
  await expect(line(18101).locator("..")).toHaveAttribute("data-amount-band","large");
  await expect(line(18102).locator("..")).toHaveAttribute("data-amount-band","small");
  await expect(line(18103).locator("..")).toHaveAttribute("data-amount-band","medium");
  const widths = await Promise.all([18102,18103,18101].map(n => line(n).locator("path").first().evaluate(p => parseFloat(getComputedStyle(p).strokeWidth))));
  expect(widths[0]).toBeLessThan(widths[1]);
  expect(widths[1]).toBeLessThan(widths[2]);
  await expect(line(18104).locator('[data-slot="diagramUndisclosedInterior"]')).toHaveAttribute("stroke-dasharray", /[0-9]/);
  await expect(drawing.getByRole("link",{name:"Not disclosed",exact:true})).toBeAttached();
  const table = page.locator('[data-ui="RelationshipTable"]');
  await expect(table.locator("tr").filter({hasText:"Print the synthetic guide."})).toHaveCount(1);
  const transfer = line(18102);
  const selectedUrl = new URL(await transfer.getAttribute("href"), page.url()).href;
  const amount = transfer.locator('[data-slot="graphAmountLabel"] text');
  const panel = page.locator('[data-ui="NetworkInspector"]');
  await checkNetworkNavigation(page, transfer,
    async () => {
      await expect(page).toHaveURL(selectedUrl);
      await expect(panel).toContainText("Print the synthetic guide.");
    },
    () => testInfo.project.use.hasTouch ? amount.tap() : amount.click());
  await expect(panel).not.toContainText("Translate the fictional guide.");
  const source = panel.locator('[data-ui="RecordFields"] [data-control="inspect-value-source"]');
  const sourceUrl = new URL(await source.getAttribute("href"), page.url());
  expect(sourceUrl.pathname).toBe("/source/" + id(18200));
  expect(sourceUrl.searchParams.get("assertion")).toBe(id(18102));
  await source.click();
  const locatorField = page.getByRole("term").filter({hasText:"Page, section or record locator"});
  await expect(locatorField.locator("..").locator("dd")).toHaveText("transfer_lines.18102");
});

if (demo) test("compare filed organization attributes in the same rows on profiles, search and transfers", async ({page}) => {
  const profile = "/entity/" + id(18001);
  await page.goto(profile);
  const strip = page.locator('[data-ui="OrganizationAttributes"]');
  await expect(strip).toContainText("Mavreno Index");
  await expect(strip).toContainText("Not enough records to compare");
  await expect(strip).toContainText("1,000 USD");
  const labels = await strip.locator("tbody th").allTextContents();
  const formation = strip.locator("tr").filter({hasText:"Formation date"});
  await expect(formation).toContainText("2025-04-01");
  await formation.locator('[data-control="order-organizations-by-attribute"]').click();
  await expect(page.locator('[data-ui="OrderedOrganizationAttribute"] li')).toHaveText([/Velmora Register.*2010-04-01/,/Mavreno Index.*2025-04-01/]);
  await page.goto(profile);
  const citation=formation.locator('[data-control="inspect-value-source"]');
  await expect(citation).toHaveAttribute("href",/source\/.+#attribute-entry-/);
  await page.goto("/search?q=Mavreno%20Index");
  const hit=page.locator('[data-ui="OrganizationAttributes"]').first();
  expect(await hit.locator("tbody th").allTextContents()).toEqual(labels);
  await page.goto("/network?focus="+id(18001)+"&depth=2&inspect=claim."+id(18101));
  await expect(strip.locator("thead th")).toHaveText(["Attribute",/Mavreno Index.*C99018001/,/Velmora Register.*EM-18002/]);
  expect(await strip.locator("tbody th").allTextContents()).toEqual(labels);
  await expect(strip.locator("tr").filter({hasText:"Formation date"}).locator("td")).toHaveText([/2025-04-01/,/2010-04-01/]);
  const trace = page.locator('[data-ui="CommitteeReceiptTrace"]');
  await expect(trace).toContainText("Velmora Register");
  await expect(trace).toContainText("100");
  await expect(trace).not.toContainText("paid for");
});

if (demo) test("chosen day and current disclosures have separate filing and site clocks", async ({page}) => {
  await page.goto("/entity/"+id(18001)+"?as_of=2025-05-06");
  const history=page.locator('[data-ui="DisclosureHistory"]');
  const funding=history.getByRole("row",{name:/Funding disclosed USD/});
  await expect(funding.locator("td").first()).toContainText("No eligible record on file");
  await expect(funding.locator("td").last()).toContainText("1,000 USD");
  await expect(history).toContainText("2025-05-12");
  await expect(history).toContainText("2025-05-13T08:00:00Z");
  await expect(page.locator("footer")).toContainText("Data current through 2026-11-18");
  await history.locator('[data-control="choose-disclosure-day"]').fill("2025-05-15");
  await history.locator('[data-control="compare-disclosure-day"]').click();
  await expect(page).toHaveURL(/as_of=2025-05-15/);
  await expect(funding.locator("td").first()).toContainText("1,000 USD");
  await history.locator('[data-control="open-later-disclosure-record"]').click();
  await expect(page).toHaveURL(new RegExp("/evidence/"+id(18105)));
});

if (demo) test("shared filing participants reconcile to the two committees and their cited lines", async ({page}) => {
  await page.goto("/network?focus="+id(18001)+"&depth=2&inspect=claim."+id(18101));
  const panel=page.locator('[data-ui="FilingParticipants"]');
  await expect(panel).toContainText(/2 individual contributors gave to Mavreno Index.*C99018001 and Velmora Register.*EM-18002/);
  await expect(panel).toContainText(/Treasurer as filed.*Shared with 1 committee.*Committees served overall: 2/);
  await expect(panel).toContainText(/Talvero Index.*IRS EIN 990018003.*SEC CIK 0000018003/);
  const rows=panel.locator("tbody tr");
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toContainText("50 USD");
  await expect(rows.first().locator("meter")).toHaveAttribute("value","50");
  await rows.first().locator('[data-control="inspect-value-source"]').first().click();
  await expect(page).toHaveURL(/#participant-line-12$/);
  await expect(page.locator("#participant-line-12")).toContainText(/Line 12.*Individual contributor.*30 USD/);
  await expect(page.locator("#participant-line-18")).toContainText("FEC committee ID C99018001");
});

if (demo) test("documented mechanism badges open the same registered methods on nodes and profiles", async ({page}) => {
  await page.goto("/entity/"+id(18001));
  const badges=page.locator('[data-ui="MechanismLabels"]');
  const formation=badges.getByRole("link",{name:"Formed within 30 days of first spending",exact:true});
  await expect(formation).toBeVisible();
  await expect(badges).toContainText("28 days");
  await expect(badges).toContainText("90.9091%");
  const graph=page.locator('g[data-node="'+id(18001)+'"]');
  await expect(graph.getByRole("link",{name:"Formed within 30 days of first spending",exact:true})).toHaveAttribute("href",await formation.getAttribute("href"));
  await formation.click();
  await expect(page).toHaveURL(/metric=recent_formation.*metric_version=1/);
  await expect(page.locator("#calculation-method")).toContainText("inclusive of zero and 30");
});

if (demo) test("subscribe to filing updates from an organization, a contest and explorer filters", async ({page,request}) => {
  await page.goto("/entity/"+id(18001));
  const organization = page.locator('[data-control="subscribe-filing-scope"]').first();
  await expect(organization).toHaveAttribute("href","/api/v1/watch?organization="+id(18001));
  const response = await request.get(await organization.getAttribute("href"));
  expect(response.headers()["content-type"]).toContain("application/atom+xml");
  expect(await response.text()).toContain("Mavreno Index");
  await organization.click();
  await expect(page).toHaveURL(/api\/v1\/watch\?organization=/);
  await page.goto("/source/"+id(18204));
  const contest = page.getByRole("link",{name:/Subscribe to contest filings/}).first();
  await expect(contest).toHaveAttribute("href","/api/v1/watch?race="+id(18301));
  await page.goto("/network?focus="+id(18001)+"&category=funds&from=2025-01-01");
  await expect(page.locator('[data-control="subscribe-filing-filter"]')).toHaveAttribute("href","/api/v1/watch?category=funds&from=2025-01-01");
});

if (demo) test("follow the funding tree and expand a small transfer with the keyboard", async ({ page, browser, baseURL }, testInfo) => {
  await page.goto("/entity/" + id(18001));
  await page.locator('[data-control="open-funding-tree"]').click();
  const tree = page.locator('[data-ui="FundingTree"]');
  await expect(tree).toBeVisible();
  const origin = tree.locator('[data-tree-node="' + id(18001) + '"]');
  const smaller = origin.locator('[data-control="expand-smaller-tree-transfers"]').first();
  await smaller.focus();
  await page.keyboard.press("Enter");
  const payment = origin.locator('[data-assertion="' + id(18102) + '"]');
  await expect(payment).toBeVisible();
  await expect(payment).toContainText("0.1000%");
  await expect(tree.locator('[data-tree-node="' + id(18003) + '"]')).toHaveCount(1);
  await smaller.focus();
  await page.keyboard.press("Enter");
  const repeat = tree.locator('[data-control="revisit-funding-tree-node"]').first();
  const target = await repeat.getAttribute("href");
  await repeat.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(target)).toBeFocused();
  await expect(tree.getByRole("list").first()).toBeVisible();
  const plain = await browser.newContext({baseURL,javaScriptEnabled:false,viewport:testInfo.project.use.viewport});
  try {
    const list = await plain.newPage();
    await list.goto(page.url().split("#")[0]);
    const records = p => p.locator('[data-ui="FundingTree"] [data-assertion]').evaluateAll(
      items => items.map(item => [item.dataset.assertion,item.textContent]));
    expect(await records(list)).toEqual(await records(page));
    const toggle = list.locator('[data-control="expand-smaller-tree-transfers"]').first();
    await toggle.focus();
    await list.keyboard.press("Enter");
    await expect(list.locator('[data-assertion="' + id(18102) + '"]')).toBeVisible();
  } finally {
    await plain.close();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
