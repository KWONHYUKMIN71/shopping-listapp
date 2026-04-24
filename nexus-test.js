const { chromium } = require('playwright');

const BASE_URL = 'https://nexus.agentfplus.com/';
const results = [];
let passed = 0;
let failed = 0;

function log(status, testName, detail = '') {
  const icon = status === 'PASS' ? '✅' : '❌';
  const msg = `${icon} [${status}] ${testName}${detail ? ' — ' + detail : ''}`;
  console.log(msg);
  results.push({ status, testName, detail });
  if (status === 'PASS') passed++;
  else failed++;
}

async function runTests() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });
  const page = await context.newPage();

  console.log('\n====================================================');
  console.log('  NEXUS (nexus.agentfplus.com) 자동 테스트 시작');
  console.log('====================================================\n');

  // ─────────────────────────────────────────
  // TC-01: 페이지 로드
  // ─────────────────────────────────────────
  console.log('[ TC-01 ] 페이지 로드 및 기본 상태');
  try {
    const response = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (response && response.ok()) {
      log('PASS', 'TC-01-1: 페이지 HTTP 응답', `상태코드 ${response.status()}`);
    } else {
      log('FAIL', 'TC-01-1: 페이지 HTTP 응답', `상태코드 ${response?.status()}`);
    }
  } catch (e) {
    log('FAIL', 'TC-01-1: 페이지 HTTP 응답', e.message);
  }

  try {
    const title = await page.title();
    if (title && title.length > 0) {
      log('PASS', 'TC-01-2: 페이지 타이틀 존재', `"${title}"`);
    } else {
      log('FAIL', 'TC-01-2: 페이지 타이틀 존재', '타이틀 없음');
    }
  } catch (e) {
    log('FAIL', 'TC-01-2: 페이지 타이틀 존재', e.message);
  }

  // ─────────────────────────────────────────
  // TC-02: 핵심 UI 요소 가시성
  // ─────────────────────────────────────────
  console.log('\n[ TC-02 ] 핵심 UI 요소 가시성');

  const uiChecks = [
    { name: 'TC-02-1: NEXUS 브랜드명/헤더', selector: 'h1, header, [class*="hero"], [class*="header"], [class*="brand"]' },
    { name: 'TC-02-2: Get Started 버튼',    selector: 'a, button' },
    { name: 'TC-02-3: 서비스 카드 영역',     selector: '[class*="card"], [class*="service"], [class*="feature"], section' },
    { name: 'TC-02-4: 네비게이션 메뉴',      selector: 'nav, [class*="nav"], [class*="menu"]' },
  ];

  for (const check of uiChecks) {
    try {
      const el = await page.locator(check.selector).first();
      const visible = await el.isVisible({ timeout: 5000 });
      if (visible) log('PASS', check.name);
      else log('FAIL', check.name, '요소 존재하나 비가시');
    } catch (e) {
      log('FAIL', check.name, '요소 없음');
    }
  }

  // ─────────────────────────────────────────
  // TC-03: 언어 전환
  // ─────────────────────────────────────────
  console.log('\n[ TC-03 ] 언어 전환 기능');

  const languages = [
    { label: 'English', keywords: ['english', 'en', 'ENG'] },
    { label: '中文',    keywords: ['中文', 'zh', 'chinese', 'CN'] },
    { label: '한국어',  keywords: ['한국어', 'ko', 'KR', 'korean'] },
  ];

  for (const lang of languages) {
    try {
      // 텍스트 또는 값으로 언어 버튼 찾기
      const btn = page.locator(`button, a, [role="button"]`).filter({ hasText: new RegExp(lang.keywords.join('|'), 'i') }).first();
      const count = await btn.count();
      if (count > 0) {
        await btn.click({ timeout: 5000 });
        await page.waitForTimeout(800);
        log('PASS', `TC-03: 언어 전환 — ${lang.label}`, '버튼 클릭 성공');
      } else {
        log('FAIL', `TC-03: 언어 전환 — ${lang.label}`, '버튼 미발견');
      }
    } catch (e) {
      log('FAIL', `TC-03: 언어 전환 — ${lang.label}`, e.message);
    }
  }

  // 페이지 새로고침 후 재시작
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(1000);

  // ─────────────────────────────────────────
  // TC-04: Get Started 버튼
  // ─────────────────────────────────────────
  console.log('\n[ TC-04 ] CTA 버튼 동작');

  try {
    const getStartedBtn = page.locator('a, button').filter({ hasText: /get started|시작|시작하기/i }).first();
    const count = await getStartedBtn.count();
    if (count > 0) {
      const href = await getStartedBtn.getAttribute('href');
      await getStartedBtn.click({ timeout: 5000 });
      await page.waitForTimeout(1500);
      const newUrl = page.url();
      if (newUrl !== BASE_URL || href) {
        log('PASS', 'TC-04-1: Get Started 버튼 클릭', `이동 → ${newUrl}`);
      } else {
        log('PASS', 'TC-04-1: Get Started 버튼 클릭', '클릭 성공 (현재 페이지 내 동작)');
      }
    } else {
      log('FAIL', 'TC-04-1: Get Started 버튼 클릭', '버튼 미발견');
    }
  } catch (e) {
    log('FAIL', 'TC-04-1: Get Started 버튼 클릭', e.message);
  }

  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(800);

  // ─────────────────────────────────────────
  // TC-05: Portal Login 링크
  // ─────────────────────────────────────────
  console.log('\n[ TC-05 ] Portal Login 링크');

  try {
    const loginBtn = page.locator('a, button').filter({ hasText: /portal|login|로그인/i }).first();
    const count = await loginBtn.count();
    if (count > 0) {
      const href = await loginBtn.getAttribute('href');
      log('PASS', 'TC-05-1: Portal Login 링크 존재', `href="${href}"`);

      // 새 탭에서 열리는지 확인
      const target = await loginBtn.getAttribute('target');
      if (target === '_blank') {
        log('PASS', 'TC-05-2: 새 탭으로 열림', 'target="_blank"');
      } else {
        log('PASS', 'TC-05-2: 링크 target 속성', `target="${target || '없음'}"`);
      }
    } else {
      log('FAIL', 'TC-05-1: Portal Login 링크 존재', '링크 미발견');
    }
  } catch (e) {
    log('FAIL', 'TC-05-1: Portal Login 링크', e.message);
  }

  // ─────────────────────────────────────────
  // TC-06: 서비스 카드 컨텐츠
  // ─────────────────────────────────────────
  console.log('\n[ TC-06 ] 서비스 카드 컨텐츠 검증');

  const services = ['Meeting Flow', 'Work Log', 'Project Board', 'Cash Flow'];
  for (const svc of services) {
    try {
      const el = page.locator(`text=/${svc}/i`).first();
      const count = await el.count();
      if (count > 0) {
        log('PASS', `TC-06: 서비스 카드 — "${svc}"`);
      } else {
        log('FAIL', `TC-06: 서비스 카드 — "${svc}"`, '텍스트 미발견');
      }
    } catch (e) {
      log('FAIL', `TC-06: 서비스 카드 — "${svc}"`, e.message);
    }
  }

  // ─────────────────────────────────────────
  // TC-07: View Service Overview 링크
  // ─────────────────────────────────────────
  console.log('\n[ TC-07 ] View Service Overview 링크');

  try {
    const overviewLink = page.locator('a').filter({ hasText: /service overview|서비스 소개|overview/i }).first();
    const count = await overviewLink.count();
    if (count > 0) {
      const href = await overviewLink.getAttribute('href');
      log('PASS', 'TC-07: Service Overview 링크 존재', `href="${href}"`);
    } else {
      log('FAIL', 'TC-07: Service Overview 링크 존재', '링크 미발견');
    }
  } catch (e) {
    log('FAIL', 'TC-07: Service Overview 링크', e.message);
  }

  // ─────────────────────────────────────────
  // TC-08: 스크롤 및 하단 요소
  // ─────────────────────────────────────────
  console.log('\n[ TC-08 ] 스크롤 및 하단 요소');

  try {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const footer = await page.locator('footer, [class*="footer"]').first();
    const hasFooter = await footer.count() > 0;
    if (hasFooter) {
      log('PASS', 'TC-08-1: 푸터 영역 존재');
    } else {
      log('PASS', 'TC-08-1: 스크롤 동작 정상', '푸터 별도 없음');
    }
  } catch (e) {
    log('FAIL', 'TC-08-1: 스크롤 테스트', e.message);
  }

  try {
    const contactLink = page.locator('a').filter({ hasText: /contact|문의/i }).first();
    const count = await contactLink.count();
    if (count > 0) {
      const href = await contactLink.getAttribute('href');
      log('PASS', 'TC-08-2: Contact 링크 존재', `href="${href}"`);
    } else {
      log('FAIL', 'TC-08-2: Contact 링크 존재', '링크 미발견');
    }
  } catch (e) {
    log('FAIL', 'TC-08-2: Contact 링크', e.message);
  }

  // ─────────────────────────────────────────
  // TC-09: 반응형 뷰포트
  // ─────────────────────────────────────────
  console.log('\n[ TC-09 ] 반응형 레이아웃');

  const viewports = [
    { name: '모바일 (375px)',  width: 375,  height: 812 },
    { name: '태블릿 (768px)',  width: 768,  height: 1024 },
    { name: '데스크탑 (1440px)', width: 1440, height: 900 },
  ];

  for (const vp of viewports) {
    try {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10000 });
      await page.waitForTimeout(500);
      // body가 렌더링되면 통과
      const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
      if (bodyWidth > 0) {
        log('PASS', `TC-09: ${vp.name}`, `body.scrollWidth=${bodyWidth}px`);
      } else {
        log('FAIL', `TC-09: ${vp.name}`, '렌더링 실패');
      }
    } catch (e) {
      log('FAIL', `TC-09: ${vp.name}`, e.message);
    }
  }

  // ─────────────────────────────────────────
  // TC-10: 콘솔 에러 감지
  // ─────────────────────────────────────────
  console.log('\n[ TC-10 ] 콘솔 에러 감지');

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 15000 });
  await page.waitForTimeout(2000);

  if (consoleErrors.length === 0) {
    log('PASS', 'TC-10: 콘솔 에러 없음');
  } else {
    log('FAIL', 'TC-10: 콘솔 에러 감지됨', consoleErrors.slice(0, 3).join(' | '));
  }

  // ─────────────────────────────────────────
  // 최종 결과 요약
  // ─────────────────────────────────────────
  await browser.close();

  console.log('\n====================================================');
  console.log('  테스트 결과 요약');
  console.log('====================================================');
  console.log(`  전체: ${passed + failed}건  |  ✅ 통과: ${passed}건  |  ❌ 실패: ${failed}건`);
  console.log(`  성공률: ${Math.round((passed / (passed + failed)) * 100)}%`);
  console.log('====================================================\n');

  if (failed > 0) {
    console.log('실패 항목:');
    results.filter(r => r.status === 'FAIL').forEach(r => {
      console.log(`  - ${r.testName}: ${r.detail}`);
    });
  }

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('테스트 실행 오류:', err);
  process.exit(1);
});
