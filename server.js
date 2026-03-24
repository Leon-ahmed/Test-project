require('dotenv').config();

const path = require('path');
const express = require('express');
const { pool, initDb } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.static(path.join(__dirname)));

function isValidPhone(phone) {
  return typeof phone === 'string' && /^\d{11}$/.test(phone);
}

function isValidPin(pin) {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

function parsePositiveAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Number(amount.toFixed(2));
}

app.post('/api/register', async (req, res) => {
  try {
    const { name, phone, pin } = req.body;

    if (!name || !isValidPhone(phone) || !isValidPin(pin)) {
      return res.status(400).json({ message: 'Provide valid name, 11-digit phone, and 4-digit pin.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Phone number already exists.' });
    }

    await pool.query('INSERT INTO users (name, phone, pin, balance) VALUES (?, ?, ?, 0)', [name, phone, pin]);

    return res.status(201).json({ message: 'Account created successfully.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { phone, pin } = req.body;

    if (!isValidPhone(phone) || !isValidPin(pin)) {
      return res.status(400).json({ message: 'Provide valid phone and pin.' });
    }

    const [rows] = await pool.query('SELECT name, phone, balance FROM users WHERE phone = ? AND pin = ?', [phone, pin]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid phone or pin.' });
    }

    return res.json({
      message: 'Login successful.',
      user: rows[0]
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  }
});

app.get('/api/me', async (req, res) => {
  try {
    const phone = req.query.phone;

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Provide valid phone.' });
    }

    const [rows] = await pool.query('SELECT name, phone, balance FROM users WHERE phone = ?', [phone]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user: rows[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  }
});

app.post('/api/add-money', async (req, res) => {
  try {
    const { phone, pin, amount } = req.body;
    const validAmount = parsePositiveAmount(amount);

    if (!isValidPhone(phone) || !isValidPin(pin) || !validAmount) {
      return res.status(400).json({ message: 'Invalid request data.' });
    }

    const [rows] = await pool.query('SELECT id FROM users WHERE phone = ? AND pin = ?', [phone, pin]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Phone or pin is incorrect.' });
    }

    await pool.query('UPDATE users SET balance = balance + ? WHERE phone = ?', [validAmount, phone]);
    await pool.query('INSERT INTO transactions (user_phone, type, amount, note) VALUES (?, ?, ?, ?)', [phone, 'add_money', validAmount, 'Add money']);

    const [updated] = await pool.query('SELECT balance FROM users WHERE phone = ?', [phone]);
    return res.json({ message: 'Money added successfully.', balance: updated[0].balance });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  }
});

app.post('/api/cash-out', async (req, res) => {
  try {
    const { phone, pin, amount, agentNumber } = req.body;
    const validAmount = parsePositiveAmount(amount);

    if (!isValidPhone(phone) || !isValidPin(pin) || !validAmount || !isValidPhone(agentNumber)) {
      return res.status(400).json({ message: 'Invalid request data.' });
    }

    const [rows] = await pool.query('SELECT balance FROM users WHERE phone = ? AND pin = ?', [phone, pin]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Phone or pin is incorrect.' });
    }

    if (Number(rows[0].balance) < validAmount) {
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    await pool.query('UPDATE users SET balance = balance - ? WHERE phone = ?', [validAmount, phone]);
    await pool.query('INSERT INTO transactions (user_phone, type, amount, related_phone, note) VALUES (?, ?, ?, ?, ?)', [phone, 'cash_out', validAmount, agentNumber, 'Cash out']);

    const [updated] = await pool.query('SELECT balance FROM users WHERE phone = ?', [phone]);
    return res.json({ message: 'Cash out successful.', balance: updated[0].balance });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  }
});

app.post('/api/transfer', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { phone, pin, amount, toPhone } = req.body;
    const validAmount = parsePositiveAmount(amount);

    if (!isValidPhone(phone) || !isValidPin(pin) || !validAmount || !isValidPhone(toPhone)) {
      return res.status(400).json({ message: 'Invalid request data.' });
    }

    if (phone === toPhone) {
      return res.status(400).json({ message: 'Cannot transfer to same account.' });
    }

    await connection.beginTransaction();

    const [senderRows] = await connection.query('SELECT balance FROM users WHERE phone = ? AND pin = ? FOR UPDATE', [phone, pin]);
    if (senderRows.length === 0) {
      await connection.rollback();
      return res.status(401).json({ message: 'Phone or pin is incorrect.' });
    }

    if (Number(senderRows[0].balance) < validAmount) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    const [receiverRows] = await connection.query('SELECT id FROM users WHERE phone = ? FOR UPDATE', [toPhone]);
    if (receiverRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Receiver account not found.' });
    }

    await connection.query('UPDATE users SET balance = balance - ? WHERE phone = ?', [validAmount, phone]);
    await connection.query('UPDATE users SET balance = balance + ? WHERE phone = ?', [validAmount, toPhone]);

    await connection.query('INSERT INTO transactions (user_phone, type, amount, related_phone, note) VALUES (?, ?, ?, ?, ?)', [phone, 'transfer_out', validAmount, toPhone, 'Transfer sent']);
    await connection.query('INSERT INTO transactions (user_phone, type, amount, related_phone, note) VALUES (?, ?, ?, ?, ?)', [toPhone, 'transfer_in', validAmount, phone, 'Transfer received']);

    await connection.commit();

    const [updated] = await pool.query('SELECT balance FROM users WHERE phone = ?', [phone]);
    return res.json({ message: 'Transfer successful.', balance: updated[0].balance });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    return res.status(500).json({ message: 'Server error.' });
  } finally {
    connection.release();
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database init failed:', error.message);
    process.exit(1);
  });
