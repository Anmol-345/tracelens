import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { xdr } from "@stellar/stellar-sdk";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "artifacts/browser-verification"
);

const TX_MAINNET_SUCCESS =
  "688128339415b105e5959d0e05c9caa7a14cc837cb68002827cfa0692f37568f";
const TX_MAINNET_NO_DIAG =
  "835da701bc292e957b9064ee3bbaa0c77c63c3442a60ef2136ee3937d03a7148";
const TX_MAINNET_FAILED =
  "41121eb8232b4fd1ce5aec2f2837d161e4e8f036b8cae2d941b73da6fe706b3e";
const TX_TESTNET_SUCCESS =
  "bbbaf1fae5fc39ac69c914cca7012e8a0e5ff06ab872e3d8e7b71051bebadebc";
const TX_TESTNET_FAILED =
  "19d1e95fbbde9fac6e9731e784e3a17c89d704a97c99e0405967479e9af72694";

interface DiagnosticsCollector {
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  failedRequests: string[];
  httpErrors: Array<{ url: string; status: number }>;
}

function attachDiagnostics(page: Page): DiagnosticsCollector {
  const diag: DiagnosticsCollector = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      diag.consoleErrors.push(msg.text());
    } else if (msg.type() === "warning") {
      diag.consoleWarnings.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    diag.pageErrors.push(err.message);
  });
  page.on("requestfailed", (req) => {
    diag.failedRequests.push(
      `${req.method()} ${req.url()} :: ${req.failure()?.errorText ?? "failed"}`
    );
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      diag.httpErrors.push({ url: res.url(), status: res.status() });
    }
  });

  return diag;
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

test.beforeAll(() => {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe("TraceLens Desktop Verification (1440x900)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("verifies separated Dashboard, Transaction Inspector, Recent Analyses (/history), live RPC flows, and boundaries", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const diag = attachDiagnostics(page);
    const primaryNav = page
      .getByRole("navigation", { name: "Primary navigation" })
      .filter({ visible: true });
    const dashboard = page.getByTestId("dashboard-page").filter({ visible: true });
    const historyPage = page.getByTestId("history-page").filter({ visible: true });
    const inspectorPage = page
      .getByTestId("inspector-page")
      .filter({ visible: true });

    // 1. Dashboard (/) overview vs empty state
    await page.goto("/");
    await expect(dashboard).toBeVisible();
    await expect(
      page.locator('head link[rel="icon"][href="/icon.png?v=2"]')
    ).toHaveCount(1);
    await expect(
      page.locator('head link[rel="icon"][href="/favicon.ico?v=2"]')
    ).toHaveCount(1);
    const faviconRes = await page.request.get("/favicon.ico?v=2");
    expect(faviconRes.status()).toBe(200);
    expect(faviconRes.headers()["cache-control"]).toContain(
      "max-age=0, must-revalidate"
    );
    await expect(
      dashboard.getByRole("heading", { name: "TraceLens Overview" })
    ).toBeVisible();
    await expect(
      primaryNav.getByRole("link", { name: "Dashboard" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      dashboard.getByText("No recent analyses in this session")
    ).toBeVisible();
    await expect(
      dashboard.getByText("https://mainnet.sorobanrpc.com")
    ).toBeVisible();
    await expect(
      dashboard.getByText("https://soroban-testnet.stellar.org")
    ).toBeVisible();
    await expect(
      dashboard.getByRole("heading", { name: "Verified example hashes" })
    ).toHaveCount(0);
    await expect(dashboard.getByText(/connect wallet/i)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-dashboard.png"),
      fullPage: true,
    });

    // 2. Empty Recent Analyses (/history) & link to Transaction Inspector (/transactions)
    await primaryNav.getByRole("link", { name: "Recent Analyses" }).click();
    await expect(page).toHaveURL(/\/history$/);
    await expect(historyPage).toBeVisible();
    await expect(
      historyPage.getByRole("heading", { name: "Recent Analyses", exact: true })
    ).toBeVisible();
    await expect(
      primaryNav.getByRole("link", { name: "Recent Analyses" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      historyPage.getByText("No recent analyses in this session")
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await historyPage
      .getByRole("link", { name: "Open Transaction Inspector" })
      .click();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(inspectorPage).toBeVisible();
    await expect(
      inspectorPage.getByRole("heading", { name: "Transaction Inspector" })
    ).toBeVisible();
    await expect(
      primaryNav.getByRole("link", { name: "Transaction Inspector" })
    ).toHaveAttribute("aria-current", "page");
    await expect(inspectorPage.locator("#recent-analyses")).toHaveCount(0);
    await expect(
      inspectorPage.getByRole("heading", { name: "Verified example hashes" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Negative validation on Transaction Inspector
    await inspectorPage
      .getByRole("button", { name: "Analyze transaction" })
      .click();
    await expect(
      inspectorPage
        .locator('p[role="alert"]')
        .filter({ hasText: "Transaction hash is required." })
    ).toBeVisible();

    const hashInput = inspectorPage.getByRole("textbox", {
      name: "Transaction hash",
    });
    await hashInput.fill(
      "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7"
    );
    await inspectorPage
      .getByRole("button", { name: "Analyze transaction" })
      .click();
    await expect(
      inspectorPage.locator('p[role="alert"]').filter({ hasText: /strkey/i })
    ).toBeVisible();

    // Example hash filler + Mainnet SUCCESS (Soroban invocation, 46 diagnostics)
    await inspectorPage
      .getByRole("button", { name: "Fill hash & network" })
      .first()
      .click();
    await expect(hashInput).toHaveValue(TX_MAINNET_SUCCESS);
    await inspectorPage
      .getByRole("button", { name: "Analyze transaction" })
      .click();

    await expect(page).toHaveURL(
      new RegExp(`/transactions/mainnet/${TX_MAINNET_SUCCESS}$`)
    );
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(page.getByText("66,102,652")).toBeVisible();
    await expect(page.getByText("17,221 stroops")).toBeVisible();
    await expect(page.getByText("harvest", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Analyze another" }).first()
    ).toHaveAttribute("href", "/transactions");
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-success-analysis.png"),
      fullPage: true,
    });

    // Test copy button feedback
    const reportBtn = page.getByRole("button", { name: /Copy debug report/i });
    await reportBtn.click();
    await expect(
      page.getByRole("button", { name: /Report copied/i })
    ).toBeVisible();

    // Check Execution Trace tab
    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(
      page.getByRole("button", { name: /Diagnostic events \(46\)/i })
    ).toBeVisible();

    // Check Raw Data tab
    await page.getByRole("tab", { name: "Raw Data" }).click();
    await expect(page.getByText("getTransaction.response.json")).toBeVisible();
    await page.getByRole("tab", { name: "Result XDR" }).click();
    await expect(page.getByText("Raw Base64 XDR")).toBeVisible();

    // Check Guidance tab & AI MVP Coming soon card
    await page.getByRole("tab", { name: "Guidance" }).click();
    await expect(page.getByText("Deterministic", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "AI-powered insights" })
    ).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await expect(page.getByRole("button", { name: /Generate AI/i })).toHaveCount(
      0
    );

    // 3. Mainnet FAILED (Soroban invocation, 24 diagnostics)
    await page.goto(`/transactions/mainnet/${TX_MAINNET_FAILED}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("FAILED");
    await expect(page.getByText("66,102,659")).toBeVisible();
    await expect(page.getByText("write_prices", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })
    ).toBeVisible();

    // 4. Testnet SUCCESS (31 diagnostics)
    await page.goto(`/transactions/testnet/${TX_TESTNET_SUCCESS}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(page.getByText("6,356,323")).toBeVisible();
    await expect(page.getByText("trade", { exact: true })).toBeVisible();
    await expect(page.getByText("31 event(s) returned")).toBeVisible();

    // 5. Testnet FAILED (26 diagnostics) + screenshots
    await page.goto(`/transactions/testnet/${TX_TESTNET_FAILED}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("FAILED");
    await expect(page.getByText("6,354,483")).toBeVisible();
    await expect(
      page.getByText("update_price_feeds", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })
    ).toBeVisible();
    await expect(
      page.getByText(
        "Evidence: status, summary.resultCode, summary.operations, diagnostics.events[3]"
      )
    ).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-failed-analysis.png"),
      fullPage: true,
    });

    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(
      page.getByRole("button", { name: /Diagnostic events \(26\)/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Errors \/ warnings/i }).click();
    await expect(
      page
        .getByText(/trying to access contract data key outside of the footprint/i)
        .first()
    ).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-diagnostics.png"),
      fullPage: true,
    });

    // 6. Absent diagnostics & Wrong network (NOT_FOUND)
    await page.goto(`/transactions/mainnet/${TX_MAINNET_NO_DIAG}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(
      page
        .getByText("diagnosticEventsXdr was not provided by this RPC response")
        .first()
    ).toBeVisible();

    await page.goto(`/transactions/testnet/${TX_MAINNET_NO_DIAG}`);
    await expect(page.getByTestId("status-badge").first()).toContainText(
      "NOT FOUND"
    );
    await expect(
      page
        .getByRole("heading", {
          name: "Transaction not returned by this RPC node",
        })
        .first()
    ).toBeVisible();

    // 7. Error Reference, XDR Explorer, Settings
    await primaryNav.getByRole("link", { name: "Error Reference" }).click();
    await expect(page).toHaveURL(/\/error-reference$/);
    await page.getByLabel("Search Soroban error reference").fill("ExistingValue");
    await expect(
      page.getByRole("heading", { name: "Error(Auth, ExistingValue)" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await primaryNav.getByRole("link", { name: "XDR Explorer" }).click();
    await expect(page).toHaveURL(/\/xdr-explorer$/);
    await page.getByLabel("XDR Type").selectOption("ScVal");
    await page.getByLabel("Base64 XDR payload").fill("not-valid-base64!!!");
    await page.getByRole("button", { name: "Decode XDR" }).click();
    await expect(
      page.locator('p[role="alert"]').filter({ hasText: /invalid base64/i })
    ).toBeVisible();

    const validScVal = xdr.ScVal.scvSymbol("hello_soroban").toXdr("base64");
    await page.getByLabel("Base64 XDR payload").fill(validScVal);
    await page.getByRole("button", { name: "Decode XDR" }).click();
    await expect(page.getByText('"hello_soroban"')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-xdr-explorer.png"),
      fullPage: true,
    });

    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByText("https://mainnet.sorobanrpc.com")).toBeVisible();
    await expect(
      page.getByText("https://soroban-testnet.stellar.org")
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "AI-powered insights" })
    ).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await expect(page.getByText(/AI_API_KEY/)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    // 8. Re-inspect first Mainnet tx to verify deduplication (remains 6 total, moves to top)
    await page.goto(`/transactions/mainnet/${TX_MAINNET_SUCCESS}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");

    // 9. Dashboard preview caps at 5 rows and shows link to all 6 on /history
    await primaryNav.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      dashboard.locator("#recent-analyses table tbody tr")
    ).toHaveCount(5);
    await expect(
      dashboard.getByRole("link", { name: "View all (6)" })
    ).toBeVisible();
    await expect(
      dashboard.getByRole("heading", { name: "Session inspection summary" })
    ).toBeVisible();
    await expect(dashboard.getByText("Inspected").first()).toBeVisible();

    // Dashboard preview link navigates to all 6 on /history
    await dashboard.getByRole("link", { name: "View all (6)" }).click();
    await expect(page).toHaveURL(/\/history$/);

    // 10. Recent Analyses (/history): shows all 6, deduplicated on top, copy works, persists reload, open analysis, clear
    await expect(historyPage.getByText("Session-only · 6 / 20")).toBeVisible();
    await expect(historyPage.locator("table tbody tr")).toHaveCount(6);
    await expect(
      historyPage
        .locator("table tbody tr")
        .first()
        .getByRole("link")
        .first()
    ).toHaveAttribute(
      "href",
      `/transactions/mainnet/${TX_MAINNET_SUCCESS}`
    );

    const copyHashBtn = historyPage.getByRole("button", {
      name: `Copy hash ${TX_MAINNET_SUCCESS}`,
    });
    await copyHashBtn.click();
    await expect(copyHashBtn.locator("svg.text-success")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(TX_MAINNET_SUCCESS);

    await page.reload();
    await expect(historyPage.locator("table tbody tr")).toHaveCount(6);
    await expect(historyPage.getByText("Session-only · 6 / 20")).toBeVisible();

    // Open analysis from history
    await historyPage
      .getByRole("link", { name: `Open analysis for ${TX_MAINNET_SUCCESS}` })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/transactions/mainnet/${TX_MAINNET_SUCCESS}$`)
    );
    await expect(page.getByTestId("status-badge").first()).toBeVisible();

    // Clear history on /history
    await page.goto("/history");
    await historyPage.getByRole("button", { name: "Clear history" }).click();
    await expect(
      historyPage.getByText("No recent analyses in this session")
    ).toBeVisible();

    // Verify 20-entry cap and malformed JSON handling via sessionStorage on /history
    await page.evaluate(() => {
      sessionStorage.setItem("tracelens.sessionHistory.v1", "{malformed-json");
    });
    await page.reload();
    await expect(
      historyPage.getByText("No recent analyses in this session")
    ).toBeVisible();

    await page.evaluate(() => {
      const entries = Array.from({ length: 24 }, (_, i) => ({
        network: i % 2 === 0 ? "mainnet" : "testnet",
        hash: i.toString(16).padStart(2, "0").repeat(32),
        inspectedAt: `2026-01-01T00:00:${String(i).padStart(2, "0")}.000Z`,
        status: "SUCCESS",
        label: `cap-test-${i}`,
      }));
      sessionStorage.setItem(
        "tracelens.sessionHistory.v1",
        JSON.stringify(entries)
      );
    });
    await page.reload();
    await expect(historyPage.getByText("Session-only · 20 / 20")).toBeVisible();
    await expect(historyPage.locator("table tbody tr")).toHaveCount(20);

    await historyPage.getByRole("button", { name: "Clear history" }).click();
    await expect(
      historyPage.getByText("No recent analyses in this session")
    ).toBeVisible();

    // Verify expected vs unexpected diagnostics
    const unexpectedHttpErrors = diag.httpErrors.filter(
      (e) => !(e.url.includes("/api/xdr/decode") && e.status === 422)
    );
    const unexpectedConsoleErrors = diag.consoleErrors.filter(
      (msg) => !msg.includes("422 (Unprocessable Entity)")
    );
    const abortedPrefetches = diag.failedRequests.filter(
      (req) => req.includes("?_rsc=") && req.includes("net::ERR_ABORTED")
    );
    const unexpectedFailedRequests = diag.failedRequests.filter(
      (req) => !(req.includes("?_rsc=") && req.includes("net::ERR_ABORTED"))
    );

    console.log(
      "DESKTOP_DIAGNOSTICS:",
      JSON.stringify({
        expectedConsoleErrors: diag.consoleErrors.filter((msg) =>
          msg.includes("422 (Unprocessable Entity)")
        ),
        unexpectedConsoleErrors,
        consoleWarnings: diag.consoleWarnings,
        pageErrors: diag.pageErrors,
        abortedPrefetches,
        unexpectedFailedRequests,
        expectedHttpErrors: diag.httpErrors.filter(
          (e) => e.url.includes("/api/xdr/decode") && e.status === 422
        ),
        unexpectedHttpErrors,
      })
    );

    expect(unexpectedConsoleErrors).toEqual([]);
    expect(diag.pageErrors).toEqual([]);
    expect(unexpectedFailedRequests).toEqual([]);
    expect(unexpectedHttpErrors).toEqual([]);
  });
});

test.describe("TraceLens Mobile Verification (390x844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("verifies mobile drawer, separated pages, Mainnet & Testnet inspections, overflow, and Settings", async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);
    const dashboard = page.getByTestId("dashboard-page").filter({ visible: true });
    const inspectorPage = page
      .getByTestId("inspector-page")
      .filter({ visible: true });
    const historyPage = page.getByTestId("history-page").filter({ visible: true });
    const sidebar = page
      .getByRole("complementary", { name: "Sidebar" })
      .filter({ visible: true });
    const drawerNav = sidebar.getByRole("navigation", {
      name: "Primary navigation",
    });

    // 1. Mobile Dashboard & Drawer navigation to Transaction Inspector
    await page.goto("/");
    await expect(dashboard).toBeVisible();
    await expect(
      dashboard.getByRole("heading", { name: "TraceLens Overview" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-dashboard.png"),
      fullPage: true,
    });

    await page
      .getByRole("button", { name: "Open navigation" })
      .filter({ visible: true })
      .click();
    await expect(sidebar).toHaveClass(/translate-x-0/);
    await expect(
      drawerNav.getByRole("link", { name: "Dashboard" })
    ).toHaveAttribute("aria-current", "page");
    await drawerNav.getByRole("link", { name: "Transaction Inspector" }).click();

    await expect(page).toHaveURL(/\/transactions$/);
    await expect(inspectorPage).toBeVisible();
    await expect(sidebar).toHaveClass(/-translate-x-full/);
    await assertNoHorizontalOverflow(page);

    // 2. Mobile Mainnet SUCCESS submission from /transactions
    await inspectorPage.getByRole("radio", { name: "Mainnet" }).click();
    await inspectorPage
      .getByRole("textbox", { name: "Transaction hash" })
      .fill(TX_MAINNET_SUCCESS);
    await inspectorPage
      .getByRole("button", { name: "Analyze transaction" })
      .click();

    await expect(page).toHaveURL(
      new RegExp(`/transactions/mainnet/${TX_MAINNET_SUCCESS}$`)
    );
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(page.getByText("66,102,652")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-success-analysis.png"),
      fullPage: true,
    });

    // 3. Mobile Testnet FAILED inspection + Trace + Raw + Guidance
    await page.goto(`/transactions/testnet/${TX_TESTNET_FAILED}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("FAILED");
    await expect(page.getByText("6,354,483")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-failed-analysis.png"),
      fullPage: true,
    });

    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(
      page.getByRole("button", { name: /Diagnostic events \(26\)/i })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("tab", { name: "Raw Data" }).click();
    await expect(page.getByText("getTransaction.response.json")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("tab", { name: "Guidance" }).click();
    await expect(
      page.getByRole("heading", { name: "AI-powered insights" })
    ).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 4. Mobile Recent Analyses (/history) via drawer
    await page
      .getByRole("button", { name: "Open navigation" })
      .filter({ visible: true })
      .click();
    await expect(sidebar).toHaveClass(/translate-x-0/);
    await drawerNav.getByRole("link", { name: "Recent Analyses" }).click();
    await expect(page).toHaveURL(/\/history$/);
    await expect(historyPage).toBeVisible();
    await expect(sidebar).toHaveClass(/-translate-x-full/);
    await expect(historyPage.getByText("Session-only · 2 / 20")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 5. Mobile Settings via drawer navigation
    await page
      .getByRole("button", { name: "Open navigation" })
      .filter({ visible: true })
      .click();
    await expect(sidebar).toHaveClass(/translate-x-0/);
    await sidebar.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(
      page.getByRole("heading", { name: "Settings & Environment" })
    ).toBeVisible();
    await expect(page.getByText("2 recent analyses stored")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-settings.png"),
      fullPage: true,
    });

    console.log(
      "MOBILE_DIAGNOSTICS:",
      JSON.stringify({
        consoleErrors: diag.consoleErrors,
        consoleWarnings: diag.consoleWarnings,
        pageErrors: diag.pageErrors,
        failedRequests: diag.failedRequests,
        httpErrors: diag.httpErrors,
      })
    );

    expect(diag.consoleErrors).toEqual([]);
    expect(diag.pageErrors).toEqual([]);
    expect(diag.failedRequests).toEqual([]);
    expect(diag.httpErrors).toEqual([]);
  });
});
