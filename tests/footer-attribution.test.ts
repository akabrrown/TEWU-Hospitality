import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Footer Attribution & Policy Compliance", () => {
  it("includes 'Powered by Codey Dev' in both public footer and app shell", () => {
    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/ui/footer.tsx"),
      "utf8"
    );
    const shellSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/shell/app-shell.tsx"),
      "utf8"
    );
    expect(footerSrc).toContain("Powered by Codey Dev");
    expect(shellSrc).toContain("Powered by Codey Dev");
  });
});
