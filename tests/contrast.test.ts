import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

function luminance(hex: string) {
  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = parseInt(full.slice(i * 2, i * 2 + 2), 16) / 255;
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + weight * linear;
  }, 0);
}

test.each([":root", ".dark"])("%s text and focus contrast", (selector) => {
  const block = css.split(selector + " {")[1].split("}")[0];
  const colors = Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+):\s*#([0-9a-f]+);/gi), ([, name, hex]) => [name, luminance(hex)]),
  );
  for (const fg of ["text", "muted", "accent", "on-accent"]) {
    for (const bg of fg === "on-accent" ? ["accent"] : ["surface", "bg"]) {
      const pair = [colors[fg], colors[bg]];
      const ratio = (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
      expect(ratio, fg + " on " + bg).toBeGreaterThanOrEqual(4.5);
    }
  }
});
