// =============================================
//  DATA PERSISTENCE LAYER (localStorage)
// =============================================
const STORAGE_KEY = 'fitplan_data';

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) { console.warn('localStorage full', e); }
}

function getDefaultData() {
  return { profile: null, plan: null, checkins: [], planStartDate: null, planVersion: 1 };
}

// =============================================
//  MOTTO ENGINE
// =============================================
const mottoList = ['自律即自由','日拱一卒','功不唐捐','极度自律','百炼成钢','破茧成蝶','战胜自己','超越极限','你比想象中强大','坚持就是胜利','身体是神殿','雕刻更好的自己'];
let mottoIndex = Math.floor(Math.random() * mottoList.length);

function showMotto() {
  const el = document.getElementById('cornerMotto');
  el.classList.remove('hidden');
  document.getElementById('mottoText').textContent = mottoList[mottoIndex];
}

function rotateMotto() {
  mottoIndex = (mottoIndex + 1) % mottoList.length;
  const t = document.getElementById('mottoText');
  t.style.opacity = '0'; t.style.transform = 'translateY(-6px)'; t.style.transition = 'all 0.2s ease';
  setTimeout(() => { t.textContent = mottoList[mottoIndex]; t.style.opacity = '1'; t.style.transform = 'translateY(0)'; }, 200);
}

// =============================================
//  FORM VALIDATION (real-time)
// =============================================
function sh(id, msg, cls) { const e = document.getElementById(id); if (e) { e.textContent = msg; e.className = 'form-hint ' + (cls || ''); } }
function ch(id) { const e = document.getElementById(id); if (e) { e.textContent = ''; e.className = 'form-hint'; } }

document.addEventListener('DOMContentLoaded', () => {
  // Real-time field validation listeners (same as before)
  document.getElementById('currentWeight').addEventListener('input', function() {
    const v = parseFloat(this.value);
    if (!this.value) { ch('hintCurrentWeight'); return; }
    if (v < 30) sh('hintCurrentWeight', '⚠️ 体重不能低于30kg', 'warn');
    else if (v > 200) sh('hintCurrentWeight', '⚠️ 请确认体重是否准确', 'warn');
    else sh('hintCurrentWeight', '✅ 数值合理', 'ok');
    updateCombinedHints();
  });
  document.getElementById('targetWeight').addEventListener('input', function() {
    const v = parseFloat(this.value), cw = parseFloat(document.getElementById('currentWeight').value);
    if (!this.value) { ch('hintTargetWeight'); return; }
    if (cw && v >= cw) sh('hintTargetWeight', '⚠️ 目标体重需低于当前体重', 'warn');
    else if (v < 30) sh('hintTargetWeight', '⚠️ 目标体重不能低于30kg', 'warn');
    else if (cw) { const w = parseInt(document.getElementById('duration').value) || 4; const r = (cw - v) / w; if (r > 1.5) sh('hintTargetWeight', '⚠️ 减重速度偏快', 'warn'); else sh('hintTargetWeight', '✅ 目标合理', 'ok'); }
  });
  document.getElementById('duration').addEventListener('input', function() {
    const v = parseInt(this.value);
    if (!this.value) { ch('hintDuration'); return; }
    if (v < 1) sh('hintDuration', '⚠️ 周期至少1周', 'warn');
    else if (v > 52) sh('hintDuration', '⚠️ 超过一年建议分阶段', 'warn');
    else { const cw = parseFloat(document.getElementById('currentWeight').value), tw = parseFloat(document.getElementById('targetWeight').value);
      if (cw && tw && cw > tw) { const r = (cw - tw) / v; if (r > 1.5) sh('hintDuration', '⚠️ 太快！建议 ≥' + Math.ceil((cw-tw)/1.0) + '周', 'warn'); else sh('hintDuration', '✅ 节奏合理（~' + r.toFixed(1) + 'kg/周）', 'ok'); } }
  });
  document.getElementById('height').addEventListener('input', function() { const v = parseInt(this.value); if (!this.value) ch('hintHeight'); else if (v < 100 || v > 250) sh('hintHeight', '⚠️ 请核实身高', 'warn'); else sh('hintHeight', '✅ 合理', 'ok'); });
  document.getElementById('age').addEventListener('input', function() { const v = parseInt(this.value); if (!this.value) ch('hintAge'); else if (v < 10 || v > 100) sh('hintAge', '⚠️ 请核实年龄', 'warn'); else if (v >= 60) sh('hintAge', '💡 建议在医生指导下减脂', 'info'); else sh('hintAge', '✅ 合理', 'ok'); });
  document.getElementById('gender').addEventListener('change', function() { if (this.value) sh('hintGender', '✅', 'ok'); else ch('hintGender'); });
  document.getElementById('activity').addEventListener('change', function() { if (this.value) sh('hintActivity', '✅', 'ok'); else ch('hintActivity'); });
  document.getElementById('userName').addEventListener('input', function() { if (this.value.trim()) sh('hintName', '✅', 'ok'); else ch('hintName'); });
  document.getElementById('userPhone').addEventListener('input', function() {
    const v = this.value.replace(/\s/g, '');
    if (!v) { ch('hintPhone'); return; }
    if (/^\d{11}$/.test(v)) sh('hintPhone', '✅ 手机号格式正确', 'ok');
    else if (/^\d{1,10}$/.test(v)) sh('hintPhone', '📱 还差' + (11 - v.length) + '位数字', 'info');
    else sh('hintPhone', '⚠️ 请输入11位手机号码', 'warn');
  });

  // Init
  initApp();
});

function updateCombinedHints() {
  const cw = parseFloat(document.getElementById('currentWeight').value);
  const tw = parseFloat(document.getElementById('targetWeight').value);
  const dur = parseInt(document.getElementById('duration').value);
  if (cw && tw && dur && cw > tw) {
    const rate = (cw - tw) / dur;
    if (rate > 1.5) sh('hintDuration', '⚠️ 每周' + rate.toFixed(1) + 'kg太快！建议 ≥' + Math.ceil((cw-tw)/1.0) + '周', 'warn');
  }
}

function toggleOptionalFields() {
  document.getElementById('optionalToggle').classList.toggle('expanded');
  document.getElementById('optionalFields').classList.toggle('open');
}

// =============================================
//  APP INIT - Decide first-time vs returning
// =============================================
function initApp() {
  const stored = loadData();
  if (stored && stored.profile && stored.plan) {
    // Returning user → show check-in modal
    showCheckinModal(stored);
  } else {
    // First-time user → show questionnaire
    document.getElementById('questionnaireModal').classList.remove('hidden');
  }
}

// =============================================
//  CHECK-IN MODAL
// =============================================
function showCheckinModal(stored) {
  const lastCheckin = stored.checkins && stored.checkins.length > 0 ? stored.checkins[stored.checkins.length - 1] : null;
  const daysSinceLast = lastCheckin ? Math.floor((Date.now() - lastCheckin.date) / 86400000) : null;

  // Customize header based on timing
  const title = document.getElementById('checkinTitle');
  const subtitle = document.getElementById('checkinSubtitle');
  const icon = document.getElementById('checkinIcon');

  if (!lastCheckin) {
    title.textContent = '欢迎回来！📋';
    subtitle.textContent = '看起来这是你第一次打卡，记录今天的体重吧';
    icon.textContent = '👋';
  } else if (daysSinceLast === 0) {
    title.textContent = '今日再次打卡 💪';
    subtitle.textContent = '一天多次记录？没问题，我们会取最新数据';
    icon.textContent = '🔄';
  } else if (daysSinceLast === 1) {
    title.textContent = '昨天怎么样？📋';
    subtitle.textContent = '记录今天的体重，看看和昨天的变化';
    icon.textContent = '📋';
  } else if (daysSinceLast >= 2) {
    title.textContent = '好久不见！📋';
    subtitle.textContent = '已经 ' + daysSinceLast + ' 天没打卡了，今天的情况如何？';
    icon.textContent = '⏰';
  }

  // Pre-fill last weight as placeholder
  const weightInput = document.getElementById('checkinWeight');
  if (lastCheckin) {
    weightInput.placeholder = '上次: ' + lastCheckin.weight + ' kg';
  } else {
    weightInput.placeholder = '例如: ' + stored.profile.currentWeight;
  }

  // Show weight diff hint on input
  document.getElementById('checkinWeight').oninput = function() {
    const v = parseFloat(this.value);
    const hint = document.getElementById('hintCheckinWeight');
    if (!this.value) { hint.textContent = ''; hint.className = 'form-hint'; return; }
    if (lastCheckin) {
      const diff = (v - lastCheckin.weight).toFixed(1);
      if (diff < 0) { hint.textContent = '🎉 比上次轻了 ' + Math.abs(diff) + ' kg！继续保持！'; hint.className = 'form-hint ok'; }
      else if (diff > 0) { hint.textContent = '📈 比上次重了 ' + diff + ' kg，偶尔波动很正常'; hint.className = 'form-hint warn'; }
      else { hint.textContent = '体重没变，稳定也是进步'; hint.className = 'form-hint info'; }
    }
    // Check vs plan expectations
    if (stored.plan && stored.planStartDate) {
      const elapsedDays = Math.max(0, Math.floor((Date.now() - stored.planStartDate) / 86400000));
      const expectedWeight = stored.profile.currentWeight - (stored.plan.weeklyLoss * elapsedDays / 7);
      if (v > expectedWeight + 1) {
        hint.textContent += ' | ⚠️ 落后预期进度，可能需要调整方案';
        hint.className = 'form-hint warn';
      }
    }
  };

  document.getElementById('checkinModal').classList.remove('hidden');
}

function skipCheckin() {
  document.getElementById('checkinModal').classList.add('hidden');
  const stored = loadData();
  if (stored && stored.plan) {
    // Check if goal already reached (from previous check-ins)
    const latestCheckin = stored.checkins && stored.checkins.length > 0 ? stored.checkins[stored.checkins.length - 1] : null;
    const goalReached = latestCheckin && latestCheckin.weight <= stored.profile.targetWeight;
    const afterAnim = () => renderDashboard(stored.plan, stored);
    if (goalReached) {
      showCelebration(stored.plan, stored, afterAnim);
    } else {
      showMotivation(afterAnim);
    }
  }
}

document.getElementById('checkinForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const weight = parseFloat(document.getElementById('checkinWeight').value);
  const mood = parseInt(document.getElementById('checkinMood').value);
  const note = document.getElementById('checkinNote').value.trim();

  const stored = loadData() || getDefaultData();
  if (!stored.checkins) stored.checkins = [];

  // If already checked in today, update the last entry
  const today = new Date().toDateString();
  const existingIdx = stored.checkins.findIndex(c => new Date(c.date).toDateString() === today);

  const entry = { date: Date.now(), weight, mood, note };

  if (existingIdx >= 0) {
    stored.checkins[existingIdx] = entry;
  } else {
    stored.checkins.push(entry);
  }

  // Keep max 90 days
  if (stored.checkins.length > 90) stored.checkins = stored.checkins.slice(-90);

  // Check if progress is off-track & suggest adjustment
  const assessment = assessProgress(stored);
  if (assessment.needsAdjustment) {
    stored._pendingAdjustment = assessment;
  }

  saveData(stored);
  document.getElementById('checkinModal').classList.add('hidden');

  // Check if goal reached!
  const goalReached = weight <= stored.profile.targetWeight;

  const afterAnimation = () => {
    if (assessment.needsAdjustment && assessment.severity === 'bad') {
      if (confirm(assessment.message + '\n\n是否重新调整方案？点击确定将根据最新数据优化方案。')) {
        stored.plan = calculatePlanFromProfile(stored.profile, stored);
        stored.planVersion = (stored.planVersion || 1) + 1;
        stored.planStartDate = Date.now();
        stored._pendingAdjustment = null;
        saveData(stored);
      }
    }
    renderDashboard(stored.plan, stored);
  };

  if (goalReached) {
    showCelebration(stored.plan, stored, afterAnimation);
  } else {
    showMotivation(afterAnimation);
  }
});

// =============================================
//  PROGRESS ASSESSMENT
// =============================================
function assessProgress(stored) {
  if (!stored.checkins || stored.checkins.length < 3) return { needsAdjustment: false };

  const plan = stored.plan;
  if (!plan) return { needsAdjustment: false };

  const recentCheckins = stored.checkins.slice(-7);
  const firstRecent = recentCheckins[0];
  const lastRecent = recentCheckins[recentCheckins.length - 1];
  const daysSpan = Math.max(1, Math.floor((lastRecent.date - firstRecent.date) / 86400000));
  const actualLoss = firstRecent.weight - lastRecent.weight;
  const expectedLoss = (plan.weeklyLoss / 7) * daysSpan;

  // Calculate trend
  const weights = recentCheckins.map(c => c.weight);
  const trend = calculateTrend(weights);

  const result = { needsAdjustment: false, severity: 'good', message: '', actualLoss, expectedLoss, trend, daysSpan };

  if (trend === 'up' && actualLoss < -0.3) {
    result.needsAdjustment = true;
    result.severity = 'bad';
    result.message = '⚠️ 最近 ' + daysSpan + ' 天体重不降反升 ' + Math.abs(actualLoss).toFixed(1) + 'kg。可能是饮食超标或运动不足，建议重新评估方案。';
  } else if (actualLoss < expectedLoss * 0.3 && daysSpan >= 5) {
    result.needsAdjustment = true;
    result.severity = 'bad';
    result.message = '⚠️ 近 ' + daysSpan + ' 天仅减 ' + actualLoss.toFixed(1) + 'kg（预期 ' + expectedLoss.toFixed(1) + 'kg），减脂效果不佳。建议调整热量摄入或增加运动量。';
  } else if (actualLoss < expectedLoss * 0.6 && daysSpan >= 5) {
    result.needsAdjustment = true;
    result.severity = 'warn';
    result.message = '💡 近 ' + daysSpan + ' 天减了 ' + actualLoss.toFixed(1) + 'kg（预期 ' + expectedLoss.toFixed(1) + 'kg），略有滞后但仍有进展。是否微调方案？';
  } else if (actualLoss >= expectedLoss * 0.8) {
    result.severity = 'good';
    result.message = '🎉 进展顺利！近 ' + daysSpan + ' 天减了 ' + actualLoss.toFixed(1) + 'kg，按计划进行中！';
  }

  return result;
}

function calculateTrend(weights) {
  if (weights.length < 3) return 'flat';
  let ups = 0, downs = 0;
  for (let i = 1; i < weights.length; i++) {
    if (weights[i] > weights[i-1] + 0.1) ups++;
    else if (weights[i] < weights[i-1] - 0.1) downs++;
  }
  if (downs > ups) return 'down';
  if (ups > downs) return 'up';
  return 'flat';
}

function calculatePlanFromProfile(profile, stored) {
  // Re-calculate plan with potentially updated weight from checkins
  const latestCheckin = stored && stored.checkins && stored.checkins.length > 0 ? stored.checkins[stored.checkins.length - 1] : null;
  const currentWeight = latestCheckin ? latestCheckin.weight : profile.currentWeight;
  const remainingWeight = Math.max(0.5, currentWeight - profile.targetWeight);

  // Estimate remaining duration
  const elapsedDays = stored && stored.planStartDate ? Math.max(0, Math.floor((Date.now() - stored.planStartDate) / 86400000)) : 0;
  const originalDurationDays = profile.duration * 7;
  const remainingDays = Math.max(14, originalDurationDays - elapsedDays);
  const remainingWeeks = Math.ceil(remainingDays / 7);

  const data = {
    currentWeight, targetWeight: profile.targetWeight,
    duration: remainingWeeks, height: profile.height, age: profile.age,
    gender: profile.gender, activity: profile.activity,
    allergies: profile.allergies || '', dietPreference: profile.dietPreference || '',
    customCalorieCap: profile.customCalorieCap || 0, notes: ''
  };
  return calculatePlan(data);
}

// =============================================
//  CORE CALCULATION ENGINE
// =============================================
function calculateBMR(weight, height, age, gender) {
  return gender === 'male' ? 10 * weight + 6.25 * height - 5 * age + 5 : 10 * weight + 6.25 * height - 5 * age - 161;
}

function calculatePlan(data) {
  const { currentWeight, targetWeight, duration, height, age, gender, activity } = data;
  const weightLoss = Math.max(0.1, currentWeight - targetWeight);
  const bmr = calculateBMR(currentWeight, height, age, gender);
  let tdee = Math.round(bmr * activity);
  const weeklyLoss = weightLoss / Math.max(1, duration);
  const dailyDeficit = Math.round((weeklyLoss * 7700) / 7);
  let dietCalories = Math.round(tdee - dailyDeficit);
  const safeMin = Math.max(1200, Math.round(bmr * 0.8));
  dietCalories = Math.max(dietCalories, safeMin);
  if (data.customCalorieCap && data.customCalorieCap > 0) {
    dietCalories = Math.min(dietCalories, data.customCalorieCap);
    dietCalories = Math.max(dietCalories, safeMin);
  }
  const normalCalories = tdee;

  let pm = 2.0, fp = 0.25;
  if (data.dietPreference === 'high-protein') { pm = 2.5; fp = 0.20; }
  if (data.dietPreference === 'low-carb') { pm = 2.2; fp = 0.30; }
  if (data.dietPreference === 'mediterranean') { pm = 1.8; fp = 0.32; }
  if (data.dietPreference === 'vegetarian') { pm = 1.6; fp = 0.22; }

  const proteinG = Math.round(currentWeight * pm);
  const proteinCal = proteinG * 4;
  const fatG = Math.round((dietCalories * fp) / 9);
  const fatCal = fatG * 9;
  const carbCal = dietCalories - proteinCal - fatCal;
  const carbG = Math.round(carbCal / 4);
  const waterMl = Math.round(currentWeight * 40);
  const waterGlasses = Math.ceil(waterMl / 250);
  const bmi = (currentWeight / ((height / 100) ** 2)).toFixed(1);

  // ═══ 第二阶段：维持期（达到目标体重后） ═══
  const targetBMR = calculateBMR(targetWeight, height, age, gender);
  const maintenanceCalories = Math.round(targetBMR * activity);
  const mProteinG = Math.round(targetWeight * pm);
  const mProteinCal = mProteinG * 4;
  const mFatG = Math.round((maintenanceCalories * fp) / 9);
  const mFatCal = mFatG * 9;
  const mCarbCal = maintenanceCalories - mProteinCal - mFatCal;
  const mCarbG = Math.round(mCarbCal / 4);

  return {
    currentWeight, targetWeight, duration, height, age, gender,
    bmr: Math.round(bmr), tdee, normalCalories, dietCalories, dailyDeficit,
    weeklyLoss: weeklyLoss.toFixed(2), weightLoss: weightLoss.toFixed(1),
    proteinG, proteinCal, fatG, fatCal, carbG, carbCal, waterMl, waterGlasses, bmi, safeMin,
    // 第二阶段（维持期）数据
    maintenanceCalories, mProteinG, mProteinCal, mFatG, mFatCal, mCarbG, mCarbCal,
    allergies: data.allergies || '', dietPreference: data.dietPreference || ''
  };
}

// =============================================
//  RENDER DASHBOARD
// =============================================
function renderDashboard(plan, stored) {
  // Migrate old plan data: add maintenanceCalories if missing
  if (!plan.maintenanceCalories) {
    plan.maintenanceCalories = Math.round(calculateBMR(plan.targetWeight, plan.height, plan.age, plan.gender) * (plan.activity || 1.55));
    const pm = plan.proteinG / plan.currentWeight; // infer protein multiplier
    plan.mProteinG = Math.round(plan.targetWeight * pm);
    plan.mProteinCal = plan.mProteinG * 4;
    plan.mFatG = Math.round((plan.maintenanceCalories * (plan.fatCal / plan.dietCalories)) / 9);
    plan.mFatCal = plan.mFatG * 9;
    plan.mCarbCal = plan.maintenanceCalories - plan.mProteinCal - plan.mFatCal;
    plan.mCarbG = Math.round(plan.mCarbCal / 4);
    if (stored) { stored.plan = plan; saveData(stored); }
  }
  const dash = document.getElementById('mainDashboard');
  dash.classList.remove('hidden');
  showMotto();

  // Status banner
  const banner = document.getElementById('statusBanner');

  // Check if goal reached
  const latestWt = stored && stored.checkins && stored.checkins.length > 0 ? stored.checkins[stored.checkins.length - 1].weight : plan.currentWeight;
  const goalReached = stored && stored.profile && latestWt <= stored.profile.targetWeight;

  if (goalReached) {
    banner.innerHTML = `
      <div class="status-banner good" style="background:linear-gradient(135deg,#fff9e6,#fff3cd);color:#856404;border-color:#ffc107;font-size:15px;">
        <span class="banner-icon">🏆</span>
        <span><strong>恭喜达成目标！</strong> 你已成功减至 ${latestWt}kg，进入维持阶段。继续保持运动和健康饮食习惯！</span>
      </div>`;
  } else {
    const assessment = stored ? assessProgress(stored) : { needsAdjustment: false, severity: 'good', message: '' };
    if (assessment.message && stored && stored.checkins && stored.checkins.length >= 3) {
      banner.innerHTML = `
        <div class="status-banner ${assessment.severity}">
          <span class="banner-icon">${assessment.severity === 'good' ? '🎉' : assessment.severity === 'warn' ? '💡' : '⚠️'}</span>
          <span>${assessment.message}</span>
          ${assessment.needsAdjustment ? '<span class="banner-action"><button onclick="requestAdjustment()">🔄 调整方案</button></span>' : ''}
        </div>`;
    } else if (stored && stored.planVersion && stored.planVersion > 1) {
      banner.innerHTML = `<div class="status-banner info" style="background:#e3f2fd;color:#1565c0;border-color:#90caf9;"><span class="banner-icon">🔄</span><span>方案已更新至第 ${stored.planVersion} 版，根据你的最新进展优化</span></div>`;
    } else {
      banner.innerHTML = '';
    }
  }

  // Subtitle with day count
  const ds = document.getElementById('dashboardSubtitle');
  if (stored && stored.planStartDate) {
    const days = Math.max(0, Math.floor((Date.now() - stored.planStartDate) / 86400000));
    ds.textContent = '科学定制 · 健康减脂 · 已坚持 ' + days + ' 天';
  }

  // User info bar
  const userBar = document.getElementById('userInfoBar');
  const bmiCat = getBMICategory(plan.bmi);
  const profile = stored ? stored.profile : null;
  userBar.innerHTML = `
    ${profile && profile.userName ? '<div class="user-tag">👤 <span>' + profile.userName + '</span></div>' : ''}
    ${profile && profile.userPhone ? '<div class="user-tag">📱 <span>' + profile.userPhone + '</span></div>' : ''}
    <div class="user-tag">⚖️ 当前: <span>${plan.currentWeight} kg</span></div>
    <div class="user-tag">🎯 目标: <span>${plan.targetWeight} kg</span></div>
    <div class="user-tag">📉 减重: <span>${plan.weightLoss} kg</span></div>
    <div class="user-tag">📅 周期: <span>${plan.duration} 周</span></div>
    <div class="user-tag">📊 BMI: <span>${plan.bmi} (${bmiCat})</span></div>`;
  if (plan.dietPreference) {
    const pn = { 'high-protein': '高蛋白', 'low-carb': '低碳水', 'mediterranean': '地中海', 'vegetarian': '素食' };
    userBar.innerHTML += `<div class="user-tag">🍽️ <span>${pn[plan.dietPreference] || plan.dietPreference}</span></div>`;
  }
  if (plan.allergies) userBar.innerHTML += `<div class="user-tag">🚫 <span>${plan.allergies}</span></div>`;

  // Progress section (returning users)
  renderProgressSection(plan, stored);

  // Stats
  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card"><div class="stat-value">${plan.dietCalories}</div><div class="stat-unit">千卡 / 天</div><div class="stat-label">减脂期每天吃</div></div>
    <div class="stat-card accent"><div class="stat-value">${plan.maintenanceCalories || Math.round(calculateBMR(plan.targetWeight, plan.height, plan.age, plan.gender) * (plan.activity || 1.55))}</div><div class="stat-unit">千卡 / 天</div><div class="stat-label">瘦下来后每天吃</div></div>
    <div class="stat-card warn"><div class="stat-value">-${plan.dailyDeficit}</div><div class="stat-unit">千卡 / 天</div><div class="stat-label">每天少吃的热量</div></div>
    <div class="stat-card info"><div class="stat-value">${plan.bmr}</div><div class="stat-unit">千卡 / 天</div><div class="stat-label">躺着不动也能消耗</div></div>
    <div class="stat-card"><div class="stat-value">${plan.proteinG}g</div><div class="stat-unit">蛋白质</div><div class="stat-label">每公斤体重 ${(plan.proteinG/plan.currentWeight).toFixed(1)}g</div></div>
    <div class="stat-card info"><div class="stat-value">${plan.waterMl}</div><div class="stat-unit">ml 水</div><div class="stat-label">每天至少喝这么多</div></div>`;

  renderComparison(plan);
  renderTwoPhasePlan(plan);
  renderMacros(plan);
  renderWaterTracker(plan);
  renderMealTimeline(plan, stored);
  renderRecipes(plan, stored);
  renderExerciseSection(plan);
  renderRestSection(plan);
  document.getElementById('deficitDisplay').textContent = plan.dailyDeficit;
  initLifestyleTabs();
  initOtherDietRows();
  loadDailyTracking();
  initSleepStars();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =============================================
//  PROGRESS SECTION (for returning users)
// =============================================
function renderProgressSection(plan, stored) {
  const section = document.getElementById('progressSection');
  if (!stored || !stored.checkins || stored.checkins.length < 1) {
    section.innerHTML = '';
    return;
  }

  const checkins = stored.checkins;
  const latest = checkins[checkins.length - 1];
  const first = checkins[0];
  const totalLost = first.weight - latest.weight;
  const totalDays = Math.max(1, Math.floor((latest.date - first.date) / 86400000));
  const weeklyAvg = totalDays >= 7 ? (totalLost / (totalDays / 7)).toFixed(2) : '计算中...';
  const daysSinceStart = stored.planStartDate ? Math.max(0, Math.floor((Date.now() - stored.planStartDate) / 86400000)) : totalDays;
  const expectedTotalLoss = (parseFloat(plan.weeklyLoss) / 7) * daysSinceStart;
  const progressPct = plan.weightLoss > 0 ? Math.min(100, Math.max(0, (totalLost / parseFloat(plan.weightLoss)) * 100)) : 0;

  // Summary cards
  let html = `
  <div class="section">
    <div class="section-title"><span class="emoji">📈</span> 减脂进度追踪</div>
    <div class="progress-summary">
      <div class="progress-card ${totalLost > 0 ? 'good' : 'warn'}">
        <div class="pc-value">${totalLost > 0 ? '−' : totalLost < 0 ? '+' : ''}${Math.abs(totalLost).toFixed(1)} kg</div>
        <div class="pc-label">累计减重</div>
      </div>
      <div class="progress-card info">
        <div class="pc-value">${typeof weeklyAvg === 'string' ? weeklyAvg : weeklyAvg + ' kg'}</div>
        <div class="pc-label">每周平均</div>
      </div>
      <div class="progress-card ${totalLost >= expectedTotalLoss * 0.8 ? 'good' : 'warn'}">
        <div class="pc-value">${progressPct.toFixed(0)}%</div>
        <div class="pc-label">目标完成度</div>
      </div>
      <div class="progress-card info">
        <div class="pc-value">${checkins.length} 次</div>
        <div class="pc-label">累计打卡</div>
      </div>
    </div>`;

  // Weight trend chart (last 14 entries)
  const recent = checkins.slice(-14);
  if (recent.length >= 3) {
    const maxW = Math.max(...recent.map(c => c.weight));
    const minW = Math.min(...recent.map(c => c.weight));
    const range = Math.max(1, maxW - minW);
    const chartH = 120;

    html += `
    <div class="weight-chart">
      <h4>📊 体重趋势（最近 ${recent.length} 次记录）</h4>
      <div class="chart-container">`;
    recent.forEach((c, i) => {
      const h = Math.max(8, ((c.weight - minW) / range) * chartH);
      const d = new Date(c.date);
      const label = (d.getMonth() + 1) + '/' + d.getDate();
      html += `
        <div class="chart-bar-group">
          <div class="chart-bar-value">${c.weight}</div>
          <div class="chart-bar actual" style="height:${h}px;" title="${label}: ${c.weight}kg"></div>
          <div class="chart-bar-label">${label}</div>
        </div>`;
    });
    html += `
      </div>
      <div class="chart-legend">
        <span><span class="dot actual"></span> 实际体重 (kg)</span>
      </div>
    </div>`;
  }

  // Recent check-in list
  html += `
    <div style="margin-top:12px;">
      <h4 style="font-size:13px;color:var(--text-light);margin-bottom:8px;">📋 最近打卡记录</h4>
      <div class="checkin-list">`;
  const reversed = [...checkins].reverse().slice(0, 10);
  reversed.forEach(c => {
    const d = new Date(c.date);
    const dateStr = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours().toString().padStart(2,'0') + ':' + d.getMinutes().toString().padStart(2,'0');
    const prev = checkins[checkins.indexOf(c) - 1];
    const diff = prev ? (c.weight - prev.weight).toFixed(1) : null;
    const diffCls = diff === null ? '' : diff < 0 ? 'down' : diff > 0 ? 'up' : 'same';
    const diffStr = diff === null ? '基准' : diff > 0 ? '↑' + diff : diff < 0 ? '↓' + Math.abs(diff) : '→0';
    const moodEmoji = { 5: '😄', 4: '🙂', 3: '😐', 2: '😣', 1: '😩' };
    html += `
      <div class="checkin-row">
        <span class="checkin-date">${dateStr}</span>
        <span class="checkin-weight ${diffCls}">${c.weight} kg ${diffStr}</span>
        <span class="checkin-mood">${moodEmoji[c.mood] || '😐'}</span>
        <span class="checkin-note">${c.note || ''}</span>
      </div>`;
  });
  html += `</div></div></div>`;

  section.innerHTML = html;
}

// =============================================
//  ADJUSTMENT REQUEST
// =============================================
function requestAdjustment() {
  const stored = loadData();
  if (!stored || !stored.profile) return;

  if (confirm('即将根据你的最新体重数据重新计算方案。\n\n这将更新你的每日热量目标、营养素分配和饮食建议。\n\n确定要调整吗？')) {
    const newPlan = calculatePlanFromProfile(stored.profile, stored);
    stored.plan = newPlan;
    stored.planVersion = (stored.planVersion || 1) + 1;
    stored.planStartDate = Date.now();
    stored._pendingAdjustment = null;
    saveData(stored);
    renderDashboard(newPlan, stored);
  }
}

// =============================================
//  RENDER HELPERS
// =============================================
function getBMICategory(b) { const v = parseFloat(b); if (v < 18.5) return '偏瘦'; if (v < 24) return '正常'; if (v < 28) return '超重'; return '肥胖'; }

function renderComparison(plan) {
  const maxC = Math.max(plan.normalCalories, plan.dietCalories);
  document.getElementById('comparisonContainer').innerHTML = `
    <div class="comparison-row"><div class="comparison-label">正常饮食</div><div class="comparison-bar-wrap"><div class="comparison-bar normal" style="width:0%;" data-width="${(plan.normalCalories/maxC*100)}%">${plan.normalCalories} kcal</div></div><div class="comparison-diff">维持体重</div></div>
    <div class="comparison-row"><div class="comparison-label">减脂饮食</div><div class="comparison-bar-wrap"><div class="comparison-bar diet" style="width:0%;" data-width="${(plan.dietCalories/maxC*100)}%">${plan.dietCalories} kcal</div></div><div class="comparison-diff negative">⬇ -${plan.normalCalories - plan.dietCalories} kcal</div></div>`;
  setTimeout(() => document.querySelectorAll('.comparison-bar').forEach(b => b.style.width = b.dataset.width), 300);
}

function renderTwoPhasePlan(plan) {
  const phase1Cals = plan.dietCalories;
  const phase2Cals = plan.maintenanceCalories || Math.round(calculateBMR(plan.targetWeight, plan.height, plan.age, plan.gender) * (plan.activity || 1.55));
  const diff = phase2Cals - phase1Cals;
  const mProteinGFallback = plan.mProteinG || Math.round(plan.targetWeight * 2.0);
  const mFatGFallback = plan.mFatG || Math.round((phase2Cals * 0.25) / 9);
  const mCarbGFallback = plan.mCarbG || Math.round((phase2Cals - (mProteinGFallback * 4) - (mFatGFallback * 9)) / 4);
  const targetBMRFallback = Math.round(calculateBMR(plan.targetWeight, plan.height, plan.age, plan.gender));

  const html = `
    <div class="phase-note">
      <div class="phase-note-section">
        <h3>现在 · 甩肉阶段</h3>
        <p>你每天吃 <strong class="c-orange">${phase1Cals} 千卡</strong>，比正常少 <strong class="c-orange">${plan.dailyDeficit} 千卡</strong>。</p>
        <p>按这个节奏，每周大概掉 <strong>${plan.weeklyLoss} 公斤</strong>，${plan.duration} 周后从 <strong>${plan.currentWeight} 公斤</strong> 减到 <strong>${plan.targetWeight} 公斤</strong>。</p>
        <p class="phase-note-sub">蛋白质 ${plan.proteinG}g ｜ 碳水 ${plan.carbG}g ｜ 脂肪 ${plan.fatG}g</p>
      </div>

      <div class="phase-note-divider">
        <span class="phase-note-arrow">↓ 瘦到 ${plan.targetWeight} 公斤之后 ↓</span>
      </div>

      <div class="phase-note-section">
        <h3>之后 · 守住阶段</h3>
        <p>到了目标体重就不用再饿自己了。每天可以吃 <strong class="c-blue">${phase2Cals} 千卡</strong>，比现在多 <strong class="c-blue">${diff} 千卡</strong>，体重也不会反弹。</p>
        <p>你的基础代谢大概是 ${targetBMRFallback} 千卡，加上日常活动消耗，${phase2Cals} 千卡刚好维持住 <strong>${plan.targetWeight} 公斤</strong>。</p>
        <p class="phase-note-sub">蛋白质 ${mProteinGFallback}g ｜ 碳水 ${mCarbGFallback}g ｜ 脂肪 ${mFatGFallback}g</p>
      </div>

      <div class="phase-note-tip">
        别一下子加回来。瘦到目标后，每周多加 <strong>100～150 千卡</strong>，给身体一点时间适应，大概一个月过渡到正常吃。
      </div>
    </div>`;

  document.getElementById('twoPhaseContainer').innerHTML = html;
}

function renderMacros(plan) {
  document.getElementById('macroGrid').innerHTML = `
    <div class="macro-item"><span class="macro-dot protein"></span>蛋白质<span class="macro-value">${plan.proteinG}g</span><span class="macro-label">${plan.proteinCal} kcal (${Math.round(plan.proteinCal/plan.dietCalories*100)}%)</span></div>
    <div class="macro-item"><span class="macro-dot carbs"></span>碳水化合物<span class="macro-value">${plan.carbG}g</span><span class="macro-label">${plan.carbCal} kcal (${Math.round(plan.carbCal/plan.dietCalories*100)}%)</span></div>
    <div class="macro-item"><span class="macro-dot fat"></span>脂肪<span class="macro-value">${plan.fatG}g</span><span class="macro-label">${plan.fatCal} kcal (${Math.round(plan.fatCal/plan.dietCalories*100)}%)</span></div>`;
}

function renderWaterTracker(plan) {
  const glasses = plan.waterGlasses;
  let html = '';
  for (let i = 0; i < Math.min(glasses, 16); i++) html += `<div class="water-glass" onclick="toggleWaterGlass(this, 250, ${plan.waterMl})">💧</div>`;
  document.getElementById('waterGlasses').innerHTML = html;
  document.getElementById('waterTarget').textContent = plan.waterMl + ' ml';
  document.getElementById('waterFill').style.height = '0%';
  document.getElementById('waterTip').textContent = `约 ${glasses} 杯（每杯250ml），少量多次。运动前后需额外补充。`;
}

let waterFilled = 0;
function toggleWaterGlass(el, ml, total) {
  el.classList.toggle('filled');
  const filled = document.querySelectorAll('.water-glass.filled');
  waterFilled = filled.length * ml;
  document.getElementById('waterFill').style.height = Math.min((waterFilled / total) * 100, 100) + '%';
  document.getElementById('waterTarget').textContent = (total - waterFilled > 0 ? total - waterFilled : 0) + ' ml 剩余';
}

// =============================================
//  7-DAY MEAL PLAN (rolling window: today + 6 days, Chinese & Western cuisines)
// =============================================
const mealSets = [
  // ═══ 第1天（今天）：中式家常小炒 ═══
  {
    cuisine: '中式家常小炒', cuisineEmoji: '🥘',
    breakfast:  { emoji: '🥣🥚🥒', foods: '小米南瓜粥300ml + 茶叶蛋1个 + 凉拌木耳黄瓜150g',
      recipe: { ings: ['小米40g','南瓜100g','鸡蛋1个','干木耳10g','黄瓜1根','蒜末','香醋5ml','生抽3ml'], steps: ['小米洗净南瓜切丁加水600ml小火熬25分钟','木耳泡发焯水2分钟切丝','黄瓜拍碎切段与木耳混合加蒜醋生抽拌匀','鸡蛋冷水下锅煮8分钟捞出'] }},
    snack1:     { emoji: '🍎', foods: '苹果1个（约200g）' },
    lunch:      { emoji: '🍗🥬🍚', foods: '青椒炒鸡胸150g + 蒜蓉空心菜200g + 杂粮饭100g',
      recipe: { ings: ['鸡胸肉150g','青椒2个','空心菜200g','杂粮饭100g','蒜末','姜丝','生抽5ml','蚝油3ml'], steps: ['鸡胸肉切薄片加生抽料酒腌10分钟','青椒切块空心菜洗净掐段','少油爆香姜丝下鸡片滑炒至变色盛出','余油炒青椒至断生倒回鸡片翻炒调味','空心菜大火快炒加蒜末盐30秒出锅'] }},
    snack2:     { emoji: '🥜🥛', foods: '原味核桃3颗 + 无糖豆浆250ml' },
    dinner:     { emoji: '🐟🥦🍚', foods: '清蒸鲈鱼150g + 白灼西兰花200g + 小碗米饭50g',
      recipe: { ings: ['鲈鱼150g','西兰花200g','米饭50g','姜片','葱丝','蒸鱼豉油10ml','橄榄油5ml'], steps: ['鲈鱼洗净划刀铺姜片水开蒸8分钟','西兰花掰小朵焯水90秒捞出','鱼倒掉蒸汁铺葱丝淋蒸鱼豉油','热油浇香，西兰花淋少许蚝油调味'] }}
  },
  // ═══ 第2天（明天）：西式轻食沙拉 ═══
  {
    cuisine: '西式轻食沙拉', cuisineEmoji: '🥗',
    breakfast:  { emoji: '🍞🥑🍳', foods: '全麦面包2片 + 牛油果半个 + 水波蛋1个 + 黑咖啡',
      recipe: { ings: ['全麦面包2片','牛油果半个','鸡蛋1个','黑咖啡','海盐','黑胡椒','柠檬汁少许'], steps: ['水煮开加少许白醋搅出漩涡打入鸡蛋煮3分钟捞出','牛油果压泥加盐柠檬汁调味','面包烤至微脆抹牛油果泥放上水波蛋','撒黑胡椒，配黑咖啡'] }},
    snack1:     { emoji: '🍊', foods: '橙子1个 + 绿茶1杯' },
    lunch:      { emoji: '🍗🥬🍋', foods: '柠檬香草烤鸡胸150g + 藜麦蔬菜沙拉 + 油醋汁',
      recipe: { ings: ['鸡胸肉150g','藜麦50g','混合生菜100g','小番茄8颗','黄瓜半根','柠檬半个','橄榄油8ml','意大利香草','油醋汁10ml'], steps: ['鸡胸肉抹橄榄油香草盐柠檬汁腌20分钟','烤箱200°C烤18分钟切片','藜麦煮熟沥干放凉','生菜番茄黄瓜拌藜麦淋油醋汁','鸡胸肉切片摆上'] }},
    snack2:     { emoji: '🍦🫐', foods: '希腊酸奶150g + 蓝莓50g' },
    dinner:     { emoji: '🐟🥬🥔', foods: '香煎鳕鱼150g + 烤芦笋土豆 + 柠檬角',
      recipe: { ings: ['鳕鱼排150g','芦笋150g','小土豆2个','柠檬','蒜末','橄榄油8ml','盐黑胡椒'], steps: ['鳕鱼抹盐黑胡椒柠檬汁腌10分钟','土豆切块烤箱200°C烤20分钟','芦笋焯水1分钟','少油煎鳕鱼两面各3分钟至金黄','芦笋土豆同锅微煎调味，挤柠檬汁'] }}
  },
  // ═══ 第3天：中式蒸炖原味 ═══
  {
    cuisine: '中式蒸炖原味', cuisineEmoji: '🍲',
    breakfast:  { emoji: '🥟🥚🥛', foods: '鲜肉小馄饨8个 + 水煮蛋1个 + 豆浆250ml',
      recipe: { ings: ['馄饨皮8张','猪瘦肉馅60g','鸡蛋1个','豆浆250ml','虾皮','紫菜','葱花','姜末','生抽3ml'], steps: ['肉馅加姜末生抽拌匀包入馄饨皮','水开下馄饨煮3分钟至浮起','碗底放虾皮紫菜葱花冲入馄饨汤','鸡蛋冷水煮8分钟捞出','搭配热豆浆'] }},
    snack1:     { emoji: '🍐', foods: '雪梨1个（约200g）' },
    lunch:      { emoji: '🍗🍄🥬🍚', foods: '香菇滑鸡煲150g + 上汤娃娃菜 + 糙米饭80g',
      recipe: { ings: ['去皮鸡腿肉150g','干香菇6朵','娃娃菜1颗','皮蛋半个','糙米饭80g','姜片','蚝油5ml','生抽5ml'], steps: ['鸡腿肉切块加生抽蚝油腌15分钟','香菇泡发切片','砂锅少油炒香姜片下鸡块翻炒','加香菇和泡香菇的水焖15分钟','娃娃菜焯水，皮蛋碎炒香加水煮汤底','娃娃菜入汤煮2分钟淋蚝油'] }},
    snack2:     { emoji: '🫘🍯', foods: '红枣桂圆茶 + 蒸红薯100g' },
    dinner:     { emoji: '🥚🧈🥬🍚', foods: '虾仁蒸水蛋 + 清炒莴笋丝 + 杂粮饭50g',
      recipe: { ings: ['鸡蛋2个','虾仁80g','莴笋1根','杂粮饭50g','温水150ml','盐','生抽3ml','香油2ml'], steps: ['鸡蛋打散加温水盐搅匀过滤入蒸碗','水开蒸8分钟蛋液半凝固时摆上虾仁','继续蒸3分钟出锅淋生抽香油','莴笋去皮切丝少油快炒2分钟加盐即可'] }}
  },
  // ═══ 第4天：西式烤煎主菜 ═══
  {
    cuisine: '西式烤煎主菜', cuisineEmoji: '🥩',
    breakfast:  { emoji: '🥞🍌🥛', foods: '全麦松饼2张 + 香蕉半根 + 牛奶200ml',
      recipe: { ings: ['全麦粉60g','鸡蛋1个','牛奶80ml','香蕉半根','泡打粉2g','蜂蜜3ml'], steps: ['全麦粉加鸡蛋牛奶泡打粉搅成流动面糊','不粘锅小火不加油舀一勺面糊摊圆','表面起泡翻面煎1分钟','香蕉切片摆上淋少许蜂蜜'] }},
    snack1:     { emoji: '🍌', foods: '香蕉半根 + 杏仁5颗' },
    lunch:      { emoji: '🥩🥔🥗', foods: '香煎瘦牛排120g + 烤迷迭香土豆 + 芝麻菜沙拉',
      recipe: { ings: ['瘦牛排120g','小土豆2个','芝麻菜100g','帕玛森芝士粉5g','油醋汁10ml','迷迭香','蒜瓣','盐黑胡椒','橄榄油8ml'], steps: ['牛排提前回温撒盐黑胡椒','高温少油两面各煎2-3分钟静置5分钟切片','土豆切块拌橄榄油迷迭香烤箱200°C烤25分钟','芝麻菜拌油醋汁撒芝士粉，搭配牛排'] }},
    snack2:     { emoji: '🥤💪', foods: '蛋白奶昔（乳清蛋白20g+水250ml）' },
    dinner:     { emoji: '🍗🥬🍅', foods: '意式香草烤鸡腿150g（去皮）+ 烤蔬菜杂烩（彩椒/西葫芦/番茄）',
      recipe: { ings: ['去皮鸡腿1个','彩椒1个','西葫芦半根','小番茄100g','意大利综合香草','蒜末','橄榄油8ml','盐黑胡椒'], steps: ['鸡腿肉抹橄榄油香草盐腌20分钟','彩椒西葫芦番茄切块拌橄榄油盐','烤箱200°C鸡腿烤22分钟蔬菜烤15分钟','摆盘撒少许黑胡椒'] }}
  },
  // ═══ 第5天：中式面点粥汤 ═══
  {
    cuisine: '中式面点粥汤', cuisineEmoji: '🍜',
    breakfast:  { emoji: '🥟🥣🥬', foods: '鲜蔬蒸饺4个 + 皮蛋瘦肉粥1碗 + 凉拌海带丝',
      recipe: { ings: ['饺子皮4张','猪瘦肉馅50g','白菜碎50g','大米30g','皮蛋半个','海带丝100g','葱姜末','生抽3ml','香醋5ml'], steps: ['肉馅加白菜葱姜生抽拌匀包入饺子皮上锅蒸10分钟','大米加水熬粥20分钟加皮蛋瘦肉碎再煮5分钟','海带丝焯水加醋蒜末香油拌匀'] }},
    snack1:     { emoji: '🍊', foods: '蜜橘2个' },
    lunch:      { emoji: '🍗🍜🥬', foods: '鸡丝凉面（荞麦面80g+鸡胸肉100g+黄瓜丝+豆芽+芝麻酱）',
      recipe: { ings: ['荞麦面80g','鸡胸肉100g','黄瓜半根','豆芽100g','芝麻酱15g','生抽5ml','香醋5ml','蒜末','辣椒油少许'], steps: ['鸡胸肉煮熟撕细丝','荞麦面煮熟过冷水沥干','豆芽焯水30秒，黄瓜切丝','芝麻酱用温水调开加生抽醋蒜末调汁','面条码上鸡丝黄瓜豆芽淋酱汁拌匀'] }},
    snack2:     { emoji: '🥛🍯', foods: '银耳莲子羹200ml（无糖）' },
    dinner:     { emoji: '🐟🥬🍚', foods: '番茄鱼片汤（草鱼片150g+番茄2个+豆腐+金针菇）+ 米饭50g',
      recipe: { ings: ['草鱼片150g','番茄2个','嫩豆腐150g','金针菇100g','米饭50g','姜丝','盐','胡椒粉','淀粉5g'], steps: ['鱼片加盐胡椒粉淀粉抓匀腌10分钟','番茄去皮切块少油炒出汁加水500ml','放豆腐金针菇煮3分钟','将鱼片逐片滑入锅中煮1分钟至变白','调味撒葱花出锅，配米饭'] }}
  },
  // ═══ 第6天：西式简餐快手 ═══
  {
    cuisine: '西式简餐快手', cuisineEmoji: '🥪',
    breakfast:  { emoji: '🥪🥚☕', foods: '全麦鸡蛋三明治 + 小番茄8颗 + 美式咖啡',
      recipe: { ings: ['全麦面包2片','鸡蛋1个','生菜叶2片','番茄2片','小番茄8颗','低脂芝士1片','黑咖啡'], steps: ['鸡蛋少油煎熟','面包烤微脆','面包铺生菜+煎蛋+芝士+番茄片','另一片盖住轻压对切','小番茄对半切开摆盘，配黑咖啡'] }},
    snack1:     { emoji: '🥝', foods: '奇异果2个' },
    lunch:      { emoji: '🍗🥗🌽', foods: '凯撒鸡肉沙拉（烤鸡胸120g+罗马生菜+全麦面包丁+帕玛森芝士）',
      recipe: { ings: ['鸡胸肉120g','罗马生菜150g','全麦面包1片','帕玛森芝士粉5g','凯撒酱10ml','柠檬汁','盐黑胡椒'], steps: ['鸡胸肉抹盐胡椒烤箱200°C烤18分钟切片','面包切丁烤箱150°C烤5分钟至脆','生菜撕碎拌凯撒酱柠檬汁','码上鸡肉片撒面包丁和芝士粉'] }},
    snack2:     { emoji: '🥤💪', foods: '蛋白奶昔（乳清蛋白20g+无糖杏仁奶250ml）' },
    dinner:     { emoji: '🍳🥬🥔', foods: '意式烘蛋（鸡蛋2个+菠菜+蘑菇+洋葱）+ 烤红薯条100g',
      recipe: { ings: ['鸡蛋2个','菠菜100g','蘑菇50g','洋葱半个','红薯1个','牛奶20ml','橄榄油5ml','盐黑胡椒'], steps: ['菠菜焯水挤干蘑菇切片洋葱切丝少油炒软','鸡蛋加牛奶盐打散倒入蔬菜','不粘锅小火盖盖焖8分钟至蛋液凝固','红薯切条拌橄榄油烤箱200°C烤20分钟','烘蛋切块搭配红薯条'] }}
  },
  // ═══ 第7天：中式滋补养生 ═══
  {
    cuisine: '中式滋补养生', cuisineEmoji: '🍲',
    breakfast:  { emoji: '🥣🥚🎃', foods: '山药红枣粥 + 水煮蛋1个 + 蒸南瓜100g',
      recipe: { ings: ['大米30g','山药100g','红枣5颗','鸡蛋1个','南瓜100g','枸杞10g'], steps: ['大米洗净加山药去皮切块红枣同煮25分钟','出锅前5分钟加枸杞','鸡蛋冷水煮8分钟捞出','南瓜切块上锅蒸15分钟'] }},
    snack1:     { emoji: '🫘🍯', foods: '枸杞菊花茶 + 黑芝麻丸1颗' },
    lunch:      { emoji: '🍗🍄🥬🍚', foods: '药膳炖乌鸡（去皮乌鸡150g+黄芪+当归+枸杞）+ 木耳炒山药 + 杂粮饭80g',
      recipe: { ings: ['去皮乌鸡150g','黄芪3片','当归2片','枸杞10g','干木耳30g','山药150g','杂粮饭80g','姜片','盐'], steps: ['乌鸡焯水去血沫加黄芪当归姜片水炖40分钟','木耳泡发山药去皮切片','少油炒木耳山药加盐调味','鸡汤出锅前5分钟加枸杞','搭配杂粮饭'] }},
    snack2:     { emoji: '🍧', foods: '莲子百合银耳羹200ml（无糖）' },
    dinner:     { emoji: '🐟🥬🍚', foods: '清蒸鳕鱼150g + 白灼菜心 + 杂粮饭50g',
      recipe: { ings: ['鳕鱼150g','广东菜心200g','杂粮饭50g','姜丝','蒸鱼豉油10ml','蒜末','橄榄油5ml'], steps: ['鳕鱼铺姜丝水开蒸7分钟','菜心洗净焯水90秒捞出摆盘','鱼倒掉汁水铺葱丝淋蒸鱼豉油','热油浇香，菜心淋蒜末蚝油'] }}
  }
];

function adjustMealSetForAllergies(set, allergies) {
  // Deep-clone including nested recipe objects
  var s = JSON.parse(JSON.stringify(set));
  if (!allergies) return s;
  var fixFoods = function(obj) {
    if (obj.foods) {
      if (allergies.includes('海鲜') || allergies.includes('虾')) {
        obj.foods = obj.foods.replace('虾仁','鸡胸肉').replace('鲈鱼','鸡腿肉').replace('鳕鱼','鸡胸肉').replace('蛤蜊','鸡蛋').replace('贻贝','豆腐').replace('三文鱼','鸡腿肉').replace('金枪鱼','鸡蛋').replace('白鱼排','鸡胸肉');
        if (obj.emoji) obj.emoji = obj.emoji.replace(/🐟|🦐|🦪|🐠/g,'🍗');
      }
      if (allergies.includes('奶') || allergies.includes('牛奶')) {
        obj.foods = obj.foods.replace('牛奶','豆浆').replace('酸奶','豆浆').replace('凯撒酱','油醋汁').replace('芝士','');
        if (obj.emoji) obj.emoji = obj.emoji.replace('🍦','🥛').replace('🧀','');
      }
      if (allergies.includes('花生') || allergies.includes('坚果')) {
        obj.foods = obj.foods.replace(/核桃\d+颗?/,'').replace(/杏仁\d+颗?/,'').replace(/坚果\d+g?/,'').replace(' + ','');
        if (obj.emoji) obj.emoji = obj.emoji.replace('🥜','').replace('🫘','');
      }
    }
  };
  ['breakfast','snack1','lunch','snack2','dinner'].forEach(function(k) { fixFoods(s[k]); });
  return s;
}
function renderMealTimeline(plan, stored) {
  var hasAllergies = plan.allergies && plan.allergies.length > 0;
  // Rolling 7-day window: day 0 = today, day 1 = tomorrow ... day 6 = 6 days later
  var dayLabels = ['今天', '明天', '后天', '第4天', '第5天', '第6天', '第7天'];

  // Track current selected day (default to today = index 0)
  var currentDay = (typeof _currentMealDay !== 'undefined') ? _currentMealDay : 0;

  // Week quick-nav tabs: always "今天" is index 0
  var html = '<div class="week-tabs">';
  dayLabels.forEach(function(name, i) {
    html += '<div class="week-tab' + (i === currentDay ? ' active' : '') + (i === 0 ? ' today' : '') + '" onclick="switchMealDay(' + i + ')">' + name + '</div>';
  });
  html += '</div>';

  // Render only the selected day
  var set = mealSets[currentDay];
  var s = adjustMealSetForAllergies(set, hasAllergies ? plan.allergies : null);
  var dayCal = plan.dietCalories;

  // Day header with cuisine badge
  html += '<div class="day-full" id="day-' + currentDay + '">';
  html += '<div class="df-header">';
  html += '<span class="df-cuisine">' + (set.cuisineEmoji || '') + ' ' + (set.cuisine || '') + '</span>';
  html += '<span class="df-label">' + dayLabels[currentDay] + '</span>';
  html += '<span class="df-cal">每日约 ' + dayCal + ' kcal</span>';
  html += '</div>';

  // 5 meal rows - each with emoji row, food details, and collapsible recipe
  var meals = [
    { tag: '早', time: '07:00-08:00', pct: 0.25, meal: s.breakfast, cls: '' },
    { tag: '加', time: '10:00-10:30', pct: 0.08, meal: s.snack1, cls: 'snack' },
    { tag: '午', time: '12:00-13:00', pct: 0.32, meal: s.lunch, cls: 'main' },
    { tag: '加', time: '15:30-16:00', pct: 0.10, meal: s.snack2, cls: 'snack' },
    { tag: '晚', time: '18:00-19:00', pct: 0.25, meal: s.dinner, cls: '' }
  ];

  meals.forEach(function(m, mi) {
    var mealCal = Math.round(dayCal * m.pct);
    var hasRecipe = !!(m.meal.recipe && m.meal.recipe.ings);
    var rid = 'r' + currentDay + '_' + mi;

    html += '<div class="meal-card ' + m.cls + '">';
    html += '<div class="mc-top">';
    html += '<span class="mc-emoji">' + (m.meal.emoji || '🍽️') + '</span>';
    html += '<span class="mc-tag">' + m.tag + '</span>';
    html += '<span class="mc-time">' + m.time + '</span>';
    html += '<span class="mc-cal">' + mealCal + ' kcal</span>';
    if (hasRecipe) {
      html += '<button class="mc-toggle" onclick="toggleMealRecipe(\'' + rid + '\',this)" title="查看做法">&#9660;</button>';
    }
    html += '</div>';
    html += '<div class="mc-foods">' + (m.meal.foods || '') + '</div>';
    if (hasRecipe) {
      html += '<div class="mc-recipe" id="' + rid + '">';
      html += '<div class="mcr-section"><strong>🛒 食材</strong><div class="mcr-tags">';
      m.meal.recipe.ings.forEach(function(ing) { html += '<span class="ing-tag">' + ing + '</span>'; });
      html += '</div></div>';
      html += '<div class="mcr-section"><strong>👨‍🍳 做法</strong><ol class="mcr-steps">';
      m.meal.recipe.steps.forEach(function(step) { html += '<li>' + step + '</li>'; });
      html += '</ol></div>';
      html += '</div>';
    }
    html += '</div>';
  });

  html += '</div>';

  document.getElementById('mealTimeline').innerHTML = html;
}

// Global day-switch function (called from tabs)
function switchMealDay(idx) {
  _currentMealDay = idx;
  // Re-render the meal section
  var stored = loadData();
  if (stored && stored.plan) {
    renderMealTimeline(stored.plan, stored);
  }
}

// Recipe accordion toggle
function toggleMealRecipe(rid, btn) {
  var el = document.getElementById(rid);
  if (!el) return;
  var isOpen = el.classList.contains('open');
  // Close all others first
  document.querySelectorAll('.mc-recipe.open').forEach(function(r) { r.classList.remove('open'); });
  document.querySelectorAll('.mc-toggle.open').forEach(function(b) { b.classList.remove('open'); });
  if (!isOpen) {
    el.classList.add('open');
    btn.classList.add('open');
  }
}
// =============================================
//  RECIPES - also rotated daily
// =============================================
function renderRecipes(plan, stored) {
  const allRecipes = [
    { name: '低脂高蛋白鸡胸肉沙拉', calPct: 0.28, ings: ['鸡胸肉150g','生菜100g','小番茄8颗','黄瓜1根','玉米粒50g','橄榄油5ml','柠檬汁','黑胡椒'], steps: ['鸡胸肉拍松加盐胡椒腌15分钟','中火两面各煎4-5分钟','生菜撕碎、黄瓜切片、番茄对切','蔬菜混合，玉米粒焯水加入','鸡胸肉切片摆上，淋橄榄油和柠檬汁'] },
    { name: '清蒸鲈鱼配蔬菜', calPct: 0.25, ings: ['鲈鱼1条约200g','姜片','葱段','西兰花150g','胡萝卜半根','蒸鱼豉油10ml'], steps: ['鲈鱼洗净划刀抹盐料酒','铺姜葱，水开蒸8-10分钟','西兰花胡萝卜焯水','鱼倒掉汁水铺蔬菜','淋蒸鱼豉油，热油浇香'] },
    { name: '番茄虾仁豆腐汤', calPct: 0.18, ings: ['虾仁100g','嫩豆腐150g','番茄2个','金针菇100g','鸡蛋1个','葱花','姜丝'], steps: ['虾仁去虾线料酒腌10分钟','番茄去皮切块','少油炒番茄出汁，加水500ml','放豆腐金针菇煮3分钟','加虾仁，淋蛋液搅蛋花','调味撒葱花'] },
    { name: '燕麦香蕉蛋白煎饼', calPct: 0.22, ings: ['即食燕麦40g','鸡蛋2个','香蕉半根','蛋白粉15g','牛奶30ml'], steps: ['燕麦少量热水泡软5分钟','香蕉压泥，全部混合搅匀','不粘锅小火摊小圆饼','煎至两面金黄'] },
    { name: '牛肉蔬菜炒糙米饭', calPct: 0.30, ings: ['牛里脊100g','糙米饭100g','青椒1个','洋葱半个','胡萝卜','生抽5ml','橄榄油3ml'], steps: ['牛肉切薄片腌15分钟','糙米饭提前煮好（隔夜更佳）','蔬菜切丝','大火快炒牛肉盛出','炒香蒜洋葱，加蔬菜翻炒','加饭和牛肉，翻炒调味'] },
    { name: '藜麦牛油果鸡肉碗', calPct: 0.27, ings: ['藜麦60g','鸡胸肉120g','牛油果半个','小番茄100g','玉米粒50g','柠檬汁','盐'], steps: ['藜麦煮熟沥干','鸡胸肉煎熟切块','牛油果切片','所有材料混合','淋柠檬汁和少许盐'] },
    { name: '日式豆腐蔬菜锅', calPct: 0.20, ings: ['嫩豆腐200g','白菜200g','胡萝卜','香菇5朵','魔芋丝100g','日式酱油10ml','昆布汤底'], steps: ['昆布煮汤底','所有食材切块','入锅小火煮15分钟','酱油调味'] },
    { name: '鸡蛋菠菜全麦卷', calPct: 0.23, ings: ['全麦卷饼1张','鸡蛋3个','菠菜150g','低脂芝士1片','蘑菇50g'], steps: ['菠菜蘑菇炒熟','鸡蛋打散煎蛋饼','卷饼加热','铺蛋饼+菠菜+芝士','卷紧切开'] },
    { name: '香煎三文鱼配芦笋', calPct: 0.29, ings: ['三文鱼150g','芦笋200g','柠檬','蒜末','橄榄油5ml','黑胡椒'], steps: ['三文鱼抹盐胡椒','少油两面各煎3分钟','芦笋焯水后同锅微煎','摆盘淋柠檬汁'] },
    { name: '泰式鸡肉生菜包', calPct: 0.19, ings: ['鸡胸肉末150g','生菜叶6片','洋葱半个','香菜','薄荷叶','鱼露5ml','柠檬汁','辣椒碎'], steps: ['少油炒香洋葱','加鸡肉末炒熟','加鱼露柠檬调味','撒香菜薄荷','用生菜叶包着吃'] },
  ];

  // Filter based on allergies
  let filtered = allRecipes;
  if (plan.allergies) {
    if (plan.allergies.includes('海鲜') || plan.allergies.includes('虾')) {
      filtered = filtered.filter(r => !r.name.includes('虾仁') && !r.name.includes('鲈鱼') && !r.name.includes('三文鱼') && !r.name.includes('金枪鱼'));
    }
    if (plan.allergies.includes('奶') || plan.allergies.includes('牛奶')) {
      filtered = filtered.filter(r => !r.ings.some(i => i.includes('牛奶') || i.includes('芝士') || i.includes('奶酪')));
    }
  }

  let html = '';
  filtered.forEach((r, i) => {
    html += `<div class="accordion-item">
      <button class="accordion-header" onclick="toggleAccordion(this,'rb${i}')">
        <span>${r.name}</span>
        <span style="display:flex;align-items:center;gap:10px;"><span class="recipe-cal-badge">≈ ${Math.round(plan.dietCalories * r.calPct)} kcal</span><span class="arrow">▼</span></span>
      </button>
      <div class="accordion-body" id="rb${i}">
        <h4 style="font-size:13px;color:var(--text-light);margin-bottom:6px;">🛒 食材清单</h4>
        <div class="ingredient-tags">${r.ings.map(ing => `<span class="ingredient-tag">${ing}</span>`).join('')}</div>
        <div class="recipe-steps" style="margin-top:10px;"><h4 style="font-size:13px;color:var(--text-light);margin-bottom:6px;">👨‍🍳 烹饪步骤</h4><ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>
      </div></div>`;
  });
  document.getElementById('recipeAccordion').innerHTML = html;
}

function toggleAccordion(header, bodyId) {
  const body = document.getElementById(bodyId);
  const isOpen = body.classList.contains('open');
  document.querySelectorAll('.accordion-body').forEach(b => b.classList.remove('open'));
  document.querySelectorAll('.accordion-header').forEach(h => h.classList.remove('active'));
  if (!isOpen) { body.classList.add('open'); header.classList.add('active'); }
}

// =============================================
//  MOTIVATION OVERLAY
// =============================================
function showMotivation(callback) {
  const overlay = document.getElementById('motivationOverlay');
  overlay.classList.remove('hidden');
  const container = document.getElementById('particlesContainer');
  const phrases = ['自律', '毅力', '坚持', '蜕变', '成长', '突破'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.textContent = phrases[Math.floor(Math.random() * phrases.length)];
    p.style.cssText = `left:${Math.random()*100}%;bottom:-20px;font-size:${12+Math.random()*18}px;color:rgba(255,255,255,${0.4+Math.random()*0.5});animation-delay:${Math.random()*1.5}s;animation-duration:${1.5+Math.random()*2}s;background:transparent;`;
    container.appendChild(p);
  }
  setTimeout(() => { overlay.classList.add('hidden'); container.innerHTML = ''; if (callback) callback(); }, 2200);
}

// =============================================
//  CELEBRATION OVERLAY (goal reached, 5s)
// =============================================
function showCelebration(plan, stored, callback) {
  const overlay = document.getElementById('celebrationOverlay');
  overlay.classList.remove('hidden');

  const totalDays = stored && stored.planStartDate ? Math.max(1, Math.floor((Date.now() - stored.planStartDate) / 86400000)) : plan.duration * 7;
  const totalLost = plan.weightLoss;
  document.getElementById('celebrationStats').innerHTML = `
    <div class="celebration-stat"><div class="cs-val">−${totalLost} kg</div><div class="cs-lbl">累计减重</div></div>
    <div class="celebration-stat"><div class="cs-val">${totalDays} 天</div><div class="cs-lbl">坚持时间</div></div>
    <div class="celebration-stat"><div class="cs-val">${stored && stored.checkins ? stored.checkins.length : 0} 次</div><div class="cs-lbl">累计打卡</div></div>
  `;

  const cdEl = document.getElementById('celebrationCountdown');
  let sec = 5;
  cdEl.textContent = sec + ' 秒后查看你的排名...';
  const cdInterval = setInterval(() => {
    sec--;
    if (sec > 0) cdEl.textContent = sec + ' 秒后查看你的排名...';
    else cdEl.textContent = '即将进入...';
  }, 1000);

  const confettiContainer = document.getElementById('confettiContainer');
  const colors = ['#FFD700','#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7','#DDA0DD','#FF8C00','#00CED1','#FF4500','#7CFC00','#FF69B4'];
  for (let i = 0; i < 120; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.cssText = `
      left:${Math.random()*100}%; top:-20px;
      width:${8+Math.random()*14}px; height:${8+Math.random()*14}px;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      border-radius:${Math.random()>0.5?'50%':'2px'};
      animation-duration:${2.5+Math.random()*3.5}s;
      animation-delay:${Math.random()*2}s;
    `;
    confettiContainer.appendChild(piece);
  }

  for (let j = 0; j < 3; j++) {
    setTimeout(() => {
      for (let i = 0; i < 30; i++) {
        const spark = document.createElement('div');
        spark.className = 'spark';
        const angle = (i / 30) * Math.PI * 2;
        const dist = 80 + Math.random() * 180;
        spark.style.cssText = `
          left:50%; top:50%;
          --sx:${Math.cos(angle)*dist}px; --sy:${Math.sin(angle)*dist}px;
          animation-duration:${1+Math.random()*1.5}s;
          background:${colors[Math.floor(Math.random()*colors.length)]};
        `;
        confettiContainer.appendChild(spark);
      }
    }, j * 600);
  }

  setTimeout(function() {
    clearInterval(cdInterval);
    overlay.classList.add('hidden');
    confettiContainer.innerHTML = '';

    // Show ranking overlay
    showRankingOverlay(plan, stored, function() {
      // After ranking, show next goal modal
      showNextGoalModal(plan, stored, callback);
    });
  }, 5200);
}

// =============================================
//  RANKING OVERLAY
// =============================================
function showRankingOverlay(plan, stored, callback) {
  var overlay = document.getElementById('rankingOverlay');
  overlay.classList.remove('hidden');

  // Calculate ranking percentile
  var totalLost = parseFloat(plan.weightLoss);
  var totalDays = stored && stored.planStartDate ? Math.max(1, Math.floor((Date.now() - stored.planStartDate) / 86400000)) : plan.duration * 7;
  var checkins = stored && stored.checkins ? stored.checkins.length : 0;
  var consistency = totalDays > 0 ? Math.min(100, Math.round((checkins / totalDays) * 100)) : 50;
  var speedScore = totalDays > 0 ? Math.min(100, Math.round((totalLost / (totalDays / 7)) / 1.5 * 100)) : 50;

  // Composite percentile based on consistency + speed + completion
  var pct = Math.min(99, Math.round((consistency * 0.4 + speedScore * 0.3 + 85 * 0.3)));
  // Add some randomness for realism
  pct = Math.min(99, Math.max(70, pct + Math.floor(Math.random() * 6 - 3)));

  // Animate the percentage
  document.getElementById('rankingPct').textContent = pct + '%';
  document.getElementById('rankingStats').innerHTML =
    '<div class="rs-item"><div class="rs-val">-' + totalLost + ' kg</div><div class="rs-lbl">累计减重</div></div>' +
    '<div class="rs-item"><div class="rs-val">' + totalDays + ' 天</div><div class="rs-lbl">坚持时长</div></div>' +
    '<div class="rs-item"><div class="rs-val">' + consistency + '%</div><div class="rs-lbl">打卡率</div></div>';

  // Animate the bar
  setTimeout(function() {
    document.getElementById('rankingBar').style.width = pct + '%';
  }, 300);

  // After 3.5s, proceed to next goal
  setTimeout(function() {
    overlay.classList.add('hidden');
    if (callback) callback();
  }, 3500);
}

// =============================================
//  NEXT GOAL MODAL
// =============================================
function showNextGoalModal(plan, stored, dashboardCallback) {
  var latestWeight = stored && stored.checkins && stored.checkins.length > 0
    ? stored.checkins[stored.checkins.length - 1].weight
    : plan.currentWeight;

  document.getElementById('nextCurrentWeight').value = latestWeight.toFixed(1);
  document.getElementById('nextTargetWeight').value = '';
  document.getElementById('nextDuration').value = '';
  document.getElementById('nextGoalModal').classList.remove('hidden');

  // Store callback for use after form submit
  window._nextGoalCallback = dashboardCallback;
  window._nextGoalStored = stored;
}

document.getElementById('nextGoalForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var currentWeight = parseFloat(document.getElementById('nextCurrentWeight').value);
  var targetWeight = parseFloat(document.getElementById('nextTargetWeight').value);
  var duration = parseInt(document.getElementById('nextDuration').value);

  if (targetWeight >= currentWeight) { alert('目标体重需低于当前体重'); return; }
  if (duration < 1) { alert('周期至少1周'); return; }
  if ((currentWeight - targetWeight) / duration > 1.5) { alert('每周减重偏快，建议延长周期'); return; }

  var stored = window._nextGoalStored || loadData() || getDefaultData();
  stored.profile.currentWeight = currentWeight;
  stored.profile.targetWeight = targetWeight;
  stored.profile.duration = duration;
  stored.plan = calculatePlan(stored.profile);
  stored.planStartDate = Date.now();
  stored.planVersion = (stored.planVersion || 1) + 1;
  stored.checkins = [{ date: Date.now(), weight: currentWeight, mood: 3, note: '新目标启动' }];
  saveData(stored);

  document.getElementById('nextGoalModal').classList.add('hidden');
  if (window._nextGoalCallback) window._nextGoalCallback();
});

function skipNextGoal() {
  document.getElementById('nextGoalModal').classList.add('hidden');
  if (window._nextGoalCallback) window._nextGoalCallback();
}

// =============================================
//  EXERCISE & REST RENDERING
// =============================================
function renderExerciseSection(plan) {
  const activityLevel = plan.activity || 1.55;
  const isBeginner = activityLevel <= 1.375;
  const isAdvanced = activityLevel >= 1.725;

  const exercises = isBeginner ? [
    { icon: '🚶', name: '快走/慢跑', detail: '每周3-4次，每次30-45分钟。保持心率在最大心率的60-70%（燃脂区间）。可从快走开始逐步过渡到慢跑。', tag: '有氧 · 低强度' },
    { icon: '🏊', name: '游泳/骑行', detail: '每周1-2次，每次30分钟。对关节友好，适合大体重人群。保持中等强度，能边运动边说话的程度。', tag: '有氧 · 关节友好' },
    { icon: '🧘', name: '自重训练入门', detail: '每周2-3次：深蹲3×12、俯卧撑(跪姿)3×8、平板支撑3×30秒、臀桥3×15。组间休息60秒。', tag: '力量 · 自重' },
    { icon: '🤸', name: '拉伸放松', detail: '每次运动后拉伸10分钟。重点：大腿前后侧、臀部、背部、肩颈。每个动作保持20-30秒。', tag: '柔韧 · 每日' },
  ] : isAdvanced ? [
    { icon: '🏃', name: 'HIIT高强度间歇', detail: '每周2-3次，每次20-25分钟。如：冲刺30秒+慢走60秒×10轮。可高效燃脂并提升心肺功能。', tag: '有氧 · 高强度' },
    { icon: '🏋️', name: '力量分化训练', detail: '每周4-5次：推/拉/腿分化或上下肢分化。复合动作为主：深蹲、硬拉、卧推、划船、推举。每组8-12次，3-4组。', tag: '力量 · 分化' },
    { icon: '🚴', name: '有氧耐力', detail: '每周2次，每次40-60分钟中低强度有氧：跑步机爬坡、椭圆机、动感单车。可与力量训练分开进行。', tag: '有氧 · 中等强度' },
    { icon: '🧘', name: '瑜伽/普拉提', detail: '每周1-2次。提升核心力量和柔韧性，帮助肌肉恢复，改善体态。推荐流瑜伽或核心普拉提。', tag: '柔韧 · 恢复' },
  ] : [
    { icon: '🏃', name: '慢跑/椭圆机', detail: '每周3-4次，每次35-45分钟。保持燃脂心率（220-年龄）×65%-75%。可以用间歇法：快跑2分钟+慢跑3分钟循环。', tag: '有氧 · 中等强度' },
    { icon: '🏋️', name: '全身力量训练', detail: '每周3次：深蹲4×10、卧推/俯卧撑4×12、划船4×10、推举4×12、罗马尼亚硬拉3×10。组间休息45-60秒。', tag: '力量 · 复合动作' },
    { icon: '🏊', name: '游泳/骑行交叉', detail: '每周1-2次，每次30-40分钟。与跑步交替进行，减少关节压力同时保持有氧量。', tag: '有氧 · 交叉训练' },
    { icon: '🤸', name: '动态拉伸+泡沫轴', detail: '训练前动态拉伸5分钟激活肌肉；训练后泡沫轴放松10分钟。重点滚压大腿、臀部、背部。', tag: '柔韧 · 恢复' },
  ];

  document.getElementById('exerciseGrid').innerHTML = exercises.map(e => `
    <div class="exercise-card">
      <div class="ex-header"><span class="ex-icon">${e.icon}</span><span class="ex-name">${e.name}</span></div>
      <div class="ex-detail">${e.detail}</div>
      <span class="ex-tag">${e.tag}</span>
    </div>
  `).join('');
}

function renderRestSection(plan) {
  const recoveryItems = [
    { icon: '😴', title: '睡眠是燃脂黄金期', text: '每天保证7-8小时高质量睡眠。深度睡眠时生长激素分泌最旺盛，是脂肪氧化和肌肉修复的关键期。建议22:30前入睡，保持卧室黑暗、凉爽（18-22°C）。' },
    { icon: '📅', title: '每周至少1个完全休息日', text: '不做任何结构化训练。可以进行轻松散步、拉伸或按摩。过度训练会升高皮质醇，导致脂肪囤积和肌肉流失。' },
    { icon: '💧', title: '训练后营养补充', text: '力量训练后30分钟内补充蛋白质20-30g（如乳清蛋白+香蕉），有助于肌肉修复。有氧训练后补充水分和电解质。' },
    { icon: '🧘', title: '主动恢复日', text: '在休息日可做轻度活动：散步30分钟、泡沫轴放松、瑜伽拉伸。促进血液循环加速代谢废物清除，缓解肌肉酸痛。' },
    { icon: '🛁', title: '冷热交替疗法', text: '运动后可尝试冷热水交替淋浴（热水1分钟+冷水30秒×3轮），促进血液循环、减轻炎症反应、加速恢复。' },
    { icon: '📵', title: '减少蓝光暴露', text: '睡前1小时远离手机和电脑。蓝光抑制褪黑素分泌，影响入睡质量。可改为阅读、冥想、听轻音乐帮助放松。' },
  ];

  document.getElementById('recoveryTimeline').innerHTML = recoveryItems.map(r => `
    <div class="recovery-item">
      <span class="ri-icon">${r.icon}</span>
      <div class="ri-text"><strong>${r.title}</strong>${r.text}</div>
    </div>
  `).join('');
}

// =============================================
//  FIRST-TIME FORM SUBMIT
// =============================================
document.getElementById('questionnaireForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const data = {
    currentWeight: parseFloat(document.getElementById('currentWeight').value),
    targetWeight: parseFloat(document.getElementById('targetWeight').value),
    duration: parseInt(document.getElementById('duration').value),
    height: parseInt(document.getElementById('height').value),
    age: parseInt(document.getElementById('age').value),
    gender: document.getElementById('gender').value,
    activity: parseFloat(document.getElementById('activity').value),
    userName: document.getElementById('userName').value.trim(),
    userPhone: '+86 ' + document.getElementById('userPhone').value.trim().replace(/\s/g, ''),
    allergies: document.getElementById('allergies').value.trim(),
    dietPreference: document.getElementById('dietPreference').value,
    customCalorieCap: parseInt(document.getElementById('customCalorieCap').value) || 0
  };

  if (!data.userName) { alert('⚠️ 请输入姓名'); return; }
  if (!data.userPhone || data.userPhone.replace(/[^0-9]/g,'').length < 11) { alert('⚠️ 请输入正确的11位手机号'); return; }
  if (data.targetWeight >= data.currentWeight) { alert('⚠️ 目标体重需低于当前体重'); return; }
  if (data.duration < 1) { alert('⚠️ 周期至少1周'); return; }
  const wl = (data.currentWeight - data.targetWeight) / data.duration;
  if (wl > 1.5) { alert('⚠️ 每周减重偏快，建议延长周期至 ≥' + Math.ceil((data.currentWeight - data.targetWeight) / 1.0) + '周'); return; }

  const plan = calculatePlan(data);

  // Save everything
  const stored = getDefaultData();
  stored.profile = data;
  stored.plan = plan;
  stored.planStartDate = Date.now();
  stored.planVersion = 1;
  stored.checkins = [{ date: Date.now(), weight: data.currentWeight, mood: 3, note: '初始记录' }];
  saveData(stored);

  document.getElementById('questionnaireModal').classList.add('hidden');
  showMotivation(() => renderDashboard(plan, stored));
});

// =============================================
//  RESET
// =============================================
function resetAll() {
  if (confirm('确定要重新开始吗？这将清除所有历史记录和打卡数据。')) {
    localStorage.removeItem(STORAGE_KEY);
    document.getElementById('mainDashboard').classList.add('hidden');
    document.getElementById('cornerMotto').classList.add('hidden');
    document.getElementById('progressSection').innerHTML = '';
    document.getElementById('statusBanner').innerHTML = '';
    document.getElementById('questionnaireModal').classList.remove('hidden');
    document.getElementById('questionnaireForm').reset();
    document.querySelectorAll('.form-hint').forEach(h => { h.textContent = ''; h.className = 'form-hint'; });
    document.querySelectorAll('.input-field').forEach(i => i.classList.remove('input-warn', 'input-ok'));
    waterFilled = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}


// =============================================
//  FEEDBACK SYSTEM
// =============================================
// Star rating interaction
(function() {
  const stars = document.querySelectorAll('#starRating span');
  const ratingInput = document.getElementById('feedbackRating');
  const hint = document.getElementById('hintFeedbackRating');
  const labels = ['', '😞 不满意', '😐 一般', '🙂 还行', '😊 满意', '🤩 非常棒'];

  stars.forEach(s => {
    s.addEventListener('mouseenter', function() {
      const val = parseInt(this.dataset.star);
      stars.forEach((x, i) => x.classList.toggle('hover', i < val));
    });
    s.addEventListener('click', function() {
      const val = parseInt(this.dataset.star);
      ratingInput.value = val;
      stars.forEach((x, i) => x.classList.toggle('active', i < val));
      stars.forEach((x, i) => x.classList.toggle('hover', i < val));
      if (hint) { hint.textContent = labels[val]; hint.className = 'form-hint ok'; }
    });
  });

  const starContainer = document.getElementById('starRating');
  if (starContainer) {
    starContainer.addEventListener('mouseleave', function() {
      const cur = parseInt(ratingInput.value) || 0;
      stars.forEach((x, i) => {
        x.classList.remove('hover');
        x.classList.toggle('active', i < cur);
      });
    });
  }
})();

// Feedback form submit
document.getElementById('feedbackForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var rating = parseInt(document.getElementById('feedbackRating').value);
  var type = document.getElementById('feedbackType').value;
  var message = document.getElementById('feedbackMessage').value.trim();
  var typeLabels = { general: '使用体验', feature: '功能建议', bug: '问题报告', praise: '好评鼓励' };

  if (!rating) { alert('⚠️ 请点击星星评分'); return; }
  if (!message) { alert('⚠️ 请填写反馈内容'); return; }

  var stored = loadData();
  var userName = (stored && stored.profile && stored.profile.userName) || '匿名用户';
  var userPhone = (stored && stored.profile && stored.profile.userPhone) || '未填写';

  // -- Build timestamp & file content ----------------------------------
  var now = new Date();
  var timestamp = now.getFullYear() + '-' +
    String(now.getMonth() + 1).padStart(2, '0') + '-' +
    String(now.getDate()).padStart(2, '0') + ' ' +
    String(now.getHours()).padStart(2, '0') + ':' +
    String(now.getMinutes()).padStart(2, '0') + ':' +
    String(now.getSeconds()).padStart(2, '0');
  var dateCompact = timestamp.replace(/[: ]/g, '-');
  var safeName = userName.replace(/[\/\\:*?"<>|]/g, '_');
  var filename = '反馈_' + safeName + '_' + dateCompact + '.txt';

  var fileContent = [
    '══════════════════════════════════════',
    '  减脂期饮食指南 — 用户反馈',
    '══════════════════════════════════════',
    '',
    '【用户信息】',
    '  姓名：' + userName,
    '  手机：' + userPhone,
    '',
    '【反馈时间】',
    '  ' + timestamp,
    '',
    '【评分】',
    '  ' + '⭐'.repeat(rating) + ' (' + rating + '/5)',
    '',
    '【类型】',
    '  ' + (typeLabels[type] || type),
    '',
    '【反馈内容】',
    '  ' + message.replace(/\n/g, '\n  '),
    '',
    '══════════════════════════════════════',
    '  提交时间：' + timestamp,
    '══════════════════════════════════════'
  ].join('\n');

  // -- Step 1: try server -----------------------------------------------
  fetch('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: rating, type: type, message: message, userName: userName, userPhone: userPhone })
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.ok) {
      showFeedbackSuccess('文件已保存至 <strong>用户反馈/' + data.file + '</strong>');
    } else {
      throw new Error(data.error || 'server error');
    }
  })
  .catch(function() {
    // -- Step 2: try File System Access API with IndexedDB ----------
    saveViaFileSystemAPI(fileContent, filename);
  });

  // -- File System Access API helper ------------------------------------
  function saveViaFileSystemAPI(content, fname) {
    getOrRequestFeedbackDir()
      .then(function(dirHandle) {
        return dirHandle.getFileHandle(fname, { create: true });
      })
      .then(function(fileHandle) {
        return fileHandle.createWritable();
      })
      .then(function(writable) {
        return writable.write('\ufeff' + content).then(function() { return writable.close(); });
      })
      .then(function() {
        showFeedbackSuccess('文件已保存至 <strong>用户反馈/' + fname + '</strong>');
      })
      .catch(function(err) {
        console.warn('File System API failed:', err);
        // -- Step 3: fallback download -------------------------------
        var blob = new Blob(['\ufeff' + content], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showFeedbackSuccess('💾 离线模式：文件已下载，请手动放入 <strong>用户反馈/</strong> 文件夹');
      });
  }

  function showFeedbackSuccess(msg) {
    document.getElementById('feedbackForm').classList.add('hidden');
    document.querySelector('.feedback-note').classList.add('hidden');
    var el = document.getElementById('feedbackSuccess');
    el.innerHTML = '<span>✅</span> 感谢你的反馈！' + msg;
    el.classList.remove('hidden');

    setTimeout(function() {
      document.getElementById('feedbackForm').classList.remove('hidden');
      document.querySelector('.feedback-note').classList.remove('hidden');
      document.getElementById('feedbackSuccess').classList.add('hidden');
      document.getElementById('feedbackMessage').value = '';
      document.getElementById('feedbackRating').value = '0';
      document.querySelectorAll('#starRating span').forEach(function(s) { s.classList.remove('active', 'hover'); });
      document.getElementById('hintFeedbackRating').textContent = '';
    }, 6000);
  }
});

// =============================================
//  FILE SYSTEM ACCESS API + IndexedDB
// =============================================
var FEEDBACK_DIR_DB = 'feedback_dir_handle';
var FEEDBACK_DB_NAME = 'fitplan_fs';

function openFsDB() {
  return new Promise(function(resolve, reject) {
    var req = indexedDB.open(FEEDBACK_DB_NAME, 1);
    req.onupgradeneeded = function(e) {
      e.target.result.createObjectStore('handles');
    };
    req.onsuccess = function(e) { resolve(e.target.result); };
    req.onerror = function(e) { reject(e.target.error); };
  });
}

function storeDirHandle(handle) {
  return openFsDB().then(function(db) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').put(handle, FEEDBACK_DIR_DB);
      tx.oncomplete = function() { resolve(); };
      tx.onerror = function(e) { reject(e.target.error); };
    });
  });
}

function getStoredDirHandle() {
  return openFsDB().then(function(db) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction('handles', 'readonly');
      var req = tx.objectStore('handles').get(FEEDBACK_DIR_DB);
      req.onsuccess = function() { resolve(req.result || null); };
      req.onerror = function(e) { reject(e.target.error); };
    });
  });
}

function getOrRequestFeedbackDir() {
  return getStoredDirHandle().then(function(handle) {
    if (handle) {
      // Verify permission is still granted
      return handle.requestPermission({ mode: 'readwrite' }).then(function(perm) {
        if (perm === 'granted') return handle;
        // Permission lost, re-request
        return requestNewDirHandle();
      });
    }
    return requestNewDirHandle();
  });
}

function requestNewDirHandle() {
  if (!window.showDirectoryPicker) {
    return Promise.reject(new Error('File System Access API not supported'));
  }
  return window.showDirectoryPicker({ mode: 'readwrite' }).then(function(handle) {
    return storeDirHandle(handle).then(function() { return handle; });
  });
}