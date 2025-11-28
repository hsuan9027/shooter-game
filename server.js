const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const players = {};
const bullets = [];
const BULLET_SPEED = 10;
const PLAYER_SPEED = 5;
const MAP_WIDTH = 2000;
const MAP_HEIGHT = 2000;

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Initialize new player
    players[socket.id] = {
        id: socket.id,
        x: Math.random() * 800,
        y: Math.random() * 600,
        rotation: 0,
        color: `hsl(${Math.random() * 360}, 100%, 50%)`,
        score: 0,
        hp: 100
    };

    // Send current state to new player
    socket.emit('currentPlayers', players);
    // Broadcast new player to others
    socket.broadcast.emit('newPlayer', players[socket.id]);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        delete players[socket.id];
        io.emit('disconnect', socket.id);
    });

    socket.on('playerMovement', (movementData) => {
        if (players[socket.id]) {
            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            players[socket.id].rotation = movementData.rotation;
        }
    });

    socket.on('shoot', (bulletData) => {
        bullets.push({
            x: bulletData.x,
            y: bulletData.y,
            vx: Math.cos(bulletData.rotation) * BULLET_SPEED,
            vy: Math.sin(bulletData.rotation) * BULLET_SPEED,
            ownerId: socket.id,
            id: Math.random().toString(36).substr(2, 9) // Simple ID
        });
    });
});

// Game Loop (60 FPS)
setInterval(() => {
    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;

        // Remove if out of bounds (simple check)
        if (b.x < -1000 || b.x > 3000 || b.y < -1000 || b.y > 3000) {
            bullets.splice(i, 1);
            continue;
        }

        // Collision detection
        for (const id in players) {
            if (id !== b.ownerId) {
                const p = players[id];
                const dx = p.x - b.x;
                const dy = p.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 20) { // Player radius approx 20
                    // Hit!
                    p.hp -= 10;
                    if (p.hp <= 0) {
                        // Respawn
                        p.hp = 100;
                        p.x = Math.random() * 800;
                        p.y = Math.random() * 600;
                        // Update score for shooter
                        if (players[b.ownerId]) {
                            players[b.ownerId].score += 1;
                        }
                    }
                    bullets.splice(i, 1);
                    break;
                }
            }
        }
    }

    io.emit('stateUpdate', { players, bullets });
}, 1000 / 60);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
