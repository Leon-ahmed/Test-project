const formList = {
  addBtn: 'addMoney',
  cashoutBtn: 'cashOut',
  TransferBtn: 'Transfer'
};

function toggleForms(activeButtonId) {
  const formIds = ['addMoney', 'cashOut', 'Transfer'];

  for (const formId of formIds) {
    const form = document.getElementById(formId);
    if (!form) continue;

    if (formId === formList[activeButtonId]) {
      form.classList.remove('hidden');
    } else {
      form.classList.add('hidden');
    }
  }
}

function buttonToggle(Id) {
  const ids = ['addBtn', 'cashoutBtn', 'TransferBtn', 'getBtn', 'payBtn', 'transactionBtn'];

  for (const id of ids) {
    const btn = document.getElementById(id);

    if (!btn) continue;

    if (id === Id) {
      btn.classList.add('Active');
      btn.classList.remove('Remove');
    } else {
      btn.classList.remove('Active');
      btn.classList.add('Remove');
    }
  }

  if (formList[Id]) {
    toggleForms(Id);
  }
}

window.addEventListener('DOMContentLoaded', function () {
  buttonToggle('addBtn');
  initUser();
  initActions();
});

function getStoredPhone() {
  return localStorage.getItem('trustpay_phone');
}

async function initUser() {
  const phone = getStoredPhone();
  if (!phone) {
    window.location.assign('./index.html');
    return;
  }

  try {
    const response = await fetch(`/api/me?phone=${phone}`);
    const data = await response.json();

    if (response.ok && data.user) {
      const balanceEl = document.getElementById('currentBalance');
      if (balanceEl) {
        balanceEl.textContent = Number(data.user.balance).toFixed(2);
      }
    }
  } catch (error) {
    alert('Unable to load user data.');
  }
}

function initActions() {
  const addSubmit = document.getElementById('add-submit');
  const cashSubmit = document.getElementById('cash-submit');
  const transferSubmit = document.getElementById('transfer-submit');

  if (addSubmit) {
    addSubmit.addEventListener('click', handleAddMoney);
  }

  if (cashSubmit) {
    cashSubmit.addEventListener('click', handleCashOut);
  }

  if (transferSubmit) {
    transferSubmit.addEventListener('click', handleTransfer);
  }
}

async function handleAddMoney(event) {
  event.preventDefault();

  const phone = getStoredPhone();
  const amount = document.getElementById('add-amount').value.trim();
  const pin = document.getElementById('add-pin').value.trim();

  if (!phone || !/^\d{4}$/.test(pin) || !amount) {
    alert('Enter amount and valid pin.');
    return;
  }

  const response = await fetch('/api/add-money', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, pin, amount })
  });

  const data = await response.json();
  if (!response.ok) {
    alert(data.message || 'Add money failed.');
    return;
  }

  updateBalance(data.balance);
  alert(data.message);
}

async function handleCashOut(event) {
  event.preventDefault();

  const phone = getStoredPhone();
  const agentNumber = document.getElementById('cash-agent').value.trim();
  const amount = document.getElementById('cash-amount').value.trim();
  const pin = document.getElementById('cash-pin').value.trim();

  if (!phone || !/^\d{11}$/.test(agentNumber) || !/^\d{4}$/.test(pin) || !amount) {
    alert('Enter valid agent number, amount, and pin.');
    return;
  }

  const response = await fetch('/api/cash-out', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, pin, amount, agentNumber })
  });

  const data = await response.json();
  if (!response.ok) {
    alert(data.message || 'Cash out failed.');
    return;
  }

  updateBalance(data.balance);
  alert(data.message);
}

async function handleTransfer(event) {
  event.preventDefault();

  const phone = getStoredPhone();
  const toPhone = document.getElementById('transfer-to').value.trim();
  const amount = document.getElementById('transfer-amount').value.trim();
  const pin = document.getElementById('transfer-pin').value.trim();

  if (!phone || !/^\d{11}$/.test(toPhone) || !/^\d{4}$/.test(pin) || !amount) {
    alert('Enter valid receiver, amount, and pin.');
    return;
  }

  const response = await fetch('/api/transfer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, pin, amount, toPhone })
  });

  const data = await response.json();
  if (!response.ok) {
    alert(data.message || 'Transfer failed.');
    return;
  }

  updateBalance(data.balance);
  alert(data.message);
}

function updateBalance(balance) {
  const balanceEl = document.getElementById('currentBalance');
  if (balanceEl) {
    balanceEl.textContent = Number(balance).toFixed(2);
  }
}
