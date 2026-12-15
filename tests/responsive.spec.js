// Run with the app served (npm run dev) and Playwright browsers installed: npx playwright install chromium
import { test, expect } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:5173";
const VIEWPORTS = [
    ["phone", 360, 740],
    ["tablet", 768, 1024],
    ["laptop", 1280, 800],
];
const PUBLIC_PAGES = ["/", "/books", "/cart", "/login", "/info/faq", "/info/contact", "/info/returns"];

for (const [name, width, height] of VIEWPORTS) {
    for (const path of PUBLIC_PAGES) {
        test(`${path} has no horizontal overflow on ${name} (${width}px)`, async ({ page }) => {
            await page.setViewportSize({ width, height });
            await page.goto(`${BASE}${path}`);
            await page.waitForLoadState("networkidle");
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            expect(overflow).toBeLessThanOrEqual(0);
        });
    }
}

// Admin, POS and reports need a signed-in Firebase user. They can only be checked automatically once a Firebase
// Auth emulator (or test account) is wired in, so they are NOT covered here - see docs/TEST_PLAN.md for the manual list.
test.skip("admin / POS / reports overflow check (needs authenticated session)", async () => {});
