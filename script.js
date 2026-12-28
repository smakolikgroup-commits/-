// Налаштування API (коли підключиш бекенд, зміни на true і встав бойовий URL)
const USE_API = false;
const API_URL = 'https://onrender.com' + '/api/plytka/order';

// Мобільне меню
const burgerBtn = document.getElementById('burger-btn');
const navMenu = document.getElementById('nav-menu');

burgerBtn.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Фільтр виконаних об'єктів
const filterBtns = document.querySelectorAll('.filter-btn');
const workCards = document.querySelectorAll('.work-card');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');

        workCards.forEach(card => {
            const category = card.getAttribute('data-category');
            if (filter === 'all' || filter === category) {
                card.classList.remove('hidden');
            } else {
                card.classList.add('hidden');
            }
        });
    });
});

// Онлайн-калькулятор вартості
const tileType = document.getElementById('tile-type');
const areaInput = document.getElementById('area-input');
const areaValue = document.getElementById('area-value');
const miterInput = document.getElementById('miter-input');
const miterValue = document.getElementById('miter-value');
const epoxyCheckbox = document.getElementById('epoxy-grout');
const demolitionCheckbox = document.getElementById('demolition');
const hydroCheckbox = document.getElementById('hydro-iso');
const totalPriceEl = document.getElementById('total-price');
const transferCalcBtn = document.getElementById('transfer-calc-btn');
const orderDetailsInput = document.getElementById('order-details');

function calculateTotal() {
    const baseRate = Number(tileType.value);
    const area = Number(areaInput.value);
    const miter = Number(miterInput.value);

    areaValue.textContent = `${area} м²`;
    miterValue.textContent = `${miter} м.п.`;

    let total = baseRate * area;
    total += miter * 450; // 450 грн за 1 м.п. запилу під 45°

    if (epoxyCheckbox.checked) total += area * 200;
    if (demolitionCheckbox.checked) total += area * 180;
    if (hydroCheckbox.checked) total += area * 150;

    totalPriceEl.textContent = `${total.toLocaleString('uk-UA')} ₴`;
    return {
        baseRate,
        area,
        miter,
        epoxy: epoxyCheckbox.checked,
        demolition: demolitionCheckbox.checked,
        hydro: hydroCheckbox.checked,
        total
    };
}

// Слухаємо зміни в усіх полях калькулятора
[tileType, areaInput, miterInput, epoxyCheckbox, demolitionCheckbox, hydroCheckbox].forEach(el => {
    el.addEventListener('input', calculateTotal);
    el.addEventListener('change', calculateTotal);
});

// Переносимо розрахунок у форму замовлення при кліку
transferCalcBtn.addEventListener('click', () => {
    const { area, total } = calculateTotal();
    const tileName = tileType.options[tileType.selectedIndex].text.split('—')[0].trim();
    orderDetailsInput.value = `${tileName}: ${area} м², орієнтовно ${total.toLocaleString('uk-UA')} ₴`;
});

// Початковий розрахунок при завантаженні сторінки
calculateTotal();

// Захищена відправка форми на замір
const measureForm = document.getElementById('measure-form');

measureForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(measureForm);

    // 1. Honeypot-пастка для спам-ботів
    if (formData.get('website')) {
        measureForm.reset();
        return;
    }

    // 2. Очищення та валідація полів
    const name = (formData.get('name') || '').trim();
    const phone = (formData.get('phone') || '').trim();
    const details = (formData.get('details') || '').trim();

    if (name.length < 2 || name.length > 50) {
        alert('Будь ласка, введіть коректне ім’я (від 2 до 50 символів).');
        return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        alert('Будь ласка, введіть коректний номер телефону.');
        return;
    }

    const submitBtn = measureForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Відправляємо...';
    submitBtn.disabled = true;

    const payload = {
        name,
        phone,
        details: details.slice(0, 250),
        calc_params: calculateTotal()
    };

    try {
        if (USE_API) {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.status === 429) {
                alert('Забагато заявок. Будь ласка, зачекайте кілька хвилин.');
                return;
            }
            if (!response.ok) {
                throw new Error('Server error');
            }
        }

        alert('Заявку прийнято! Майстер «Плитка Ас» звʼяжеться з вами найближчим часом.');
        measureForm.reset();
        calculateTotal();
    } catch (error) {
        alert('Немає зв’язку з сервером. Спробуйте за хвилину або зателефонуйте нам.');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});
