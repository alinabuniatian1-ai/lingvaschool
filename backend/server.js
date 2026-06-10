const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

let db;

async function initDB() {
    db = await open({
        filename: path.join(__dirname, 'database', 'school.db'),
        driver: sqlite3.Database
    });
    
    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            phone TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            question TEXT,
            user_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
        
        CREATE TABLE IF NOT EXISTS lesson_bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_name TEXT NOT NULL,
            student_phone TEXT NOT NULL,
            lesson_time TEXT NOT NULL,
            teacher_name TEXT,
            user_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
    `);
    console.log('✅ База данных готова');
}

// ========== РЕГИСТРАЦИЯ ==========
app.post('/api/register', [
    body('name').notEmpty().withMessage('Имя обязательно'),
    body('email').isEmail().withMessage('Некорректный email'),
    body('password').isLength({ min: 6 }).withMessage('Пароль минимум 6 символов')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
    }
    
    const { name, email, password, phone } = req.body;
    
    try {
        const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser) {
            return res.status(400).json({ error: 'Email уже зарегистрирован' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await db.run(
            'INSERT INTO users (name, email, password, phone) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, phone || null]
        );
        
        const token = jwt.sign(
            { id: result.lastID, email, name },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({ success: true, message: 'Регистрация успешна!', token, user: { id: result.lastID, name, email } });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// ========== ВХОД ==========
app.post('/api/login', [
    body('email').isEmail().withMessage('Некорректный email'),
    body('password').notEmpty().withMessage('Пароль обязателен')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
    }
    
    const { email, password } = req.body;
    
    try {
        const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({ success: true, message: 'Вход выполнен!', token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// ========== ОТПРАВКА ЗАЯВКИ ==========
app.post('/api/application', [
    body('name').notEmpty().withMessage('Имя обязательно'),
    body('phone').notEmpty().withMessage('Телефон обязателен')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
    }
    
    const { name, phone, question, user_id } = req.body;
    
    try {
        await db.run(
            'INSERT INTO applications (name, phone, question, user_id) VALUES (?, ?, ?, ?)',
            [name, phone, question || null, user_id || null]
        );
        res.json({ success: true, message: 'Заявка отправлена! Мы свяжемся с вами.' });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// ========== ЗАПИСЬ НА УРОК ==========
app.post('/api/lesson-booking', [
    body('studentName').notEmpty().withMessage('Имя обязательно'),
    body('studentPhone').notEmpty().withMessage('Телефон обязателен'),
    body('lessonTime').notEmpty().withMessage('Время обязательно')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
    }
    
    const { studentName, studentPhone, lessonTime, teacherName, user_id } = req.body;
    
    try {
        await db.run(
            'INSERT INTO lesson_bookings (student_name, student_phone, lesson_time, teacher_name, user_id) VALUES (?, ?, ?, ?, ?)',
            [studentName, studentPhone, lessonTime, teacherName || null, user_id || null]
        );
        res.json({ success: true, message: 'Вы успешно записаны на пробный урок!' });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// ========== ПОЛУЧИТЬ МОИ ЗАЯВКИ ==========
app.get('/api/my-applications', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.json({ applications: [], bookings: [] });
    
    try {
        const user = jwt.verify(token, process.env.JWT_SECRET);
        const applications = await db.all('SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
        const bookings = await db.all('SELECT * FROM lesson_bookings WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
        res.json({ success: true, applications, bookings });
    } catch {
        res.json({ applications: [], bookings: [] });
    }
});

initDB().then(() => {
    app.listen(3000, () => {
        console.log('🚀 Сервер запущен на http://localhost:3000');
        console.log('📝 Регистрация: POST /api/register');
        console.log('📝 Вход: POST /api/login');
        console.log('📝 Заявка: POST /api/application');
    });
});