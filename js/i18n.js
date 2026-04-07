/* ================================================================
   i18n.js — GlucoGuide 다국어 지원
   한국어(ko) / 영어(en) 딕셔너리 + t('key') 번역 함수
   설정 화면에서 언어 전환 가능
   ================================================================ */

// ── 번역 딕셔너리 ────────────────────────────────────────────────
const I18N_DICT = {

  ko: {
    // ── 공통 ──
    "app.name":          "GlucoGuide",
    "app.tagline":       "통합 건강 관리",
    "common.save":       "저장",
    "common.cancel":     "취소",
    "common.loading":    "로딩 중...",
    "common.error":      "오류가 발생했습니다.",
    "common.success":    "저장됐습니다.",
    "common.confirm":    "확인",
    "common.close":      "닫기",
    "common.unit.mgdl":  "mg/dL",
    "common.unit.kcal":  "kcal",
    "common.unit.g":     "g",
    "common.unit.units": "units",

    // ── 면책 모달 ──
    "disclaimer.title":  "의료 면책 조항",
    "disclaimer.sub":    "이용 전 반드시 읽어주세요",
    "disclaimer.body1":  "본 앱은 건강 관리 보조 도구이며, 의료 조언·진단·치료를 대체하지 않습니다.",
    "disclaimer.body2":  "인슐린 등 모든 수치는 반드시 담당 의료진과 상의하여 결정하시기 바랍니다.",
    "disclaimer.body3":  "응급 상황 시 즉시 119에 연락하세요.",
    "disclaimer.agree":  "✅ 내용을 확인했으며 동의합니다",

    // ── 온보딩 ──
    "onboarding.title":     "GlucoGuide 시작하기",
    "onboarding.section":   "기본 정보",
    "onboarding.name":      "이름",
    "onboarding.age":       "나이",
    "onboarding.gender":    "성별",
    "onboarding.gender.m":  "남성",
    "onboarding.gender.f":  "여성",
    "onboarding.height":    "키 (cm)",
    "onboarding.weight":    "체중 (kg)",
    "onboarding.activity":  "활동 수준",
    "onboarding.mode":      "사용 모드 선택",
    "onboarding.start":     "🚀 GlucoGuide 시작하기",
    "onboarding.privacy":   "모든 데이터는 기기에 안전하게 저장됩니다 🔒",

    // ── 활동 수준 ──
    "activity.sedentary":   "거의 안 움직임 (사무직)",
    "activity.light":       "가벼운 운동 (주 1~3일)",
    "activity.moderate":    "중간 운동 (주 3~5일)",
    "activity.active":      "강한 운동 (주 6~7일)",
    "activity.very_active": "매우 강한 운동 (운동선수)",

    // ── 탭 ──
    "tab.home":     "홈",
    "tab.insulin":  "인슐린",
    "tab.diet":     "식단",
    "tab.nutrition":"영양",
    "tab.record":   "기록",
    "tab.analysis": "분석",
    "tab.settings": "설정",

    // ── 홈 ──
    "home.chart.title":   "최근 7일 추이",
    "home.quick.title":   "빠른 기록",
    "home.quick.glucose": "혈당",
    "home.quick.meal":    "식사",
    "home.quick.exercise":"운동",

    // ── 기록 탭 ──
    "record.glucose.title":   "혈당 기록",
    "record.glucose.value":   "혈당 수치 (mg/dL)",
    "record.glucose.timing":  "측정 시점",
    "record.glucose.fasting": "공복",
    "record.glucose.post1h":  "식후 1시간",
    "record.glucose.post2h":  "식후 2시간",
    "record.glucose.bedtime": "취침 전",
    "record.glucose.other":   "기타",
    "record.glucose.save":    "💾 혈당 저장",
    "record.meal.title":      "식단 기록",
    "record.meal.name":       "음식 이름",
    "record.meal.carbs":      "탄수화물 (g)",
    "record.meal.protein":    "단백질 (g)",
    "record.meal.fat":        "지방 (g)",
    "record.meal.calories":   "칼로리 (kcal)",
    "record.meal.gi":         "GI 등급",
    "record.meal.gi.low":     "저GI",
    "record.meal.gi.medium":  "중GI",
    "record.meal.gi.high":    "고GI",
    "record.meal.save":       "💾 식단 저장",
    "record.exercise.title":  "운동 기록",
    "record.exercise.type":   "운동 종류",
    "record.exercise.duration":"운동 시간 (분)",
    "record.exercise.intensity":"강도",
    "record.exercise.light":  "가벼움",
    "record.exercise.moderate":"중간",
    "record.exercise.intense": "고강도",
    "record.exercise.save":   "💾 운동 저장",
    "record.recent.title":    "최근 기록",
    "record.recent.refresh":  "새로고침",

    // ── 분석 탭 ──
    "analysis.weekly.title":  "7일 주간 추이",
    "analysis.summary.title": "주간 요약",
    "analysis.summary.count": "총 기록",
    "analysis.summary.avg":   "평균값",
    "analysis.summary.max":   "최고값",
    "analysis.macro.title":   "영양소 목표 비율",
    "analysis.bmi.title":     "BMI 분석",

    // ── 설정 탭 ──
    "settings.profile.title":   "프로필",
    "settings.profile.save":    "💾 프로필 저장",
    "settings.mode.title":      "사용 모드",
    "settings.diabetic.title":  "💉 당뇨 설정",
    "settings.diabetic.cir":    "CIR (탄/인슐린)",
    "settings.diabetic.isf":    "ISF (감수성)",
    "settings.diabetic.target": "목표 혈당 (mg/dL)",
    "settings.diabetic.type":   "인슐린 종류",
    "settings.diabetic.rapid":  "속효성 (Rapid, 4h)",
    "settings.diabetic.regular":"일반형 (Regular, 6h)",
    "settings.diabetic.save":   "💾 당뇨 설정 저장",
    "settings.data.title":      "데이터 관리",
    "settings.data.export":     "📤 데이터 내보내기",
    "settings.data.import":     "📥 데이터 가져오기",
    "settings.lang.title":      "언어",
    "settings.version":         "GlucoGuide v1.0.0",

    // ── 인슐린 계산 ──
    "insulin.title":       "💉 인슐린 용량 계산",
    "insulin.disclaimer":  "⚠️ 이 결과는 참고용이며 의료 전문가의 처방을 대체하지 않습니다.",
    "insulin.carbs":       "탄수화물 (g)",
    "insulin.current_bg":  "현재 혈당 (mg/dL)",
    "insulin.target_bg":   "목표 혈당 (mg/dL)",
    "insulin.cir":         "CIR",
    "insulin.isf":         "ISF",
    "insulin.exercise":    "운동 강도",
    "insulin.ex.none":     "없음",
    "insulin.ex.light":    "가벼운 운동 (−10%)",
    "insulin.ex.moderate": "중간 강도 (−25%)",
    "insulin.ex.intense":  "고강도 운동 (−50%)",
    "insulin.calc_btn":    "🔢 계산하기",
    "insulin.result.meal": "식사 인슐린",
    "insulin.result.corr": "교정 인슐린",
    "insulin.result.exadj":"운동 감량",
    "insulin.result.total":"최종 투여량",
    "insulin.medical_warning": "⚕️ 참고용 수치입니다. 실제 인슐린 투여량은 반드시 담당 의료진과 상의하여 결정하세요. 응급 시 119.",

    // ── 스파이크 ──
    "spike.title":    "📈 혈당 스파이크 위험도",
    "spike.fasting":  "공복 혈당 (mg/dL)",
    "spike.post":     "식후 2시간 혈당 (mg/dL)",
    "spike.gi":       "식사 GI 등급",
    "spike.calc_btn": "🔍 위험도 분석",
    "spike.grade.normal":  "정상",
    "spike.grade.caution": "주의",
    "spike.grade.danger":  "위험",
    "spike.golden_time":   "운동 골든타임",

    // ── FAB 바텀시트 ──
    "fab.title":     "빠른 기록",
    "fab.glucose":   "혈당 입력",
    "fab.meal":      "식사 입력",
    "fab.exercise":  "운동 입력",
    "fab.save":      "저장",

    // ── 식단 추천 ──
    "advisor.title":        "🤖 AI 식단 추천",
    "advisor.risk.low":     "양호",
    "advisor.risk.medium":  "주의",
    "advisor.risk.high":    "위험",
    "advisor.add":          "추가 권장 식품",
    "advisor.limit":        "제한 권장 식품",
    "advisor.pattern":      "권장 식이 패턴",
  },

  en: {
    // ── Common ──
    "app.name":          "GlucoGuide",
    "app.tagline":       "All-in-One Health Management",
    "common.save":       "Save",
    "common.cancel":     "Cancel",
    "common.loading":    "Loading...",
    "common.error":      "An error occurred.",
    "common.success":    "Saved successfully.",
    "common.confirm":    "Confirm",
    "common.close":      "Close",
    "common.unit.mgdl":  "mg/dL",
    "common.unit.kcal":  "kcal",
    "common.unit.g":     "g",
    "common.unit.units": "units",

    // ── Disclaimer Modal ──
    "disclaimer.title":  "Medical Disclaimer",
    "disclaimer.sub":    "Please read before use",
    "disclaimer.body1":  "This app is a health management aid and does not replace medical advice, diagnosis, or treatment.",
    "disclaimer.body2":  "Always consult your healthcare provider before making any decisions about insulin or other treatments.",
    "disclaimer.body3":  "In an emergency, call 911 immediately.",
    "disclaimer.agree":  "✅ I have read and agree to the terms",

    // ── Onboarding ──
    "onboarding.title":     "Get Started with GlucoGuide",
    "onboarding.section":   "Basic Information",
    "onboarding.name":      "Name",
    "onboarding.age":       "Age",
    "onboarding.gender":    "Gender",
    "onboarding.gender.m":  "Male",
    "onboarding.gender.f":  "Female",
    "onboarding.height":    "Height (cm)",
    "onboarding.weight":    "Weight (kg)",
    "onboarding.activity":  "Activity Level",
    "onboarding.mode":      "Select Your Mode",
    "onboarding.start":     "🚀 Start GlucoGuide",
    "onboarding.privacy":   "All data is stored securely on your device 🔒",

    // ── Activity Levels ──
    "activity.sedentary":   "Sedentary (desk job)",
    "activity.light":       "Light exercise (1~3 days/week)",
    "activity.moderate":    "Moderate exercise (3~5 days/week)",
    "activity.active":      "Active (6~7 days/week)",
    "activity.very_active": "Very active (athlete/2x daily)",

    // ── Tabs ──
    "tab.home":     "Home",
    "tab.insulin":  "Insulin",
    "tab.diet":     "Diet",
    "tab.nutrition":"Nutrition",
    "tab.record":   "Log",
    "tab.analysis": "Analysis",
    "tab.settings": "Settings",

    // ── Home ──
    "home.chart.title":   "7-Day Trend",
    "home.quick.title":   "Quick Log",
    "home.quick.glucose": "Glucose",
    "home.quick.meal":    "Meal",
    "home.quick.exercise":"Exercise",

    // ── Record Tab ──
    "record.glucose.title":   "Log Glucose",
    "record.glucose.value":   "Blood Glucose (mg/dL)",
    "record.glucose.timing":  "Timing",
    "record.glucose.fasting": "Fasting",
    "record.glucose.post1h":  "1h Post-meal",
    "record.glucose.post2h":  "2h Post-meal",
    "record.glucose.bedtime": "Bedtime",
    "record.glucose.other":   "Other",
    "record.glucose.save":    "💾 Save Glucose",
    "record.meal.title":      "Log Meal",
    "record.meal.name":       "Food Name",
    "record.meal.carbs":      "Carbs (g)",
    "record.meal.protein":    "Protein (g)",
    "record.meal.fat":        "Fat (g)",
    "record.meal.calories":   "Calories (kcal)",
    "record.meal.gi":         "GI Level",
    "record.meal.gi.low":     "Low GI",
    "record.meal.gi.medium":  "Medium GI",
    "record.meal.gi.high":    "High GI",
    "record.meal.save":       "💾 Save Meal",
    "record.exercise.title":  "Log Exercise",
    "record.exercise.type":   "Exercise Type",
    "record.exercise.duration":"Duration (min)",
    "record.exercise.intensity":"Intensity",
    "record.exercise.light":  "Light",
    "record.exercise.moderate":"Moderate",
    "record.exercise.intense": "Intense",
    "record.exercise.save":   "💾 Save Exercise",
    "record.recent.title":    "Recent Logs",
    "record.recent.refresh":  "Refresh",

    // ── Analysis ──
    "analysis.weekly.title":  "7-Day Trend",
    "analysis.summary.title": "Weekly Summary",
    "analysis.summary.count": "Total Logs",
    "analysis.summary.avg":   "Average",
    "analysis.summary.max":   "Maximum",
    "analysis.macro.title":   "Macro Targets",
    "analysis.bmi.title":     "BMI Analysis",

    // ── Settings ──
    "settings.profile.title":   "Profile",
    "settings.profile.save":    "💾 Save Profile",
    "settings.mode.title":      "Mode",
    "settings.diabetic.title":  "💉 Diabetes Settings",
    "settings.diabetic.cir":    "CIR (Carb-to-Insulin Ratio)",
    "settings.diabetic.isf":    "ISF (Insulin Sensitivity Factor)",
    "settings.diabetic.target": "Target BG (mg/dL)",
    "settings.diabetic.type":   "Insulin Type",
    "settings.diabetic.rapid":  "Rapid-acting (4h)",
    "settings.diabetic.regular":"Regular (6h)",
    "settings.diabetic.save":   "💾 Save Diabetes Settings",
    "settings.data.title":      "Data Management",
    "settings.data.export":     "📤 Export Data",
    "settings.data.import":     "📥 Import Data",
    "settings.lang.title":      "Language",
    "settings.version":         "GlucoGuide v1.0.0",

    // ── Insulin Calculator ──
    "insulin.title":       "💉 Insulin Dose Calculator",
    "insulin.disclaimer":  "⚠️ This result is for reference only and does not replace medical advice.",
    "insulin.carbs":       "Carbohydrates (g)",
    "insulin.current_bg":  "Current BG (mg/dL)",
    "insulin.target_bg":   "Target BG (mg/dL)",
    "insulin.cir":         "CIR",
    "insulin.isf":         "ISF",
    "insulin.exercise":    "Exercise Intensity",
    "insulin.ex.none":     "None",
    "insulin.ex.light":    "Light exercise (−10%)",
    "insulin.ex.moderate": "Moderate (−25%)",
    "insulin.ex.intense":  "Intense (−50%)",
    "insulin.calc_btn":    "🔢 Calculate",
    "insulin.result.meal": "Meal Insulin",
    "insulin.result.corr": "Correction",
    "insulin.result.exadj":"Exercise Adj.",
    "insulin.result.total":"Total Dose",
    "insulin.medical_warning": "⚕️ For reference only. Always consult your healthcare provider before administering insulin. Call 911 in an emergency.",

    // ── Spike ──
    "spike.title":    "📈 Blood Sugar Spike Risk",
    "spike.fasting":  "Fasting BG (mg/dL)",
    "spike.post":     "2h Post-meal BG (mg/dL)",
    "spike.gi":       "Meal GI Level",
    "spike.calc_btn": "🔍 Analyze Risk",
    "spike.grade.normal":  "Normal",
    "spike.grade.caution": "Caution",
    "spike.grade.danger":  "Danger",
    "spike.golden_time":   "Exercise Golden Time",

    // ── FAB Bottom Sheet ──
    "fab.title":     "Quick Log",
    "fab.glucose":   "Log Glucose",
    "fab.meal":      "Log Meal",
    "fab.exercise":  "Log Exercise",
    "fab.save":      "Save",

    // ── Diet Advisor ──
    "advisor.title":        "🤖 AI Diet Recommendations",
    "advisor.risk.low":     "Good",
    "advisor.risk.medium":  "Caution",
    "advisor.risk.high":    "At Risk",
    "advisor.add":          "Foods to Add",
    "advisor.limit":        "Foods to Limit",
    "advisor.pattern":      "Recommended Diet Pattern",
  },
};

// ── i18n 상태 ────────────────────────────────────────────────────
let _currentLang = localStorage.getItem('gg_lang') || 'ko';

// ── 번역 함수 ─────────────────────────────────────────────────────
/**
 * 번역 키를 현재 언어로 변환.
 * 키가 없으면 키 자체를 반환 (오류 방지).
 *
 * @param {string} key     - 번역 키 (예: 'common.save')
 * @param {object} [vars]  - 보간 변수 (예: {name: '홍길동'})
 * @returns {string} 번역된 문자열
 */
function t(key, vars = {}) {
  const dict = I18N_DICT[_currentLang] || I18N_DICT.ko;
  let text = dict[key] ?? I18N_DICT.ko[key] ?? key;

  // 변수 보간: {{name}} → '홍길동'
  Object.entries(vars).forEach(([k, v]) => {
    text = text.replaceAll(`{{${k}}}`, v);
  });

  return text;
}

/**
 * 현재 언어 코드 반환.
 * @returns {'ko'|'en'}
 */
function getCurrentLang() {
  return _currentLang;
}

/**
 * 언어 전환 및 UI 전체 재렌더링.
 * @param {'ko'|'en'} lang
 */
function setLang(lang) {
  if (!I18N_DICT[lang]) {
    console.warn(`지원하지 않는 언어: ${lang}`);
    return;
  }
  _currentLang = lang;
  localStorage.setItem('gg_lang', lang);

  // data-i18n 속성을 가진 모든 요소 업데이트
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  });

  // data-i18n-placeholder 속성 처리
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  // 언어 선택 버튼 활성화 상태 갱신
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active-lang', btn.dataset.lang === lang);
  });

  console.log(`언어 전환: ${lang}`);
}

// ── 언어 선택 UI 렌더링 ───────────────────────────────────────────
/**
 * 설정 화면 언어 전환 버튼 생성.
 * @param {string} containerId - 삽입할 컨테이너 ID
 */
function renderLangSelector(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const langs = [
    { code: 'ko', label: '🇰🇷 한국어' },
    { code: 'en', label: '🇺🇸 English' },
  ];

  el.innerHTML = `
    <div class="settings-section">
      <h3>${t('settings.lang.title')}</h3>
      <div class="grid grid-cols-2 gap-2">
        ${langs.map(l => `
          <button
            class="btn btn-ghost lang-btn ${_currentLang === l.code ? 'active-lang' : ''}"
            data-lang="${l.code}"
            onclick="setLang('${l.code}')"
            style="${_currentLang === l.code ? 'border-color:var(--accent);color:var(--accent)' : ''}"
          >
            ${l.label}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

// 페이지 로드 시 저장된 언어 적용
document.addEventListener('DOMContentLoaded', () => {
  // data-i18n 속성 기반 초기 번역
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
});
