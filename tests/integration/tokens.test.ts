import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("apps/web/src/tokens.css", "utf8");

function luminance(token: string) {
  const hex = css.match(new RegExp(`--${token}: #([0-9a-f]{6});`, "i"))?.[1];
  if (!hex) throw new Error(`Missing color ${token}`);
  const channel = (offset: number) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

test.each(["text", "muted", "accent", "accent-bright", "success", "fault"])(
  "%s meets normal text contrast on both surfaces",
  (token) => {
    for (const surface of ["bg", "panel"]) {
      expect((luminance(token) + 0.05) / (luminance(surface) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  },
);
