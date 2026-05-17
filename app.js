// --- LocalStorage Persistence --- //
const STORAGE_KEY = 'payarc_subscriptions';
const BUDGET_KEY = 'payarc_budget_limit';

const defaultSubscriptions = [
    { id: 1, vendor: 'Circle CCTP Bridge Node', amount: 45.00, date: getNextMonthDate(), category: 'Infrastructure', isPaused: false },
    { id: 2, vendor: 'StableFX Trading Engine', amount: 150.00, date: getNextMonthDate(), category: 'Software', isPaused: false },
    { id: 3, vendor: 'Malachite Validator Hosting', amount: 20.00, date: getNextMonthDate(), category: 'Infrastructure', isPaused: false }
];

function loadSubscriptions() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (e) { console.warn('Could not load subscriptions from storage.'); }
    return [...defaultSubscriptions];
}

function saveSubscriptions() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
    } catch (e) { console.warn('Could not save subscriptions to storage.'); }
}

function loadBudgetLimit() {
    try {
        const saved = localStorage.getItem(BUDGET_KEY);
        if (saved) return parseFloat(saved);
    } catch(e) {}
    return 500; // Default budget limit: 500 USDC/month
}

function saveBudgetLimit(limit) {
    try { localStorage.setItem(BUDGET_KEY, limit.toString()); } catch(e) {}
}

// --- State Management --- //
let subscriptions = loadSubscriptions();
let budgetLimit = loadBudgetLimit();

let projectionChart = null;
let categoryChart = null;
let trendChart = null;

// Mock History Data
let historyData = [
    { id: 101, date: 'May 12, 2026', vendor: 'Circle CCTP Bridge Node', amount: 45.00, hash: '0x1A4...B7F' },
    { id: 102, date: 'May 08, 2026', vendor: 'StableFX Trading Engine', amount: 150.00, hash: '0x8C2...D4E' },
    { id: 103, date: 'Apr 12, 2026', vendor: 'Circle CCTP Bridge Node', amount: 45.00, hash: '0x9F1...A2C' },
    { id: 104, date: 'Apr 08, 2026', vendor: 'StableFX Trading Engine', amount: 150.00, hash: '0x2D8...F9B' },
    { id: 105, date: 'Mar 12, 2026', vendor: 'Circle CCTP Bridge Node', amount: 45.00, hash: '0x3E7...C1D' },
    { id: 106, date: 'Mar 01, 2026', vendor: 'Malachite Validator Hosting', amount: 20.00, hash: '0x5B9...E3F' },
    { id: 107, date: 'Feb 12, 2026', vendor: 'Circle CCTP Bridge Node', amount: 42.00, hash: '0x7D4...A8B' },
    { id: 108, date: 'Feb 08, 2026', vendor: 'StableFX Trading Engine', amount: 120.00, hash: '0x6C1...F2A' }
];

// --- DOM Elements --- //
const elements = {
    monthlyBurn: document.getElementById('monthlyBurn'),
    annualBurn: document.getElementById('annualBurn'),
    subsList: document.getElementById('subsList'),
    historyList: document.getElementById('historyList'),
    
    // Modals
    authModal: document.getElementById('authModal'),
    profileModal: document.getElementById('profileModal'),
    
    // Buttons
    addSubscriptionBtn: document.getElementById('addSubscriptionBtn'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    closeProfileBtn: document.getElementById('closeProfileBtn'),
    confirmAuthBtn: document.getElementById('confirmAuthBtn'),
    profileBtn: document.getElementById('profileBtn'),
    darkModeToggle: document.getElementById('darkModeToggle'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    toastContainer: document.getElementById('toastContainer'),

    // Auth Elements
    authContainer: document.getElementById('authContainer'),
    dashboardContainer: document.getElementById('dashboardContainer'),
    signInForm: document.getElementById('signInForm'),
    signUpForm: document.getElementById('signUpForm'),
    showSignUpBtn: document.getElementById('showSignUp'),
    showSignInBtn: document.getElementById('showSignIn'),
    web3ConnectBtn: document.getElementById('web3ConnectBtn'),
    authActionBtns: document.querySelectorAll('.auth-action-btn'),

    // Inputs
    vendorInput: document.getElementById('vendorInput'),
    amountInput: document.getElementById('amountInput'),
    searchInput: document.getElementById('searchInput'),

    // Budget
    budgetBar: document.getElementById('budgetBar'),
    budgetFill: document.getElementById('budgetFill'),
    budgetText: document.getElementById('budgetText'),
    budgetLimitInput: document.getElementById('budgetLimitInput')
};

// --- Initialization --- //
document.addEventListener('DOMContentLoaded', () => {
    detectWallet();
    setupEventListeners();
});

// --- Wallet Detection --- //
function detectWallet() {
    const btn = elements.web3ConnectBtn;
    if (!btn) return;

    if (typeof window.ethereum !== 'undefined') {
        // MetaMask or compatible wallet detected
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5H5v-2h16V9H5a2 2 0 0 0-2 2z"/></svg>
            Connect Wallet (Detected)
        `;
        btn.classList.add('wallet-detected');
    } else {
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5H5v-2h16V9H5a2 2 0 0 0-2 2z"/></svg>
            Connect Arc Wallet
        `;
    }
}

// --- Core Logic --- //

function updateDashboard() {
    renderTable();
    updateMetrics();
    updateChart();
    updateBudgetAlert();
    saveSubscriptions();
}

function updateMetrics() {
    const monthlyTotal = subscriptions.reduce((sum, sub) => sum + (sub.isPaused ? 0 : sub.amount), 0);
    const annualTotal = monthlyTotal * 12;

    elements.monthlyBurn.textContent = monthlyTotal.toFixed(2);
    elements.annualBurn.textContent = annualTotal.toFixed(2);
}

// --- Budget Alert System --- //
function updateBudgetAlert() {
    const monthlyTotal = subscriptions.reduce((sum, sub) => sum + (sub.isPaused ? 0 : sub.amount), 0);
    const percentage = Math.min((monthlyTotal / budgetLimit) * 100, 100);
    
    if (elements.budgetFill) {
        elements.budgetFill.style.width = percentage + '%';
        
        // Color coding
        if (percentage >= 90) {
            elements.budgetFill.style.background = 'var(--danger-red)';
        } else if (percentage >= 70) {
            elements.budgetFill.style.background = '#F59E0B';
        } else {
            elements.budgetFill.style.background = 'var(--success-green)';
        }
    }
    
    if (elements.budgetText) {
        elements.budgetText.textContent = `${monthlyTotal.toFixed(2)} / ${budgetLimit.toFixed(2)} USDC`;
    }

    // Fire warning toast once when crossing 80%
    if (percentage >= 80 && percentage < 100) {
        showToast(`⚠️ Budget alert: You're at ${percentage.toFixed(0)}% of your ${budgetLimit} USDC monthly limit.`, 'error');
    }
}

function renderTable() {
    elements.subsList.innerHTML = '';

    if (subscriptions.length === 0) {
        elements.subsList.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-secondary); padding: 2rem;">
                    No active authorized contracts found.
                </td>
            </tr>
        `;
        return;
    }

    subscriptions.forEach(sub => {
        // Apply search filter
        const searchTerm = elements.searchInput ? elements.searchInput.value.trim().toLowerCase() : '';
        if (searchTerm && !sub.vendor.toLowerCase().includes(searchTerm)) {
            return;
        }
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="vendor-cell">${sub.vendor}</td>
            <td class="amount-cell">${sub.amount.toFixed(2)} USDC</td>
            <td>${sub.date}</td>
            <td><span class="${sub.isPaused ? 'status-paused' : 'status-active'}">${sub.isPaused ? 'Paused' : 'Active'}</span></td>
            <td style="display: flex; gap: 0.5rem;">
                <button class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="togglePause(${sub.id})">
                    ${sub.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button class="btn btn-danger-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="revokeSubscription(${sub.id})">
                    Revoke
                </button>
            </td>
        `;
        elements.subsList.appendChild(tr);
    });

    // Render History
    elements.historyList.innerHTML = '';
    if (historyData.length === 0) {
        elements.historyList.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No recent transactions.</td></tr>`;
    } else {
        historyData.forEach(tx => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${tx.date}</td>
                <td class="vendor-cell">${tx.vendor}</td>
                <td class="amount-cell">${tx.amount.toFixed(2)} USDC</td>
                <td style="font-family: monospace; color: var(--accent-blue);">${tx.hash}</td>
            `;
            elements.historyList.appendChild(tr);
        });
    }
}

function updateCategoryChart() {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    const categories = {};
    subscriptions.forEach(sub => {
        if (!sub.isPaused) {
            const cat = sub.category || 'Other';
            categories[cat] = (categories[cat] || 0) + sub.amount;
        }
    });

    const labels = Object.keys(categories);
    const data = Object.values(categories);

    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: { position: 'right', labels: { boxWidth: 12 } }
            }
        }
    });
}

// --- Month-over-Month Trend Bar Chart --- //
function updateTrendChart() {
    const ctx = document.getElementById('trendChart');
    if (!ctx) return;
    
    // Build monthly spend from history data
    const monthlySpend = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    historyData.forEach(tx => {
        const dateObj = new Date(tx.date);
        const key = months[dateObj.getMonth()] + ' ' + dateObj.getFullYear();
        monthlySpend[key] = (monthlySpend[key] || 0) + tx.amount;
    });

    const labels = Object.keys(monthlySpend).reverse();
    const data = Object.values(monthlySpend).reverse();

    if (trendChart) trendChart.destroy();

    trendChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Spend (USDC)',
                data: data,
                backgroundColor: 'rgba(37, 99, 235, 0.7)',
                borderColor: '#2563EB',
                borderWidth: 1,
                borderRadius: 6,
                barPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y.toFixed(2) + ' USDC';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#E5E7EB', drawBorder: false }
                },
                x: {
                    grid: { display: false, drawBorder: false }
                }
            }
        }
    });
}

function updateChart() {
    updateCategoryChart();
    updateTrendChart();

    const ctx = document.getElementById('projectionChart').getContext('2d');
    const monthlyTotal = subscriptions.reduce((sum, sub) => sum + (sub.isPaused ? 0 : sub.amount), 0);
    
    const labels = [];
    const data = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonthIndex = new Date().getMonth();
    let cumulative = 0;

    for (let i = 0; i < 12; i++) {
        const mIndex = (currentMonthIndex + i) % 12;
        labels.push(months[mIndex]);
        cumulative += monthlyTotal;
        data.push(cumulative);
    }

    if (projectionChart) projectionChart.destroy();

    projectionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Cumulative Treasury Burn (USDC)',
                data: data,
                borderColor: '#EF4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#FFFFFF',
                pointBorderColor: '#EF4444',
                pointRadius: 4,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y.toFixed(2) + ' USDC';
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: '#E5E7EB', drawBorder: false } },
                x: { grid: { display: false, drawBorder: false } }
            }
        }
    });
}

// --- Interaction & View Controller --- //

function setupEventListeners() {
    // --- Auth Listeners ---
    elements.showSignUpBtn.addEventListener('click', (e) => {
        e.preventDefault();
        elements.signInForm.style.display = 'none';
        elements.signUpForm.style.display = 'block';
    });

    elements.showSignInBtn.addEventListener('click', (e) => {
        e.preventDefault();
        elements.signUpForm.style.display = 'none';
        elements.signInForm.style.display = 'block';
    });

    // Handle generic form submission (Email/Password)
    elements.authActionBtns.forEach(btn => {
        btn.addEventListener('click', simulateLogin);
    });

    // Search input handling
    if (elements.searchInput) {
        elements.searchInput.addEventListener('input', () => {
            renderTable();
        });
    }

    // Handle Web3 Connect
    elements.web3ConnectBtn.addEventListener('click', simulateLogin);

    // Mobile Nav Buttons
    const mobileThemeBtn = document.getElementById('mobileThemeBtn');
    const mobileProfileBtn = document.getElementById('mobileProfileBtn');
    if (mobileThemeBtn) {
        mobileThemeBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            showToast('Theme updated.', 'info');
        });
    }
    if (mobileProfileBtn) {
        mobileProfileBtn.addEventListener('click', () => {
            elements.profileModal.classList.add('active');
        });
    }

    // --- Dashboard Listeners ---
    elements.addSubscriptionBtn.addEventListener('click', () => {
        elements.authModal.classList.add('active');
    });

    elements.closeModalBtn.addEventListener('click', closeAuthModal);
    elements.confirmAuthBtn.addEventListener('click', authorizeSubscription);

    // Profile Settings
    elements.profileBtn.addEventListener('click', () => {
        elements.profileModal.classList.add('active');
        // Populate the budget input field
        if (elements.budgetLimitInput) {
            elements.budgetLimitInput.value = budgetLimit;
        }
    });
    elements.closeProfileBtn.addEventListener('click', () => {
        elements.profileModal.classList.remove('active');
    });

    // Save Profile (includes budget)
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    if (saveProfileBtn) {
        saveProfileBtn.addEventListener('click', () => {
            if (elements.budgetLimitInput) {
                const newLimit = parseFloat(elements.budgetLimitInput.value);
                if (!isNaN(newLimit) && newLimit > 0) {
                    budgetLimit = newLimit;
                    saveBudgetLimit(budgetLimit);
                    updateBudgetAlert();
                    showToast(`Budget limit updated to ${budgetLimit} USDC/month.`, 'success');
                }
            }
            elements.profileModal.classList.remove('active');
        });
    }

    // Dark Mode Toggle
    elements.darkModeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        showToast("Theme updated.", "info");
    });

    // CSV Export
    elements.exportCsvBtn.addEventListener('click', exportHistoryToCSV);
}

function simulateLogin(e) {
    const btn = e.currentTarget;
    const originalText = btn.innerHTML;
    
    btn.textContent = "Authenticating...";
    btn.disabled = true;

    setTimeout(() => {
        showDashboard();
    }, 1200);
}

function showDashboard() {
    elements.authContainer.style.display = 'none';
    updateDashboard();
    elements.dashboardContainer.style.display = 'block';
    setTimeout(() => {
        elements.dashboardContainer.style.opacity = '1';
    }, 50);
}

function closeAuthModal() {
    elements.authModal.classList.remove('active');
    elements.vendorInput.value = '';
    elements.amountInput.value = '';
}

function authorizeSubscription() {
    const vendor = elements.vendorInput.value.trim();
    const amount = parseFloat(elements.amountInput.value);

    if (!vendor || isNaN(amount) || amount <= 0) {
        showToast("Please enter a valid vendor name and amount.", "error");
        return;
    }

    const btn = elements.confirmAuthBtn;
    const originalText = btn.textContent;
    btn.textContent = "Awaiting Signature...";
    btn.disabled = true;

    setTimeout(() => {
        const newSub = {
            id: Date.now(),
            vendor: vendor,
            amount: amount,
            date: getNextMonthDate(),
            category: 'Other',
            isPaused: false
        };

        subscriptions.push(newSub);
        
        btn.textContent = originalText;
        btn.disabled = false;
        closeAuthModal();
        updateDashboard();
        showToast(`Successfully authorized ${amount} USDC for ${vendor}.`, "success");
    }, 800);
}

window.togglePause = function(id) {
    const sub = subscriptions.find(s => s.id === id);
    if(sub) {
        sub.isPaused = !sub.isPaused;
        updateDashboard();
        showToast(sub.isPaused ? `Paused allowance for ${sub.vendor}.` : `Resumed allowance for ${sub.vendor}.`, "info");
    }
};

window.revokeSubscription = function(id) {
    const sub = subscriptions.find(s => s.id === id);
    if(sub) {
        subscriptions = subscriptions.filter(s => s.id !== id);
        updateDashboard();
        showToast(`Revoked allowance for ${sub.vendor}.`, "info");
    }
};

// --- Helpers --- //

function exportHistoryToCSV() {
    if (historyData.length === 0) {
        showToast("No history to export.", "error");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Vendor,Amount(USDC),TxHash\n";
    
    historyData.forEach(row => {
        csvContent += `"${row.date}","${row.vendor}",${row.amount},"${row.hash}"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "PayArc_Transaction_History.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("History exported to CSV.", "success");
}

function showToast(message, type = "info") {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '';
    if (type === 'success') icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    else if (type === 'error') icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    else icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;

    toast.innerHTML = `${icon} <span>${message}</span>`;
    
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-closing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getNextMonthDate() {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
