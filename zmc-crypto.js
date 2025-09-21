// ==================== NAVIGATION ====================
document.addEventListener('DOMContentLoaded', function() {
  const navLinks = document.querySelectorAll('.nav-link');
  
  navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const targetId = this.getAttribute('href').substring(1);
      const targetSection = document.getElementById(targetId);
      
      if (targetSection) {
        const offsetTop = targetSection.offsetTop - 100;
        window.scrollTo({
          top: offsetTop,
          behavior: 'smooth'
        });
      }
      
      navLinks.forEach(l => l.classList.remove('active'));
      this.classList.add('active');
    });
  });

  // Active nav on scroll
  window.addEventListener('scroll', function() {
    const sections = document.querySelectorAll('.section');
    let current = '';
    
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 150;
      if (window.pageYOffset >= sectionTop) {
        current = section.getAttribute('id');
      }
    });
    
    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });
});

// ==================== LIVE PRICE FUNCTIONALITY ====================
let priceData = {};

async function fetchPrice(symbol, elementId) {
  try {
    const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`);
    const data = await response.json();
    const price = parseFloat(data.lastPrice);
    const change = parseFloat(data.priceChangePercent);
    
    const formattedPrice = price > 1 
      ? price.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) 
      : '$' + price.toFixed(6);
    
    document.getElementById(elementId).innerHTML = formattedPrice;
    
    const changeElement = document.getElementById(elementId + '-change');
    if (changeElement) {
      const changeText = (change > 0 ? '+' : '') + change.toFixed(2) + '%';
      changeElement.textContent = changeText;
      changeElement.className = 'price-change ' + (change > 0 ? 'positive' : 'negative');
    }
    
    priceData[symbol] = { price, change };
  } catch (error) {
    console.error("Error fetching price:", error);
    document.getElementById(elementId).innerHTML = '<span style="color: var(--danger);">Error</span>';
  }
}

function updatePrices() {
  fetchPrice("BTCUSDT", "BTC");
  fetchPrice("ETHUSDT", "ETH");
  fetchPrice("USDCUSDT", "USDC");
  fetchPrice("DOGEUSDT", "DOGE");
}

// ==================== NEWS FUNCTIONALITY ====================
let newsData = {
  all: [],
  coingecko: [],
  binance: [],
  twitter: [] // şimdilik boş
};

// ✅ Haberleri ekrana bas
function renderNews(newsArray) {
  const newsGrid = document.getElementById('news-grid');
  if (!newsGrid) return;

  if (!newsArray || newsArray.length === 0) {
    newsGrid.innerHTML = `
      <div class="prediction-card" style="grid-column: 1/-1; text-align:center;">
        <div class="coming-soon">Soon</div>
        <p class="prediction-subtitle">Crypto news will appear here soon. Stay tuned!</p>
      </div>
    `;
    return;
  }

  newsGrid.innerHTML = newsArray.map(news => `
    <div class="news-card ${news.type}" onclick="window.open('${news.url || news.link}', '_blank')">
      <div class="news-image">
        ${news.type === 'twitter' ? '🐦' : news.type === 'binance' ? '⚡' : '📰'}
      </div>
      <div class="news-content">
        <div class="news-source">${news.source}</div>
        <h3 class="news-title">${news.title}</h3>
        <p class="news-description">${news.description}</p>
        <div class="news-meta">
          <span class="news-date">🕒 ${news.date}</span>
          <span style="color: var(--accent);">Read More →</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ✅ Haber sekmeleri
function initializeNewsTabs() {
  const tabButtons = document.querySelectorAll('.tab-button');
  if (tabButtons.length === 0) return;

  tabButtons.forEach(button => {
    button.addEventListener('click', function() {
      tabButtons.forEach(btn => btn.classList.remove('active'));
      this.classList.add('active');

      const selectedTab = this.getAttribute('data-tab');
      const newsLoading = document.getElementById('news-loading');
      const newsGrid = document.getElementById('news-grid');

      if (newsLoading && newsGrid) {
        newsLoading.style.display = 'block';
        newsGrid.style.display = 'none';

        setTimeout(() => {
          newsLoading.style.display = 'none';
          newsGrid.style.display = 'grid';
          renderNews(newsData[selectedTab] || []);
        }, 500);
      }
    });
  });

  // Başlangıçta All sekmesi
  renderNews(newsData.all);
}

// ✅ Kripto haberleri
async function fetchCryptoNews() {
  try {
    const response = await fetch("https://api.rss2json.com/v1/api.json?rss_url=https://cointelegraph.com/rss");
    const data = await response.json();

    if (data && data.items) {
      const newsItems = data.items.slice(0, 6).map(item => ({
        title: item.title,
        description: item.description.replace(/<[^>]+>/g, '').substring(0, 150) + "...",
        source: "CoinTelegraph",
        type: "coingecko", // Buradaki "coingecko" haber türünü temsil eder
        date: new Date(item.pubDate).toLocaleString(),
        url: item.link,
        link: item.link
      }));

      newsData.coingecko = newsItems; 
      newsData.all = [...newsData.coingecko, ...newsData.binance, ...newsData.twitter];

      const activeTab = document.querySelector('.tab-button.active')?.getAttribute('data-tab');
      if (!activeTab || activeTab === 'all' || activeTab === 'coingecko') {
        renderNews(newsData[activeTab] || newsData.all);
      }

    } else {
      renderNews([]); // SOON göster
    }
  } catch (error) {
    console.error("Error fetching crypto news:", error);
    renderNews([]); // SOON göster
  }
}



// ✅ Binance haberleri (RSS JSON çevirici üzerinden)
async function fetchBinanceNews() {
  try {
    const response = await fetch("https://api.rss2json.com/v1/api.json?rss_url=https://www.binance.com/en/blog/rss");
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const data = await response.json();
    if (data && data.items) {
      const newsItems = data.items.slice(0, 5).map(item => ({
        title: item.title,
        description: item.description.replace(/<[^>]+>/g, '').substring(0, 150) + "...",
        source: "Binance Blog",
        type: "binance",
        date: new Date(item.pubDate).toLocaleString(),
        url: item.link,
        link: item.link
      }));

      newsData.binance = newsItems;
      newsData.all = [...newsData.coingecko, ...newsData.binance, ...newsData.twitter];
      
      const activeTab = document.querySelector('.tab-button.active')?.getAttribute('data-tab');
      if (!activeTab || activeTab === 'all' || activeTab === 'binance') {
        renderNews(newsData[activeTab] || newsData.all);
      }
    } else {
      renderNews([]); // SOON göster
    }
  } catch (error) {
    console.error("Error fetching Binance news:", error);
    renderNews([]); // SOON göster
  }
}

// ✅ Twitter haberleri (örnek veriler)
async function fetchTwitterNews() {
  try {
    const dummyTweets = [
      {
        title: "Elon Musk: Dogecoin to the Moon!",
        description: "Elon Musk tweeted about Dogecoin, causing a sudden price surge. #DOGE #Crypto",
        source: "Twitter",
        type: "twitter",
        date: new Date(Date.now() - 3600000).toLocaleString(),
        url: "#"
      },
      {
        title: "Vitalik Buterin shares new Ethereum roadmap",
        description: "Ethereum founder Vitalik Buterin outlined major updates for Eth2 in a recent thread. #ETH #Blockchain",
        source: "Twitter",
        type: "twitter",
        date: new Date(Date.now() - 7200000).toLocaleString(),
        url: "#"
      },
      {
        title: "Bitcoin adoption in El Salvador continues",
        description: "Latest reports show increasing Bitcoin usage in El Salvador following its legal tender status. #BTC #ElSalvador",
        source: "Twitter",
        type: "twitter",
        date: new Date(Date.now() - 10800000).toLocaleString(),
        url: "#"
      }
    ];

    newsData.twitter = dummyTweets;
    newsData.all = [...newsData.coingecko, ...newsData.binance, ...newsData.twitter];

    const activeTab = document.querySelector('.tab-button.active')?.getAttribute('data-tab');
    if (!activeTab || activeTab === 'all' || activeTab === 'twitter') {
      renderNews(newsData[activeTab] || newsData.all);
    }
  } catch (error) {
    console.error("Error fetching Twitter news:", error);
  }
}

// ==================== CHART FUNCTIONALITY ====================
let cryptoChart;
let customGraph;

async function fetchKlines(symbol, interval, limit = 50) {
  try {
    const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const data = await response.json();
    
    return data.map(item => ({
      time: new Date(item[0]).toLocaleDateString(),
      open: parseFloat(item[1]),
      high: parseFloat(item[2]),
      low: parseFloat(item[3]),
      close: parseFloat(item[4]),
      volume: parseFloat(item[5])
    }));
  } catch (error) {
    console.error("Error fetching kline data:", error);
    return [];
  }
}

async function updateChart() {
  const btnText = document.getElementById('btn-text');
  if (!btnText) return;
  
  const originalText = btnText.textContent;
  btnText.innerHTML = '<span class="loading-indicator"></span>Loading...';
  
  const cryptoSelect = document.getElementById("crypto-select");
  const intervalSelect = document.getElementById("interval-select");
  
  if (!cryptoSelect || !intervalSelect) {
    console.error('Chart controls not found');
    btnText.textContent = originalText;
    return;
  }
  
  const crypto = cryptoSelect.value;
  const interval = intervalSelect.value;

  const klines = await fetchKlines(crypto, interval);
  const labels = klines.map(k => k.time);
  const prices = klines.map(k => k.close);

  if (cryptoChart) cryptoChart.destroy();

  const canvas = document.getElementById('cryptoChart');
  if (!canvas) {
    console.error('Chart canvas not found');
    btnText.textContent = originalText;
    return;
  }

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, 'rgba(0, 212, 255, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 212, 255, 0.05)');

  cryptoChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: crypto.replace('USDT', ''),
        data: prices,
        borderColor: '#00d4ff',
        backgroundColor: gradient,
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: '#00d4ff',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' }, ticks: { color: '#a0a0a0' } },
        y: { grid: { color: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' }, ticks: { color: '#a0a0a0', callback: value => '$' + value.toLocaleString() } }
      },
      interaction: { intersect: false, mode: 'index' }
    }
  });

  btnText.textContent = originalText;
}

// ==================== CUSTOM GRAPH MAKER ====================
async function generateCustomGraph() {
  const btnText = document.getElementById('graph-btn-text');
  if (!btnText) return;
  
  const originalText = btnText.textContent;
  btnText.innerHTML = '<span class="loading-indicator"></span>Generating...';
  
  const graphCrypto = document.getElementById("graph-crypto");
  const graphTimeframe = document.getElementById("graph-timeframe");
  const graphType = document.getElementById("graph-type");
  
  if (!graphCrypto || !graphTimeframe || !graphType) {
    console.error('Graph maker controls not found');
    btnText.textContent = originalText;
    return;
  }
  
  const crypto = graphCrypto.value;
  const timeframe = graphTimeframe.value;
  const chartType = graphType.value;

  let limit = 30;
  if (timeframe === '1w') limit = 52;
  if (timeframe === '1M') limit = 12;

  const klines = await fetchKlines(crypto, timeframe, limit);
  
  if (customGraph) customGraph.destroy();

  const canvas = document.getElementById('customGraph');
  if (!canvas) {
    console.error('Custom graph canvas not found');
    btnText.textContent = originalText;
    return;
  }

  const ctx = canvas.getContext('2d');
  
  let chartConfig = {
    type: chartType === 'candlestick' ? 'line' : chartType,
    data: { labels: klines.map(k => k.time), datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true, labels: { color: '#a0a0a0' } } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#a0a0a0' } },
        y: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#a0a0a0', callback: value => '$' + value.toLocaleString() } }
      }
    }
  };

  if (chartType === 'candlestick' || chartType === 'line') {
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(139, 92, 246, 0.3)');
    gradient.addColorStop(1, 'rgba(139, 92, 246, 0.05)');

    chartConfig.data.datasets.push({
      label: `${crypto.replace('USDT', '')} Price`,
      data: klines.map(k => k.close),
      borderColor: '#8b5cf6',
      backgroundColor: gradient,
      borderWidth: 3,
      fill: true,
      tension: 0.4
    });

    if (chartType === 'candlestick') {
      chartConfig.data.datasets.push({
        label: 'High', 
        data: klines.map(k => k.high), 
        borderColor: '#10b981', 
        backgroundColor: 'transparent', 
        borderWidth: 2, 
        fill: false, 
        tension: 0.4
      });
      chartConfig.data.datasets.push({
        label: 'Low', 
        data: klines.map(k => k.low), 
        borderColor: '#ef4444', 
        backgroundColor: 'transparent', 
        borderWidth: 2, 
        fill: false, 
        tension: 0.4
      });
    }
  } else if (chartType === 'bar') {
    chartConfig.data.datasets.push({
      label: `${crypto.replace('USDT', '')} Volume`,
      data: klines.map(k => k.volume),
      backgroundColor: 'rgba(0, 212, 255, 0.6)',
      borderColor: '#00d4ff',
      borderWidth: 1
    });
  }

  customGraph = new Chart(ctx, chartConfig);
  btnText.textContent = originalText;
}

// ==================== INITIALIZATION ====================
function initializeApp() {
  // Prices
  updatePrices();
  setInterval(updatePrices, 5000);
  
  // Charts
  const updateChartBtn = document.getElementById("update-chart");
  const generateGraphBtn = document.getElementById("generate-graph");
  if (updateChartBtn) updateChartBtn.addEventListener("click", updateChart);
  if (generateGraphBtn) generateGraphBtn.addEventListener("click", generateCustomGraph);
  
  updateChart();
  generateCustomGraph();

  // News
  initializeNewsTabs();
  fetchCryptoNews();
  fetchBinanceNews();
  fetchTwitterNews(); // Twitter haberlerini de başlat

  // Refresh every 5 min
  setInterval(() => {
    fetchCryptoNews();
    fetchBinanceNews();
    fetchTwitterNews(); // Twitter haberlerini de yeniden başlat
  }, 300000);
}

// ==================== EVENT LISTENERS ====================
document.addEventListener('DOMContentLoaded', initializeApp);

window.addEventListener('resize', () => {
  if (cryptoChart) cryptoChart.resize();
  if (customGraph) customGraph.resize();
});

// ==================== SMOOTH SCROLLING ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});
