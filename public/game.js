const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const socket = io();

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let players = {};
let bullets = [];
let myFunctionId = null;

const keys = {
    w: false,
    a: false,
    s: false,
    d: false
};

let mouseX = 0;
let mouseY = 0;

// Input handling
window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) {
        keys[e.key.toLowerCase()] = true;
    }
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) {
        keys[e.key.toLowerCase()] = false;
    }
});

window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

window.addEventListener('mousedown', () => {
    if (players[socket.id]) {
        const p = players[socket.id];
        const angle = Math.atan2(mouseY - p.y, mouseX - p.x);
        socket.emit('shoot', {
            x: p.x,
            y: p.y,
            rotation: angle
        });
    }
});

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

// Socket events
socket.on('connect', () => {
    console.log('Connected to server');
});

socket.on('stateUpdate', (state) => {
    players = state.players;
    bullets = state.bullets;
    updateScoreBoard();
});

function updateScoreBoard() {
    const board = document.getElementById('score-board');
    let html = '<h3>排行榜</h3>';
    const sortedPlayers = Object.values(players).sort((a, b) => b.score - a.score);
    sortedPlayers.forEach(p => {
        html += `<div style="color: ${p.color}">${p.id === socket.id ? '(我) ' : ''}得分: ${p.score} (HP: ${p.hp})</div>`;
    });
    board.innerHTML = html;
}

// Game Loop
function update() {
    if (players[socket.id]) {
        const p = players[socket.id];
        const speed = 5;
        let dx = 0;
        let dy = 0;

        if (keys.w) dy -= speed;
        if (keys.s) dy += speed;
        if (keys.a) dx -= speed;
        if (keys.d) dx += speed;

        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071;
            dy *= 0.7071;
        }

        p.x += dx;
        p.y += dy;

        // Calculate rotation towards mouse
        p.rotation = Math.atan2(mouseY - p.y, mouseX - p.x);

        socket.emit('playerMovement', {
            x: p.x,
            y: p.y,
            rotation: p.rotation
        });
    }
}

function draw() {
    // Clear screen
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (optional, for reference)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Draw Players
    for (const id in players) {
        const p = players[id];

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        // Body
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();

        // Gun
        ctx.fillStyle = '#666';
        ctx.fillRect(10, -5, 20, 10);

        ctx.restore();

        // Health bar
        ctx.fillStyle = 'red';
        ctx.fillRect(p.x - 20, p.y - 30, 40, 5);
        ctx.fillStyle = 'green';
        ctx.fillRect(p.x - 20, p.y - 30, 40 * (p.hp / 100), 5);
    }

    // Draw Bullets
    ctx.fillStyle = '#fff';
    bullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
        ctx.fill();
    });
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
