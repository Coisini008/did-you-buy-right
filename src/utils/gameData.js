// 遊戲難度設定、現時導向 (ROT) 題庫生成、三大攤位買菜任務生成

export const DIFFICULTY_CONFIG = {
  easy: {
    id: 'easy',
    label: '簡單版',
    subtitle: '引導計數',
    description: '只會出現目標蔬果，抓到一個報數一個，買夠自動過關！',
    badgeColor: '#2E7D32',
    clinicalNote: '適合輕度認知障礙或初次體驗者，提供即時語音報數與無干擾環境。',
  },
  medium: {
    id: 'medium',
    label: '中等版',
    subtitle: '記憶結帳',
    description: '自己默數數量，買夠了要「舉起雙手」請老闆結帳喔！',
    badgeColor: '#E86F2C',
    clinicalNote: '訓練工作記憶與數量保持能力，需主動執行雙手上舉結帳指令。',
  },
  hard: {
    id: 'hard',
    label: '困難版',
    subtitle: '雙品項挑戰',
    description: '一次要記兩種食材，還要分開數清楚再舉雙手結帳！',
    badgeColor: '#B84A14',
    clinicalNote: '訓練雙重任務注意力和選擇性抑制，適合認知功能較佳的長輩。',
  },
};

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function pickRandomDifferent(arr, exclude) {
  const candidates = arr.filter((item) => item !== exclude);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function shufflePair(correctText, wrongText) {
  const correctIsLeft = Math.random() < 0.5;
  return correctIsLeft
    ? {
        left: { text: correctText, isCorrect: true },
        right: { text: wrongText, isCorrect: false },
      }
    : {
        left: { text: wrongText, isCorrect: false },
        right: { text: correctText, isCorrect: true },
      };
}

/**
 * 動態抓取電腦當下真實時間，生成 2 題現時導向熱身題
 */
export function generateROTQuestions() {
  const now = new Date();
  const todayWeekday = WEEKDAYS[now.getDay()];
  const wrongWeekday = pickRandomDifferent(WEEKDAYS, todayWeekday);

  const currentMonth = `${now.getMonth() + 1} 月`;
  const allMonths = Array.from({ length: 12 }, (_, i) => `${i + 1} 月`);
  const wrongMonth = pickRandomDifferent(allMonths, currentMonth);

  const hour = now.getHours();
  let periodLabel = '白天';
  let wrongPeriod = '半夜';
  if (hour >= 5 && hour < 12) {
    periodLabel = '上午（早上）';
    wrongPeriod = '晚上';
  } else if (hour >= 12 && hour < 18) {
    periodLabel = '下午';
    wrongPeriod = '半夜';
  } else {
    periodLabel = '晚上';
    wrongPeriod = '早上';
  }

  const pool = [
    {
      id: 'weekday',
      question: '請問今天是星期幾？',
      ...shufflePair(todayWeekday, wrongWeekday),
    },
    {
      id: 'month',
      question: '請問現在是幾月份？',
      ...shufflePair(currentMonth, wrongMonth),
    },
    {
      id: 'period',
      question: '看看窗外與時間，現在是哪個時段？',
      ...shufflePair(periodLabel, wrongPeriod),
    },
    {
      id: 'meal',
      question: '早上起床洗臉後，要吃哪一餐？',
      ...shufflePair('早餐', '宵夜'),
    },
  ];

  // 第 1 題固定為星期或月份，第 2 題從剩餘題目隨機挑選
  const firstIdx = Math.random() < 0.5 ? 0 : 1;
  const firstQ = pool[firstIdx];
  const remaining = pool.filter((_, idx) => idx !== firstIdx);
  const secondQ = remaining[Math.floor(Math.random() * remaining.length)];

  return [firstQ, secondQ];
}

// 三大攤位食材庫
export const STALL_CATALOG = {
  fruit: {
    stallId: 'fruit',
    stallNumber: 1,
    stallName: '第一攤：水果攤',
    actionTitle: '左右輪流伸手摘果',
    actionGuide: '舉起左手或右手，輕觸畫面上方的水果！',
    items: [
      { id: 'apple', name: '蘋果', emoji: '🍎', unit: '顆' },
      { id: 'banana', name: '香蕉', emoji: '🍌', unit: '根' },
      { id: 'orange', name: '橘子', emoji: '🍊', unit: '顆' },
      { id: 'mango', name: '芒果', emoji: '🥭', unit: '顆' },
    ],
  },
  veggie: {
    stallId: 'veggie',
    stallNumber: 2,
    stallName: '第二攤：青菜攤',
    actionTitle: '胸前雙手開合抱菜',
    actionGuide: '雙手先向兩側張開，再往胸前合攏，就能抱進菜籃！',
    items: [
      { id: 'cabbage', name: '高麗菜', emoji: '🥬', unit: '顆' },
      { id: 'broccoli', name: '花椰菜', emoji: '🥦', unit: '朵' },
      { id: 'carrot', name: '紅蘿蔔', emoji: '🥕', unit: '根' },
      { id: 'corn', name: '玉米', emoji: '🌽', unit: '根' },
    ],
  },
  grocery: {
    stallId: 'grocery',
    stallNumber: 3,
    stallName: '第三攤：雜貨魚肉攤',
    actionTitle: '坐姿身體左右微傾接食材',
    actionGuide: '雙手放下來休息！身體在椅子上輕輕左右搖擺，移動菜籃接住食材！',
    items: [
      { id: 'egg', name: '雞蛋', emoji: '🥚', unit: '顆' },
      { id: 'fish', name: '鮮魚', emoji: '🐟', unit: '條' },
      { id: 'tofu', name: '豆腐', emoji: '🧈', unit: '塊' },
      { id: 'meat', name: '排骨', emoji: '🍖', unit: '份' },
    ],
  },
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickItems(pool, count) {
  const copy = [...pool];
  const selected = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    selected.push(copy.splice(idx, 1)[0]);
  }
  return selected;
}

/**
 * 依據難度生成 3 個攤位的買菜任務
 */
export function generateMarketTasks(difficulty) {
  const fruitPool = STALL_CATALOG.fruit.items;
  const veggiePool = STALL_CATALOG.veggie.items;
  const groceryPool = STALL_CATALOG.grocery.items;

  if (difficulty === 'hard') {
    const [f1, f2] = pickItems(fruitPool, 2);
    const [v1] = pickItems(veggiePool, 1);
    const [g1, g2] = pickItems(groceryPool, 2);

    return [
      {
        ...STALL_CATALOG.fruit,
        targets: [
          { ...f1, count: randomInt(2, 4) },
          { ...f2, count: randomInt(2, 3) },
        ],
      },
      {
        ...STALL_CATALOG.veggie,
        targets: [{ ...v1, count: randomInt(3, 5) }],
      },
      {
        ...STALL_CATALOG.grocery,
        targets: [
          { ...g1, count: randomInt(2, 4) },
          { ...g2, count: randomInt(2, 3) },
        ],
      },
    ];
  }

  // easy / medium
  const [f1] = pickItems(fruitPool, 1);
  const [v1] = pickItems(veggiePool, 1);
  const [g1] = pickItems(groceryPool, 1);

  return [
    {
      ...STALL_CATALOG.fruit,
      targets: [{ ...f1, count: randomInt(3, 5) }],
    },
    {
      ...STALL_CATALOG.veggie,
      targets: [{ ...v1, count: randomInt(3, 4) }],
    },
    {
      ...STALL_CATALOG.grocery,
      targets: [{ ...g1, count: randomInt(3, 5) }],
    },
  ];
}

export function formatTargetsText(targets) {
  return targets.map((t) => `${t.name} ${t.count} ${t.unit}`).join('，以及 ');
}
