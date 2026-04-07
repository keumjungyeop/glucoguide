/* ================================================================
   app.js — GlucoGuide 앱 코어
   초기화, 화면 전환, Eel 통신, 전역 상태 관리
   ================================================================ */

// ── 전역 상태 ────────────────────────────────────────────────────
const AppState = {
  user: null,           // UserContext 딕셔너리
  modeConfig: null,     // ModeSwitcher.get_config() 결과
  currentTab: 'home',   // 현재 활성 탭 ID
  disclaimerAccepted: false,  // 의료 면책 동의 여부
};

// Chart.js 인스턴스 보관 (중복 생성 방지)
const Charts = {
  daily: null,
  weekly: null,
  macro: null,
};

// ── 앱 초기화 ─────────────────────────────────────────────────────
/**
 * 앱 최초 진입점.
 * 면책 동의 확인 → 로그인 화면 또는 온보딩 분기
 */
async function initApp() {
  const accepted = localStorage.getItem('gg_disclaimer_accepted');
  if (accepted === 'true') {
    AppState.disclaimerAccepted = true;
    document.getElementById('disclaimerModal').classList.remove('open');
  } else {
    document.getElementById('disclaimerModal').classList.add('open');
    return;
  }

  await _routeToLogin();
}

/**
 * 로그인 화면 또는 온보딩으로 분기.
 * 기존 계정 있으면 로그인 화면, 없으면 온보딩.
 */
async function _routeToLogin() {
  try {
    const res = await eel.list_accounts()();
    const accounts = res.success ? res.data : [];

    if (accounts.length === 0) {
      // 계정 없음 → 바로 온보딩
      switchScreen('onboarding');
    } else {
      // 계정 있음 → 로그인 화면 + 계정 목록 렌더링
      _renderAccountList(accounts);
      switchScreen('loginScreen');
    }
  } catch (e) {
    console.error('계정 목록 오류:', e);
    switchScreen('onboarding');
  }
}

/**
 * 로그인 화면 계정 카드 목록 렌더링.
 * @param {Array} accounts - [{id, username}]
 */
function _renderAccountList(accounts) {
  const el = document.getElementById('account-list');
  if (!el || accounts.length === 0) return;

  el.innerHTML = `
    <p class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-2 px-1">
      계정 선택
    </p>
    <div class="flex gap-2 overflow-x-auto pb-1 mb-2">
      ${accounts.map(acc => `
        <button
          class="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-[var(--surface-2)]
                 border border-[var(--border)] shrink-0 active:scale-95 transition-transform"
          onclick="_quickSelectAccount('${acc.username}')"
        >
          <div class="w-12 h-12 rounded-full bg-[var(--accent-dim)] flex items-center
                      justify-center text-xl font-black text-[var(--accent)]">
            ${acc.username.slice(0,1).toUpperCase()}
          </div>
          <span class="text-xs font-semibold max-w-[64px] truncate">${acc.username}</span>
        </button>
      `).join('')}
    </div>
  `;
}

/**
 * 계정 카드 클릭 시 이름 자동 입력
 */
function _quickSelectAccount(username) {
  const nameEl = document.getElementById('login-name');
  const pwEl   = document.getElementById('login-pw');
  if (nameEl) nameEl.value = username;
  if (pwEl)   pwEl.focus();
}

/**
 * 로그인 폼 제출
 */
async function _submitLogin() {
  const username = document.getElementById('login-name')?.value?.trim();
  const password = document.getElementById('login-pw')?.value;

  if (!username) { showToast('이름을 입력해주세요.', 'warning'); return; }
  if (!password) { showToast('비밀번호를 입력해주세요.', 'warning'); return; }

  const btn = document.getElementById('login-btn');
  if (btn) { btn.disabled = true; btn.textContent = '로그인 중...'; }

  try {
    const res = await eel.login_user(username, password)();
    if (res.success) {
      AppState.user = res.data.profile;
      document.getElementById('login-pw').value = '';
      showToast(`환영해요, ${username}님! 👋`, 'success');
      await _initMainApp();
    } else {
      showToast(res.error || '로그인 실패', 'error');
    }
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔑 로그인'; }
  }
}

/**
 * 메인 앱 초기화.
 * 모드 설정 로드 → 테마/탭/홈 렌더링
 */
async function _initMainApp() {
  try {
    // 현재 사용자 모드의 UI 설정 가져오기
    const cfgRes = await eel.get_mode_config(AppState.user.user_type)();
    if (cfgRes.success) {
      AppState.modeConfig = cfgRes.data;
    }

    // 테마 색상 적용
    applyTheme(AppState.modeConfig?.theme_accent || '#10b981');

    // 하단 탭바 렌더링
    renderTabs(AppState.modeConfig?.tabs || [], 'tab-bar');

    // 헤더 업데이트
    _updateHeader();

    // 홈 탭 초기 렌더링
    await renderHome();

    // 메인 앱 화면으로 전환
    switchScreen('mainApp');

    // FAB 표시
    document.getElementById('fab-btn')?.classList.add('visible');

    // 알림 폴링 시작
    _startNotificationPolling();

  } catch (e) {
    console.error('메인 앱 초기화 오류:', e);
    showToast('앱 초기화 중 오류가 발생했습니다.', 'error');
  }
}

/**
 * 헤더 인사말 및 모드 배지 업데이트
 */
function _updateHeader() {
  const user = AppState.user;
  const cfg  = AppState.modeConfig;
  if (!user || !cfg) return;

  // 이름 인사말
  const greeting = document.getElementById('header-greeting');
  if (greeting) {
    const hour = new Date().getHours();
    const timeGreet = hour < 12 ? '좋은 아침이에요' : hour < 18 ? '안녕하세요' : '좋은 저녁이에요';
    greeting.textContent = `${timeGreet}, ${user.name}님 👋`;
  }

  // 모드 배지
  const badge = document.getElementById('header-mode-badge');
  if (badge) {
    badge.textContent = `${cfg.mode_icon} ${cfg.mode_label}`;
  }
}

// ── 면책 동의 ─────────────────────────────────────────────────────
/**
 * 의료 면책 동의 버튼 클릭 핸들러.
 * 로컬스토리지에 저장 후 앱 초기화 진행.
 */
async function acceptDisclaimer() {
  localStorage.setItem('gg_disclaimer_accepted', 'true');
  AppState.disclaimerAccepted = true;

  // 모달 닫기
  document.getElementById('disclaimerModal').classList.remove('open');

  await _routeToLogin();
}

// ── 온보딩 제출 ───────────────────────────────────────────────────
/**
 * 온보딩 폼 제출.
 * 폼 데이터 수집 + 전체 유효성 검사 → 백엔드 create_user() → 메인 전환
 */
async function submitOnboarding() {
  const getValue = id => document.getElementById(id)?.value?.trim();
  const getFloat = id => parseFloat(document.getElementById(id)?.value) || 0;
  const getInt   = id => parseInt(document.getElementById(id)?.value)   || 0;

  // 선택된 모드 카드
  const selectedMode = document.querySelector('.mode-card.selected');
  const userType = selectedMode?.dataset.mode || 'general';

  // ── 필수값 전체 검증 ──────────────────────────────────────────
  const name = getValue('ob-name');
  if (!name) { showToast('이름을 입력해주세요.', 'warning'); return; }

  const age = getInt('ob-age');
  if (!age || age < 1 || age > 150) {
    showToast('나이를 1~150 사이로 입력해주세요.', 'warning'); return;
  }

  const height_cm = getFloat('ob-height');
  if (!height_cm || height_cm < 50 || height_cm > 250) {
    showToast('키를 50~250cm 범위로 입력해주세요.', 'warning'); return;
  }

  const weight_kg = getFloat('ob-weight');
  if (!weight_kg || weight_kg < 10 || weight_kg > 300) {
    showToast('체중을 10~300kg 범위로 입력해주세요.', 'warning'); return;
  }

  // 비밀번호 검증
  const password  = document.getElementById('ob-pw')?.value;
  const password2 = document.getElementById('ob-pw2')?.value;
  if (!password || password.length < 4) {
    showToast('비밀번호를 4자 이상 입력해주세요.', 'warning'); return;
  }
  if (password !== password2) {
    showToast('비밀번호가 일치하지 않습니다.', 'warning'); return;
  }

  const profile = {
    name,
    age,
    gender:         getValue('ob-gender'),
    height_cm,
    weight_kg,
    activity_level: getValue('ob-activity'),
    user_type:      userType,
  };

  const btn = document.querySelector('#onboarding .btn-accent');
  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }

  try {
    const res = await eel.create_user(profile, password)();
    if (res.success) {
      AppState.user = res.data;
      showToast(`환영해요, ${name}님! 🎉`, 'success');
      await _initMainApp();
    } else {
      showToast(res.error || '계정 생성에 실패했습니다.', 'error');
    }
  } catch (e) {
    console.error('온보딩 오류:', e);
    showToast('오류가 발생했습니다.', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🚀 GlucoGuide 시작하기'; }
  }
}

// ── 화면 전환 ─────────────────────────────────────────────────────
/**
 * 지정 화면 ID를 활성화하고 나머지는 숨김.
 *
 * @param {string} screenId - 활성화할 .screen 요소의 ID
 */
function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach(el => {
    el.classList.toggle('active', el.id === screenId);
  });
}

// 계산기 계열 탭 ID → HTML 컨테이너 ID 매핑
// (diabetic→insulin, pre_diabetic→diet, general→nutrition 이지만 HTML은 tab-calculator 하나)
const CALC_TABS = new Set(['insulin', 'diet', 'nutrition']);

// ── 탭 전환 ───────────────────────────────────────────────────────
/**
 * 탭 버튼 및 컨텐츠 토글.
 * 각 탭 진입 시 해당 데이터 로드.
 *
 * @param {string} tabId - 전환할 탭 ID (mode_switcher tabs[].id 기준)
 */
async function switchTab(tabId) {
  AppState.currentTab = tabId;

  // 탭 버튼 활성화 토글
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  // 계산기 계열(insulin/diet/nutrition) → tab-calculator 컨테이너 사용
  const containerId = CALC_TABS.has(tabId) ? 'tab-calculator' : `tab-${tabId}`;

  // 탭 컨텐츠 표시/숨김
  document.querySelectorAll('.tab-content').forEach(panel => {
    panel.style.display = panel.id === containerId ? 'block' : 'none';
  });

  // 탭별 데이터 로드
  try {
    switch (tabId) {
      case 'home':
        await renderHome();
        break;
      case 'insulin':
      case 'diet':
      case 'nutrition':
        await renderCalcTab();  // async — await 필수
        break;
      case 'record':
        // 기록 탭은 정적 폼 — 별도 로드 없음
        break;
      case 'analysis':
        await renderAnalysis();
        break;
      case 'settings':
        renderSettingsPanel(AppState.user, 'tab-settings');
        break;
    }
  } catch (e) {
    console.error(`탭 로드 오류 (${tabId}):`, e);
  }
}

// ── 홈 렌더링 ─────────────────────────────────────────────────────
/**
 * 홈 탭 전체 렌더링.
 * 요약 카드 + CTA 버튼 + 일일 차트
 */
async function renderHome() {
  const cfg = AppState.modeConfig;
  if (!cfg) return;

  // 요약 카드 렌더링
  renderSummaryCards(cfg.summary_cards, 'summary-cards');

  // CTA 버튼 렌더링
  renderCTA(cfg.primary_cta, 'cta-container');

  // 일일 차트 초기화/업데이트
  await _refreshDailyChart();
}

/**
 * 일일 차트 데이터 갱신.
 * 혈당 또는 칼로리 7일 데이터
 */
async function _refreshDailyChart() {
  const user = AppState.user;
  if (!user) return;

  try {
    // 혈당 또는 식사 기록에서 7일 데이터 가져오기
    const table = user.user_type === 'diabetic' ? 'glucose' : 'meals';
    const histRes = await eel.get_history(table, 7)();
    const records = histRes.success ? histRes.data : [];

    // 차트 데이터 준비
    const labels = records.slice(0, 7).reverse().map(r =>
      formatDate(r.recorded_at)
    );
    const data = records.slice(0, 7).reverse().map(r =>
      user.user_type === 'diabetic' ? r.value : (r.calories || 0)
    );

    const canvas = document.getElementById('dailyChart');
    if (!canvas) return;

    if (Charts.daily) {
      updateDailyChart(Charts.daily, labels, data);
    } else {
      Charts.daily = initDailyChart('dailyChart', user.user_type);
      if (data.length > 0) updateDailyChart(Charts.daily, labels, data);
    }
  } catch (e) {
    console.error('일일 차트 로드 오류:', e);
  }
}

/**
 * 계산기 탭 렌더링 (모드별 분기).
 * renderNutritionPanel이 async이므로 async/await 사용.
 */
async function renderCalcTab() {
  const user = AppState.user;
  if (!user) return;

  const container = document.getElementById('calc-content');
  if (!container) return;

  switch (user.user_type) {
    case 'diabetic':
      renderInsulinCalcForm('calc-content');
      break;
    case 'pre_diabetic':
      renderSpikeCalcForm('calc-content');
      break;
    case 'general':
      await renderNutritionPanel('calc-content');  // async 함수 — await 필수
      break;
  }
}

/**
 * 분석 탭 렌더링
 */
async function renderAnalysis() {
  const user = AppState.user;
  if (!user) return;

  // BMI 카드
  renderBMICard(user.bmi, 'bmi-card');

  // 매크로 도넛 차트
  try {
    const macroRes = await eel.calc_macro_targets()();
    if (macroRes.success) {
      const m = macroRes.data;
      if (Charts.macro) Charts.macro.destroy();
      Charts.macro = createMacroDonut('macroChart', m.carbs_g, m.protein_g, m.fat_g);
    }
  } catch (e) {
    console.error('매크로 로드 오류:', e);
  }

  // 주간 혈당 차트
  try {
    const table = user.user_type === 'diabetic' ? 'glucose' : 'meals';
    const histRes = await eel.get_history(table, 7)();
    const records = histRes.success ? histRes.data : [];

    const labels = records.slice(0,7).reverse().map(r => formatDate(r.recorded_at));
    const values = records.slice(0,7).reverse().map(r =>
      user.user_type === 'diabetic' ? r.value : (r.calories || 0)
    );
    const label  = user.user_type === 'diabetic' ? '혈당 (mg/dL)' : '칼로리 (kcal)';

    if (Charts.weekly) Charts.weekly.destroy();
    Charts.weekly = createWeeklyBarChart('weeklyChart', labels, values, label);
  } catch (e) {
    console.error('주간 차트 로드 오류:', e);
  }
}

// ── 테마 적용 ─────────────────────────────────────────────────────
/**
 * CSS 변수 --accent / --accent-dim 동적 변경.
 * hex 색상에서 r,g,b 추출하여 rgba 생성.
 *
 * @param {string} hex - 6자리 hex 색상 (예: '#ef4444')
 */
function applyTheme(hex) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);

  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-dim', `rgba(${r},${g},${b},0.2)`);
}

// ── 토스트 알림 ───────────────────────────────────────────────────
/**
 * 하단 토스트 메시지 표시 (3초 후 자동 제거).
 *
 * @param {string} msg  - 표시할 메시지
 * @param {string} type - 'success' | 'warning' | 'error'
 */
function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  // 아이콘 선택
  const icons = { success: '✅', warning: '⚠️', error: '❌' };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] || '💬'}</span><span>${msg}</span>`;

  container.appendChild(toast);

  // 3초 후 DOM에서 제거
  setTimeout(() => toast.remove(), 3000);
}

// ── 유틸리티 함수 ─────────────────────────────────────────────────
/**
 * ISO 날짜문자열을 M/D 형식으로 변환.
 * @param {string} iso - ISO 8601 날짜 문자열
 * @returns {string} 'M/D' 형식
 */
function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * 숫자를 천단위 콤마 포맷으로 변환.
 * @param {number} n
 * @returns {string}
 */
function formatNumber(n) {
  return Number(n).toLocaleString('ko-KR');
}

// ── Eel 래퍼 함수 (try-catch 포함) ────────────────────────────────

/**
 * 혈당 저장
 * @param {number} value - 혈당 수치
 * @param {string} memo  - 메모
 */
async function saveGlucose(value, memo = '') {
  // 입력값 검증
  const num = parseFloat(value);
  if (!value || isNaN(num) || num < 20 || num > 600) {
    showToast('혈당 수치를 20~600 범위로 입력해주세요.', 'warning');
    return { success: false };
  }

  // 버튼 비활성화
  const btn = document.querySelector('#quick-glucose .btn');
  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }

  try {
    const res = await eel.log_glucose(num, memo)();
    if (res.success) {
      showToast('혈당이 기록됐습니다. 🩸', 'success');
      // 입력 필드 초기화
      const valEl = document.getElementById('log-glucose-val');
      if (valEl) valEl.value = '';
      await _refreshDailyChart();
    } else {
      showToast(res.error || '혈당 기록 실패', 'error');
    }
    return res;
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
    return { success: false };
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 혈당 저장'; }
  }
}

/**
 * 식사 저장
 * @param {object} data   - 식사 데이터 객체
 * @param {HTMLElement} [btn] - 호출한 버튼 (비활성화용)
 */
async function saveMeal(data, btn = null) {
  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }
  try {
    const res = await eel.log_meal(data)();
    if (res.success) {
      showToast('식사가 기록됐습니다. 🍽️', 'success');
    } else {
      showToast(res.error || '식사 기록 실패', 'error');
    }
    return res;
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
    return { success: false };
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 식단 저장'; }
  }
}

/**
 * 운동 저장
 * @param {object} data   - 운동 데이터 객체
 * @param {HTMLElement} [btn] - 호출한 버튼 (비활성화용)
 */
async function saveExercise(data, btn = null) {
  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }
  try {
    const res = await eel.log_exercise(data)();
    if (res.success) {
      showToast('운동이 기록됐습니다. 💪', 'success');
    } else {
      showToast(res.error || '운동 기록 실패', 'error');
    }
    return res;
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
    return { success: false };
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 운동 저장'; }
  }
}

/**
 * 인슐린 계산 실행.
 * 버튼 비활성화 → eel 호출 → 결과 렌더링 → 버튼 복원
 *
 * @param {number} carbs     - 탄수화물 (g)
 * @param {number} currentBg - 현재 혈당
 * @param {string} exercise  - 운동 강도
 */
async function runInsulinCalc(carbs, currentBg, exercise = 'none') {
  // 입력값 검증
  if (!carbs || isNaN(parseFloat(carbs))) {
    showToast('탄수화물(g)을 입력해주세요.', 'warning'); return;
  }
  if (!currentBg || isNaN(parseFloat(currentBg))) {
    showToast('현재 혈당을 입력해주세요.', 'warning'); return;
  }

  // 계산 버튼 비활성화
  const btn = document.getElementById('ins-calc-btn');
  if (btn) { btn.disabled = true; btn.textContent = '계산 중...'; }

  try {
    const res = await eel.calc_insulin_dose(
      parseFloat(carbs),
      parseFloat(currentBg),
      exercise
    )();
    if (res.success) {
      renderInsulinResult(res.data, 'insulin-result');
    } else {
      showToast(res.error || '인슐린 계산 실패', 'error');
    }
    return res;
  } catch (e) {
    showToast('계산 중 오류가 발생했습니다.', 'error');
    return { success: false };
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔢 계산하기'; }
  }
}

/**
 * 스파이크 위험도 계산 실행.
 * 버튼 비활성화 → eel 호출 → 결과 렌더링 → 버튼 복원
 *
 * @param {number} fastingBg  - 공복 혈당
 * @param {number} postMealBg - 식후 혈당
 * @param {string} gi         - GI 등급
 */
async function runSpikeCalc(fastingBg, postMealBg, gi = 'medium') {
  // 입력값 검증
  if (!fastingBg || isNaN(parseFloat(fastingBg))) {
    showToast('공복 혈당을 입력해주세요.', 'warning'); return;
  }
  if (!postMealBg || isNaN(parseFloat(postMealBg))) {
    showToast('식후 혈당을 입력해주세요.', 'warning'); return;
  }

  // 계산 버튼 비활성화
  const btn = document.getElementById('spk-calc-btn');
  if (btn) { btn.disabled = true; btn.textContent = '분석 중...'; }

  try {
    const res = await eel.calc_spike_risk(
      parseFloat(fastingBg),
      parseFloat(postMealBg),
      gi
    )();
    if (res.success) {
      renderSpikeResult(res.data, 'spike-result');
    } else {
      showToast(res.error || '위험도 계산 실패', 'error');
    }
    return res;
  } catch (e) {
    showToast('계산 중 오류가 발생했습니다.', 'error');
    return { success: false };
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔍 위험도 분석'; }
  }
}

/**
 * 기록 이력 조회
 * @param {string} table - 'glucose'|'meals'|'exercise'
 * @param {number} days  - 조회 일수
 */
async function loadHistory(table, days = 7) {
  try {
    const res = await eel.get_history(table, days)();
    return res.success ? res.data : [];
  } catch (e) {
    console.error('기록 조회 오류:', e);
    return [];
  }
}

// ── 로그아웃 / 비밀번호 변경 ────────────────────────────────────

/**
 * 로그아웃 확인 후 실행
 */
async function _confirmLogout() {
  if (!confirm('로그아웃 하시겠습니까?')) return;

  try {
    await eel.logout_user()();
  } catch (_) {}

  // 상태 초기화
  AppState.user       = null;
  AppState.modeConfig = null;
  AppState.currentTab = 'home';

  // FAB 숨기기
  document.getElementById('fab-btn')?.classList.remove('visible');

  // 차트 초기화
  Object.keys(Charts).forEach(k => {
    if (Charts[k]) { Charts[k].destroy(); Charts[k] = null; }
  });

  // 로그인 화면으로
  await _routeToLogin();
  showToast('로그아웃 됐습니다.', 'success');
}

/**
 * 비밀번호 변경 모달 표시 (인라인 prompt 방식)
 */
async function _showChangePwModal() {
  const oldPw = prompt('현재 비밀번호를 입력하세요:');
  if (!oldPw) return;

  const newPw = prompt('새 비밀번호를 입력하세요 (4자 이상):');
  if (!newPw) return;

  const newPw2 = prompt('새 비밀번호를 다시 입력하세요:');
  if (newPw !== newPw2) { showToast('새 비밀번호가 일치하지 않습니다.', 'warning'); return; }

  try {
    const res = await eel.change_password(oldPw, newPw)();
    if (res.success) {
      showToast('비밀번호가 변경됐습니다. 🔑', 'success');
    } else {
      showToast(res.error || '변경 실패', 'error');
    }
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
  }
}

// ── FAB + 바텀시트 ───────────────────────────────────────────────

/**
 * FAB 클릭 → 시트 열기/닫기 토글
 */
function toggleFABSheet() {
  const sheet = document.getElementById('bottom-sheet');
  if (sheet.classList.contains('open')) {
    closeFABSheet();
  } else {
    openFABSheet();
  }
}

/**
 * 바텀시트 열기
 */
function openFABSheet() {
  document.getElementById('bottom-sheet').classList.add('open');
  document.getElementById('sheet-backdrop').classList.add('open');
  document.getElementById('fab-btn').classList.add('open');
}

/**
 * 바텀시트 닫기
 */
function closeFABSheet() {
  document.getElementById('bottom-sheet').classList.remove('open');
  document.getElementById('sheet-backdrop').classList.remove('open');
  document.getElementById('fab-btn').classList.remove('open');
}

/**
 * 바텀시트 내 탭 전환
 * @param {string} panelId - 'sh-glucose' | 'sh-meal' | 'sh-exercise'
 */
function switchSheetTab(panelId) {
  // 패널 토글
  document.querySelectorAll('.sheet-panel').forEach(p => {
    p.classList.toggle('active', p.id === panelId);
  });
  // 탭 버튼 토글
  document.querySelectorAll('.sheet-tab-btn').forEach((btn, i) => {
    const panels = ['sh-glucose', 'sh-meal', 'sh-exercise'];
    btn.classList.toggle('active', panels[i] === panelId);
  });
}

/**
 * 바텀시트: 혈당 저장
 * @param {HTMLElement} btn
 */
async function _sheetSaveGlucose(btn) {
  const val  = document.getElementById('sh-bg-val')?.value;
  const memo = document.getElementById('sh-bg-memo')?.value || '공복';

  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }
  try {
    const res = await saveGlucose(val, memo);
    if (res?.success) {
      document.getElementById('sh-bg-val').value = '';
      closeFABSheet();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 혈당 저장'; }
  }
}

/**
 * 바텀시트: 식사 저장
 * @param {HTMLElement} btn
 */
async function _sheetSaveMeal(btn) {
  const name = document.getElementById('sh-meal-name')?.value?.trim();
  if (!name) { showToast('음식 이름을 입력해주세요.', 'warning'); return; }

  const carbs   = parseFloat(document.getElementById('sh-meal-carbs')?.value) || 0;
  const gi      = document.getElementById('sh-meal-gi')?.value || 'medium';

  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }
  try {
    const res = await saveMeal({ name, carbs_g: carbs, protein_g: 0, fat_g: 0, calories: 0, gi_level: gi }, btn);
    if (res?.success) {
      document.getElementById('sh-meal-name').value  = '';
      document.getElementById('sh-meal-carbs').value = '';
      closeFABSheet();
      // 식사 후 알림 매니저에 이벤트 전달
      try { await eel.notify_meal_logged()(); } catch(_) {}
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 식사 저장'; }
  }
}

/**
 * 바텀시트: 운동 저장
 * @param {HTMLElement} btn
 */
async function _sheetSaveExercise(btn) {
  const type     = document.getElementById('sh-ex-type')?.value?.trim();
  if (!type) { showToast('운동 종류를 입력해주세요.', 'warning'); return; }

  const duration  = parseInt(document.getElementById('sh-ex-duration')?.value) || 0;
  if (duration < 1) { showToast('운동 시간을 입력해주세요.', 'warning'); return; }

  const intensity = document.getElementById('sh-ex-intensity')?.value || 'moderate';

  if (btn) { btn.disabled = true; btn.textContent = '저장 중...'; }
  try {
    const res = await saveExercise({ type, duration_min: duration, intensity }, btn);
    if (res?.success) {
      document.getElementById('sh-ex-type').value     = '';
      document.getElementById('sh-ex-duration').value = '';
      closeFABSheet();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 운동 저장'; }
  }
}

// ── AI 식단 분석 ─────────────────────────────────────────────────

/**
 * AI 식단 추천 분석 실행 → renderDietAdvice() 호출
 * @param {HTMLElement} btn
 */
async function runDietAnalysis(btn) {
  if (btn) { btn.disabled = true; btn.textContent = '🤖 분석 중...'; }
  const resultEl = document.getElementById('diet-advice-result');
  if (resultEl) {
    resultEl.innerHTML = `<div class="skeleton h-32 mb-3"></div><div class="skeleton h-24"></div>`;
  }

  try {
    const res = await eel.get_diet_advice()();
    if (res.success) {
      renderDietAdvice(res.data, 'diet-advice-result');
    } else {
      showToast(res.error || '분석 실패', 'error');
      if (resultEl) resultEl.innerHTML = '';
    }
  } catch (e) {
    showToast('분석 중 오류가 발생했습니다.', 'error');
    if (resultEl) resultEl.innerHTML = '';
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🤖 AI 식단 분석 실행'; }
  }
}

// ── 알림 폴링 ────────────────────────────────────────────────────

/**
 * 30초마다 백엔드에서 미발송 알림 조회 → 브라우저 Notification API 발송
 */
function _startNotificationPolling() {
  // 브라우저 알림 권한 요청
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  setInterval(async () => {
    try {
      const res = await eel.get_pending_notifications()();
      if (!res.success) return;

      for (const notif of res.data) {
        if (Notification.permission === 'granted') {
          new Notification(notif.title, {
            body: notif.body,
            icon: '/favicon.ico',
            tag:  notif.type,   // 같은 type은 중복 표시 방지
          });
        } else {
          // 권한 없을 때 토스트로 대체
          showToast(`${notif.title} — ${notif.body.slice(0, 40)}...`, 'warning');
        }
      }
    } catch (_) { /* 백엔드 미연결 시 무시 */ }
  }, 30_000);
}

// ── 앱 시작점 ─────────────────────────────────────────────────────
window.onload = initApp;
