// Инициализация Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();
tg.enableClosingConfirmation();

// Константы игры
const GRAVITY = 0.5;
const JUMP_FORCE = -12;
const MOVE_SPEED = 4;
const PLAYER_WIDTH = 30;
const PLAYER_HEIGHT = 30;
const BLOCK_SIZE = 40;

// Состояние игры
let players = {};
let myPlayer = {
    id: tg.initDataUnsafe.user?.id || 'guest_' + Math.random(),
    x: 100,
    y: 300,
    vx: 0,
    vy: 0,
    color: '#' + Math.floor(Math.random()*16777215).toString(16),
    username: tg.initDataUnsafe.user?.username || 'Anonymous'
};

let messages = [];
let blocks = [];
let canvas, ctx;
let keys = {};
let socket;
let myId = myPlayer.id;

// Создание уровня
function createLevel() {
    // Пол
    for (let x = 0; x < 800; x += BLOCK_SIZE) {
        blocks.push({
            x: x,
            y: 360,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE
        });
    }
    
    // Платформы
    blocks.push({ x: 200, y: 280, width: 80, height: 20 });
    blocks.push({ x: 400, y: 240, width: 80, height: 20 });
    blocks.push({ x: 600, y: 200, width: 80, height: 20 });
    blocks.push({ x: 100, y: 200, width: 80, height: 20 });
    blocks.push({ x: 500, y: 120, width: 80, height: 20 });
}

// WebSocket соединение (для реального мультиплеера нужно настроить сервер)
function initWebSocket() {
    // Здесь должен быть ваш WebSocket сервер
    // Для демо используем локальное состояние
    console.log('WebSocket not configured - running in single player mode');
}

// Обновление позиций игроков
function update() {
    // Движение игрока
    if (keys['ArrowLeft'] || keys['left']) {
        myPlayer.vx = -MOVE_SPEED;
    } else if (keys['ArrowRight'] || keys['right']) {
        myPlayer.vx = MOVE_SPEED;
    } else {
        myPlayer.vx *= 0.8; // Трение
    }
    
    // Прыжок
    if ((keys['ArrowUp'] || keys['space'] || keys['jump']) && myPlayer.onGround) {
        myPlayer.vy = JUMP_FORCE;
        myPlayer.onGround = false;
    }
    
    // Гравитация
    myPlayer.vy += GRAVITY;
    
    // Предсказание движения
    let newX = myPlayer.x + myPlayer.vx;
    let newY = myPlayer.y + myPlayer.vy;
    
    // Проверка коллизий
    myPlayer.onGround = false;
    
    // По оси X
    myPlayer.x = newX;
    if (checkCollisions(myPlayer)) {
        myPlayer.x -= myPlayer.vx;
        myPlayer.vx = 0;
    }
    
    // По оси Y
    myPlayer.y = newY;
    if (checkCollisions(myPlayer)) {
        myPlayer.y -= myPlayer.vy;
        myPlayer.vy = 0;
        if (myPlayer.vy > 0) {
            myPlayer.onGround = true;
        }
    }
    
    // Границы экрана
    myPlayer.x = Math.max(0, Math.min(770, myPlayer.x));
    myPlayer.y = Math.max(0, Math.min(370, myPlayer.y));
    
    // Обновляем других игроков (в реальном мультиплеере)
    players[myId] = {...myPlayer};
}

function checkCollisions(player) {
    for (let block of blocks) {
        if (player.x < block.x + block.width &&
            player.x + PLAYER_WIDTH > block.x &&
            player.y < block.y + block.height &&
            player.y + PLAYER_HEIGHT > block.y) {
            return true;
        }
    }
    return false;
}

// Рендеринг
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Рисуем фон
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Рисуем блоки
    ctx.fillStyle = '#8B4513';
    blocks.forEach(block => {
        ctx.fillRect(block.x, block.y, block.width, block.height);
        // Обводка
        ctx.strokeStyle = '#654321';
        ctx.strokeRect(block.x, block.y, block.width, block.height);
    });
    
    // Рисуем игроков
    for (let id in players) {
        let player = players[id];
        ctx.fillStyle = player.color;
        ctx.fillRect(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT);
        
        // Имя игрока
        ctx.fillStyle = '#000';
        ctx.font = '12px Arial';
        ctx.fillText(player.username, player.x, player.y - 5);
        
        // Глазки :)
        ctx.fillStyle = '#FFF';
        ctx.fillRect(player.x + 7, player.y + 8, 5, 5);
        ctx.fillRect(player.x + 18, player.y + 8, 5, 5);
    }
}

// Обработка чата
function addMessage(username, text, color) {
    let messagesDiv = document.getElementById('chatMessages');
    let messageElement = document.createElement('div');
    messageElement.className = 'message';
    messageElement.innerHTML = `<span style="color: ${color}">${username}:</span> ${text}`;
    messagesDiv.appendChild(messageElement);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    
    // Ограничиваем количество сообщений
    if (messagesDiv.children.length > 50) {
        messagesDiv.removeChild(messagesDiv.children[0]);
    }
}

function sendMessage() {
    let input = document.getElementById('chatInput');
    let text = input.value.trim();
    if (text) {
        addMessage(myPlayer.username, text, myPlayer.color);
        input.value = '';
        
        // В реальном мультиплеере здесь отправка через WebSocket
    }
}

// Инициализация
window.onload = function() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    createLevel();
    initWebSocket();
    
    players[myId] = myPlayer;
    
    // Управление с клавиатуры
    window.addEventListener('keydown', (e) => {
        keys[e.key] = true;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
        }
    });
    
    window.addEventListener('keyup', (e) => {
        keys[e.key] = false;
    });
    
    // Кнопки управления
    document.getElementById('leftBtn').addEventListener('mousedown', () => keys['left'] = true);
    document.getElementById('leftBtn').addEventListener('mouseup', () => keys['left'] = false);
    document.getElementById('leftBtn').addEventListener('mouseleave', () => keys['left'] = false);
    
    document.getElementById('rightBtn').addEventListener('mousedown', () => keys['right'] = true);
    document.getElementById('rightBtn').addEventListener('mouseup', () => keys['right'] = false);
    document.getElementById('rightBtn').addEventListener('mouseleave', () => keys['right'] = false);
    
    document.getElementById('jumpBtn').addEventListener('mousedown', () => keys['jump'] = true);
    document.getElementById('jumpBtn').addEventListener('mouseup', () => keys['jump'] = false);
    document.getElementById('jumpBtn').addEventListener('mouseleave', () => keys['jump'] = false);
    
    // Чат
    document.getElementById('sendButton').addEventListener('click', sendMessage);
    document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Touch события для мобильных устройств
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            let id = e.target.id;
            if (id === 'leftBtn') keys['left'] = true;
            if (id === 'rightBtn') keys['right'] = true;
            if (id === 'jumpBtn') keys['jump'] = true;
        });
        
        btn.addEventListener('touchend', (e) => {
            e.preventDefault();
            let id = e.target.id;
            if (id === 'leftBtn') keys['left'] = false;
            if (id === 'rightBtn') keys['right'] = false;
            if (id === 'jumpBtn') keys['jump'] = false;
        });
    });
    
    // Игровой цикл
    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
    
    // Сообщаем Telegram, что приложение готово
    tg.ready();
    
    // Приветственное сообщение
    setTimeout(() => {
        addMessage('System', `Добро пожаловать, ${myPlayer.username}! 👋`, '#666');
        addMessage('System', 'Используй стрелки или кнопки чтобы двигаться', '#666');
    }, 500);
};