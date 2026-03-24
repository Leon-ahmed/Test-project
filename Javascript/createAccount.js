document.getElementById('signup-btn').addEventListener('click', async function () {
  const name = document.getElementById('signup-name').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();
  const pin = document.getElementById('signup-pin').value.trim();

  if (!name || !/^\d{11}$/.test(phone) || !/^\d{4}$/.test(pin)) {
    alert('Please enter valid name, phone (11 digits), and pin (4 digits).');
    return;
  }

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, pin })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || 'Signup failed.');
      return;
    }

    alert('Account created successfully. Please sign in.');
    window.location.assign('./index.html');
  } catch (error) {
    alert('Server not reachable. Please try again.');
  }
});
