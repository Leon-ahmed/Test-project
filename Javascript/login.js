document.getElementById('login-btn').addEventListener('click', async function () {
    const phone = document.getElementById('login-phone').value.trim();
    const pin = document.getElementById('login-pin').value.trim();

    if (!/^\d{11}$/.test(phone) || !/^\d{4}$/.test(pin)) {
        alert('Please enter valid phone (11 digits) and pin (4 digits).');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, pin })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || 'Login failed.');
            return;
        }

        localStorage.setItem('trustpay_phone', data.user.phone);
        localStorage.setItem('trustpay_name', data.user.name);

        window.location.assign('./homepage.html');
    } catch (error) {
        alert('Server not reachable. Please try again.');
    }
});

document.getElementById('create').addEventListener('click', function () {
    window.location.assign('./CreateAccount.html');
});