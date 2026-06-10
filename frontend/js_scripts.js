// ========== ПОДКЛЮЧЕНИЕ К СЕРВЕРУ ==========
const API_URL = 'http://localhost:3000/api';

// Функция для проверки авторизации и обновления меню
function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const token = localStorage.getItem('token');
    
    const navUl = document.querySelector('.nav ul');
    if (navUl && !document.getElementById('authRegisterLink')) {
        const registerLi = document.createElement('li');
        registerLi.innerHTML = '<a href="register.html" id="authRegisterLink">Регистрация</a>';
        const loginLi = document.createElement('li');
        loginLi.innerHTML = '<a href="login.html" id="authLoginLink">Вход</a>';
        navUl.appendChild(registerLi);
        navUl.appendChild(loginLi);
    }
    
    if (token && user) {
        const registerLink = document.getElementById('authRegisterLink');
        const loginLink = document.getElementById('authLoginLink');
        if (registerLink) {
            registerLink.textContent = '👤 ' + user.name;
            registerLink.href = '#';
            registerLink.onclick = function(e) {
                e.preventDefault();
                if (confirm('Выйти из аккаунта?')) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.reload();
                }
            };
        }
        if (loginLink) {
            loginLink.style.display = 'none';
        }
    }
}

// Функция для отправки заявки на сервер
async function sendApplication(data) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    
    const response = await fetch(API_URL + '/application', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(data)
    });
    return await response.json();
}

// Функция для записи на урок
async function sendLessonBooking(data) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    
    const response = await fetch(API_URL + '/lesson-booking', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(data)
    });
    return await response.json();
}

// ПЕРЕОПРЕДЕЛЯЕМ ОБРАБОТЧИК ФОРМЫ ЗАЯВКИ
document.addEventListener('DOMContentLoaded', function() {
    updateAuthUI();
    
    const form = document.getElementById('applicationForm');
    if (form) {
        form.onsubmit = async function(event) {
            event.preventDefault();
            
            const name = document.getElementById('name').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const question = document.getElementById('question').value.trim();
            
            if (!name) { alert('Введите имя'); return; }
            if (!phone) { alert('Введите телефон'); return; }
            const phoneDigits = phone.replace(/\D/g, '');
            if (phoneDigits.length < 7) { alert('Некорректный телефон (минимум 7 цифр)'); return; }
            if (!question) { alert('Напишите ваш вопрос'); return; }
            
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            
            try {
                const result = await sendApplication({
                    name: name,
                    phone: phone,
                    question: question,
                    user_id: user ? user.id : null
                });
                
                if (result.success) {
                    alert('✅ ' + result.message);
                    form.reset();
                } else {
                    alert('❌ Ошибка: ' + (result.error || 'Попробуйте позже'));
                }
            } catch (error) {
                alert('❌ Ошибка подключения к серверу. Запустите сервер: cd backend && node server.js');
            }
        };
    }
    
    const lessonForm = document.getElementById('lessonForm');
    if (lessonForm) {
        lessonForm.onsubmit = async function(event) {
            event.preventDefault();
            
            const name = document.getElementById('studentName').value.trim();
            const phone = document.getElementById('studentPhone').value.trim();
            const timeSelect = document.getElementById('lessonTime');
            const time = timeSelect ? timeSelect.value : '';
            
            if (!name) { alert('Введите имя'); return; }
            if (!phone) { alert('Введите телефон'); return; }
            const phoneDigits = phone.replace(/\D/g, '');
            if (phoneDigits.length < 7) { alert('Некорректный телефон'); return; }
            if (timeSelect && !time) { alert('Выберите время'); return; }
            
            const teacherNameElement = document.querySelector('.profile-info h2');
            const teacherName = teacherNameElement ? teacherNameElement.textContent : 'преподавателя';
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            
            try {
                const result = await sendLessonBooking({
                    studentName: name,
                    studentPhone: phone,
                    lessonTime: time,
                    teacherName: teacherName,
                    user_id: user ? user.id : null
                });
                
                if (result.success) {
                    let timeText = '';
                    if (time === 'morning') timeText = 'утро (9:00-12:00)';
                    else if (time === 'day') timeText = 'день (13:00-17:00)';
                    else if (time === 'evening') timeText = 'вечер (18:00-21:00)';
                    
                    alert('✅ ' + result.message + '\nПреподаватель: ' + teacherName + '\nВремя: ' + timeText + '\nМы свяжемся для подтверждения по номеру ' + phone + '.');
                    lessonForm.reset();
                } else {
                    alert('❌ Ошибка: ' + (result.error || 'Попробуйте позже'));
                }
            } catch (error) {
                alert('❌ Ошибка подключения к серверу. Запустите сервер: cd backend && node server.js');
            }
        };
    }
});


// СКРИПТ 1: Валидация формы заявки
// Этот код проверяет, что форма заполнена правильно

document.addEventListener('DOMContentLoaded', function() {
    // Находим форму на странице
    const form = document.getElementById('applicationForm');
    
    // Если форма есть на странице
    if (form) {
        // Когда форму пытаются отправить
        form.addEventListener('submit', function(event) {
            // Отменяем стандартную отправку формы
            event.preventDefault();
            
            // Получаем значения полей
            const name = document.getElementById('name').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const question = document.getElementById('question').value.trim();
            
            // ПРОВЕРКА 1: Имя не пустое
            if (name === '') {
                alert('Пожалуйста, введите ваше имя');
                return; // Останавливаем проверку
            }
            
            // ПРОВЕРКА 2: Телефон не пустой
            if (phone === '') {
                alert('Пожалуйста, введите ваш телефон');
                return;
            }
            
            // ПРОВЕРКА 3: В телефоне должны быть цифры
            // Простая проверка: есть ли хотя бы 7 цифр
            const phoneDigits = phone.replace(/\D/g, ''); // Убираем все не-цифры
            if (phoneDigits.length < 7) {
                alert('Пожалуйста, введите корректный номер телефона (минимум 7 цифр)');
                return;
            }
            
            // ПРОВЕРКА 4: Вопрос не пустой
            if (question === '') {
                alert('Пожалуйста, напишите ваш вопрос или выберите язык');
                return;
            }
            
            // ЕСЛИ ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ
            alert('Спасибо, ' + name + '! Ваша заявка отправлена.\nМы свяжемся с вами по номеру ' + phone);
            
            // Очищаем форму (необязательно, но удобно)
            form.reset();
        });
    }
});

//СКРИПТ 1.2 Для записи на пробное занятие

    document.addEventListener('DOMContentLoaded', function() {
    const lessonForm = document.getElementById('lessonForm');
    
    if (lessonForm) {
        lessonForm.addEventListener('submit', function(event) {
            event.preventDefault();
            
            const name = document.getElementById('studentName').value.trim();
            const phone = document.getElementById('studentPhone').value.trim();
            const timeSelect = document.getElementById('lessonTime');
            const time = timeSelect ? timeSelect.value : '';
            
            // Проверка имени
            if (name === '') {
                alert('Пожалуйста, введите ваше имя');
                return;
            }
            
            // Проверка телефона
            if (phone === '') {
                alert('Пожалуйста, введите ваш телефон');
                return;
            }
            
            const phoneDigits = phone.replace(/\D/g, '');
            if (phoneDigits.length < 7) {
                alert('Пожалуйста, введите корректный номер телефона (минимум 7 цифр)');
                return;
            }
            
            // Проверка времени (если поле есть)
            if (timeSelect && time === '') {
                alert('Пожалуйста, выберите удобное время');
                return;
            }
            
            const teacherName = document.querySelector('.profile-info h2')?.textContent || 'преподавателя';
            
            // Определяем текст времени
            let timeText = '';
            if (time === 'morning') timeText = 'утро (9:00-12:00)';
            else if (time === 'day') timeText = 'день (13:00-17:00)';
            else if (time === 'evening') timeText = 'вечер (18:00-21:00)';
            
            alert(`Спасибо, ${name}! Вы записаны на пробный урок к ${teacherName}.\nВремя: ${timeText}\nМы свяжемся для подтверждения по номеру ${phone}.`);
            
            lessonForm.reset();
        });
    }
});

// СКРИПТ 2: Переключение вкладок (табов)
document.addEventListener('DOMContentLoaded', function() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    if (tabButtons.length > 0) {
        tabButtons.forEach(button => {
            button.addEventListener('click', function() {
                // Убираем активный класс у всех кнопок
                tabButtons.forEach(btn => btn.classList.remove('active'));
                // Убираем активный класс у всех вкладок
                tabPanes.forEach(pane => pane.classList.remove('active'));
                
                // Добавляем активный класс нажатой кнопке
                this.classList.add('active');
                
                // Показываем соответствующую вкладку
                const tabId = this.getAttribute('data-tab');
                const activePane = document.getElementById(tabId);
                if (activePane) {
                    activePane.classList.add('active');
                }
            });
        });
    }
});

// СКРИПТ 3: Подсветка активного раздела при скролле
document.addEventListener('DOMContentLoaded', function() {
    // Находим все разделы с id
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav a');
    
    if (sections.length > 0 && navLinks.length > 0) {
        // Функция для определения текущего раздела
        function highlightMenuOnScroll() {
            let currentSection = '';
            
            // Проверяем каждый раздел
            sections.forEach(section => {
                const sectionTop = section.offsetTop - 100;
                const sectionHeight = section.clientHeight;
                const scrollPosition = window.scrollY;
                
                // Если мы в пределах этого раздела
                if (scrollPosition >= sectionTop && 
                    scrollPosition < sectionTop + sectionHeight) {
                    currentSection = section.getAttribute('id');
                }
            });
            
            // Убираем подсветку у всех пунктов меню
            navLinks.forEach(link => {
                link.classList.remove('active');
                
                // Если ссылка ведет на текущий раздел
                if (link.getAttribute('href') === `#${currentSection}`) {
                    link.classList.add('active');
                }
                
                // Для главной страницы (нет якоря)
                if (currentSection === '' && link.getAttribute('href') === 'index.html') {
                    link.classList.add('active');
                }
            });
        }
        
        // Запускаем при загрузке и при скролле
        window.addEventListener('scroll', highlightMenuOnScroll);
        highlightMenuOnScroll(); // Первый раз при загрузке
    }
});

// СКРИПТ 4: Простой слайдер отзывов (без стилей)
document.addEventListener('DOMContentLoaded', function() {
    const reviewsContainer = document.querySelector('.reviews-slider');
    
    // Если есть контейнер для отзывов на главной
    if (reviewsContainer && (window.location.pathname.includes('index.html') || 
        window.location.pathname.endsWith('/') || 
        window.location.pathname === '')) {
        
        // Создаем 5 отзывов
        reviewsContainer.innerHTML = `
            <div class="review-slide active">
                <p>"Отличная школа! За 3 месяца занятий с Анной заговорил на английском. Преподаватель очень внимательный и профессиональный."</p>
                <span>- Алексей, 25 лет, Москва</span>
            </div>
            <div class="review-slide">
                <p>"Мария - прекрасный преподаватель испанского! Занятия всегда интересные, много разговорной практики. Чувствую прогресс каждый день."</p>
                <span>- Ольга, 30 лет, Санкт-Петербург</span>
            </div>
            <div class="review-slide">
                <p>"Удобный формат, можно заниматься из дома в любое время. Томас помог подготовиться к собеседованию в немецкую компанию!"</p>
                <span>- Дмитрий, 35 лет, Екатеринбург</span>
            </div>
            <div class="review-slide">
                <p>"Софи научила меня красивому французскому произношению. Занятия проходят настолько увлекательно, что время летит незаметно."</p>
                <span>- Анна, 27 лет, Казань</span>
            </div>
            <div class="review-slide">
                <p>"Ли Вэй - терпеливый и знающий преподаватель китайского. Иероглифы больше не кажутся такими страшными. Рекомендую!"</p>
                <span>- Андрей, 32 года, Новосибирск</span>
            </div>
            <div class="slider-controls">
                <button id="prevBtn">← Назад</button>
                <div class="slide-counter">
                    <span id="currentSlide">1</span> / <span id="totalSlides">5</span>
                </div>
                <button id="nextBtn">Вперёд →</button>
            </div>
        `;
        
        // Логика слайдера
        let currentSlide = 0;
        const slides = document.querySelectorAll('.review-slide');
        const totalSlides = slides.length;
        
        // Обновляем счетчик
        document.getElementById('totalSlides').textContent = totalSlides;
        
        function showSlide(index) {
            // Скрываем все слайды
            slides.forEach(slide => slide.classList.remove('active'));
            
            // Нужный слайд
            slides[index].classList.add('active');
            
            // Обновляем счетчик
            document.getElementById('currentSlide').textContent = index + 1;
            
            currentSlide = index;
        }
        
        // Следующий слайд
        document.getElementById('nextBtn').addEventListener('click', function() {
            let nextSlide = currentSlide + 1;
            if (nextSlide >= totalSlides) {
                nextSlide = 0;
            }
            showSlide(nextSlide);
        });
        
        // Предыдущий слайд
        document.getElementById('prevBtn').addEventListener('click', function() {
            let prevSlide = currentSlide - 1;
            if (prevSlide < 0) {
                prevSlide = totalSlides - 1;
            }
            showSlide(prevSlide);
        });
        
        // Автопереключение каждые 8 секунд
        let slideInterval = setInterval(function() {
            let nextSlide = currentSlide + 1;
            if (nextSlide >= totalSlides) {
                nextSlide = 0;
            }
            showSlide(nextSlide);
        }, 8000);
        
        // Останавливаем автопереключение при наведении
        reviewsContainer.addEventListener('mouseenter', function() {
            clearInterval(slideInterval);
        });
        
        // Возобновляем автопереключение
        reviewsContainer.addEventListener('mouseleave', function() {
            slideInterval = setInterval(function() {
                let nextSlide = currentSlide + 1;
                if (nextSlide >= totalSlides) {
                    nextSlide = 0;
                }
                showSlide(nextSlide);
            }, 8000);
        });
        

        showSlide(0);
    }
});