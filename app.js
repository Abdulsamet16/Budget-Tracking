// ============================================================
// BÜTÇE TAKİP — app.js
// Vanilla JS · LocalStorage · Chart.js (3 grafik)
// ============================================================


// ────────────────────────────────────────────────────────────
// 1. DOM REFERANSLARI
// ────────────────────────────────────────────────────────────
const DOM = {
  // Header
  headerDate:        document.getElementById('headerDate'),

  // Özet kartları
  totalIncome:       document.getElementById('totalIncome'),
  totalExpense:      document.getElementById('totalExpense'),
  netBalance:        document.getElementById('netBalance'),
  incomeCount:       document.getElementById('incomeCount'),
  expenseCount:      document.getElementById('expenseCount'),
  balanceCard:       document.getElementById('balanceCard'),
  balanceStatus:     document.getElementById('balanceStatus'),

  // Form
  form:              document.getElementById('transactionForm'),
  txName:            document.getElementById('txName'),
  txAmount:          document.getElementById('txAmount'),
  txType:            document.getElementById('txType'),
  txCategory:        document.getElementById('txCategory'),
  nameError:         document.getElementById('nameError'),
  amountError:       document.getElementById('amountError'),

  // Geçmiş listesi
  txList:            document.getElementById('txList'),
  txBadge:           document.getElementById('txBadge'),
  emptyState:        document.getElementById('emptyState'),

  // Grafik 1 — Donut
  chartEmpty:        document.getElementById('chartEmpty'),
  chartWrap:         document.getElementById('chartWrap'),
  chartCanvas:       document.getElementById('expenseChart'),

  // Grafik 2 — Gider Sütun
  barChartEmpty:     document.getElementById('barChartEmpty'),
  barChartWrap:      document.getElementById('barChartWrap'),
  barChartCanvas:    document.getElementById('expenseBarChart'),

  // Grafik 3 — Gelir/Gider Karşılaştırma
  compareChartEmpty: document.getElementById('compareChartEmpty'),
  compareChartWrap:  document.getElementById('compareChartWrap'),
  compareChartCanvas:document.getElementById('compareChart'),

  // Toast
  toast:             document.getElementById('toast'),
};


// ────────────────────────────────────────────────────────────
// 2. UYGULAMA DURUMU
// ────────────────────────────────────────────────────────────
let transactions = [];

// Chart.js instance referansları — null = henüz oluşturulmadı
let donutChart   = null;
let barChart     = null;
let compareChart = null;

let toastTimer = null;

// Kategori renkleri
const CATEGORY_COLORS = {
  'Gıda':     '#FB923C',
  'Eğlence':  '#A78BFA',
  'Fatura':   '#38BDF8',
  'Maaş':     '#34D399',
  'Diğer':    '#94A3B8',
};

// Ortak Chart.js tema ayarları (tekrar yazmamak için)
const CHART_DEFAULTS = {
  color: {
    grid:       'rgba(255,255,255,0.06)',
    ticks:      '#94A3B8',
    tooltip_bg: '#263449',
    tooltip_border: '#334155',
  },
  font: { family: 'Inter', size: 12 },
};


// ────────────────────────────────────────────────────────────
// 3. LOCALSTORAGE
// ────────────────────────────────────────────────────────────
function saveToStorage() {
  localStorage.setItem('budgetTransactions', JSON.stringify(transactions));
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem('budgetTransactions');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}


// ────────────────────────────────────────────────────────────
// 4. FORMAT YARDIMCILARI
// ────────────────────────────────────────────────────────────
function formatCurrency(amount) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency', currency: 'TRY', minimumFractionDigits: 2,
  }).format(amount);
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}


// ────────────────────────────────────────────────────────────
// 5. ÖZET KARTLARI
// ────────────────────────────────────────────────────────────
function updateSummary() {
  const totalIncome  = transactions.filter(tx => tx.type === 'gelir').reduce((s, tx) => s + tx.amount, 0);
  const totalExpense = transactions.filter(tx => tx.type === 'gider').reduce((s, tx) => s + tx.amount, 0);
  const balance      = totalIncome - totalExpense;
  const incomeCount  = transactions.filter(tx => tx.type === 'gelir').length;
  const expenseCount = transactions.filter(tx => tx.type === 'gider').length;

  DOM.totalIncome.textContent  = formatCurrency(totalIncome);
  DOM.totalExpense.textContent = formatCurrency(totalExpense);
  DOM.netBalance.textContent   = formatCurrency(balance);
  DOM.incomeCount.textContent  = `${incomeCount} işlem`;
  DOM.expenseCount.textContent = `${expenseCount} işlem`;

  if (balance < 0) {
    DOM.balanceCard.classList.add('is-negative');
    DOM.balanceStatus.textContent = '⚠ Harcamalar geliri aşıyor';
  } else if (transactions.length === 0) {
    DOM.balanceCard.classList.remove('is-negative');
    DOM.balanceStatus.textContent = 'Henüz işlem yok';
  } else if (balance === 0) {
    DOM.balanceCard.classList.remove('is-negative');
    DOM.balanceStatus.textContent = 'Dengede';
  } else {
    DOM.balanceCard.classList.remove('is-negative');
    DOM.balanceStatus.textContent = '✓ Tasarruf ediyorsun';
  }
}


// ────────────────────────────────────────────────────────────
// 6. İŞLEM LİSTESİ
// ────────────────────────────────────────────────────────────
function renderTransactions() {
  const isEmpty = transactions.length === 0;
  DOM.emptyState.style.display = isEmpty ? 'flex' : 'none';
  DOM.txBadge.textContent = transactions.length;
  DOM.txList.innerHTML = '';

  [...transactions].reverse().forEach(tx => {
    const li = document.createElement('li');
    li.className = `tx-item tx-item--${tx.type}`;
    li.dataset.id = tx.id;
    li.dataset.category = tx.category;

    const sign   = tx.type === 'gelir' ? '+' : '-';
    const amtStr = `${sign}${formatCurrency(tx.amount)}`;

    li.innerHTML = `
      <span class="tx-color-bar"></span>
      <div class="tx-info">
        <span class="tx-name">${escapeHtml(tx.name)}</span>
        <span class="tx-meta">${tx.category} · ${formatDate(tx.date)}</span>
      </div>
      <span class="tx-amount tx-amount--${tx.type}">${amtStr}</span>
      <button class="tx-delete" data-id="${tx.id}" aria-label="${escapeHtml(tx.name)} işlemini sil" title="Sil">✕</button>
    `;
    DOM.txList.appendChild(li);
  });
}


// ────────────────────────────────────────────────────────────
// 7. GRAFİK 1 — DONUT: Kategoriye Göre Gider Dağılımı
// ────────────────────────────────────────────────────────────
function updateDonutChart() {
  const expenses = transactions.filter(tx => tx.type === 'gider');

  if (expenses.length === 0) {
    DOM.chartEmpty.style.display = 'flex';
    DOM.chartWrap.style.display  = 'none';
    if (donutChart) { donutChart.destroy(); donutChart = null; }
    return;
  }

  DOM.chartEmpty.style.display = 'none';
  DOM.chartWrap.style.display  = 'block';

  // Kategoriye göre topla
  const grouped = expenses.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {});

  const labels = Object.keys(grouped);
  const data   = Object.values(grouped);
  const colors = labels.map(l => CATEGORY_COLORS[l] || '#94A3B8');

  if (donutChart) {
    donutChart.data.labels = labels;
    donutChart.data.datasets[0].data = data;
    donutChart.data.datasets[0].backgroundColor = colors;
    donutChart.update();
  } else {
    donutChart = new Chart(DOM.chartCanvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data, backgroundColor: colors,
          borderColor: '#1E293B', borderWidth: 3, hoverOffset: 10,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: CHART_DEFAULTS.color.ticks,
              font: CHART_DEFAULTS.font,
              padding: 16,
              usePointStyle: true,
              pointStyleWidth: 8,
            },
          },
          tooltip: {
            backgroundColor: CHART_DEFAULTS.color.tooltip_bg,
            borderColor: CHART_DEFAULTS.color.tooltip_border,
            borderWidth: 1,
            titleColor: '#F1F5F9',
            bodyColor: '#94A3B8',
            padding: 12,
            callbacks: {
              label: (ctx) => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct   = ((ctx.parsed / total) * 100).toFixed(1);
                return `  ${formatCurrency(ctx.parsed)}  (%${pct})`;
              },
            },
          },
        },
      },
    });
  }
}


// ────────────────────────────────────────────────────────────
// 8. GRAFİK 2 — SÜTUN: Kategoriye Göre Gider Tutarları
// ────────────────────────────────────────────────────────────
function updateBarChart() {
  const expenses = transactions.filter(tx => tx.type === 'gider');

  if (expenses.length === 0) {
    DOM.barChartEmpty.style.display = 'flex';
    DOM.barChartWrap.style.display  = 'none';
    if (barChart) { barChart.destroy(); barChart = null; }
    return;
  }

  DOM.barChartEmpty.style.display = 'none';
  DOM.barChartWrap.style.display  = 'block';

  // Kategoriye göre topla (.filter + .reduce)
  const grouped = expenses.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {});

  // Tutara göre büyükten küçüğe sırala
  const sorted  = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  const labels  = sorted.map(([cat]) => cat);
  const data    = sorted.map(([, amt]) => amt);
  const colors  = labels.map(l => CATEGORY_COLORS[l] || '#94A3B8');
  // Hover rengi: biraz daha açık
  const hColors = colors.map(c => c + 'CC');

  if (barChart) {
    barChart.data.labels = labels;
    barChart.data.datasets[0].data = data;
    barChart.data.datasets[0].backgroundColor = colors;
    barChart.data.datasets[0].hoverBackgroundColor = hColors;
    barChart.update();
  } else {
    barChart = new Chart(DOM.barChartCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Gider (₺)',
          data,
          backgroundColor: colors,
          hoverBackgroundColor: hColors,
          borderRadius: 6,
          borderSkipped: false,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },  // tek dataset, legend gereksiz
          tooltip: {
            backgroundColor: CHART_DEFAULTS.color.tooltip_bg,
            borderColor: CHART_DEFAULTS.color.tooltip_border,
            borderWidth: 1,
            titleColor: '#F1F5F9',
            bodyColor: '#94A3B8',
            padding: 12,
            callbacks: {
              label: (ctx) => `  ${formatCurrency(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: CHART_DEFAULTS.color.grid },
            ticks: { color: CHART_DEFAULTS.color.ticks, font: CHART_DEFAULTS.font },
            border: { color: '#334155' },
          },
          y: {
            grid: { color: CHART_DEFAULTS.color.grid },
            ticks: {
              color: CHART_DEFAULTS.color.ticks,
              font: CHART_DEFAULTS.font,
              callback: (val) => '₺' + val.toLocaleString('tr-TR'),
            },
            border: { color: '#334155' },
            beginAtZero: true,
          },
        },
      },
    });
  }
}


// ────────────────────────────────────────────────────────────
// 9. GRAFİK 3 — SÜTUN: Gelir / Gider Karşılaştırması
// ────────────────────────────────────────────────────────────
function updateCompareChart() {
  if (transactions.length === 0) {
    DOM.compareChartEmpty.style.display = 'flex';
    DOM.compareChartWrap.style.display  = 'none';
    if (compareChart) { compareChart.destroy(); compareChart = null; }
    return;
  }

  DOM.compareChartEmpty.style.display = 'none';
  DOM.compareChartWrap.style.display  = 'block';

  // Kategorilere göre hem gelir hem gideri grupla
  // Önce tüm kategorileri bul
  const allCategories = [...new Set(transactions.map(tx => tx.category))].sort();

  // Her kategori için gelir ve gider toplamı (.filter + .reduce)
  const incomeByCategory  = allCategories.map(cat =>
    transactions
      .filter(tx => tx.type === 'gelir' && tx.category === cat)
      .reduce((s, tx) => s + tx.amount, 0)
  );

  const expenseByCategory = allCategories.map(cat =>
    transactions
      .filter(tx => tx.type === 'gider' && tx.category === cat)
      .reduce((s, tx) => s + tx.amount, 0)
  );

  const totalIncome  = transactions.filter(tx => tx.type === 'gelir').reduce((s, tx) => s + tx.amount, 0);
  const totalExpense = transactions.filter(tx => tx.type === 'gider').reduce((s, tx) => s + tx.amount, 0);

  // Etiketler: kategoriler + toplam
  const labels      = [...allCategories, 'TOPLAM'];
  const incomeData  = [...incomeByCategory,  totalIncome];
  const expenseData = [...expenseByCategory, totalExpense];

  if (compareChart) {
    compareChart.data.labels = labels;
    compareChart.data.datasets[0].data = incomeData;
    compareChart.data.datasets[1].data = expenseData;
    compareChart.update();
  } else {
    compareChart = new Chart(DOM.compareChartCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Gelir',
            data: incomeData,
            backgroundColor: '#34D39988',
            hoverBackgroundColor: '#34D399',
            borderColor: '#34D399',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Gider',
            data: expenseData,
            backgroundColor: '#F8717188',
            hoverBackgroundColor: '#F87171',
            borderColor: '#F87171',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: CHART_DEFAULTS.color.ticks,
              font: CHART_DEFAULTS.font,
              usePointStyle: true,
              pointStyleWidth: 8,
              padding: 16,
            },
          },
          tooltip: {
            backgroundColor: CHART_DEFAULTS.color.tooltip_bg,
            borderColor: CHART_DEFAULTS.color.tooltip_border,
            borderWidth: 1,
            titleColor: '#F1F5F9',
            bodyColor: '#94A3B8',
            padding: 12,
            callbacks: {
              label: (ctx) => `  ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: CHART_DEFAULTS.color.grid },
            ticks: {
              color: (ctx) => {
                // "TOPLAM" sütununu vurgula
                return ctx.tick.label === 'TOPLAM' ? '#F1F5F9' : CHART_DEFAULTS.color.ticks;
              },
              font: (ctx) => ({
                ...CHART_DEFAULTS.font,
                weight: ctx.tick.label === 'TOPLAM' ? '700' : '400',
              }),
            },
            border: { color: '#334155' },
          },
          y: {
            grid: { color: CHART_DEFAULTS.color.grid },
            ticks: {
              color: CHART_DEFAULTS.color.ticks,
              font: CHART_DEFAULTS.font,
              callback: (val) => '₺' + val.toLocaleString('tr-TR'),
            },
            border: { color: '#334155' },
            beginAtZero: true,
          },
        },
      },
    });
  }
}


// ────────────────────────────────────────────────────────────
// 10. TÜM GRAFİKLERİ BİR ANDA GÜNCELLE
// ────────────────────────────────────────────────────────────
function updateAllCharts() {
  updateDonutChart();
  updateBarChart();
  updateCompareChart();
}


// ────────────────────────────────────────────────────────────
// 11. TOAST BİLDİRİM
// ────────────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 2800) {
  if (toastTimer) clearTimeout(toastTimer);
  DOM.toast.textContent = message;
  DOM.toast.className   = `toast toast--${type} is-visible`;
  toastTimer = setTimeout(() => DOM.toast.classList.remove('is-visible'), duration);
}


// ────────────────────────────────────────────────────────────
// 12. FORM DOĞRULAMA
// ────────────────────────────────────────────────────────────
function validateForm() {
  let isValid = true;
  const name   = DOM.txName.value.trim();
  const amount = parseFloat(DOM.txAmount.value);

  if (!name) {
    DOM.nameError.textContent = 'İşlem adı boş bırakılamaz.';
    DOM.txName.classList.add('is-error');
    isValid = false;
  } else {
    DOM.nameError.textContent = '';
    DOM.txName.classList.remove('is-error');
  }

  if (!DOM.txAmount.value || isNaN(amount) || amount <= 0) {
    DOM.amountError.textContent = 'Geçerli bir tutar girin (0\'dan büyük).';
    DOM.txAmount.classList.add('is-error');
    isValid = false;
  } else {
    DOM.amountError.textContent = '';
    DOM.txAmount.classList.remove('is-error');
  }

  return isValid;
}


// ────────────────────────────────────────────────────────────
// 13. İŞLEM EKLE
// ────────────────────────────────────────────────────────────
function addTransaction() {
  if (!validateForm()) return;

  const newTx = {
    id:       Date.now(),
    name:     DOM.txName.value.trim(),
    amount:   parseFloat(parseFloat(DOM.txAmount.value).toFixed(2)),
    type:     DOM.txType.value,
    category: DOM.txCategory.value,
    date:     new Date().toISOString(),
  };

  transactions.push(newTx);
  saveToStorage();
  renderTransactions();
  updateSummary();
  updateAllCharts();
  DOM.form.reset();

  const typeLabel = newTx.type === 'gelir' ? '💚 Gelir' : '🔴 Gider';
  showToast(`${typeLabel} işlemi eklendi: ${newTx.name}`, 'success');
}


// ────────────────────────────────────────────────────────────
// 14. İŞLEM SİL
// ────────────────────────────────────────────────────────────
function deleteTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  const li = DOM.txList.querySelector(`[data-id="${id}"]`);

  const doDelete = () => {
    transactions = transactions.filter(t => t.id !== id);
    saveToStorage();
    renderTransactions();
    updateSummary();
    updateAllCharts();
  };

  if (li) {
    li.classList.add('is-removing');
    li.addEventListener('animationend', doDelete, { once: true });
  } else {
    doDelete();
  }

  showToast(`"${tx.name}" silindi.`, 'error');
}


// ────────────────────────────────────────────────────────────
// 15. OLAY DİNLEYİCİLERİ
// ────────────────────────────────────────────────────────────
DOM.form.addEventListener('submit', (e) => {
  e.preventDefault();
  addTransaction();
});

DOM.txName.addEventListener('input', () => {
  DOM.txName.classList.remove('is-error');
  DOM.nameError.textContent = '';
});

DOM.txAmount.addEventListener('input', () => {
  DOM.txAmount.classList.remove('is-error');
  DOM.amountError.textContent = '';
});

// Event Delegation — sil butonları
DOM.txList.addEventListener('click', (e) => {
  const btn = e.target.closest('.tx-delete');
  if (!btn) return;
  deleteTransaction(parseInt(btn.dataset.id, 10));
});


// ────────────────────────────────────────────────────────────
// 16. BAŞLATMA
// ────────────────────────────────────────────────────────────
function init() {
  DOM.headerDate.textContent = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  transactions = loadFromStorage();
  renderTransactions();
  updateSummary();
  updateAllCharts();
}

document.addEventListener('DOMContentLoaded', init);
