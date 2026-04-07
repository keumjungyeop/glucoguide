/* ================================================================
   ui.js — GlucoGuide 동적 UI 렌더링
   각 화면/컴포넌트를 JS로 생성하여 DOM에 주입
   ================================================================ */

// ── 요약 카드 (2×2 그리드) ───────────────────────────────────────
/**
 * 모드별 요약 카드 4개를 2×2 그리드로 렌더링.
 * 각 카드: 아이콘 / 라벨 / 값(--) / 단위
 *
 * @param {Array}  cards       - ModeSwitcher summary_cards 배열
 * @param {string} containerId - 삽입할 컨테이너 ID
 */
function renderSummaryCards(cards, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = `
    <div class="grid grid-cols-2 gap-3 mb-4">
      ${cards.map(card => `
        <div class="glow-card" id="card-${card.id}">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xl">${card.icon}</span>
            <span class="text-xs text-[var(--text-muted)]">${card.unit}</span>
          </div>
          <div class="text-2xl font-black tracking-tight text-[var(--accent)]" id="val-${card.id}">--</div>
          <div class="text-xs text-[var(--text-secondary)] mt-1">${card.label}</div>
        </div>
      `).join('')}
    </div>
  `;
}

/**
 * 특정 카드의 값만 업데이트 (전체 재렌더링 없이).
 *
 * @param {string} cardId - summary_card의 id
 * @param {string|number} value - 표시할 값
 */
function updateCardValue(cardId, value) {
  const el = document.getElementById(`val-${cardId}`);
  if (el) el.textContent = value;
}

// ── CTA 버튼 ─────────────────────────────────────────────────────
/**
 * 모드별 주요 행동 유도(CTA) 버튼 렌더링.
 * style에 따라 danger/warning/success 색상 적용.
 *
 * @param {object} ctaConfig   - {label, action, style}
 * @param {string} containerId - 삽입할 컨테이너 ID
 */
function renderCTA(ctaConfig, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // style → Tailwind 색상 클래스 매핑
  const styleMap = {
    danger:  'btn-danger',
    warning: 'btn-warning',
    success: 'btn-success',
  };
  const btnClass = styleMap[ctaConfig.style] || 'btn-accent';

  el.innerHTML = `
    <button
      class="btn ${btnClass} cta-pulse mb-4 text-base"
      onclick="${ctaConfig.action}()"
    >
      ${ctaConfig.label}
    </button>
  `;
}

// ── 하단 탭바 ─────────────────────────────────────────────────────
/**
 * 하단 탭바 버튼 동적 생성.
 * inline SVG 아이콘 사용 (탭 ID별 분기).
 *
 * @param {Array}  tabs        - ModeSwitcher tabs 배열 [{id,label,icon}]
 * @param {string} containerId - 삽입할 컨테이너 ID
 */
function renderTabs(tabs, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = tabs.map(tab => `
    <button
      class="tab-btn ${tab.id === AppState.currentTab ? 'active' : ''}"
      data-tab="${tab.id}"
      onclick="switchTab('${tab.id}')"
    >
      ${_getTabSVG(tab.id)}
      <span>${tab.label}</span>
    </button>
  `).join('');
}

/**
 * 탭 ID에 해당하는 inline SVG 아이콘 반환.
 *
 * @param {string} tabId
 * @returns {string} SVG HTML 문자열
 */
function _getTabSVG(tabId) {
  const icons = {
    // 홈 — 집 모양
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 9.5L12 3l9 6.5V21a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/><path d="M9 22V12h6v10"/>
    </svg>`,
    // 인슐린/계산기 — 주사기
    insulin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 2l4 4-9.5 9.5-4-4L18 2z"/><path d="M5 14l-3 5 5-3"/><line x1="14" y1="10" x2="10" y2="14"/>
    </svg>`,
    // 식단 — 사과
    diet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2a4 4 0 014 4v1H8V6a4 4 0 014-4z"/><path d="M5 7h14l-1.5 10.5A2 2 0 0115.5 19h-7a2 2 0 01-2-1.5L5 7z"/>
    </svg>`,
    // 영양 — 잎사귀
    nutrition: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2C6.5 2 2 6.5 2 12a10 10 0 0010 10 10 10 0 000-20z"/><path d="M12 2v20M2 12h20"/>
    </svg>`,
    // 기록 — 연필
    record: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>`,
    // 분석 — 막대 차트
    analysis: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="18" y="3" width="4" height="18" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="2" y="13" width="4" height="8" rx="1"/>
    </svg>`,
    // 설정 — 톱니바퀴
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>`,
  };
  return icons[tabId] || icons.home;
}

// ── 인슐린 계산 폼 ────────────────────────────────────────────────
/**
 * 인슐린 용량 계산 폼 렌더링 (당뇨인 모드 전용).
 * 탄수화물 / 현재 혈당 / 운동 강도 입력 + 결과 영역
 *
 * @param {string} containerId
 */
function renderInsulinCalcForm(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const user = AppState.user;
  el.innerHTML = `
    <div class="glow-card mb-4">
      <h2 class="text-base font-bold mb-4">💉 인슐린 용량 계산</h2>
      <p class="text-xs text-[var(--text-muted)] mb-4">⚠️ 이 결과는 참고용이며 의료 전문가의 처방을 대체하지 않습니다.</p>

      <div class="space-y-3">
        <div>
          <label for="ins-carbs">탄수화물 (g)</label>
          <input type="number" id="ins-carbs" placeholder="예: 60" min="0" max="500">
        </div>
        <div>
          <label for="ins-bg">현재 혈당 (mg/dL)</label>
          <input type="number" id="ins-bg" placeholder="예: 180" min="40" max="600">
        </div>
        <div>
          <label for="ins-target">목표 혈당 (mg/dL)</label>
          <input type="number" id="ins-target" value="${user?.target_bg || 120}" min="70" max="200">
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="ins-cir">CIR</label>
            <input type="number" id="ins-cir" value="${user?.cir || 10}" min="1" max="50" step="0.5">
          </div>
          <div>
            <label for="ins-isf">ISF</label>
            <input type="number" id="ins-isf" value="${user?.isf || 50}" min="10" max="200" step="1">
          </div>
        </div>
        <div>
          <label for="ins-exercise">운동 강도</label>
          <select id="ins-exercise">
            <option value="none">없음</option>
            <option value="light">가벼운 운동 (−10%)</option>
            <option value="moderate">중간 강도 (−25%)</option>
            <option value="intense">고강도 운동 (−50%)</option>
          </select>
        </div>
      </div>

      <!-- id 지정 → app.js에서 disabled 제어 -->
      <button
        id="ins-calc-btn"
        class="btn btn-danger mt-4"
        onclick="runInsulinCalc(
          document.getElementById('ins-carbs').value,
          document.getElementById('ins-bg').value,
          document.getElementById('ins-exercise').value
        )"
      >
        🔢 계산하기
      </button>
    </div>

    <!-- 결과 영역 -->
    <div id="insulin-result"></div>
  `;
}

/**
 * 인슐린 계산 결과 카드 렌더링.
 *
 * @param {object} result      - HealthEngine.calc_insulin() 결과
 * @param {string} containerId
 */
function renderInsulinResult(result, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // 경고 배너 HTML
  const warningHtml = result.warning
    ? `<div class="rounded-xl p-3 mb-4 text-sm font-medium"
          style="background:rgba(239,68,68,0.15);color:var(--danger);border:1px solid rgba(239,68,68,0.3)">
          ${result.warning}
        </div>`
    : '';

  el.innerHTML = `
    ${warningHtml}
    <div class="glow-card highlighted">
      <h3 class="text-sm font-bold text-[var(--text-secondary)] mb-3">📊 계산 결과</h3>
      <div class="result-grid mb-4">
        <div class="result-item">
          <div class="val">${result.meal_dose}</div>
          <div class="lbl">식사 인슐린</div>
        </div>
        <div class="result-item">
          <div class="val">${result.correction}</div>
          <div class="lbl">교정 인슐린</div>
        </div>
        <div class="result-item">
          <div class="val" style="color:var(--warning)">−${result.exercise_adj}</div>
          <div class="lbl">운동 감량</div>
        </div>
        <div class="result-item" style="grid-column:span 2">
          <div class="val text-3xl" style="color:var(--danger)">${result.total} units</div>
          <div class="lbl font-bold">최종 투여량</div>
        </div>
      </div>
      <p class="text-xs text-[var(--text-muted)] text-center mb-3">
        운동 감량 ${(result.reduction_pct * 100).toFixed(0)}% 적용됨
      </p>
    </div>

    <!-- 의료 면책 — 인슐린 결과 항상 고정 표시 -->
    <div class="rounded-xl p-3 mt-3"
         style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2)">
      <p class="text-xs text-center" style="color:var(--danger)">
        ⚕️ <strong>참고용 수치입니다.</strong>
        실제 인슐린 투여량은 반드시 담당 의료진과 상의하여 결정하세요.
        응급 시 <strong>119</strong>에 연락하세요.
      </p>
    </div>
  `;
}

// ── 스파이크 위험도 폼 ────────────────────────────────────────────
/**
 * 혈당 스파이크 위험도 계산 폼 (당뇨 위험군 모드).
 *
 * @param {string} containerId
 */
function renderSpikeCalcForm(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = `
    <div class="glow-card mb-4">
      <h2 class="text-base font-bold mb-4">📈 혈당 스파이크 위험도</h2>

      <div class="space-y-3">
        <div>
          <label for="spk-fasting">공복 혈당 (mg/dL)</label>
          <input type="number" id="spk-fasting" placeholder="예: 95" min="60" max="200">
        </div>
        <div>
          <label for="spk-post">식후 2시간 혈당 (mg/dL)</label>
          <input type="number" id="spk-post" placeholder="예: 165" min="60" max="400">
        </div>
        <div>
          <label for="spk-gi">식사 GI 등급</label>
          <select id="spk-gi">
            <option value="low">저GI (오트밀, 콩류, 채소)</option>
            <option value="medium" selected>중GI (현미, 고구마, 과일)</option>
            <option value="high">고GI (흰쌀, 빵, 설탕, 과자)</option>
          </select>
        </div>
      </div>

      <!-- id 지정 → app.js에서 disabled 제어 -->
      <button
        id="spk-calc-btn"
        class="btn btn-warning mt-4"
        onclick="runSpikeCalc(
          document.getElementById('spk-fasting').value,
          document.getElementById('spk-post').value,
          document.getElementById('spk-gi').value
        )"
      >
        🔍 위험도 분석
      </button>
    </div>

    <div id="spike-result"></div>
  `;
}

/**
 * 스파이크 위험도 결과 렌더링.
 * 색상 게이지 바 + 골든타임 카드 포함.
 *
 * @param {object} result      - HealthEngine.calc_spike_risk() 결과
 * @param {string} containerId
 */
function renderSpikeResult(result, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // 등급별 색상
  const gradeColor = {
    normal:  'var(--success)',
    caution: 'var(--warning)',
    danger:  'var(--danger)',
  }[result.grade] || 'var(--accent)';

  el.innerHTML = `
    <div class="glow-card highlighted mb-3">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-[var(--text-secondary)]">위험도 분석</h3>
        <span class="badge" style="background:${gradeColor}22;color:${gradeColor}">
          ${result.grade_label}
        </span>
      </div>

      <!-- 게이지 바 -->
      <div class="gauge-track mb-2">
        <div class="gauge-fill" style="width:${result.risk_pct}%;background:${gradeColor}"></div>
      </div>
      <div class="flex justify-between text-xs text-[var(--text-muted)] mb-4">
        <span>안전</span>
        <span class="font-bold" style="color:${gradeColor}">${result.risk_pct}%</span>
        <span>위험</span>
      </div>

      <!-- 수치 요약 -->
      <div class="result-grid">
        <div class="result-item">
          <div class="val" style="color:${gradeColor}">${result.raw_spike}</div>
          <div class="lbl">실제 상승 (mg/dL)</div>
        </div>
        <div class="result-item">
          <div class="val" style="color:${gradeColor}">${result.adjusted_spike}</div>
          <div class="lbl">GI 보정 스파이크</div>
        </div>
      </div>
    </div>

    <!-- 운동 골든타임 카드 -->
    <div class="glow-card" style="border-color:var(--warning)22">
      <div class="flex items-center gap-2 mb-2">
        <span class="text-xl">⚡</span>
        <span class="font-bold text-sm">운동 골든타임</span>
        <span class="badge badge-warning ml-auto">
          식후 ${result.golden_time.start_min}~${result.golden_time.end_min}분
        </span>
      </div>
      <p class="text-xs text-[var(--text-secondary)] leading-relaxed">
        ${result.golden_time.recommended}
      </p>
    </div>
  `;
}

// ── 영양소 패널 (일반인 모드) ────────────────────────────────────
/**
 * BMR/TDEE + 매크로 목표 패널 렌더링 (일반인 모드).
 *
 * @param {string} containerId
 */
async function renderNutritionPanel(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // 로딩 스켈레톤 표시
  el.innerHTML = `<div class="skeleton h-32 mb-4"></div><div class="skeleton h-48"></div>`;

  try {
    const [bmrRes, macroRes] = await Promise.all([
      eel.calc_bmr_tdee()(),
      eel.calc_macro_targets()(),
    ]);

    const bmr  = bmrRes.success  ? bmrRes.data  : null;
    const macro = macroRes.success ? macroRes.data : null;

    el.innerHTML = `
      <!-- BMR/TDEE 카드 -->
      <div class="glow-card mb-4">
        <h2 class="text-base font-bold mb-3">🔥 에너지 소비량</h2>
        <div class="result-grid">
          <div class="result-item">
            <div class="val">${bmr ? formatNumber(bmr.bmr) : '--'}</div>
            <div class="lbl">BMR (기초대사량)</div>
          </div>
          <div class="result-item">
            <div class="val">${bmr ? formatNumber(bmr.tdee) : '--'}</div>
            <div class="lbl">TDEE (총 소비량)</div>
          </div>
        </div>
        <p class="text-xs text-[var(--text-muted)] text-center mt-3">단위: kcal/day</p>
      </div>

      <!-- 매크로 목표 카드 -->
      <div class="glow-card mb-4">
        <h2 class="text-base font-bold mb-3">🥗 오늘의 영양소 목표</h2>
        ${macro ? `
          <div class="grid grid-cols-3 gap-2 mb-4">
            <div class="result-item">
              <div class="val text-blue-400">${macro.carbs_g}g</div>
              <div class="lbl">탄수화물</div>
            </div>
            <div class="result-item">
              <div class="val text-red-400">${macro.protein_g}g</div>
              <div class="lbl">단백질</div>
            </div>
            <div class="result-item">
              <div class="val text-yellow-400">${macro.fat_g}g</div>
              <div class="lbl">지방</div>
            </div>
          </div>
          <p class="text-xs text-center text-[var(--text-muted)]">
            비율: 탄 ${(macro.ratio.carbs*100).toFixed(0)}% /
            단 ${(macro.ratio.protein*100).toFixed(0)}% /
            지 ${(macro.ratio.fat*100).toFixed(0)}%
          </p>
        ` : '<p class="text-sm text-[var(--text-muted)]">계산 중...</p>'}
      </div>

      <!-- 도넛 차트 -->
      <div class="glow-card">
        <h3 class="text-sm font-bold mb-3 text-[var(--text-secondary)]">탄단지 비율</h3>
        <canvas id="macroChart" height="200"></canvas>
      </div>
    `;

    // 도넛 차트 초기화
    if (macro) {
      setTimeout(() => {
        if (Charts.macro) Charts.macro.destroy();
        Charts.macro = createMacroDonut('macroChart', macro.carbs_g, macro.protein_g, macro.fat_g);
      }, 50);
    }

  } catch (e) {
    el.innerHTML = `<p class="text-sm text-[var(--danger)]">데이터 로드 실패</p>`;
  }
}

// ── 기록 리스트 (타임라인) ────────────────────────────────────────
/**
 * 최근 기록을 타임라인 카드로 렌더링.
 *
 * @param {Array}  records     - get_recent() 결과 배열
 * @param {string} containerId
 */
function renderLogList(records, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (!records || records.length === 0) {
    el.innerHTML = `
      <div class="text-center py-8 text-[var(--text-muted)]">
        <div class="text-3xl mb-2">📭</div>
        <p class="text-sm">아직 기록이 없습니다.</p>
      </div>
    `;
    return;
  }

  el.innerHTML = records.map(r => {
    const isGlucose  = 'value'     in r;
    const isMeal     = 'name'      in r;
    const isExercise = 'type'      in r;

    let icon = '📝', title = '', detail = '';

    if (isGlucose) {
      icon  = '🩸';
      title = `${r.value} mg/dL`;
      detail = r.memo || '혈당 기록';
    } else if (isMeal) {
      icon  = '🍽️';
      title = r.name;
      detail = `탄 ${r.carbs_g||0}g · 단 ${r.protein_g||0}g · 지 ${r.fat_g||0}g`;
    } else if (isExercise) {
      icon  = '🏃';
      title = r.type;
      detail = `${r.duration_min || 0}분 · ${r.intensity || ''}`;
    }

    return `
      <div class="log-item">
        <span class="text-xl">${icon}</span>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-semibold truncate">${title}</div>
          <div class="text-xs text-[var(--text-muted)]">${detail}</div>
        </div>
        <div class="text-xs text-[var(--text-muted)] shrink-0">${formatDate(r.recorded_at)}</div>
      </div>
    `;
  }).join('');
}

// ── 설정 패널 ─────────────────────────────────────────────────────
/**
 * 설정 탭 전체 렌더링.
 * 프로필 수정 + 모드 전환 + 당뇨 전용 설정
 *
 * @param {object} user        - UserContext.to_dict()
 * @param {string} containerId
 */
function renderSettingsPanel(user, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!user) return;

  // 모드 선택 카드 3개
  const modes = [
    { key: 'diabetic',     icon: '💉', label: '당뇨 관리',     accent: '#ef4444' },
    { key: 'pre_diabetic', icon: '⚠️', label: '혈당 예방',     accent: '#f59e0b' },
    { key: 'general',      icon: '💪', label: '헬스 & 영양', accent: '#10b981' },
  ];

  el.innerHTML = `
    <!-- 프로필 수정 -->
    <div class="settings-section">
      <h3>프로필</h3>
      <div class="glow-card space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="set-name">이름</label>
            <input type="text" id="set-name" value="${user.name}">
          </div>
          <div>
            <label for="set-age">나이</label>
            <input type="number" id="set-age" value="${user.age}" min="1" max="150">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="set-height">키 (cm)</label>
            <input type="number" id="set-height" value="${user.height_cm}" min="50" max="250">
          </div>
          <div>
            <label for="set-weight">체중 (kg)</label>
            <input type="number" id="set-weight" value="${user.weight_kg}" min="10" max="300">
          </div>
        </div>
        <div>
          <label for="set-activity">활동 수준</label>
          <select id="set-activity">
            <option value="sedentary"   ${user.activity_level==='sedentary'   ?'selected':''}>거의 안 움직임</option>
            <option value="light"       ${user.activity_level==='light'       ?'selected':''}>가벼운 운동 (주 1~3일)</option>
            <option value="moderate"    ${user.activity_level==='moderate'    ?'selected':''}>중간 운동 (주 3~5일)</option>
            <option value="active"      ${user.activity_level==='active'      ?'selected':''}>강한 운동 (주 6~7일)</option>
            <option value="very_active" ${user.activity_level==='very_active' ?'selected':''}>매우 강한 운동</option>
          </select>
        </div>
        <button class="btn btn-ghost text-sm py-3" onclick="_saveProfileSettings()">
          💾 프로필 저장
        </button>
      </div>
    </div>

    <!-- 모드 전환 -->
    <div class="settings-section">
      <h3>사용 모드</h3>
      <div class="space-y-2">
        ${modes.map(m => `
          <div
            class="mode-card flex items-center gap-3 ${user.user_type === m.key ? 'selected' : ''}"
            style="${user.user_type === m.key ? `--accent:${m.accent};border-color:${m.accent}` : ''}"
            onclick="_switchModeFromSettings('${m.key}', '${m.accent}')"
          >
            <span class="text-2xl">${m.icon}</span>
            <span class="font-semibold text-sm">${m.label}</span>
            ${user.user_type === m.key
              ? `<span class="badge ml-auto" style="background:${m.accent}22;color:${m.accent}">현재 모드</span>`
              : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <!-- 당뇨 전용 설정 (당뇨인 모드에서만 표시) -->
    <div id="diabetic-settings" style="${user.user_type !== 'diabetic' ? 'display:none' : ''}">
      <div class="settings-section">
        <h3>💉 당뇨 설정</h3>
        <div class="glow-card space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="set-cir">CIR (탄/인슐린)</label>
              <input type="number" id="set-cir" value="${user.cir}" min="1" max="50" step="0.5">
            </div>
            <div>
              <label for="set-isf">ISF (감수성)</label>
              <input type="number" id="set-isf" value="${user.isf}" min="10" max="200" step="1">
            </div>
          </div>
          <div>
            <label for="set-target-bg">목표 혈당 (mg/dL)</label>
            <input type="number" id="set-target-bg" value="${user.target_bg}" min="70" max="200">
          </div>
          <div>
            <label for="set-insulin-type">인슐린 종류</label>
            <select id="set-insulin-type">
              <option value="rapid"   ${user.insulin_type==='rapid'   ?'selected':''}>속효성 (Rapid, 4h)</option>
              <option value="regular" ${user.insulin_type==='regular' ?'selected':''}>일반형 (Regular, 6h)</option>
            </select>
          </div>
          <button class="btn btn-danger text-sm py-3" onclick="_saveDiabeticSettings()">
            💾 당뇨 설정 저장
          </button>
        </div>
      </div>
    </div>

    <!-- 계정 관리 -->
    <div class="settings-section">
      <h3>계정</h3>
      <div class="glow-card space-y-2">
        <div class="flex items-center justify-between py-2">
          <div>
            <div class="text-sm font-semibold">${user.name}</div>
            <div class="text-xs text-[var(--text-muted)]">현재 로그인 계정</div>
          </div>
          <button
            class="btn btn-ghost text-xs py-2 px-4 w-auto"
            onclick="_showChangePwModal()"
          >🔑 비번 변경</button>
        </div>
        <button class="btn btn-ghost text-sm py-3" style="color:var(--warning)" onclick="_confirmLogout()">
          🚪 로그아웃
        </button>
      </div>
    </div>

    <!-- 데이터 관리 -->
    <div class="settings-section">
      <h3>데이터 관리</h3>
      <div class="glow-card space-y-2">
        <button class="btn btn-ghost text-sm py-3" onclick="_exportData()">
          📤 데이터 내보내기 (JSON)
        </button>
        <label class="btn btn-ghost text-sm py-3" style="cursor:pointer">
          📥 데이터 가져오기
          <input type="file" accept=".json" style="display:none" onchange="_importData(this)">
        </label>
      </div>
    </div>

    <!-- 언어 설정 -->
    <div class="settings-section">
      <h3>언어 / Language</h3>
      <div id="lang-selector-container" class="glow-card"></div>
    </div>

    <!-- 버전 -->
    <div class="version-tag">GlucoGuide v1.0.0</div>
  `;

  // 언어 선택기 렌더링 (i18n.js)
  if (typeof renderLangSelector === 'function') {
    renderLangSelector('lang-selector-container');
  }
}

/**
 * 설정 패널에서 프로필 저장 처리
 */
async function _saveProfileSettings() {
  const fields = {
    name:           document.getElementById('set-name')?.value?.trim(),
    age:            parseInt(document.getElementById('set-age')?.value),
    height_cm:      parseFloat(document.getElementById('set-height')?.value),
    weight_kg:      parseFloat(document.getElementById('set-weight')?.value),
    activity_level: document.getElementById('set-activity')?.value,
  };

  try {
    const res = await eel.update_user(fields)();
    if (res.success) {
      AppState.user = res.data;
      showToast('프로필이 저장됐습니다. ✅', 'success');
    } else {
      showToast(res.error || '저장 실패', 'error');
    }
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
  }
}

/**
 * 당뇨 전용 설정 저장
 */
async function _saveDiabeticSettings() {
  const fields = {
    cir:          parseFloat(document.getElementById('set-cir')?.value),
    isf:          parseFloat(document.getElementById('set-isf')?.value),
    target_bg:    parseFloat(document.getElementById('set-target-bg')?.value),
    insulin_type: document.getElementById('set-insulin-type')?.value,
  };

  try {
    const res = await eel.update_user(fields)();
    if (res.success) {
      AppState.user = res.data;
      showToast('당뇨 설정이 저장됐습니다. 💉', 'success');
    } else {
      showToast(res.error || '저장 실패', 'error');
    }
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
  }
}

/**
 * 설정 화면에서 모드 전환 처리
 *
 * @param {string} newMode  - 전환할 모드 key
 * @param {string} accent   - 해당 모드 accent 색상
 */
async function _switchModeFromSettings(newMode, accent) {
  try {
    const res = await eel.switch_mode(newMode)();
    if (res.success) {
      AppState.user       = res.data.profile;
      AppState.modeConfig = res.data.config;

      // 테마 변경
      applyTheme(accent);

      // 탭바 재렌더링
      renderTabs(AppState.modeConfig.tabs, 'tab-bar');

      // 설정 패널 재렌더링 (선택 상태 반영)
      renderSettingsPanel(AppState.user, 'tab-settings');

      // 홈으로 이동
      switchTab('home');

      showToast(`${AppState.modeConfig.mode_label} 모드로 전환됐습니다.`, 'success');
    } else {
      showToast(res.error || '모드 전환 실패', 'error');
    }
  } catch (e) {
    showToast('오류가 발생했습니다.', 'error');
  }
}

// ── BMI 카드 ──────────────────────────────────────────────────────
/**
 * BMI 수치 + 색상 게이지 + 판정 카드 렌더링.
 *
 * @param {number} bmi
 * @param {string} containerId
 */
function renderBMICard(bmi, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // BMI 판정
  let label, color;
  if (bmi < 18.5)      { label = '저체중'; color = '#60a5fa'; }
  else if (bmi < 23)   { label = '정상';   color = 'var(--success)'; }
  else if (bmi < 25)   { label = '과체중'; color = 'var(--warning)'; }
  else if (bmi < 30)   { label = '비만';   color = 'var(--danger)'; }
  else                 { label = '고도비만'; color = '#7f1d1d'; }

  // BMI 게이지 너비 계산 (10~40 범위를 0~100%로 정규화)
  const pct = Math.min(100, Math.max(0, ((bmi - 10) / 30) * 100));

  el.innerHTML = `
    <div class="glow-card">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-[var(--text-secondary)]">📏 BMI 분석</h3>
        <span class="badge" style="background:${color}22;color:${color}">${label}</span>
      </div>
      <div class="text-4xl font-black mb-3" style="color:${color}">${bmi}</div>
      <div class="gauge-track mb-1">
        <div class="gauge-fill" style="width:${pct}%;background:${color}"></div>
      </div>
      <div class="flex justify-between text-xs text-[var(--text-muted)]">
        <span>저체중 &lt;18.5</span>
        <span>정상 18.5~23</span>
        <span>비만 &gt;25</span>
      </div>
    </div>
  `;
}

// ── AI 식단 추천 결과 렌더링 ─────────────────────────────────────
/**
 * DietAdvisor.analyze() 결과를 카드 형태로 렌더링.
 *
 * @param {object} result      - get_diet_advice() 반환 데이터
 * @param {string} containerId
 */
function renderDietAdvice(result, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  // 위험도별 색상
  const riskColor = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' }[result.risk_level] || 'var(--accent)';
  const riskLabel = { low: '양호', medium: '주의', high: '위험' }[result.risk_level] || '';

  // 인사이트 목록
  const insightsHtml = (result.insights || []).map(s =>
    `<p class="text-sm text-[var(--text-secondary)] leading-relaxed mb-1">${s}</p>`
  ).join('');

  // 추천 액션
  const recsHtml = (result.recommendations || []).map(r => `
    <div class="flex gap-3 p-3 rounded-xl mb-2" style="background:var(--surface-3)">
      <span class="text-lg shrink-0">${{ high:'🔴', medium:'🟡', low:'🟢' }[r.priority] || '💡'}</span>
      <div>
        <div class="text-sm font-semibold">${r.action}</div>
        <div class="text-xs text-[var(--text-muted)] mt-0.5">${r.reason}</div>
      </div>
    </div>
  `).join('');

  // 추가 권장 식품
  const foodsAddHtml = (result.foods_to_add || []).map(f =>
    `<span class="badge badge-success mr-1 mb-1">${f}</span>`
  ).join('');

  // 제한 권장 식품
  const foodsLimitHtml = (result.foods_to_limit || []).map(f =>
    `<span class="badge badge-danger mr-1 mb-1">${f}</span>`
  ).join('');

  el.innerHTML = `
    <!-- 위험도 요약 -->
    <div class="glow-card mb-3" style="border-color:${riskColor}44">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-[var(--text-secondary)]">🤖 AI 분석 결과</h3>
        <span class="badge" style="background:${riskColor}22;color:${riskColor}">${riskLabel}</span>
      </div>
      ${insightsHtml}
    </div>

    <!-- 추천 식이 패턴 -->
    <div class="glow-card mb-3">
      <div class="flex items-center gap-2 mb-2">
        <span class="text-lg">🥗</span>
        <span class="font-bold text-sm">${result.pattern}</span>
      </div>
      <p class="text-xs text-[var(--text-secondary)] leading-relaxed">${result.pattern_detail}</p>
    </div>

    <!-- 추천 액션 -->
    ${recsHtml ? `<div class="glow-card mb-3"><h3 class="text-sm font-bold text-[var(--text-secondary)] mb-2">📋 추천 행동</h3>${recsHtml}</div>` : ''}

    <!-- 추가 권장 식품 -->
    ${foodsAddHtml ? `
      <div class="glow-card mb-3">
        <h3 class="text-sm font-bold text-[var(--text-secondary)] mb-2">✅ 추가 권장 식품</h3>
        <div class="flex flex-wrap">${foodsAddHtml}</div>
      </div>
    ` : ''}

    <!-- 제한 권장 식품 -->
    ${foodsLimitHtml ? `
      <div class="glow-card mb-4">
        <h3 class="text-sm font-bold text-[var(--text-secondary)] mb-2">⛔ 제한 권장 식품</h3>
        <div class="flex flex-wrap">${foodsLimitHtml}</div>
      </div>
    ` : ''}
  `;
}

// ── 설정: 데이터 내보내기/가져오기 핸들러 ────────────────────────

/**
 * 전체 데이터를 JSON 파일로 다운로드
 */
async function _exportData() {
  try {
    const res = await eel.export_all_data()();
    if (!res.success) { showToast(res.error || '내보내기 실패', 'error'); return; }

    const { json_str, filename } = res.data;
    const blob = new Blob([json_str], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast('데이터가 저장됐습니다. 📤', 'success');
  } catch (e) {
    showToast('내보내기 중 오류가 발생했습니다.', 'error');
  }
}

/**
 * JSON 파일에서 데이터 복원
 * @param {HTMLInputElement} input - file input
 */
async function _importData(input) {
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const json_str = e.target.result;
      const res = await eel.import_data(json_str)();
      if (res.success) {
        showToast('데이터 복원 완료! 📥', 'success');
        // 사용자 프로필 다시 로드
        const userRes = await eel.load_user()();
        if (userRes.success && userRes.data) AppState.user = userRes.data;
      } else {
        showToast(res.error || '가져오기 실패', 'error');
      }
    } catch (err) {
      showToast('파일을 읽는 중 오류가 발생했습니다.', 'error');
    }
    input.value = ''; // 같은 파일 재선택 허용
  };
  reader.readAsText(file);
}

// ── CTA 액션 핸들러 (모드별 분기) ────────────────────────────────
/** 당뇨인 CTA: 인슐린 계산 탭으로 이동 */
function openInsulinCalc() { switchTab('insulin'); }

/** 위험군 CTA: 식단 가이드 탭으로 이동 */
function openDietGuide()   { switchTab('diet'); }

/** 일반인 CTA: 영양소 계산 탭으로 이동 */
function openMacroCalc()   { switchTab('nutrition'); }
