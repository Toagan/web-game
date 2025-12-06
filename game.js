// Game Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Performance optimization: Enable hardware acceleration hints
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';

// Set canvas size - make it super big!
function resizeCanvas() {
    canvas.width = window.innerWidth - 40;
    canvas.height = window.innerHeight - 200;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Game State
const gameState = {
    running: false,
    score: 0,
    highScore: localStorage.getItem('highScore') || 0,
    lives: 3,
    keys: {},
    frameCount: 0
};

// Update UI
function updateUI() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('highScore').textContent = gameState.highScore;
    document.getElementById('lives').textContent = gameState.lives;
}

updateUI();

// Player with realistic physics
const player = {
    x: canvas.width / 2,
    y: canvas.height - 60,
    width: 50,
    height: 50,
    speed: 5,
    vx: 0,
    vy: 0,
    maxSpeed: 8,
    acceleration: 0.3,
    friction: 0.92,
    color: '#00d4ff',
    angle: 0,
    enginePower: 0
};

// Object Pools for Performance
const bulletPool = [];
const asteroidPool = [];
const particlePool = [];
const maxParticles = 200; // Limit particles for performance

// Active game objects
const bullets = [];
const asteroids = [];
const particles = [];

// Initialize object pools
function initObjectPools() {
    // Pre-create objects for reuse
    for (let i = 0; i < 100; i++) {
        bulletPool.push(new Bullet(0, 0));
        particlePool.push(new Particle(0, 0, '#ffffff'));
    }
    for (let i = 0; i < 50; i++) {
        asteroidPool.push(new Asteroid());
    }
}

// Get object from pool
function getBullet() {
    if (bulletPool.length > 0) {
        return bulletPool.pop();
    }
    return new Bullet(0, 0);
}

function getParticle() {
    if (particlePool.length > 0) {
        return particlePool.pop();
    }
    return new Particle(0, 0, '#ffffff');
}

function getAsteroid() {
    if (asteroidPool.length > 0) {
        const asteroid = asteroidPool.pop();
        asteroid.reset();
        return asteroid;
    }
    return new Asteroid();
}

// Return objects to pool
function returnBullet(bullet) {
    if (bulletPool.length < 100) {
        bulletPool.push(bullet);
    }
}

function returnParticle(particle) {
    if (particlePool.length < 200) {
        particle.reset();
        particlePool.push(particle);
    }
}

function returnAsteroid(asteroid) {
    if (asteroidPool.length < 50) {
        asteroidPool.push(asteroid);
    }
}

// Starfield - Optimized
const stars = [];
const starCount = 300; // Reduced for performance but still looks great
const starLayers = 3;

// Nebula layers - Optimized
const nebulas = [];

// Initialize starfield
function initStarfield() {
    stars.length = 0;
    for (let layer = 0; layer < starLayers; layer++) {
        for (let i = 0; i < starCount / starLayers; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: (layer + 1) * 0.8,
                speed: (layer + 1) * 0.3,
                opacity: 0.3 + layer * 0.3,
                brightness: Math.random()
            });
        }
    }
}

// Initialize nebulas
function initNebulas() {
    nebulas.length = 0;
    for (let i = 0; i < 2; i++) { // Reduced to 2 for performance
        nebulas.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius: Math.random() * 400 + 300,
            color: `hsl(${Math.random() * 60 + 250}, 70%, ${Math.random() * 30 + 20}%)`,
            opacity: Math.random() * 0.2 + 0.1,
            vx: (Math.random() - 0.5) * 0.15,
            vy: (Math.random() - 0.5) * 0.15
        });
    }
}

// Draw starfield - Optimized rendering
function drawStarfield() {
    ctx.save();
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
        
        const alpha = star.opacity * (0.5 + star.brightness * 0.5);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = star.size * 1.5;
        ctx.shadowColor = '#ffffff';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.restore();
}

// Draw nebulas - Optimized
function drawNebulas() {
    nebulas.forEach(nebula => {
        nebula.x += nebula.vx;
        nebula.y += nebula.vy;
        
        if (nebula.x < -nebula.radius) nebula.x = canvas.width + nebula.radius;
        if (nebula.x > canvas.width + nebula.radius) nebula.x = -nebula.radius;
        if (nebula.y < -nebula.radius) nebula.y = canvas.height + nebula.radius;
        if (nebula.y > canvas.height + nebula.radius) nebula.y = -nebula.radius;
        
        const gradient = ctx.createRadialGradient(
            nebula.x, nebula.y, 0,
            nebula.x, nebula.y, nebula.radius
        );
        gradient.addColorStop(0, nebula.color.replace('%)', '%, ' + nebula.opacity + ')'));
        gradient.addColorStop(0.5, nebula.color.replace('%)', '%, ' + (nebula.opacity * 0.5) + ')'));
        gradient.addColorStop(1, nebula.color.replace('%)', '%, 0)'));
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Enhanced Bullet with realistic physics
class Bullet {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 5;
        this.height = 12;
        this.speed = 10;
        this.color = '#ff6b9d';
        this.trail = [];
        this.active = true;
    }

    reset() {
        this.trail = [];
        this.active = true;
    }

    update() {
        if (!this.active) return;
        
        // Trail effect
        this.trail.push({ x: this.x + this.width / 2, y: this.y + this.height, time: Date.now() });
        this.trail = this.trail.filter(t => Date.now() - t.time < 100);
        if (this.trail.length > 8) this.trail.shift();
        
        this.y -= this.speed;
    }

    draw() {
        if (!this.active) return;
        
        // Draw trail with realistic fade
        ctx.save();
        for (let i = 0; i < this.trail.length; i++) {
            const age = (this.trail.length - i) / this.trail.length;
            ctx.globalAlpha = age * 0.6;
            ctx.fillStyle = '#ff6b9d';
            ctx.shadowBlur = 8 * age;
            ctx.shadowColor = '#ff6b9d';
            ctx.beginPath();
            ctx.arc(this.trail[i].x, this.trail[i].y, 4 * age, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        
        // Main bullet with realistic lighting
        const bulletGradient = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
        bulletGradient.addColorStop(0, '#ffffff');
        bulletGradient.addColorStop(0.3, this.color);
        bulletGradient.addColorStop(0.7, '#cc4a7a');
        bulletGradient.addColorStop(1, '#990033');
        
        ctx.fillStyle = bulletGradient;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Core glow
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(this.x + 1, this.y + 1, this.width - 2, 5);
        
        // Realistic highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(this.x + 1, this.y, this.width - 2, 2);
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }

    isOffScreen() {
        return this.y < -this.height || !this.active;
    }
}

// Enhanced Asteroid with realistic physics and appearance
class Asteroid {
    constructor() {
        this.reset();
    }

    reset() {
        this.width = Math.random() * 50 + 40;
        this.height = this.width;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = Math.random() * 2 + 2;
        this.vx = (Math.random() - 0.5) * 1; // Horizontal drift
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.15;
        const hue = Math.random() * 60 + 20;
        this.color = `hsl(${hue}, 75%, 50%)`;
        this.glowColor = `hsl(${hue}, 100%, 65%)`;
        this.darkColor = `hsl(${hue}, 60%, 35%)`;
        this.active = true;
        
        // Create realistic irregular shape
        this.points = [];
        const numPoints = 10;
        for (let i = 0; i < numPoints; i++) {
            const angle = (Math.PI * 2 / numPoints) * i;
            const radius = this.width / 2 + (Math.random() - 0.5) * 15;
            this.points.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius
            });
        }
        
        // Surface details
        this.craters = [];
        for (let i = 0; i < 3; i++) {
            this.craters.push({
                x: (Math.random() - 0.5) * this.width * 0.6,
                y: (Math.random() - 0.5) * this.height * 0.6,
                size: Math.random() * 8 + 3
            });
        }
    }

    update() {
        if (!this.active) return;
        
        this.y += this.speed;
        this.x += this.vx;
        this.rotation += this.rotationSpeed;
        
        // Wrap around horizontally
        if (this.x < -this.width) this.x = canvas.width;
        if (this.x > canvas.width) this.x = -this.width;
    }

    draw() {
        if (!this.active) return;
        
        ctx.save();
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(this.rotation);
        
        // Realistic shadow/glow
        ctx.shadowBlur = 30;
        ctx.shadowColor = this.glowColor;
        
        // Main body with realistic gradient
        const gradient = ctx.createRadialGradient(0, -this.height * 0.2, 0, 0, 0, this.width / 2);
        gradient.addColorStop(0, this.glowColor);
        gradient.addColorStop(0.4, this.color);
        gradient.addColorStop(0.8, this.darkColor);
        gradient.addColorStop(1, this.darkColor.replace('35%)', '20%)'));
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.closePath();
        ctx.fill();
        
        // Surface texture with craters
        ctx.fillStyle = this.darkColor;
        this.craters.forEach(crater => {
            ctx.beginPath();
            ctx.arc(crater.x, crater.y, crater.size, 0, Math.PI * 2);
            ctx.fill();
            // Crater rim highlight
            ctx.fillStyle = this.color.replace('50%)', '45%)');
            ctx.beginPath();
            ctx.arc(crater.x - 1, crater.y - 1, crater.size * 0.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = this.darkColor;
        });
        
        // Realistic edge highlight
        ctx.strokeStyle = this.glowColor.replace('65%)', '50%)');
        ctx.lineWidth = 1.5;
        ctx.stroke();
        
        // Specular highlight (light reflection)
        const highlightGradient = ctx.createRadialGradient(
            -this.width * 0.2, -this.height * 0.3, 0,
            -this.width * 0.2, -this.height * 0.3, this.width * 0.3
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        highlightGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = highlightGradient;
        ctx.beginPath();
        ctx.arc(-this.width * 0.2, -this.height * 0.3, this.width * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }

    isOffScreen() {
        return this.y > canvas.height + this.height || !this.active;
    }
}

// Enhanced Particle with realistic physics
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = (Math.random() - 0.5) * 6;
        this.life = 40;
        this.maxLife = 40;
        this.color = color;
        this.size = Math.random() * 5 + 2;
        this.gravity = 0.1;
        this.fade = true;
        this.active = true;
    }

    reset() {
        this.life = this.maxLife;
        this.active = true;
        this.fade = true;
    }

    update() {
        if (!this.active) return;
        
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.98; // Air resistance
        this.life--;
    }

    draw() {
        if (!this.active) return;
        
        const alpha = Math.max(0, Math.min(1, this.life / this.maxLife));
        const size = Math.max(0.5, this.size * alpha);
        
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 12 * alpha;
        ctx.shadowColor = this.color;
        
        // Realistic particle glow
        ctx.beginPath();
        ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner bright core
        const coreSize = Math.max(0.1, size * 0.3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, coreSize, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }

    isDead() {
        return this.life <= 0 || !this.active;
    }
}

// Collision Detection - Optimized
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Create Explosion - Realistic with optimized particle count
function createExplosion(x, y, color) {
    const particleCount = Math.min(30, maxParticles - particles.length);
    for (let i = 0; i < particleCount; i++) {
        const particle = getParticle();
        particle.x = x;
        particle.y = y;
        particle.vx = (Math.random() - 0.5) * 8;
        particle.vy = (Math.random() - 0.5) * 8;
        particle.color = color;
        particle.size = Math.random() * 6 + 2;
        particle.life = particle.maxLife = 30 + Math.random() * 20;
        particles.push(particle);
    }
    
    // Add white hot sparks
    for (let i = 0; i < Math.min(10, maxParticles - particles.length); i++) {
        const spark = getParticle();
        spark.x = x;
        spark.y = y;
        spark.vx = (Math.random() - 0.5) * 10;
        spark.vy = (Math.random() - 0.5) * 10;
        spark.color = '#ffffff';
        spark.size = Math.random() * 3 + 1;
        spark.life = spark.maxLife = 20;
        particles.push(spark);
    }
}

// Draw Player - Super realistic
function drawPlayer() {
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    
    ctx.save();
    
    // Realistic shadow beneath ship
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(centerX, player.y + player.height + 5, player.width * 0.6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Outer glow
    ctx.shadowBlur = 40;
    ctx.shadowColor = player.color;
    
    // Main ship body with realistic metallic gradient
    const shipGradient = ctx.createLinearGradient(
        player.x, player.y,
        player.x, player.y + player.height
    );
    shipGradient.addColorStop(0, '#00d4ff');
    shipGradient.addColorStop(0.3, '#5b9bd5');
    shipGradient.addColorStop(0.6, '#0088aa');
    shipGradient.addColorStop(1, '#004455');
    
    ctx.fillStyle = shipGradient;
    
    // Draw ship hull with realistic shape
    ctx.beginPath();
    ctx.moveTo(centerX, player.y);
    ctx.lineTo(player.x + 5, player.y + player.height * 0.6);
    ctx.lineTo(player.x, player.y + player.height);
    ctx.lineTo(centerX - 8, player.y + player.height - 8);
    ctx.lineTo(centerX + 8, player.y + player.height - 8);
    ctx.lineTo(player.x + player.width, player.y + player.height);
    ctx.lineTo(player.x + player.width - 5, player.y + player.height * 0.6);
    ctx.closePath();
    ctx.fill();
    
    // Ship details
    // Cockpit window
    ctx.fillStyle = '#001122';
    ctx.beginPath();
    ctx.arc(centerX, player.y + 18, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Cockpit highlight
    ctx.fillStyle = 'rgba(0, 212, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(centerX, player.y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Wing details
    ctx.strokeStyle = '#00a8cc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x + 8, player.y + player.height * 0.5);
    ctx.lineTo(player.x + 12, player.y + player.height * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(player.x + player.width - 8, player.y + player.height * 0.5);
    ctx.lineTo(player.x + player.width - 12, player.y + player.height * 0.7);
    ctx.stroke();
    
    // Enhanced engine glow with realistic thrust
    const engineIntensity = Math.min(1, player.enginePower);
    if (engineIntensity > 0) {
        const engineGradient = ctx.createRadialGradient(
            centerX, player.y + player.height, 0,
            centerX, player.y + player.height, 25 * engineIntensity
        );
        engineGradient.addColorStop(0, `rgba(255, 107, 157, ${engineIntensity})`);
        engineGradient.addColorStop(0.3, `rgba(255, 139, 171, ${engineIntensity * 0.7})`);
        engineGradient.addColorStop(1, 'transparent');
        
        ctx.fillStyle = engineGradient;
        ctx.shadowColor = '#ff6b9d';
        ctx.shadowBlur = 30 * engineIntensity;
        ctx.fillRect(centerX - 20 * engineIntensity, player.y + player.height, 40 * engineIntensity, 30 * engineIntensity);
        
        // Engine core
        ctx.fillStyle = `rgba(255, 255, 255, ${engineIntensity})`;
        ctx.fillRect(centerX - 4, player.y + player.height, 8, 12);
    }
    
    // Specular highlight
    const highlightGradient = ctx.createLinearGradient(
        player.x, player.y,
        centerX, player.y + player.height * 0.3
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    highlightGradient.addColorStop(1, 'transparent');
    ctx.fillStyle = highlightGradient;
    ctx.beginPath();
    ctx.moveTo(centerX, player.y);
    ctx.lineTo(player.x + 8, player.y + player.height * 0.4);
    ctx.lineTo(centerX, player.y + player.height * 0.4);
    ctx.closePath();
    ctx.fill();
    
    ctx.shadowBlur = 0;
    ctx.restore();
}

// Input Handling
document.addEventListener('keydown', (e) => {
    gameState.keys[e.key.toLowerCase()] = true;
    
    if (e.key === ' ' && gameState.running) {
        e.preventDefault();
        const bullet = getBullet();
        bullet.x = player.x + player.width / 2 - bullet.width / 2;
        bullet.y = player.y;
        bullet.reset();
        bullets.push(bullet);
    }
});

document.addEventListener('keyup', (e) => {
    gameState.keys[e.key.toLowerCase()] = false;
});

// Update Player Position with realistic physics
function updatePlayer() {
    let targetVx = 0;
    let targetVy = 0;
    
    if (gameState.keys['a'] || gameState.keys['arrowleft']) {
        targetVx = -player.maxSpeed;
    }
    if (gameState.keys['d'] || gameState.keys['arrowright']) {
        targetVx = player.maxSpeed;
    }
    if (gameState.keys['w'] || gameState.keys['arrowup']) {
        targetVy = -player.maxSpeed;
    }
    if (gameState.keys['s'] || gameState.keys['arrowdown']) {
        targetVy = player.maxSpeed;
    }
    
    // Realistic acceleration
    player.vx += (targetVx - player.vx) * player.acceleration;
    player.vy += (targetVy - player.vy) * player.acceleration;
    
    // Apply friction
    player.vx *= player.friction;
    player.vy *= player.friction;
    
    // Update position
    player.x += player.vx;
    player.y += player.vy;
    
    // Boundary check
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
    
    // Engine power for visual effect
    const movement = Math.abs(player.vx) + Math.abs(player.vy);
    player.enginePower = Math.min(1, movement / player.maxSpeed);
}

// Game Loop - Optimized
let lastTime = 0;
function gameLoop(currentTime) {
    if (!gameState.running) return;
    
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    gameState.frameCount++;
    
    // Clear canvas with optimized fade
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw background layers
    drawNebulas();
    drawStarfield();
    
    // Update player
    updatePlayer();
    drawPlayer();
    
    // Update and draw bullets - Optimized
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].update();
        bullets[i].draw();
        
        if (bullets[i].isOffScreen()) {
            returnBullet(bullets[i]);
            bullets.splice(i, 1);
            continue;
        }
        
        // Check bullet-asteroid collision
        for (let j = asteroids.length - 1; j >= 0; j--) {
            if (checkCollision(bullets[i], asteroids[j])) {
                createExplosion(asteroids[j].x + asteroids[j].width / 2, 
                               asteroids[j].y + asteroids[j].height / 2, 
                               asteroids[j].color);
                gameState.score += Math.floor(asteroids[j].width / 10);
                returnBullet(bullets[i]);
                bullets.splice(i, 1);
                returnAsteroid(asteroids[j]);
                asteroids.splice(j, 1);
                updateUI();
                break;
            }
        }
    }
    
    // Spawn asteroids
    asteroidSpawnTimer++;
    if (asteroidSpawnTimer >= asteroidSpawnRate) {
        asteroids.push(getAsteroid());
        asteroidSpawnTimer = 0;
        if (asteroidSpawnRate > 60) {
            asteroidSpawnRate = Math.max(60, asteroidSpawnRate - 0.3);
        }
    }
    
    // Update and draw asteroids - Optimized
    for (let i = asteroids.length - 1; i >= 0; i--) {
        asteroids[i].update();
        asteroids[i].draw();
        
        if (asteroids[i].isOffScreen()) {
            returnAsteroid(asteroids[i]);
            asteroids.splice(i, 1);
            continue;
        }
        
        // Check player-asteroid collision
        if (checkCollision(player, asteroids[i])) {
            createExplosion(asteroids[i].x + asteroids[i].width / 2, 
                           asteroids[i].y + asteroids[i].height / 2, 
                           asteroids[i].color);
            returnAsteroid(asteroids[i]);
            asteroids.splice(i, 1);
            gameState.lives--;
            updateUI();
            
            if (gameState.lives <= 0) {
                gameOver();
                return;
            }
        }
    }
    
    // Update and draw particles - Optimized with limit
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw();
        
        if (particles[i].isDead()) {
            returnParticle(particles[i]);
            particles.splice(i, 1);
        }
    }
    
    requestAnimationFrame(gameLoop);
}

// Game Functions
function startGame() {
    gameState.running = true;
    gameState.score = 0;
    gameState.lives = 3;
    gameState.frameCount = 0;
    lastTime = performance.now();
    player.x = canvas.width / 2;
    player.y = canvas.height - 80;
    player.vx = 0;
    player.vy = 0;
    player.enginePower = 0;
    
    // Clear arrays
    bullets.length = 0;
    asteroids.length = 0;
    particles.length = 0;
    asteroidSpawnTimer = 0;
    asteroidSpawnRate = 120;
    
    // Initialize object pools if not done
    if (bulletPool.length === 0) {
        initObjectPools();
    }
    
    // Initialize visual effects
    initStarfield();
    initNebulas();
    
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    
    updateUI();
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState.running = false;
    
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('highScore', gameState.highScore);
        updateUI();
    }
    
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// Event Listeners
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// Initialize on load
initObjectPools();
