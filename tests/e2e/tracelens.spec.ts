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
    diag.failedRequests.push(`${req.method()} ${req.url()} :: ${req.failure()?.errorText ?? "failed"}`);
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

  test("verifies dashboard, real Mainnet & Testnet inspections, negative cases, secondary screens, and session history", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const diag = attachDiagnostics(page);

    // 1. Dashboard empty & negative validation
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Transaction Inspector" })).toBeVisible();
    await expect(page.getByText("No recent analyses in this session")).toBeVisible();
    await expect(page.getByText(/connect wallet/i)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-dashboard.png"),
      fullPage: true,
    });

    // Empty hash validation
    await page.getByRole("button", { name: "Analyze transaction" }).click();
    await expect(
      page.locator('p[role="alert"]').filter({ hasText: "Transaction hash is required." })
    ).toBeVisible();

    // Invalid strkey hash validation
    const hashInput = page.getByRole("textbox", { name: "Transaction hash" });
    await hashInput.fill("GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7");
    await page.getByRole("button", { name: "Analyze transaction" }).click();
    await expect(
      page.locator('p[role="alert"]').filter({ hasText: /strkey/i })
    ).toBeVisible();

    // 2. Mainnet SUCCESS (Soroban invocation, 46 diagnostics)
    await page.getByRole("radio", { name: "Mainnet" }).click();
    await hashInput.fill(TX_MAINNET_SUCCESS);
    await page.getByRole("button", { name: "Analyze transaction" }).click();

    await expect(page).toHaveURL(new RegExp(`/transactions/mainnet/${TX_MAINNET_SUCCESS}$`));
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(page.getByText("66,102,652")).toBeVisible();
    await expect(page.getByText("17,221 stroops")).toBeVisible();
    await expect(page.getByText("harvest", { exact: true })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-success-analysis.png"),
      fullPage: true,
    });

    // Test copy button feedback
    const reportBtn = page.getByRole("button", { name: /Copy debug report/i });
    await reportBtn.click();
    await expect(page.getByRole("button", { name: /Report copied/i })).toBeVisible();

    // Check Execution Trace tab
    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(page.getByRole("button", { name: /Diagnostic events \(46\)/i })).toBeVisible();

    // Check Raw Data tab
    await page.getByRole("tab", { name: "Raw Data" }).click();
    await expect(page.getByText("getTransaction.response.json")).toBeVisible();
    await page.getByRole("tab", { name: "Result XDR" }).click();
    await expect(page.getByText("Raw Base64 XDR")).toBeVisible();

    // Check Guidance tab & AI MVP Coming soon card
    await page.getByRole("tab", { name: "Guidance" }).click();
    await expect(page.getByText("Deterministic", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "AI-powered insights" })).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await expect(page.getByRole("button", { name: /Generate AI/i })).toHaveCount(0);

    // 3. Mainnet FAILED (Soroban invocation, 24 diagnostics)
    await page.goto(`/transactions/mainnet/${TX_MAINNET_FAILED}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("FAILED");
    await expect(page.getByText("66,102,659")).toBeVisible();
    await expect(page.getByText("write_prices", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })).toBeVisible();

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
    await expect(page.getByText("update_price_feeds", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })).toBeVisible();
    await expect(page.getByText("Evidence: status, summary.resultCode, summary.operations, diagnostics.events[3]")).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-failed-analysis.png"),
      fullPage: true,
    });

    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(page.getByRole("button", { name: /Diagnostic events \(26\)/i })).toBeVisible();
    await page.getByRole("button", { name: /Errors \/ warnings/i }).click();
    await expect(page.getByText(/trying to access contract data key outside of the footprint/i).first()).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-diagnostics.png"),
      fullPage: true,
    });

    // 6. Absent diagnostics & Wrong network (NOT_FOUND)
    await page.goto(`/transactions/mainnet/${TX_MAINNET_NO_DIAG}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("SUCCESS");
    await expect(
      page.getByText("diagnosticEventsXdr was not provided by this RPC response").first()
    ).toBeVisible();

    await page.goto(`/transactions/testnet/${TX_MAINNET_NO_DIAG}`);
    await expect(page.getByTestId("status-badge").first()).toContainText("NOT FOUND");
    await expect(
      page.getByRole("heading", { name: "Transaction not returned by this RPC node" }).first()
    ).toBeVisible();

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });

    // 7. Transaction Inspector index, Error Reference, XDR Explorer, Settings
    await primaryNav.getByRole("link", { name: "Transaction Inspector" }).click();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.getByRole("heading", { name: "Inspect a Soroban transaction" })).toBeVisible();

    await primaryNav.getByRole("link", { name: "Error Reference" }).click();
    await expect(page).toHaveURL(/\/error-reference$/);
    await page.getByLabel("Search Soroban error reference").fill("ExistingValue");
    await expect(page.getByRole("heading", { name: "Error(Auth, ExistingValue)" })).toBeVisible();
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
    await expect(page.getByText("https://soroban-testnet.stellar.org")).toBeVisible();
    await expect(page.getByRole("heading", { name: "AI-powered insights" })).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await expect(page.getByText(/AI_API_KEY/)).toHaveCount(0);
    await assertNoHorizontalOverflow(page);

    // 8. Session history persistence across reload, reopen, and clear
    await primaryNav.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#recent-analyses table tbody tr")).toHaveCount(6);

    await page.reload();
    await expect(page.locator("#recent-analyses table tbody tr")).toHaveCount(6);

    // Reopen an entry from session history
    await page.locator("#recent-analyses table tbody tr").first().locator("a").first().click();
    await expect(page).toHaveURL(/\/transactions\/(mainnet|testnet)\/[0-9a-f]{64}$/);
    await expect(page.getByTestId("status-badge").first()).toBeVisible();

    // Clear history
    await page.goto("/");
    await page.getByRole("button", { name: "Clear history" }).click();
    await expect(page.getByText("No recent analyses in this session")).toBeVisible();

    // Verify expected vs unexpected diagnostics
    const unexpectedHttpErrors = diag.httpErrors.filter(
      (e) => !(e.url.includes("/api/xdr/decode") && e.status === 422)
    );
    const unexpectedConsoleErrors = diag.consoleErrors.filter(
      (msg) => !msg.includes("422 (Unprocessable Entity)")
    );

    console.log("DESKTOP_DIAGNOSTICS:", JSON.stringify({
      expectedConsoleErrors: diag.consoleErrors.filter((msg) =>
        msg.includes("422 (Unprocessable Entity)")
      ),
      unexpectedConsoleErrors,
      consoleWarnings: diag.consoleWarnings,
      pageErrors: diag.pageErrors,
      failedRequests: diag.failedRequests,
      expectedHttpErrors: diag.httpErrors.filter(
        (e) => e.url.includes("/api/xdr/decode") && e.status === 422
      ),
      unexpectedHttpErrors,
    }));

    expect(unexpectedConsoleErrors).toEqual([]);
    expect(diag.pageErrors).toEqual([]);
    expect(diag.failedRequests).toEqual([]);
    expect(unexpectedHttpErrors).toEqual([]);
  });
});

test.describe("TraceLens Mobile Verification (390x844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("verifies mobile drawer, Mainnet & Testnet inspections, overflow, and Settings", async ({
    page,
  }) => {
    const diag = attachDiagnostics(page);

    // 1. Mobile Dashboard & Drawer
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Transaction Inspector" })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-dashboard.png"),
      fullPage: true,
    });

    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("button", { name: "Close navigation" })).toBeVisible();
    await page.getByRole("button", { name: "Close navigation" }).click();

    // 2. Mobile Mainnet SUCCESS submission
    await page.getByRole("radio", { name: "Mainnet" }).click();
    await page.getByRole("textbox", { name: "Transaction hash" }).fill(TX_MAINNET_SUCCESS);
    await page.getByRole("button", { name: "Analyze transaction" }).click();

    await expect(page).toHaveURL(new RegExp(`/transactions/mainnet/${TX_MAINNET_SUCCESS}$`));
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
    await expect(page.getByRole("heading", { name: "Error(Storage, ExceededLimit)" })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-failed-analysis.png"),
      fullPage: true,
    });

    await page.getByRole("tab", { name: /Execution Trace/i }).click();
    await expect(page.getByRole("button", { name: /Diagnostic events \(26\)/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("tab", { name: "Raw Data" }).click();
    await expect(page.getByText("getTransaction.response.json")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("tab", { name: "Guidance" }).click();
    await expect(page.getByRole("heading", { name: "AI-powered insights" })).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 4. Mobile Settings via drawer navigation
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings & Environment" })).toBeVisible();
    await expect(page.getByText("2 recent analyses stored")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-settings.png"),
      fullPage: true,
    });

    console.log("MOBILE_DIAGNOSTICS:", JSON.stringify({
      consoleErrors: diag.consoleErrors,
      consoleWarnings: diag.consoleWarnings,
      pageErrors: diag.pageErrors,
      failedRequests: diag.failedRequests,
      httpErrors: diag.httpErrors,
    }));

    expect(diag.consoleErrors).toEqual([]);
    expect(diag.pageErrors).toEqual([]);
    expect(diag.failedRequests).toEqual([]);
    expect(diag.httpErrors).toEqual([]);
  });
});
