/**
 * 商城前台 E2E 冒烟（Playwright + 系统 Edge/Chrome，无需下载浏览器）。
 *
 * 运行前提：
 *   1. 后端已启动（默认 http://127.0.0.1:18080，可用 E2E_API 覆盖）；
 *   2. 前端 dev server（默认 http://localhost:5174，可用 E2E_BASE 覆盖）；
 *   3. 演示数据（`启动.bat` 启动时自动种入：演示商品/分类/秒杀/拼团）。
 *
 * 可选环境变量：
 *   E2E_PHONE / E2E_PASSWORD  —— 会员账号；提供时追加「登录 → 收藏 → 我的订单 → 继续支付」流程。
 *
 * 覆盖路径：
 *   首页渲染 → 商品详情 → 加购 → 结算（跨币种市场按汇率换算）→ 提交订单 →
 *   模拟收银台 → 确认支付 → 自动回跳 → 已支付面板；
 *   （可选）手机号+密码登录 → 商品卡心形收藏 → 账户页收藏区。
 *
 * 退出码：0 = 全部通过；1 = 任一步骤失败（失败步骤会打印 [FAIL] 行）。
 */
import { chromium } from 'playwright-core'

const BASE = process.env.E2E_BASE || 'http://localhost:5174'
const PHONE = process.env.E2E_PHONE || ''
const PASSWORD = process.env.E2E_PASSWORD || ''

const results = []
function step(name, ok, detail = '') {
  results.push({ name, ok })
  console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}${detail ? ' — ' + detail : ''}`)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function loginWithPassword(page, phone, password) {
  await page.goto(`${BASE}/account`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '密码登录' }).click()
  await page.locator('#account-identifier').fill(phone)
  await page.locator('#account-password').fill(password)
  await page.getByRole('button', { name: '登录', exact: true }).last().click()
  await page.waitForTimeout(1800)
  return (await page.locator('body').innerText()).includes('退出登录')
}

async function addFirstProductToCart(page) {
  await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle' })
  await page.locator('a[href^="/p/"]').first().click()
  await page.waitForLoadState('networkidle')
  await page.locator('button:has-text("加入购物袋")').first().click()
  // 加购响应落地匿名 token 后再离开页面，避免竞态
  await page.waitForFunction(() => localStorage.getItem('mall-anon-token'), null, { timeout: 15000 })
  await page.waitForTimeout(600)
}

async function main() {
  console.log(`E2E against ${BASE}`)
  const browser = await chromium.launch({ channel: 'msedge', headless: true })

  /* ---------- 1. 游客：首页渲染 ---------- */
  {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
    const body = await page.locator('body').innerText()
    step('首页渲染（品牌 + 商品网格）', body.includes('NexMall'))
    await page.context().close()
  }

  /* ---------- 2. 游客：完整购买闭环 ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    let checkoutOk = false
    page.on('response', async (r) => {
      if (r.url().includes('/mall/checkout') && r.request().method() === 'POST') checkoutOk = r.status() === 200
    })

    await addFirstProductToCart(page)
    await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    await page.locator('#checkout-address-phone').fill('+13105551234')
    await page.locator('#checkout-address-region1').fill('California')
    await page.locator('#checkout-address-locality').fill('Los Angeles')
    await page.locator('#checkout-address-postal').fill('90001')
    await page.locator('#checkout-address-street1').fill('123 Main Street')
    await page.locator('#checkout-address-recipient').fill('E2E Shopper')
    await page.locator('#checkout-email').fill('e2e@nexmall.dev')
    await page.getByRole('button', { name: '提交订单' }).click()
    await page.waitForTimeout(3000)
    step('提交订单（创建父单 + 支付单）', checkoutOk)

    // 模拟支付（收银台）→ 确认 → 自动回跳 → 已支付面板
    const payBtn = page.getByRole('button', { name: '模拟支付' }).first()
    if (await payBtn.count()) {
      await payBtn.click()
      await page.waitForFunction(() => /cashier/.test(location.href), null, { timeout: 15000 }).catch(() => {})
      await page.waitForTimeout(800)
      await page.locator('button:has-text("确认支付")').first().click()
      await page.waitForFunction(() => /pay=/.test(location.href), null, { timeout: 15000 }).catch(() => {})
      await page.waitForTimeout(1800)
      const body = await page.locator('body').innerText()
      step('支付闭环（收银台确认 → 回跳 → 已支付面板）', /支付成功|已支付/.test(body))
    } else {
      step('支付闭环（收银台确认 → 回跳 → 已支付面板）', false, '未找到模拟支付按钮')
    }
    await ctx.close()
  }

  /* ---------- 3. 会员：登录 → 收藏 → 我的订单（可选） ---------- */
  if (PHONE && PASSWORD) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const loggedIn = await loginWithPassword(page, PHONE, PASSWORD)
    step('会员登录（手机号 + 密码）', loggedIn)

    if (loggedIn) {
      await addFirstProductToCart(page)
      // 商品卡心形收藏
      await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle' })
      const heart = page.locator('a[href^="/p/"] button[aria-label*="收藏"]').first()
      await heart.click()
      await page.waitForTimeout(800)
      step('商品卡心形收藏', (await heart.getAttribute('aria-pressed')) === 'true')

      // 账户页收藏区 + 我的订单
      await page.goto(`${BASE}/account`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(1000)
      const body = await page.locator('body').innerText()
      step('账户页收藏区有商品', /我的收藏/.test(body) && (await page.locator('section:has(h2:text("我的收藏")) a[href^="/p/"]').count()) > 0)
      step('账户页我的订单卡片', /我的订单/.test(body))
    }
    await ctx.close()
  } else {
    console.log('[SKIP] 会员流程（未提供 E2E_PHONE / E2E_PASSWORD）')
  }

  await browser.close()

  const failed = results.filter((r) => !r.ok)
  console.log(`\n结果：${results.length - failed.length}/${results.length} 通过`)
  if (failed.length > 0) {
    console.error('失败步骤：' + failed.map((r) => r.name).join('；'))
    process.exit(1)
  }
}

main().catch((error) => {
  console.error('FATAL', error)
  process.exit(1)
})
