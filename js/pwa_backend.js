/**
 * pwa_backend.js — GlucoGuide PWA 백엔드
 *
 * Python Eel 없이 브라우저만으로 완전 동작.
 * IndexedDB 기반 데이터 저장 + 모든 계산 로직 JS 구현.
 * window.eel 을 먼저 정의 → app.js/ui.js 코드 변경 없이 그대로 동작.
 */

// ── IndexedDB 래퍼 ───────────────────────────────────────────────
const _IDB_NAME = 'glucoguide';
const _IDB_VER  = 1;
let   _db       = null;

function _openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(_IDB_NAME, _IDB_VER);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('accounts')) {
        const s = db.createObjectStore('accounts', { keyPath: 'id', autoIncrement: true });
        s.createIndex('username', 'username', { unique: true });
      }
      for (const t of ['glucose', 'meals', 'exercise']) {
        if (!db.objectStoreNames.contains(t)) {
          const s = db.createObjectStore(t, { keyPath: 'id', autoIncrement: true });
          s.createIndex('user_id', 'user_id');
        }
      }
    };

    req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
    req.onerror   = (e) => reject(e.target.error);
  });
}

const _idb = {
  get:       (store, key)  => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store).objectStore(store).get(key); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })),
  getAll:    (store)       => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store).objectStore(store).getAll(); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })),
  getByIdx:  (store,idx,v) => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store).objectStore(store).index(idx).getAll(v); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })),
  put:       (store, data) => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store,'readwrite').objectStore(store).put(data); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })),
  add:       (store, data) => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store,'readwrite').objectStore(store).add(data); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })),
  delete:    (store, key)  => _openDB().then(db => new Promise((res,rej) => { const r = db.transaction(store,'readwrite').objectStore(store).delete(key); r.onsuccess=()=>res(); r.onerror=()=>rej(r.error); })),
};

// ── SHA-256 해싱 ─────────────────────────────────────────────────
async function _sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}

// ── 세션 ─────────────────────────────────────────────────────────
let _sess = { userId: null, user: null };

function _ok(data = null) { return { success: true, data }; }
function _err(msg)        { return { success: false, error: msg }; }
function _now()           { return new Date().toISOString(); }

async function _getRecent(table, days, userId) {
  const all   = await _idb.getByIdx(table, 'user_id', userId);
  const since = new Date(Date.now() - days * 86400000).toISOString();
  return all.filter(r => r.recorded_at >= since)
            .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
}

// ── 모드 설정 (ModeSwitcher 포팅) ────────────────────────────────
const _MODES = {
  diabetic: {
    mode_label: '당뇨 관리', mode_icon: '💉', theme_accent: '#ef4444',
    summary_cards: [
      { id:'current_bg',   label:'현재 혈당',     unit:'mg/dL', icon:'🩸' },
      { id:'iob',          label:'활성 인슐린',   unit:'units', icon:'💉' },
      { id:'last_insulin', label:'마지막 투여',   unit:'시간 전', icon:'⏱️' },
      { id:'daily_carbs',  label:'오늘 탄수화물', unit:'g',     icon:'🍚' },
    ],
    tabs: [
      { id:'home',     label:'홈',     icon:'🏠' },
      { id:'insulin',  label:'인슐린', icon:'💉' },
      { id:'record',   label:'기록',   icon:'📝' },
      { id:'analysis', label:'분석',   icon:'📊' },
      { id:'settings', label:'설정',   icon:'⚙️' },
    ],
    primary_cta: { label:'🚨 긴급 인슐린 계산', action:'openInsulinCalc', style:'danger' },
  },
  pre_diabetic: {
    mode_label: '혈당 예방 관리', mode_icon: '⚠️', theme_accent: '#f59e0b',
    summary_cards: [
      { id:'fasting_bg',    label:'공복 혈당',     unit:'mg/dL', icon:'🌅' },
      { id:'spike_risk',    label:'스파이크 위험', unit:'%',     icon:'📈' },
      { id:'golden_time',   label:'운동 골든타임', unit:'분 후', icon:'⚡' },
      { id:'weekly_avg_bg', label:'주간 평균 혈당', unit:'mg/dL', icon:'📊' },
    ],
    tabs: [
      { id:'home',     label:'홈',   icon:'🏠' },
      { id:'diet',     label:'식단', icon:'🍽️' },
      { id:'record',   label:'기록', icon:'📝' },
      { id:'analysis', label:'분석', icon:'📊' },
      { id:'settings', label:'설정', icon:'⚙️' },
    ],
    primary_cta: { label:'🍽️ 식단 가이드 보기', action:'openDietGuide', style:'warning' },
  },
  general: {
    mode_label: '헬스 & 영양 관리', mode_icon: '💪', theme_accent: '#10b981',
    summary_cards: [
      { id:'tdee',         label:'오늘 칼로리 목표', unit:'kcal', icon:'🔥' },
      { id:'consumed',     label:'섭취 칼로리',      unit:'kcal', icon:'🍽️' },
      { id:'protein',      label:'단백질',           unit:'g',    icon:'🥩' },
      { id:'body_fat_est', label:'예상 체지방률',    unit:'%',    icon:'📉' },
    ],
    tabs: [
      { id:'home',      label:'홈',   icon:'🏠' },
      { id:'nutrition', label:'영양', icon:'🥗' },
      { id:'record',    label:'기록', icon:'📝' },
      { id:'analysis',  label:'분석', icon:'📊' },
      { id:'settings',  label:'설정', icon:'⚙️' },
    ],
    primary_cta: { label:'🔥 칼로리 & 영양소 계산', action:'openMacroCalc', style:'success' },
  },
};

// ── 건강 계산 엔진 (HealthEngine 포팅) ──────────────────────────
const _ACT = { sedentary:1.2, light:1.375, moderate:1.55, active:1.725, very_active:1.9 };
const _EX  = { none:0.0, light:0.10, moderate:0.25, intense:0.50 };
const _GI  = { low:0.7, medium:1.0, high:1.4 };
const _MAC = { general:[0.40,0.30,0.30], pre_diabetic:[0.35,0.30,0.35], diabetic:[0.35,0.30,0.35] };

function _calcBMR(u) {
  const base = 10*u.weight_kg + 6.25*u.height_cm - 5*u.age;
  return Math.round((u.gender==='male' ? base+5 : base-161) * 10) / 10;
}
function _calcTDEE(u) {
  return Math.round(_calcBMR(u) * (_ACT[u.activity_level]||1.55) * 10) / 10;
}
function _r1(n) { return Math.round(n*10)/10; }

function _calcInsulin(carbs_g, cur_bg, tgt_bg, cir, isf, ex='none') {
  const meal   = carbs_g / cir;
  const corr   = (cur_bg - tgt_bg) / isf;
  const raw    = meal + corr;
  const redPct = _EX[ex] || 0;
  const adj    = _r1(raw * redPct);
  const total  = Math.max(0, _r1(raw - adj));
  return {
    meal_dose: _r1(meal), correction: _r1(corr), exercise_adj: adj,
    total, reduction_pct: redPct,
    warning: total > 20
      ? '⚠️ 계산된 용량이 20 units를 초과합니다. 반드시 의료진과 상의하세요.'
      : cur_bg < 70
        ? '🚨 저혈당 상태입니다! 인슐린 투여 전 의료진에게 연락하세요.'
        : null,
  };
}
function _calcIOB(units, hrs, dur=4.0) {
  return Math.round(units * Math.max(0, 1 - hrs/dur) * 100) / 100;
}
function _calcSpike(fast, post, gi='medium') {
  const raw = post - fast;
  const adj = _r1(raw * (_GI[gi]||1.0));
  let grade, label, pct;
  if (adj < 30)      { grade='normal';  label='정상'; pct=Math.round(adj/30*30); }
  else if (adj < 60) { grade='caution'; label='주의'; pct=30+Math.round((adj-30)/30*40); }
  else               { grade='danger';  label='위험'; pct=Math.min(100,70+Math.round((adj-60)/60*30)); }
  return {
    raw_spike:_r1(raw), adjusted_spike:adj,
    grade, grade_label:label, risk_pct:pct,
    golden_time:{ start_min:30, end_min:60, recommended:'식후 30~60분 사이 15~30분 걷기를 권장합니다.' },
  };
}
function _calcMacros(u) {
  const tdee = _calcTDEE(u);
  const [cr,pr,fr] = _MAC[u.user_type] || _MAC.general;
  return {
    tdee,
    carbs_g:   Math.round(tdee*cr/4),
    protein_g: Math.round(tdee*pr/4),
    fat_g:     Math.round(tdee*fr/9),
    ratio:{ carbs:cr, protein:pr, fat:fr },
  };
}

// ── AI 식단 추천 (DietAdvisor 포팅) ─────────────────────────────
const _LOW_GI = [
  '오트밀 (GI 55)','현미 (GI 55)','고구마 (GI 55)',
  '콩류 (렌틸콩, 병아리콩, GI 30~40)','채소류 (브로콜리, 시금치, GI 15~30)',
  '사과, 베리류 (GI 35~40)','호밀빵 (GI 50)','그릭 요거트 (GI 11)',
  '견과류 (아몬드, 호두, GI 15~25)',
];
const _DIET_PATTERNS = {
  low_carb:    { name:'저탄수화물 식이', description:'탄수화물을 하루 100~130g으로 제한하여 혈당 변동을 최소화합니다.' },
  mediterranean:{ name:'지중해식 식이', description:'올리브오일, 생선, 채소, 통곡물 위주의 식단으로 인슐린 감수성을 향상시킵니다.' },
  high_protein: { name:'고단백 식이',   description:'단백질을 체중 1kg당 1.6~2g 섭취하여 포만감을 높이고 근육을 보호합니다.' },
};

function _analyzeDiet(user, glucoseRecs, mealRecs, exRecs) {
  let insights=[], recs=[], add=[], limit=[], risk='low';

  if (glucoseRecs.length) {
    const vals = glucoseRecs.map(r=>r.value).filter(v=>v>0);
    if (vals.length) {
      const avg = vals.reduce((a,b)=>a+b,0)/vals.length;
      const mx  = Math.max(...vals);
      if (avg>180) {
        risk='high';
        insights.push(`🔴 7일 평균 혈당이 ${avg.toFixed(0)} mg/dL로 높습니다.`);
        recs.push({ priority:'high', action:'탄수화물 섭취량을 하루 130g 이하로 줄이세요.', reason:'평균 혈당이 지속적으로 높습니다.' });
        limit.push('흰쌀밥','흰빵','설탕 음료','과자류','감자튀김');
        add.push(..._LOW_GI.slice(0,5));
      } else if (avg>140) {
        risk='medium';
        insights.push(`🟡 7일 평균 혈당이 ${avg.toFixed(0)} mg/dL입니다. 주의가 필요합니다.`);
        recs.push({ priority:'medium', action:'고GI 식품을 저GI 식품으로 교체하세요.', reason:'혈당이 정상 범위를 약간 초과하고 있습니다.' });
        add.push(..._LOW_GI.slice(0,3));
        limit.push('흰쌀밥 (1공기 → 반공기)','빵류','단 음료');
      } else {
        insights.push(`🟢 7일 평균 혈당 ${avg.toFixed(0)} mg/dL — 정상 범위입니다.`);
      }
      if (mx>250) { insights.push(`⚠️ 최근 혈당 최고치 ${mx.toFixed(0)} mg/dL — 의사와 상담하세요.`); risk='high'; }
    }
  }

  if (exRecs.length < 3) {
    insights.push(`🏃 최근 7일 운동 기록이 ${exRecs.length}건입니다. 주 3회 이상 운동을 권장합니다.`);
    recs.push({ priority:'medium', action:'식후 30분 걷기를 매일 실천하세요.', reason:'운동은 인슐린 없이도 혈당을 낮추는 가장 효과적인 방법입니다.' });
  }

  let pat;
  if (user.user_type==='diabetic')     pat = risk==='low' ? 'mediterranean' : 'low_carb';
  else if (user.user_type==='pre_diabetic') pat = risk==='low' ? 'mediterranean' : 'low_carb';
  else pat = exRecs.length>=4 ? 'high_protein' : 'mediterranean';

  if (!insights.length) insights.push('✅ 건강 데이터가 충분하지 않습니다. 더 많은 기록을 쌓아주세요.');
  if (!recs.length) recs.push({ priority:'low', action:'현재 식단을 유지하고 규칙적으로 기록하세요.', reason:'데이터가 쌓일수록 더 맞춤화된 추천을 제공합니다.' });

  return {
    risk_level: risk, insights,
    recommendations: recs.sort((a,b)=>({high:0,medium:1,low:2}[a.priority]-{high:0,medium:1,low:2}[b.priority])),
    foods_to_add:   [...new Set(add)],
    foods_to_limit: [...new Set(limit)],
    pattern:        _DIET_PATTERNS[pat].name,
    pattern_detail: _DIET_PATTERNS[pat].description,
    _model: 'js_rule_based_v1',
  };
}

// ── 알림 타이머 ──────────────────────────────────────────────────
const _notif = { last_meal:null, last_glucose:null, last_water:null };

// ── window.eel 모의 객체 ─────────────────────────────────────────
// await eel.func(args)() 패턴과 완전 호환
window.eel = {

  // ── 계정 ──────────────────────────────────────────────────────
  list_accounts: () => async () => {
    try {
      const all = await _idb.getAll('accounts');
      return _ok(all.map(a => ({ id:a.id, username:a.username })));
    } catch(e) { return _err(String(e)); }
  },

  login_user: (username, password) => async () => {
    try {
      const hash = await _sha256(password);
      const all  = await _idb.getAll('accounts');
      const acc  = all.find(a => a.username===username.trim() && a.password_hash===hash);
      if (!acc) return _err('이름 또는 비밀번호가 올바르지 않습니다.');
      _sess = { userId:acc.id, user:acc.profile };
      return _ok({ user_id:acc.id, username:acc.username, profile:acc.profile });
    } catch(e) { return _err(String(e)); }
  },

  logout_user: () => async () => {
    _sess = { userId:null, user:null };
    return _ok({ message:'로그아웃 완료' });
  },

  change_password: (old_pw, new_pw) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      if (new_pw.length < 4) return _err('비밀번호는 4자 이상이어야 합니다.');
      const acc = await _idb.get('accounts', _sess.userId);
      if (acc.password_hash !== await _sha256(old_pw)) return _err('현재 비밀번호가 올바르지 않습니다.');
      acc.password_hash = await _sha256(new_pw);
      await _idb.put('accounts', acc);
      return _ok({ message:'비밀번호가 변경됐습니다.' });
    } catch(e) { return _err(String(e)); }
  },

  delete_account: (password) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const acc = await _idb.get('accounts', _sess.userId);
      if (acc.password_hash !== await _sha256(password)) return _err('비밀번호가 올바르지 않습니다.');
      await _idb.delete('accounts', _sess.userId);
      for (const t of ['glucose','meals','exercise']) {
        const rows = await _idb.getByIdx(t, 'user_id', _sess.userId);
        for (const r of rows) await _idb.delete(t, r.id);
      }
      _sess = { userId:null, user:null };
      return _ok({ message:'계정이 삭제됐습니다.' });
    } catch(e) { return _err(String(e)); }
  },

  create_user: (profile, password='1234') => async () => {
    try {
      const acc = { username:profile.name, password_hash:await _sha256(password), profile, created_at:_now() };
      const id  = await _idb.add('accounts', acc);
      _sess = { userId:id, user:profile };
      return _ok({ ...profile, user_id:id });
    } catch(e) {
      if (String(e).includes('unique') || String(e).includes('Key already')) return _err(`'${profile.name}' 이름이 이미 사용 중입니다.`);
      return _err(String(e));
    }
  },

  load_user: () => async () => {
    return _ok(_sess.user || null);
  },

  update_user: (fields) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const acc = await _idb.get('accounts', _sess.userId);
      acc.profile = { ...acc.profile, ...fields };
      await _idb.put('accounts', acc);
      _sess.user = acc.profile;
      return _ok(acc.profile);
    } catch(e) { return _err(String(e)); }
  },

  // ── 모드 ──────────────────────────────────────────────────────
  get_mode_config: (user_type) => async () => {
    const ut  = user_type || _sess.user?.user_type || 'general';
    const cfg = _MODES[ut];
    return cfg ? _ok(cfg) : _err(`알 수 없는 모드: ${ut}`);
  },

  switch_mode: (new_type) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const acc = await _idb.get('accounts', _sess.userId);
      acc.profile = { ...acc.profile, user_type:new_type };
      await _idb.put('accounts', acc);
      _sess.user = acc.profile;
      return _ok({ profile:acc.profile, config:_MODES[new_type] });
    } catch(e) { return _err(String(e)); }
  },

  // ── 건강 계산 ──────────────────────────────────────────────────
  calc_bmr_tdee: () => async () => {
    if (!_sess.user) return _err('로그인이 필요합니다.');
    return _ok({ bmr:_calcBMR(_sess.user), tdee:_calcTDEE(_sess.user) });
  },

  calc_insulin_dose: (carbs_g, cur_bg, ex='none') => async () => {
    if (!_sess.user) return _err('로그인이 필요합니다.');
    const u = _sess.user;
    if (u.user_type !== 'diabetic') return _err('인슐린 계산은 당뇨인 모드에서만 사용 가능합니다.');
    return _ok(_calcInsulin(carbs_g, cur_bg, u.target_bg||120, u.cir||10, u.isf||50, ex));
  },

  calc_iob: (units, hrs) => async () => {
    if (!_sess.user) return _err('로그인이 필요합니다.');
    const dur = _sess.user.insulin_type==='rapid' ? 4.0 : 6.0;
    return _ok({ iob:_calcIOB(units, hrs, dur), duration:dur });
  },

  calc_spike_risk: (fast, post, gi='medium') => async () => {
    return _ok(_calcSpike(fast, post, gi));
  },

  calc_macro_targets: () => async () => {
    if (!_sess.user) return _err('로그인이 필요합니다.');
    return _ok(_calcMacros(_sess.user));
  },

  // ── 기록 저장 ──────────────────────────────────────────────────
  log_glucose: (value, memo='') => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const id = await _idb.add('glucose', { user_id:_sess.userId, value, memo, recorded_at:_now() });
      return _ok({ id });
    } catch(e) { return _err(String(e)); }
  },

  log_meal: (data) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const id = await _idb.add('meals', { user_id:_sess.userId, ...data, recorded_at:data.recorded_at||_now() });
      return _ok({ id });
    } catch(e) { return _err(String(e)); }
  },

  log_exercise: (data) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const id = await _idb.add('exercise', { user_id:_sess.userId, ...data, recorded_at:data.recorded_at||_now() });
      return _ok({ id });
    } catch(e) { return _err(String(e)); }
  },

  get_history: (table, days=7) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      return _ok(await _getRecent(table, days, _sess.userId));
    } catch(e) { return _err(String(e)); }
  },

  // ── 데이터 백업 ────────────────────────────────────────────────
  export_all_data: () => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const glucose  = await _getRecent('glucose',  365, _sess.userId);
      const meals    = await _getRecent('meals',    365, _sess.userId);
      const exercise = await _getRecent('exercise', 365, _sess.userId);
      const data = {
        version:'1.0', app:'GlucoGuide', exported_at:_now(),
        profile:_sess.user, glucose, meals, exercise,
        summary:{ glucose_count:glucose.length, meal_count:meals.length, exercise_count:exercise.length },
      };
      const json_str = JSON.stringify(data, null, 2);
      const filename = `glucoguide_backup_${_now().slice(0,10).replace(/-/g,'')}.json`;
      return _ok({ json_str, filename });
    } catch(e) { return _err(String(e)); }
  },

  import_data: (json_str) => async () => {
    try {
      if (!_sess.userId) return _err('로그인이 필요합니다.');
      const data = JSON.parse(json_str);
      if (data.app !== 'GlucoGuide') return _err('GlucoGuide 백업 파일이 아닙니다.');
      let cnt = { profile:0, glucose:0, meals:0, exercise:0 };
      if (data.profile) {
        const acc = await _idb.get('accounts', _sess.userId);
        acc.profile = data.profile; await _idb.put('accounts', acc);
        _sess.user = data.profile; cnt.profile=1;
      }
      for (const r of (data.glucose ||[])) { const {id,...row}=r; await _idb.add('glucose', {...row, user_id:_sess.userId}); cnt.glucose++; }
      for (const r of (data.meals   ||[])) { const {id,...row}=r; await _idb.add('meals',   {...row, user_id:_sess.userId}); cnt.meals++;   }
      for (const r of (data.exercise||[])) { const {id,...row}=r; await _idb.add('exercise',{...row, user_id:_sess.userId}); cnt.exercise++; }
      return _ok({ success:true, message:`복원 완료: 혈당 ${cnt.glucose}건, 식사 ${cnt.meals}건, 운동 ${cnt.exercise}건`, imported:cnt });
    } catch(e) { return _err(`가져오기 실패: ${e}`); }
  },

  // ── 알림 ──────────────────────────────────────────────────────
  get_pending_notifications: () => async () => {
    const now = Date.now(); const pending = [];
    if (_notif.last_meal) {
      const el = (now - _notif.last_meal) / 60000;
      if (el>=30 && el<65) pending.push({ type:'golden_time_start', title:'⚡ 운동 골든타임!', body:'식사 후 30분이 지났습니다. 지금 15~30분 걷기 운동을 하면 혈당 스파이크를 줄일 수 있어요.', minutes_overdue:Math.round(el-30) });
    }
    return _ok(pending);
  },
  notify_meal_logged:    () => async () => { _notif.last_meal    = Date.now(); return _ok({}); },
  notify_glucose_logged: () => async () => { _notif.last_glucose = Date.now(); return _ok({}); },
  notify_water_logged:   () => async () => { _notif.last_water   = Date.now(); return _ok({}); },

  // ── AI 식단 분석 ──────────────────────────────────────────────
  get_diet_advice: () => async () => {
    try {
      if (!_sess.userId || !_sess.user) return _err('로그인이 필요합니다.');
      const [g, m, e] = await Promise.all([
        _getRecent('glucose',  7, _sess.userId),
        _getRecent('meals',    7, _sess.userId),
        _getRecent('exercise', 7, _sess.userId),
      ]);
      return _ok(_analyzeDiet(_sess.user, g, m, e));
    } catch(e) { return _err(String(e)); }
  },
};

console.log('[GlucoGuide PWA] JS Backend ready (IndexedDB + all calculations)');
