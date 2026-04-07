/* ================================================================
   charts.js — Chart.js 4 래퍼
   GlucoGuide 전용 다크 테마 차트 생성/업데이트 함수 모음
   공통: 배경 투명, 그리드 #ffffff10, 폰트 #a1a1aa
   ================================================================ */

// Chart.js 전역 기본 설정 (다크 테마)
Chart.defaults.color = '#a1a1aa';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Pretendard', sans-serif";

// ── 공통 유틸리티 ────────────────────────────────────────────────

/**
 * CSS 변수 --accent 현재값 읽기.
 * @returns {string} hex 색상 문자열
 */
function _getAccent() {
  return getComputedStyle(document.documentElement)
    .getPropertyValue('--accent').trim() || '#10b981';
}

/**
 * hex 색상을 rgba로 변환.
 * @param {string} hex   - '#rrggbb'
 * @param {number} alpha - 0.0 ~ 1.0
 * @returns {string} rgba 문자열
 */
function _hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// 공통 다크 테마 스케일 옵션
const _darkScales = {
  x: {
    grid: { color: 'rgba(255,255,255,0.06)' },
    ticks: { color: '#a1a1aa', font: { size: 11 } },
    border: { color: 'rgba(255,255,255,0.06)' },
  },
  y: {
    grid: { color: 'rgba(255,255,255,0.06)' },
    ticks: { color: '#a1a1aa', font: { size: 11 } },
    border: { color: 'rgba(255,255,255,0.06)' },
  },
};

// ── 일일 라인 차트 ────────────────────────────────────────────────
/**
 * 홈 탭의 7일 추이 라인 차트 초기화.
 * - 당뇨인 모드: 혈당(mg/dL) + 정상 범위 밴드(70~180)
 * - 일반인/위험군: 칼로리(kcal)
 *
 * @param {string} canvasId  - canvas 요소 ID
 * @param {string} userType  - 사용자 모드
 * @returns {Chart} Chart.js 인스턴스
 */
function initDailyChart(canvasId, userType = 'general') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  const accent = _getAccent();
  const isDiabetic = userType === 'diabetic';

  // 당뇨인 모드: 정상 범위 밴드(70~180) 플러그인
  const annotations = isDiabetic ? {
    annotations: {
      // 정상 범위 상단 라인
      highLine: {
        type: 'line',
        yMin: 180, yMax: 180,
        borderColor: 'rgba(239,68,68,0.4)',
        borderWidth: 1,
        borderDash: [4, 4],
        label: { content: '고혈당 기준', display: true, color: '#ef4444', font: { size: 10 } },
      },
      // 저혈당 기준 라인
      lowLine: {
        type: 'line',
        yMin: 70, yMax: 70,
        borderColor: 'rgba(96,165,250,0.4)',
        borderWidth: 1,
        borderDash: [4, 4],
        label: { content: '저혈당 기준', display: true, color: '#60a5fa', font: { size: 10 } },
      },
    }
  } : {};

  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: isDiabetic ? '혈당 (mg/dL)' : '칼로리 (kcal)',
        data: [],
        borderColor: accent,
        backgroundColor: _hexToRgba(accent, 0.15),
        borderWidth: 2.5,
        pointBackgroundColor: accent,
        pointBorderColor: '#0f0f14',
        pointBorderWidth: 2,
        pointRadius: 5,
        fill: true,
        tension: 0.4,   // 부드러운 곡선
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1e1e28',
          titleColor: '#e4e4e7',
          bodyColor: accent,
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: ctx => {
              const val = ctx.parsed.y;
              return isDiabetic ? ` ${val} mg/dL` : ` ${val} kcal`;
            },
          },
        },
        ...annotations,
      },
      scales: {
        ..._darkScales,
        y: {
          ..._darkScales.y,
          // 당뇨인: y축 범위 40~300 고정
          ...(isDiabetic ? { min: 40, max: 300 } : {}),
        },
      },
    },
  });
}

/**
 * 일일 차트 데이터 업데이트.
 *
 * @param {Chart}    chart  - initDailyChart 반환값
 * @param {string[]} labels - x축 레이블 배열
 * @param {number[]} data   - y축 데이터 배열
 */
function updateDailyChart(chart, labels, data) {
  if (!chart) return;
  chart.data.labels = labels;
  chart.data.datasets[0].data = data;
  // accent 색상 동기화 (모드 전환 시 반영)
  const accent = _getAccent();
  chart.data.datasets[0].borderColor = accent;
  chart.data.datasets[0].backgroundColor = _hexToRgba(accent, 0.15);
  chart.data.datasets[0].pointBackgroundColor = accent;
  chart.update('active');
}

// ── 매크로 도넛 차트 ──────────────────────────────────────────────
/**
 * 탄단지 비율 도넛 차트 생성.
 * 중앙에 총 칼로리 표시.
 *
 * @param {string} canvasId
 * @param {number} carbs_g   - 탄수화물 (g)
 * @param {number} protein_g - 단백질 (g)
 * @param {number} fat_g     - 지방 (g)
 * @returns {Chart}
 */
function createMacroDonut(canvasId, carbs_g, protein_g, fat_g) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  // 칼로리 환산: 탄4kcal/g, 단4kcal/g, 지9kcal/g
  const carbCal    = carbs_g   * 4;
  const protCal    = protein_g * 4;
  const fatCal     = fat_g     * 9;
  const totalCal   = Math.round(carbCal + protCal + fatCal);

  // 중앙 총 칼로리 표시 플러그인
  const centerTextPlugin = {
    id: 'centerText',
    afterDraw(chart) {
      const { ctx, chartArea: { top, bottom, left, right } } = chart;
      const cx = (left + right) / 2;
      const cy = (top + bottom) / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e4e4e7';
      ctx.font = 'bold 20px Pretendard, sans-serif';
      ctx.fillText(`${totalCal}`, cx, cy - 8);
      ctx.fillStyle = '#71717a';
      ctx.font = '11px Pretendard, sans-serif';
      ctx.fillText('kcal', cx, cy + 12);
      ctx.restore();
    },
  };

  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: [`탄수화물 ${carbs_g}g`, `단백질 ${protein_g}g`, `지방 ${fat_g}g`],
      datasets: [{
        data: [carbCal, protCal, fatCal],
        backgroundColor: [
          'rgba(96,165,250,0.85)',    // 파랑 — 탄수화물
          'rgba(239,68,68,0.85)',     // 빨강 — 단백질
          'rgba(250,204,21,0.85)',    // 노랑 — 지방
        ],
        borderColor: '#0f0f14',
        borderWidth: 3,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      cutout: '68%',   // 도넛 두께
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#a1a1aa',
            font: { size: 11 },
            padding: 12,
            usePointStyle: true,
            pointStyleWidth: 8,
          },
        },
        tooltip: {
          backgroundColor: '#1e1e28',
          titleColor: '#e4e4e7',
          bodyColor: '#a1a1aa',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          callbacks: {
            label: ctx => {
              const pct = ((ctx.parsed / totalCal) * 100).toFixed(1);
              return ` ${ctx.parsed} kcal (${pct}%)`;
            },
          },
        },
      },
    },
    plugins: [centerTextPlugin],
  });
}

// ── 주간 막대 차트 ────────────────────────────────────────────────
/**
 * 분석 탭의 7일 막대 차트 생성.
 *
 * @param {string}   canvasId - canvas 요소 ID
 * @param {string[]} labels   - x축 레이블 (날짜)
 * @param {number[]} values   - y축 데이터
 * @param {string}   label    - 데이터셋 이름 (범례)
 * @returns {Chart}
 */
function createWeeklyBarChart(canvasId, labels, values, label) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  const accent = _getAccent();

  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        backgroundColor: _hexToRgba(accent, 0.6),
        borderColor: accent,
        borderWidth: 1.5,
        borderRadius: 6,       // 막대 모서리 라운드
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: { color: '#a1a1aa', font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: '#1e1e28',
          titleColor: '#e4e4e7',
          bodyColor: accent,
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
        },
      },
      scales: _darkScales,
    },
  });
}
