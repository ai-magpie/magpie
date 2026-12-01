/**
 * 生产环境 CSP：静态站可用的最严格组合。
 * 元标签形式的 CSP 不支持 frame-ancestors / report-uri，GH Pages 也无法设响应头，
 * 因此点击劫持防护在本部署形态下无解——这一点写在这里，避免以后加一条无效指令。
 *
 * 为什么不用 Astro 7 内置的 security.csp：内置在渲染期计算哈希，而 404 的样式是
 * 构建后由 site-postprocess 内联的，内置能力覆盖不到；两套同时开启还会产生两个 CSP meta。
 * 自研注入在构建后统一计算，并由 check-dist 逐页校验（见 html-assets.ts）。
 *
 * 策略基线由 scripts/__tests__/csp.test.ts 锁定：放宽任何一条 directive 都会让测试失败。
 */
export const PRODUCTION_CSP =
  "default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'none'";
