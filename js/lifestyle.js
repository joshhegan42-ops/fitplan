// =============================================
//  LIFESTYLE TABS & TRACKING — 生活方式Tab切换与追踪
// =============================================

// =============================================
//  TABS SWITCHING
// =============================================
(function() {
  // Defer init until DOMContentLoaded
  document.addEventListener('DOMContentLoaded', function() {
    // Will be called from renderDashboard
  });
})();

function initLifestyleTabs() {
  var tabs = document.querySelectorAll('.ltab');
  tabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
      var target = this.dataset.tab;
      document.querySelectorAll('.ltab').forEach(function(t) { t.classList.remove('active'); });
      document.querySelectorAll('.ltab-content').forEach(function(c) { c.classList.remove('active'); });
      this.classList.add('active');
      var content = document.getElementById('tab-' + target);
      if (content) content.classList.add('active');
    });
  });
}

// =============================================
//  DAILY TRACKING PERSISTENCE
// =============================================
function getTodayKey() {
  try {
    var bj = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }));
    return bj.getFullYear() + '-' + String(bj.getMonth() + 1).padStart(2, '0') + '-' + String(bj.getDate()).padStart(2, '0');
  } catch(e) { return new Date().toISOString().slice(0, 10); }
}

function getTodayTracking() {
  var stored = loadData() || {};
  if (!stored.dailyTracking) stored.dailyTracking = {};
  var key = getTodayKey();
  if (!stored.dailyTracking[key]) stored.dailyTracking[key] = { waterMl: 0, exercisesDone: [], sleepHours: 0, sleepQuality: 0, otherDiets: [] };
  return stored.dailyTracking[key];
}

function saveTodayTracking(tracking) {
  var stored = loadData() || {};
  if (!stored.dailyTracking) stored.dailyTracking = {};
  stored.dailyTracking[getTodayKey()] = tracking;
  saveData(stored);
}

function loadDailyTracking() {
  var tracking = getTodayTracking();
  var stored = loadData();
  if (stored && stored.plan) {
    loadDailyWaterTracking(stored.plan.waterMl);
  }
  if (tracking.sleepHours) {
    document.getElementById('sleepHours').value = tracking.sleepHours;
    updateSleepStars(tracking.sleepQuality);
    renderSleepAdvice(tracking.sleepHours, tracking.sleepQuality);
  }
  renderExerciseToday();
  if (tracking.otherDiets && tracking.otherDiets.length > 0) {
    restoreOtherDietRows(tracking.otherDiets);
  }
}

// =============================================
//  WATER TRACKING ENHANCEMENTS
// =============================================
function updateWaterUI(totalTarget) {
  var filled = document.querySelectorAll('.water-glass.filled');
  var glassWater = filled.length * 250;
  var tracking = getTodayTracking();
  var quickWater = tracking.waterMl || 0;
  var totalWater = glassWater + quickWater;
  var remaining = Math.max(0, totalTarget - totalWater);
  var pct = Math.min(100, Math.round((totalWater / totalTarget) * 100));
  var ringLen = (pct / 100) * 327;
  var ringCircle = document.getElementById('waterRingCircle');
  if (ringCircle) ringCircle.setAttribute('stroke-dasharray', ringLen + ' 327');
  var ringVal = document.getElementById('waterRingVal');
  if (ringVal) ringVal.textContent = totalWater;
  var remEl = document.getElementById('waterRemaining');
  if (remEl) remEl.textContent = remaining + ' ml';
  var pctEl = document.getElementById('waterPct');
  if (pctEl) pctEl.textContent = pct + '%';
}

function loadDailyWaterTracking(totalTarget) {
  var tracking = getTodayTracking();
  var quickWater = tracking.waterMl || 0;
  var glassesFilled = Math.floor(quickWater / 250);
  var allGlasses = document.querySelectorAll('.water-glass');
  allGlasses.forEach(function(g, i) {
    if (i < glassesFilled) g.classList.add('filled');
    else g.classList.remove('filled');
  });
  updateWaterUI(totalTarget);
}

// Override water functions from app.js
var _origRenderWaterTracker = renderWaterTracker;
renderWaterTracker = function(plan) {
  var glasses = plan.waterGlasses;
  var html = '';
  for (var i = 0; i < Math.min(glasses, 16); i++) {
    html += '<div class="water-glass" onclick="toggleWaterGlass(this, 250, ' + plan.waterMl + ')">💧</div>';
  }
  document.getElementById('waterGlasses').innerHTML = html;
  document.getElementById('waterRingVal').textContent = '0';
  document.getElementById('waterRingCircle').setAttribute('stroke-dasharray', '0 327');
  document.getElementById('waterTargetNew').textContent = plan.waterMl + ' ml';
  document.getElementById('waterRemaining').textContent = plan.waterMl + ' ml';
  document.getElementById('waterPct').textContent = '0%';
  document.getElementById('waterTip').textContent = '约 ' + glasses + ' 杯（每杯250ml），少量多次。运动前后需额外补充。';
  loadDailyWaterTracking(plan.waterMl);
};

toggleWaterGlass = function(el, ml, total) {
  el.classList.toggle('filled');
  updateWaterUI(total);
};
addWater = function(ml) {
  var tracking = getTodayTracking();
  tracking.waterMl = (tracking.waterMl || 0) + ml;
  saveTodayTracking(tracking);
  var stored = loadData();
  if (stored && stored.plan) updateWaterUI(stored.plan.waterMl);
};

// =============================================
//  EXERCISE CHECK-IN
// =============================================
function markExerciseDone(idx, btn) {
  var tracking = getTodayTracking();
  if (!tracking.exercisesDone) tracking.exercisesDone = [];
  var pos = tracking.exercisesDone.indexOf(idx);
  if (pos >= 0) {
    tracking.exercisesDone.splice(pos, 1);
    btn.classList.remove('done');
    btn.textContent = '✅ 完成';
  } else {
    tracking.exercisesDone.push(idx);
    btn.classList.add('done');
    btn.textContent = '✔️ 已完成';
  }
  saveTodayTracking(tracking);
  renderExerciseToday();
}

function renderExerciseToday() {
  var container = document.getElementById('exerciseToday');
  if (!container) return;
  var tracking = getTodayTracking();
  var doneList = tracking.exercisesDone || [];
  var exerciseCards = document.querySelectorAll('.exercise-card');
  if (doneList.length === 0) {
    container.innerHTML = '<div class="exercise-none">📋 今天还没打卡运动，点击上方"✅ 完成"按钮记录</div>';
    exerciseCards.forEach(function(card) {
      var btn = card.querySelector('.ex-done-btn');
      if (btn) { btn.classList.remove('done'); btn.textContent = '✅ 完成'; }
    });
    return;
  }
  var stored = loadData();
  var plan = stored && stored.plan;
  if (!plan) return;
  var activityLevel = plan.activity || 1.55;
  var isBeginner = activityLevel <= 1.375;
  var isAdvanced = activityLevel >= 1.725;
  var exercises = isBeginner ? [
    { icon: '🚶', name: '快走/慢跑' }, { icon: '🏊', name: '游泳/骑行' },
    { icon: '🧘', name: '自重训练入门' }, { icon: '🤸', name: '拉伸放松' }
  ] : isAdvanced ? [
    { icon: '🏃', name: 'HIIT高强度间歇' }, { icon: '🏋️', name: '力量分化训练' },
    { icon: '🚴', name: '有氧耐力' }, { icon: '🧘', name: '瑜伽/普拉提' }
  ] : [
    { icon: '🏃', name: '慢跑/椭圆机' }, { icon: '🏋️', name: '全身力量训练' },
    { icon: '🏊', name: '游泳/骑行交叉' }, { icon: '🤸', name: '动态拉伸+泡沫轴' }
  ];
  var html = '<h4>🏅 今日已完成运动</h4>';
  doneList.forEach(function(idx) {
    if (idx < exercises.length) {
      html += '<div class="exercise-done-item"><span class="ed-icon">' + exercises[idx].icon + '</span><span class="ed-name">' + exercises[idx].name + '</span><span class="ed-time">已完成 ✅</span></div>';
    }
  });
  container.innerHTML = html;
  exerciseCards.forEach(function(card, i) {
    var btn = card.querySelector('.ex-done-btn');
    if (btn) {
      if (doneList.indexOf(i) >= 0) { btn.classList.add('done'); btn.textContent = '✔️ 已完成'; }
      else { btn.classList.remove('done'); btn.textContent = '✅ 完成'; }
    }
  });
}

// Override renderExerciseSection to add check-in buttons
var _origRenderExerciseSection = renderExerciseSection;
renderExerciseSection = function(plan) {
  var activityLevel = plan.activity || 1.55;
  var isBeginner = activityLevel <= 1.375;
  var isAdvanced = activityLevel >= 1.725;
  var exercises = isBeginner ? [
    { icon: '🚶', name: '快走/慢跑', detail: '每周3-4次，每次30-45分钟。保持心率在最大心率的60-70%（燃脂区间）。可从快走开始逐步过渡到慢跑。', tag: '有氧 · 低强度' },
    { icon: '🏊', name: '游泳/骑行', detail: '每周1-2次，每次30分钟。对关节友好，适合大体重人群。保持中等强度，能边运动边说话的程度。', tag: '有氧 · 关节友好' },
    { icon: '🧘', name: '自重训练入门', detail: '每周2-3次：深蹲3×12、俯卧撑(跪姿)3×8、平板支撑3×30秒、臀桥3×15。组间休息60秒。', tag: '力量 · 自重' },
    { icon: '🤸', name: '拉伸放松', detail: '每次运动后拉伸10分钟。重点：大腿前后侧、臀部、背部、肩颈。每个动作保持20-30秒。', tag: '柔韧 · 每日' }
  ] : isAdvanced ? [
    { icon: '🏃', name: 'HIIT高强度间歇', detail: '每周2-3次，每次20-25分钟。如：冲刺30秒+慢走60秒×10轮。可高效燃脂并提升心肺功能。', tag: '有氧 · 高强度' },
    { icon: '🏋️', name: '力量分化训练', detail: '每周4-5次：推/拉/腿分化或上下肢分化。复合动作为主：深蹲、硬拉、卧推、划船、推举。每组8-12次，3-4组。', tag: '力量 · 分化' },
    { icon: '🚴', name: '有氧耐力', detail: '每周2次，每次40-60分钟中低强度有氧：跑步机爬坡、椭圆机、动感单车。可与力量训练分开进行。', tag: '有氧 · 中等强度' },
    { icon: '🧘', name: '瑜伽/普拉提', detail: '每周1-2次。提升核心力量和柔韧性，帮助肌肉恢复，改善体态。推荐流瑜伽或核心普拉提。', tag: '柔韧 · 恢复' }
  ] : [
    { icon: '🏃', name: '慢跑/椭圆机', detail: '每周3-4次，每次35-45分钟。保持燃脂心率（220-年龄）×65%-75%。可以用间歇法：快跑2分钟+慢跑3分钟循环。', tag: '有氧 · 中等强度' },
    { icon: '🏋️', name: '全身力量训练', detail: '每周3次：深蹲4×10、卧推/俯卧撑4×12、划船4×10、推举4×12、罗马尼亚硬拉3×10。组间休息45-60秒。', tag: '力量 · 复合动作' },
    { icon: '🏊', name: '游泳/骑行交叉', detail: '每周1-2次，每次30-40分钟。与跑步交替进行，减少关节压力同时保持有氧量。', tag: '有氧 · 交叉训练' },
    { icon: '🤸', name: '动态拉伸+泡沫轴', detail: '训练前动态拉伸5分钟激活肌肉；训练后泡沫轴放松10分钟。重点滚压大腿、臀部、背部。', tag: '柔韧 · 恢复' }
  ];
  document.getElementById('exerciseGrid').innerHTML = exercises.map(function(e, idx) {
    return '<div class="exercise-card">' +
      '<div class="ex-header"><span class="ex-icon">' + e.icon + '</span><span class="ex-name">' + e.name + '</span></div>' +
      '<div class="ex-detail">' + e.detail + '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;">' +
      '<span class="ex-tag">' + e.tag + '</span>' +
      '<button class="ex-done-btn" onclick="markExerciseDone(' + idx + ', this)" title="标记今日完成">✅ 完成</button>' +
      '</div></div>';
  }).join('');
  renderExerciseToday();
};

// =============================================
//  SLEEP TRACKING
// =============================================
function initSleepStars() {
  var stars = document.querySelectorAll('#sleepStars span');
  var currentVal = 0;
  stars.forEach(function(s) {
    s.addEventListener('mouseenter', function() {
      var val = parseInt(this.dataset.s);
      stars.forEach(function(x, i) { x.classList.toggle('hover', i < val); });
    });
    s.addEventListener('click', function() {
      currentVal = parseInt(this.dataset.s);
      updateSleepStars(currentVal);
    });
  });
  var container = document.getElementById('sleepStars');
  if (container) {
    container.addEventListener('mouseleave', function() {
      stars.forEach(function(x, i) {
        x.classList.remove('hover');
        x.classList.toggle('active', i < currentVal);
      });
    });
  }
}

function updateSleepStars(val) {
  var stars = document.querySelectorAll('#sleepStars span');
  stars.forEach(function(x, i) { x.classList.toggle('active', i < val); });
}

function saveSleep() {
  var hours = parseFloat(document.getElementById('sleepHours').value);
  var stars = document.querySelectorAll('#sleepStars span.active');
  var quality = stars.length;
  if (!hours || hours <= 0) { alert('⚠️ 请输入睡眠时长'); return; }
  if (!quality) { alert('⚠️ 请点击星星评价睡眠质量'); return; }
  var tracking = getTodayTracking();
  tracking.sleepHours = hours;
  tracking.sleepQuality = quality;
  saveTodayTracking(tracking);
  renderSleepAdvice(hours, quality);
}

function renderSleepAdvice(hours, quality) {
  var advice = document.getElementById('sleepAdvice');
  if (!advice) return;
  var msg = '';
  if (hours < 6) msg = '⚠️ 昨晚睡眠不足6小时，今天尽量午休20分钟补觉。长期睡眠不足会增加皮质醇水平，不利于减脂。';
  else if (hours < 7) msg = '💡 睡眠略偏少，建议今晚提前30分钟上床。7-8小时睡眠是脂肪代谢的黄金窗口。';
  else if (hours <= 9) msg = '✅ 睡眠时长理想！充足的深度睡眠有助于生长激素分泌和脂肪氧化。';
  else msg = '💡 睡眠时间偏长，超过9小时可能与睡眠质量不佳有关。';
  if (quality <= 2) msg += ' 睡眠质量偏低，建议睡前1小时远离屏幕，保持卧室凉爽黑暗。';
  else if (quality >= 4) msg += ' 睡眠质量不错，继续保持规律作息！';
  var bgColor = hours >= 7 && quality >= 3 ? 'rgba(76,175,80,0.1)' : 'rgba(255,152,0,0.1)';
  var borderColor = hours >= 7 && quality >= 3 ? 'rgba(76,175,80,0.25)' : 'rgba(255,152,0,0.25)';
  if (advice) {
    advice.style.cssText = 'background:' + bgColor + ';border:1px solid ' + borderColor + ';padding:12px 16px;border-radius:10px;';
    advice.innerHTML = msg;
  }
}

// =============================================
//  FOOD DATABASE (~60 common foods)
// =============================================
var FOOD_DB = [
  // === 主食类 ===
  { name: '米饭', keys: ['米饭','白米饭','大米饭'], emoji: '🍚', calPer100: 116, protein: 2.6, carbs: 25.9, fat: 0.3, gi: '高(GI≈83)', tags: ['高GI','精制碳水'], nutrients: 'B族维生素' },
  { name: '馒头', keys: ['馒头','白馒头','大馒头'], emoji: '🥟', calPer100: 223, protein: 7.0, carbs: 44.2, fat: 1.1, gi: '高(GI≈88)', tags: ['高GI','精制碳水'], nutrients: '少量B族维生素' },
  { name: '面条', keys: ['面条','白面条','挂面'], emoji: '🍜', calPer100: 110, protein: 3.5, carbs: 22.0, fat: 0.4, gi: '中高(GI≈70)', tags: ['中高GI','精制碳水'], nutrients: '少量B族维生素' },
  { name: '全麦面包', keys: ['全麦面包','全麦吐司'], emoji: '🍞', calPer100: 247, protein: 8.5, carbs: 41.3, fat: 3.4, gi: '低(GI≈50)', tags: ['低GI','膳食纤维'], nutrients: '膳食纤维、B族维生素、铁' },
  { name: '燕麦', keys: ['燕麦','燕麦片','麦片'], emoji: '🥣', calPer100: 367, protein: 13.5, carbs: 66.3, fat: 6.7, gi: '低(GI≈55)', tags: ['低GI','高纤维','β-葡聚糖'], nutrients: 'β-葡聚糖、膳食纤维、铁、锌' },
  { name: '红薯', keys: ['红薯','地瓜','番薯'], emoji: '🍠', calPer100: 86, protein: 1.6, carbs: 20.1, fat: 0.1, gi: '中(GI≈54)', tags: ['低GI','高纤维','维生素A'], nutrients: '维生素A、膳食纤维、钾' },
  { name: '糙米饭', keys: ['糙米饭','糙米'], emoji: '🍚', calPer100: 111, protein: 2.6, carbs: 23.2, fat: 0.9, gi: '中(GI≈56)', tags: ['中低GI','膳食纤维'], nutrients: '膳食纤维、镁、B族维生素' },
  // === 肉类 ===
  { name: '鸡胸肉', keys: ['鸡胸肉','鸡胸','鸡肉'], emoji: '🍗', calPer100: 133, protein: 27.0, carbs: 0, fat: 2.5, gi: '无', tags: ['高蛋白','低脂肪','BCAA'], nutrients: '支链氨基酸(BCAA)、维生素B6、硒' },
  { name: '鸡腿肉(去皮)', keys: ['鸡腿肉','鸡腿','去皮鸡腿'], emoji: '🍗', calPer100: 146, protein: 19.0, carbs: 0, fat: 7.5, gi: '无', tags: ['高蛋白','中脂肪','铁'], nutrients: '血红素铁、锌、维生素B12' },
  { name: '瘦牛肉', keys: ['牛肉','牛排','牛里脊','瘦牛肉'], emoji: '🥩', calPer100: 150, protein: 26.0, carbs: 0, fat: 5.0, gi: '无', tags: ['高蛋白','铁','肌酸'], nutrients: '血红素铁、锌、肌酸、维生素B12' },
  { name: '猪瘦肉', keys: ['猪肉','瘦肉','猪里脊'], emoji: '🥩', calPer100: 143, protein: 20.3, carbs: 1.5, fat: 6.2, gi: '无', tags: ['高蛋白','B族维生素'], nutrients: '维生素B1、B6、磷' },
  { name: '鱼肉(鲈鱼)', keys: ['鱼肉','鲈鱼','蒸鱼','鱼'], emoji: '🐟', calPer100: 105, protein: 18.6, carbs: 0, fat: 3.4, gi: '无', tags: ['高蛋白','Omega-3','低脂肪'], nutrients: 'Omega-3脂肪酸(DHA/EPA)、维生素D、硒' },
  { name: '三文鱼', keys: ['三文鱼','鲑鱼'], emoji: '🐟', calPer100: 208, protein: 20.4, carbs: 0, fat: 13.4, gi: '无', tags: ['高蛋白','Omega-3','维生素D'], nutrients: 'Omega-3脂肪酸、维生素D、虾青素' },
  { name: '虾仁', keys: ['虾','虾仁','大虾'], emoji: '🦐', calPer100: 99, protein: 21.0, carbs: 0.2, fat: 0.9, gi: '无', tags: ['高蛋白','极低脂肪','锌'], nutrients: '锌、硒、虾青素' },
  // === 快餐/零食 ===
  { name: '炸鸡', keys: ['炸鸡','炸鸡腿','炸鸡翅','炸鸡块'], emoji: '🍗', calPer100: 260, protein: 16.0, carbs: 10.0, fat: 18.0, gi: '高', tags: ['高脂肪','高热量','反式脂肪酸'], nutrients: '蛋白质但油炸损失营养价值' },
  { name: '汉堡', keys: ['汉堡','牛肉汉堡','鸡肉汉堡'], emoji: '🍔', calPer100: 265, protein: 13.0, carbs: 24.0, fat: 12.0, gi: '中高', tags: ['高热量','精制碳水','饱和脂肪'], nutrients: '蛋白质、但含较多饱和脂肪酸' },
  { name: '薯条', keys: ['薯条','炸薯条','薯角'], emoji: '🍟', calPer100: 312, protein: 3.4, carbs: 41.0, fat: 15.0, gi: '高', tags: ['高GI','高脂肪','丙烯酰胺'], nutrients: '少量钾，但油炸产生丙烯酰胺' },
  { name: '披萨', keys: ['披萨','比萨','pizza'], emoji: '🍕', calPer100: 266, protein: 11.4, carbs: 33.0, fat: 10.0, gi: '中高', tags: ['精制碳水','饱和脂肪','高钠'], nutrients: '蛋白质、钙，但钠含量较高' },
  { name: '方便面', keys: ['方便面','泡面','即食面'], emoji: '🍜', calPer100: 440, protein: 9.0, carbs: 55.0, fat: 21.0, gi: '高', tags: ['高热量','高钠','饱和脂肪'], nutrients: '几乎无微量营养素，高钠' },
  { name: '烧烤(羊肉串)', keys: ['烧烤','烤串','羊肉串','烤肉'], emoji: '🍢', calPer100: 220, protein: 20.0, carbs: 2.0, fat: 15.0, gi: '低', tags: ['高蛋白','高脂肪','苯并芘'], nutrients: '蛋白质丰富，但高温烤制产生苯并芘等致癌物' },
  // === 饮品类 ===
  { name: '奶茶', keys: ['奶茶','珍珠奶茶','奶盖茶'], emoji: '🧋', calPer100: 65, protein: 1.0, carbs: 10.0, fat: 2.2, gi: '高', tags: ['高GI','添加糖','反式脂肪'], nutrients: '几乎无营养价值，含大量添加糖' },
  { name: '可乐/汽水', keys: ['可乐','汽水','碳酸饮料','雪碧','芬达'], emoji: '🥤', calPer100: 42, protein: 0, carbs: 10.6, fat: 0, gi: '极高', tags: ['高GI','空热量','磷酸'], nutrients: '零营养价值，磷酸影响钙吸收' },
  { name: '果汁(含糖)', keys: ['果汁','橙汁','苹果汁'], emoji: '🧃', calPer100: 45, protein: 0.3, carbs: 10.4, fat: 0.1, gi: '中高', tags: ['中高GI','果糖','少纤维'], nutrients: '少量维生素C，但缺乏膳食纤维' },
  { name: '啤酒', keys: ['啤酒','精酿啤酒'], emoji: '🍺', calPer100: 43, protein: 0.5, carbs: 3.6, fat: 0, gi: '高', tags: ['空热量','酒精','高GI'], nutrients: '少量B族维生素，酒精抑制脂肪氧化' },
  { name: '拿铁咖啡', keys: ['拿铁','咖啡拿铁','拿铁咖啡'], emoji: '☕', calPer100: 56, protein: 2.9, carbs: 4.0, fat: 3.0, gi: '低', tags: ['中热量','蛋白质','咖啡因'], nutrients: '钙、蛋白质，咖啡因促进代谢' },
  { name: '无糖豆浆', keys: ['豆浆','无糖豆浆','豆奶'], emoji: '🥛', calPer100: 31, protein: 3.0, carbs: 1.2, fat: 1.6, gi: '低', tags: ['低GI','植物蛋白','大豆异黄酮'], nutrients: '大豆异黄酮、植物蛋白、钙' },
  // === 零食甜点 ===
  { name: '薯片', keys: ['薯片','土豆片','原味薯片'], emoji: '🥔', calPer100: 536, protein: 5.0, carbs: 49.0, fat: 37.0, gi: '高', tags: ['高热量','高脂肪','高钠','丙烯酰胺'], nutrients: '几乎无营养价值，油炸淀粉制品' },
  { name: '巧克力', keys: ['巧克力','牛奶巧克力','黑巧克力'], emoji: '🍫', calPer100: 546, protein: 5.0, carbs: 55.0, fat: 34.0, gi: '中', tags: ['高热量','高脂肪','糖'], nutrients: '可可多酚(抗氧化)，但市售大多高糖高脂' },
  { name: '蛋糕', keys: ['蛋糕','奶油蛋糕','生日蛋糕','慕斯蛋糕'], emoji: '🎂', calPer100: 347, protein: 6.0, carbs: 40.0, fat: 18.0, gi: '高', tags: ['高GI','饱和脂肪','精制碳水'], nutrients: '几乎无营养价值，热量密度极高' },
  { name: '饼干', keys: ['饼干','曲奇','梳打饼干','奥利奥'], emoji: '🍪', calPer100: 433, protein: 7.0, carbs: 64.0, fat: 18.0, gi: '中高', tags: ['精制碳水','饱和脂肪','添加糖'], nutrients: '少量膳食纤维，但添加糖和油脂多' },
  { name: '冰淇淋', keys: ['冰淇淋','雪糕','冰棍','甜筒'], emoji: '🍦', calPer100: 207, protein: 3.5, carbs: 24.0, fat: 11.0, gi: '中高', tags: ['高GI','饱和脂肪','添加糖'], nutrients: '含钙但糖和饱和脂肪含量高' },
  { name: '坚果(混合)', keys: ['坚果','核桃','杏仁','腰果','开心果','每日坚果'], emoji: '🥜', calPer100: 580, protein: 16.0, carbs: 20.0, fat: 50.0, gi: '极低', tags: ['高热量','优质脂肪','高纤维'], nutrients: '不饱和脂肪酸、维生素E、镁、膳食纤维' },
  // === 中式菜肴 ===
  { name: '火锅(麻辣)', keys: ['火锅','麻辣火锅','涮火锅'], emoji: '🫕', calPer100: 180, protein: 12.0, carbs: 5.0, fat: 13.0, gi: '中', tags: ['高钠','高脂肪','嘌呤'], nutrients: '蛋白质丰富但汤底高油高钠' },
  { name: '炒饭', keys: ['炒饭','蛋炒饭','扬州炒饭'], emoji: '🍳', calPer100: 163, protein: 5.5, carbs: 24.0, fat: 5.8, gi: '中高', tags: ['中高GI','油脂','精制碳水'], nutrients: '蛋白质、少量蔬菜纤维' },
  { name: '饺子', keys: ['饺子','水饺','猪肉饺'], emoji: '🥟', calPer100: 200, protein: 8.0, carbs: 24.0, fat: 8.0, gi: '中', tags: ['中GI','混合营养'], nutrients: '蛋白质+碳水较均衡，但市售馅料油多' },
  { name: '宫保鸡丁', keys: ['宫保鸡丁','辣子鸡丁'], emoji: '🍗', calPer100: 162, protein: 16.0, carbs: 5.0, fat: 9.0, gi: '中', tags: ['高蛋白','油脂','花生'], nutrients: '蛋白质丰富，但烹饪用油和糖较多' },
  { name: '红烧肉', keys: ['红烧肉','东坡肉','卤肉'], emoji: '🥩', calPer100: 305, protein: 10.0, carbs: 5.0, fat: 28.0, gi: '低', tags: ['高脂肪','饱和脂肪','高热量'], nutrients: '饱和脂肪酸(SFA)含量高，不利于心血管健康' },
  // === 水果蔬菜 ===
  { name: '苹果', keys: ['苹果'], emoji: '🍎', calPer100: 53, protein: 0.3, carbs: 13.8, fat: 0.2, gi: '低(GI≈36)', tags: ['低GI','膳食纤维','果胶'], nutrients: '果胶、膳食纤维、槲皮素' },
  { name: '香蕉', keys: ['香蕉'], emoji: '🍌', calPer100: 93, protein: 1.1, carbs: 22.8, fat: 0.3, gi: '中(GI≈52)', tags: ['中GI','钾','快碳'], nutrients: '钾、维生素B6、快速供能碳水' },
  { name: '西瓜', keys: ['西瓜'], emoji: '🍉', calPer100: 31, protein: 0.6, carbs: 6.8, fat: 0.1, gi: '高(GI≈72)', tags: ['高GI','低热量密度','瓜氨酸'], nutrients: '瓜氨酸、番茄红素、水分充足' },
  { name: '牛油果', keys: ['牛油果','鳄梨'], emoji: '🥑', calPer100: 160, protein: 2.0, carbs: 8.5, fat: 15.0, gi: '极低', tags: ['优质脂肪','高纤维','维生素E'], nutrients: '单不饱和脂肪酸、维生素E、钾' },
  // === 调味/酱料 ===
  { name: '沙拉酱', keys: ['沙拉酱','蛋黄酱','美乃滋','凯撒酱'], emoji: '🥗', calPer100: 680, protein: 1.0, carbs: 3.0, fat: 75.0, gi: '低', tags: ['极高脂肪','高热量','乳化剂'], nutrients: '几乎无营养，纯脂肪热量' },
  { name: '老干妈', keys: ['老干妈','辣酱','辣椒酱'], emoji: '🌶️', calPer100: 600, protein: 8.0, carbs: 10.0, fat: 60.0, gi: '低', tags: ['高脂肪','高钠','辣椒素'], nutrients: '辣椒素促进代谢，但油盐含量极高' },
  // === 其他 ===
  { name: '鸡蛋', keys: ['鸡蛋','水煮蛋','煎蛋','蛋'], emoji: '🥚', calPer100: 144, protein: 12.6, carbs: 1.6, fat: 9.5, gi: '无', tags: ['优质蛋白','卵磷脂','胆碱'], nutrients: '卵磷脂、胆碱、维生素D、叶黄素' },
  { name: '豆腐', keys: ['豆腐','嫩豆腐','老豆腐'], emoji: '🧈', calPer100: 73, protein: 8.1, carbs: 2.0, fat: 3.7, gi: '低', tags: ['低GI','植物蛋白','钙'], nutrients: '大豆异黄酮、钙、植物蛋白' }
];

// =============================================
//  OTHER DIET ROW MANAGEMENT
// =============================================
function initOtherDietRows() {
  var container = document.getElementById('otherdietRows');
  if (!container) return;
  container.innerHTML = '';
  for (var i = 0; i < 3; i++) addOtherDietRow();
}

function addOtherDietRow() {
  var container = document.getElementById('otherdietRows');
  if (!container) return;
  var row = document.createElement('div');
  row.className = 'otherdiet-row';
  row.innerHTML = '<input type="text" class="odr-name" placeholder="食物名称，如: 奶茶、蛋糕、火锅...">' +
    '<input type="number" class="odr-amount" placeholder="数量" min="1" step="1" value="1">' +
    '<select class="odr-unit"><option value="100">克(g)</option><option value="250">份</option><option value="300">碗</option><option value="500">杯(ml)</option><option value="200">个</option></select>' +
    '<button class="odr-remove" onclick="removeOtherDietRow(this)" title="删除此行">✕</button>';
  container.appendChild(row);
}

function removeOtherDietRow(btn) {
  var container = document.getElementById('otherdietRows');
  if (container.children.length <= 1) return;
  btn.parentElement.remove();
}

function restoreOtherDietRows(diets) {
  var container = document.getElementById('otherdietRows');
  if (!container) return;
  container.innerHTML = '';
  diets.forEach(function(d) {
    var row = document.createElement('div');
    row.className = 'otherdiet-row';
    row.innerHTML = '<input type="text" class="odr-name" value="' + (d.name || '') + '">' +
      '<input type="number" class="odr-amount" value="' + (d.amount || 1) + '" min="1" step="1">' +
      '<select class="odr-unit"><option value="100"' + (d.unit == 100 ? ' selected' : '') + '>克(g)</option><option value="250"' + (d.unit == 250 ? ' selected' : '') + '>份</option><option value="300"' + (d.unit == 300 ? ' selected' : '') + '>碗</option><option value="500"' + (d.unit == 500 ? ' selected' : '') + '>杯(ml)</option><option value="200"' + (d.unit == 200 ? ' selected' : '') + '>个</option></select>' +
      '<button class="odr-remove" onclick="removeOtherDietRow(this)" title="删除此行">✕</button>';
    container.appendChild(row);
  });
  if (container.children.length === 0) {
    for (var i = 0; i < 3; i++) addOtherDietRow();
  }
}

// =============================================
//  FOOD MATCHING & ANALYSIS ENGINE
// =============================================
function matchFood(name) {
  if (!name || name.trim() === '') return null;
  var lower = name.trim().toLowerCase();
  for (var i = 0; i < FOOD_DB.length; i++) {
    for (var k = 0; k < FOOD_DB[i].keys.length; k++) {
      if (FOOD_DB[i].keys[k].toLowerCase() === lower) return FOOD_DB[i];
    }
  }
  for (var i = 0; i < FOOD_DB.length; i++) {
    for (var k = 0; k < FOOD_DB[i].keys.length; k++) {
      if (lower.indexOf(FOOD_DB[i].keys[k].toLowerCase()) >= 0) return FOOD_DB[i];
    }
  }
  for (var i = 0; i < FOOD_DB.length; i++) {
    for (var k = 0; k < FOOD_DB[i].keys.length; k++) {
      if (FOOD_DB[i].keys[k].toLowerCase().indexOf(lower) >= 0 && lower.length >= 2) return FOOD_DB[i];
    }
  }
  return null;
}

function analyzeOtherDiet() {
  var rows = document.querySelectorAll('.otherdiet-row');
  var items = [];
  var totalCal = 0;
  rows.forEach(function(row) {
    var nameInput = row.querySelector('.odr-name');
    var amountInput = row.querySelector('.odr-amount');
    var unitSelect = row.querySelector('.odr-unit');
    var name = nameInput ? nameInput.value.trim() : '';
    var amount = amountInput ? parseFloat(amountInput.value) : 0;
    var unitMultiplier = unitSelect ? parseInt(unitSelect.value) : 100;
    if (!name || !amount || amount <= 0) return;
    var food = matchFood(name);
    var unitLabel = unitSelect ? unitSelect.options[unitSelect.selectedIndex].text : 'g';
    var realAmount = (unitMultiplier / 100) * amount;
    var cal = food ? Math.round(food.calPer100 * realAmount) : Math.round(realAmount * 150);
    if (!food) cal = Math.round(realAmount * 150);
    items.push({ name: name, amount: amount, unit: unitMultiplier, unitLabel: unitLabel, realAmount: realAmount, cal: cal, food: food, matched: !!food });
    totalCal += cal;
  });
  if (items.length === 0) { alert('⚠️ 请至少输入一种食物'); return; }
  var tracking = getTodayTracking();
  tracking.otherDiets = items.map(function(it) { return { name: it.name, amount: it.amount, unit: it.unit, unitLabel: it.unitLabel }; });
  saveTodayTracking(tracking);
  var stored = loadData();
  var planCal = stored && stored.plan ? stored.plan.dietCalories : 2000;
  renderAnalysisResult(items, totalCal, planCal);
}

function renderAnalysisResult(items, totalCal, planCal) {
  var container = document.getElementById('analysisResult');
  if (!container) return;
  container.classList.remove('hidden');
  var overPct = planCal > 0 ? Math.round((totalCal / planCal) * 100) : 0;
  var maxBar = Math.max(totalCal, planCal);
  var diff = totalCal - planCal;
  var verdictCls = diff > 200 ? 'over' : (diff < -100 ? 'under' : 'ok');
  var verdictIcon = diff > 200 ? '⚠️' : (diff < -100 ? '✅' : '💡');
  var verdictText = diff > 200
    ? '其他饮食热量偏高！已超出推荐饮食 ' + diff + ' kcal，今天总摄入可能超标。'
    : diff < -100
    ? '其他饮食控制得不错！比推荐饮食少了 ' + Math.abs(diff) + ' kcal，继续保持。'
    : '其他饮食热量在合理范围，与推荐值接近。';
  var html = '';
  html += '<div class="analysis-summary">';
  html += '<h3>📊 热量汇总</h3>';
  html += '<div class="as-comparison">';
  html += '<div class="as-comp-row"><span class="as-comp-label">其他饮食</span><div class="as-comp-bar-wrap"><div class="as-comp-bar other" style="width:' + Math.min(100, (totalCal/maxBar)*100) + '%">' + totalCal + ' kcal</div></div><span class="as-comp-diff ' + (totalCal > planCal ? 'over' : 'under') + '">' + (totalCal > planCal ? '⚠' : '') + ' ' + overPct + '%</span></div>';
  html += '<div class="as-comp-row"><span class="as-comp-label">推荐饮食</span><div class="as-comp-bar-wrap"><div class="as-comp-bar plan" style="width:' + Math.min(100, (planCal/maxBar)*100) + '%">' + planCal + ' kcal</div></div><span class="as-comp-diff">100%</span></div>';
  html += '</div>';
  html += '<div class="as-verdict ' + verdictCls + '">' + verdictIcon + ' ' + verdictText + '</div>';
  html += '</div>';
  html += '<div class="analysis-foods">';
  html += '<h3>🔬 专业营养学分析</h3>';
  items.forEach(function(it) {
    var f = it.food;
    html += '<div class="analysis-food-card">';
    html += '<div class="afc-header"><span class="afc-emoji">' + (f ? f.emoji : '🍽️') + '</span><span class="afc-name">' + it.name + '</span><span class="afc-cal">' + it.cal + ' kcal</span></div>';
    if (f) {
      html += '<div class="afc-macros">';
      html += '<span class="afc-macro-tag protein">蛋白质 ' + f.protein + 'g/100g</span>';
      html += '<span class="afc-macro-tag carbs">碳水 ' + f.carbs + 'g/100g</span>';
      html += '<span class="afc-macro-tag fat">脂肪 ' + f.fat + 'g/100g</span>';
      html += '<span class="afc-macro-tag gi">GI: ' + f.gi + '</span>';
      html += '</div>';
      html += '<div class="afc-pros"><strong>🟢 营养优势：</strong>' + getProfessionalPros(f) + '</div>';
      html += '<div class="afc-cons"><strong>🔴 需注意：</strong>' + getProfessionalCons(f) + '</div>';
    } else {
      html += '<div class="afc-pros"><strong>ℹ️ 未匹配到精确数据</strong>，按估算热量 ' + it.cal + ' kcal 计算。建议查看包装上的营养成分表获取准确数据。</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  html += '<div class="analysis-plain">';
  html += '<h3>💬 大白话总结</h3><ul>';
  var tips = generatePlainTips(items, totalCal, planCal);
  tips.forEach(function(tip) { html += '<li><span class="ap-icon">' + tip.icon + '</span>' + tip.text + '</li>'; });
  html += '</ul></div>';
  container.innerHTML = html;
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// =============================================
//  PROFESSIONAL NUTRITION LANGUAGE
// =============================================
function getProfessionalPros(food) {
  var pros = [];
  if (food.protein >= 15) pros.push('富含优质蛋白质(' + food.protein + 'g/100g)，提供必需氨基酸，有助于维持瘦体重和运动后肌肉蛋白合成(MPS)');
  if (food.protein >= 8 && food.protein < 15) pros.push('含有适量蛋白质(' + food.protein + 'g/100g)，可补充日常氨基酸需求');
  if (food.gi.indexOf('低') >= 0 || food.gi.indexOf('极低') >= 0) pros.push('低血糖生成指数(' + food.gi + ')，摄入后血糖波动平缓，有利于维持胰岛素敏感性，减少脂肪储存信号');
  if (food.tags.indexOf('膳食纤维') >= 0 || food.tags.indexOf('高纤维') >= 0) pros.push('富含膳食纤维，可延缓胃排空速度、增加饱腹感、促进肠道菌群多样性');
  if (food.tags.indexOf('Omega-3') >= 0) pros.push('含Omega-3多不饱和脂肪酸(DHA/EPA)，具有抗炎作用，支持心血管健康和认知功能');
  if (food.tags.indexOf('不饱和脂肪酸') >= 0 || food.tags.indexOf('优质脂肪') >= 0) pros.push('以不饱和脂肪酸为主，有助于改善血脂谱，提升高密度脂蛋白胆固醇(HDL-C)');
  if (food.tags.indexOf('BCAA') >= 0) pros.push('富含支链氨基酸(BCAA: 亮氨酸/异亮氨酸/缬氨酸)，对运动恢复和肌肉蛋白质合成尤为重要');
  if (food.carbs < 5 && food.protein >= 15) pros.push('碳水化合物含量极低(' + food.carbs + 'g/100g)，适合低碳水饮食策略，减少胰岛素分泌刺激');
  if (food.fat < 5) pros.push('脂肪含量低(' + food.fat + 'g/100g)，热量密度较低，适合减脂期食用');
  if (food.tags.indexOf('维生素') >= 0 || (food.nutrients && food.nutrients.indexOf('维生素') >= 0)) pros.push('含' + food.nutrients + '等微量营养素，支持正常代谢功能和抗氧化防御系统');
  if (food.calPer100 < 60) pros.push('热量密度极低(' + food.calPer100 + 'kcal/100g)，可大量食用而不易造成热量盈余');
  if (pros.length === 0) pros.push('该食物提供基础能量底物，适量摄入可为日常活动供能');
  return pros.join('；') + '。';
}

function getProfessionalCons(food) {
  var cons = [];
  if (food.fat >= 15) cons.push('脂肪含量偏高(' + food.fat + 'g/100g)，其中饱和脂肪酸(SFA)可能升高低密度脂蛋白胆固醇(LDL-C)水平，增加动脉粥样硬化风险');
  if (food.carbs >= 40) cons.push('碳水化合物密度较高(' + food.carbs + 'g/100g)，大量摄入可引发餐后高血糖及代偿性高胰岛素血症');
  if (food.gi.indexOf('高') >= 0 || food.gi.indexOf('极高') >= 0) cons.push('血糖生成指数偏高(' + food.gi + ')，摄入后血糖快速升高，刺激胰岛素大量分泌，促进脂肪合成代谢');
  if (food.calPer100 >= 400) cons.push('热量密度极高(' + food.calPer100 + 'kcal/100g)，极少量即可贡献大量热量，属于高能量密度食物(HED)');
  if (food.tags.indexOf('高钠') >= 0) cons.push('钠含量偏高，过量摄入与高血压及水潴留相关，减脂期应控制钠摄入');
  if (food.tags.indexOf('添加糖') >= 0) cons.push('含添加糖（游离糖），WHO建议游离糖摄入不超过总热量10%，过量摄入与非酒精性脂肪肝(NAFLD)相关');
  if (food.tags.indexOf('反式脂肪') >= 0 || food.tags.indexOf('反式脂肪酸') >= 0) cons.push('可能含反式脂肪酸(TFA)，反式脂肪升高LDL-C同时降低HDL-C，对心血管健康有显著不良影响');
  if (food.tags.indexOf('饱和脂肪') >= 0) cons.push('饱和脂肪酸占比较高，建议饱和脂肪摄入不超过总热量10%，以减少心血管疾病风险');
  if (food.tags.indexOf('空热量') >= 0) cons.push('属于"空热量"食物，提供热量但几乎不含必需微量营养素，不利于营养密度优化');
  if (food.tags.indexOf('精制碳水') >= 0) cons.push('以精制碳水化合物为主，膳食纤维及微量营养素已在加工过程中大量流失');
  if (food.tags.indexOf('丙烯酰胺') >= 0) cons.push('高温加工可能产生丙烯酰胺等美拉德反应副产物，国际癌症研究机构(IARC)将其列为2A类致癌物');
  if (food.tags.indexOf('苯并芘') >= 0) cons.push('高温炭烤可能产生苯并芘等多环芳烃(PAHs)，具有潜在致突变性和致癌性');
  if (food.tags.indexOf('磷酸') >= 0) cons.push('含磷酸，过量磷摄入可能干扰钙磷代谢平衡，长期大量摄入不利于骨密度维持');
  if (cons.length === 0) {
    if (food.calPer100 >= 200) cons.push('热量密度中等偏高，需注意摄入量控制以避免热量盈余');
    else cons.push('总体营养风险较低，但任何食物过量摄入均可能导致热量盈余，建议适量食用');
  }
  return cons.join('；') + '。';
}

function generatePlainTips(items, totalCal, planCal) {
  var tips = [];
  var diff = totalCal - planCal;
  if (diff > 200) {
    tips.push({ icon: '🔴', text: '你今天其他饮食就吃了 <strong>' + totalCal + ' kcal</strong>，这已经比你减脂餐一天的热量（' + planCal + ' kcal）还多了 <strong>' + diff + ' kcal</strong>。如果再加上推荐的三餐，今天很可能超标不少。偶尔一次没关系，但别连着几天这样。' });
  } else if (diff > 0) {
    tips.push({ icon: '🟡', text: '其他饮食热量 <strong>' + totalCal + ' kcal</strong>，跟你的减脂餐热量（' + planCal + ' kcal）差不多。今天总摄入要控制好，推荐餐可以适当减量。' });
  } else if (diff > -200) {
    tips.push({ icon: '🟢', text: '其他饮食控制得不错，只吃了 <strong>' + totalCal + ' kcal</strong>。加上减脂餐共计约 <strong>' + (totalCal + planCal) + ' kcal</strong>，在安全范围内。' });
  } else {
    tips.push({ icon: '✅', text: '其他饮食热量很低（' + totalCal + ' kcal），今天热量缺口会比较大。注意别饿过头，可以适当多吃点蛋白质。' });
  }
  items.forEach(function(it) {
    var f = it.food;
    if (!f) return;
    if (f.calPer100 >= 400) {
      tips.push({ icon: '⚠️', text: '<strong>' + it.name + '</strong>：这东西热量密度很高，' + it.cal + ' kcal 相当于你减脂餐一顿的量了。偶尔解馋可以，但别常吃，一周最多1-2次。' });
    }
    if ((f.gi.indexOf('高') >= 0 || f.gi.indexOf('极高') >= 0) && f.carbs >= 15) {
      tips.push({ icon: '📈', text: '<strong>' + it.name + '</strong>：升糖速度快（高GI），吃完容易饿得快。如果吃了，最好搭配一些蛋白质或蔬菜一起，能延缓血糖上升。' });
    }
    if (f.tags.indexOf('添加糖') >= 0) {
      tips.push({ icon: '🍬', text: '<strong>' + it.name + '</strong>：含不少添加糖，糖分不仅增加热量，还会刺激胰岛素，让身体更容易囤脂肪。能少喝就少喝，能无糖就无糖。' });
    }
    if (f.tags.indexOf('高钠') >= 0) {
      tips.push({ icon: '🧂', text: '<strong>' + it.name + '</strong>：盐分偏高，吃咸了容易水肿，第二天上秤会重一些——别慌，那不是脂肪，多喝点水排掉就好。' });
    }
    if (f.protein >= 15 && f.fat < 8) {
      tips.push({ icon: '💪', text: '<strong>' + it.name + '</strong>：蛋白质含量不错，脂肪也不算高。在非推荐餐里算相对健康的选择，搭配蔬菜吃更好。' });
    }
  });
  tips.push({ icon: '💡', text: '减脂的核心是<strong>热量缺口</strong>，不是完全不能吃喜欢的食物。原则是：80%的时间严格按方案吃，20%灵活应对。今天如果超标了，明天注意收一收，或者加点运动消耗掉。' });
  return tips;
}
