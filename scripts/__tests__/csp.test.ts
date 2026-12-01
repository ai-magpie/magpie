import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTION_CSP } from "../../src/lib/csp.ts";

/* CSP 是安全控制：check-dist 只验证内联哈希齐全，发现不了策略被放宽。
   这里把基线钉死，任何放行面扩大都必须显式改这份清单，评审时能看见。 */
test("CSP 基线：仅保留站点实际需要的最小放行", () => {
  for (const directive of [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'none'"
  ]) {
    assert.ok(PRODUCTION_CSP.includes(directive), `CSP 缺少 ${directive}`);
  }
});

test("CSP 不得出现放宽关键字与外部源", () => {
  for (const banned of [
    "'unsafe-inline'",
    "'unsafe-eval'",
    "'unsafe-hashes'",
    "'strict-dynamic'",
    "*",
    "http:",
    "https:",
    "nonce-",
    "sha256"
  ]) {
    assert.ok(!PRODUCTION_CSP.includes(banned), `CSP 不应包含 ${banned}`);
  }
});
