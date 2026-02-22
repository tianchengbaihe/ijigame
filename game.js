// 飞机射击游戏 - 斑鸠风格
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // 游戏状态
        this.state = 'menu';
        this.score = 0;
        this.energy = 0;
        this.lives = 3;
        this.playerColor = 'white';
        this.gameTime = 0;
        this.bossTimer = 0;
        this.bossActive = false;
        this.bigBossTriggered = false;
        this.boss = null;
        this.musicEnabled = true;

        // 玩家
        this.player = {
            x: 0,
            y: 0,
            width: 40,
            height: 50,
            speed: 300,
            fireRate: 0.12,
            damage: 1,
            fireCooldown: 0,
            invincible: 0
        };

        // 游戏对象
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.particles = [];
        this.stars = [];
        this.nebulae = [];
        this.cloudLayers = [];

        // 输入
        this.keys = {};

        // 计时
        this.lastTime = 0;
        this.spawnTimer = 0;

        // 音频上下文
        this.audioCtx = null;
        this.musicNodes = [];

        this.initStars();
        this.initNebulae();
        this.initClouds();
        this.bindControls();
        this.addMuteButton();
        this.loop(0);
    }

    resize() {
        const maxW = 450;
        const w = Math.min(window.innerWidth, maxW);
        const h = window.innerHeight * 0.9;
        this.canvas.width = w;
        this.canvas.height = h;
        this.width = w;
        this.height = h;
    }

    initStars() {
        this.stars = [];
        for (let i = 0; i < 120; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 2.5 + 0.3,
                speed: Math.random() * 150 + 40,
                brightness: Math.random(),
                twinkleSpeed: Math.random() * 3 + 1
            });
        }
    }

    initNebulae() {
        this.nebulae = [];
        const colors = ['rgba(50,80,120,0.05)', 'rgba(80,60,100,0.04)', 'rgba(60,70,130,0.03)'];
        for (let i = 0; i < 5; i++) {
            this.nebulae.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 150 + 100,
                color: colors[i % colors.length],
                speed: Math.random() * 20 + 5
            });
        }
    }

    initClouds() {
        this.cloudLayers = [];
        for (let i = 0; i < 3; i++) {
            const clouds = [];
            for (let j = 0; j < 4; j++) {
                clouds.push({
                    x: j * 200 + Math.random() * 100,
                    y: Math.random() * this.height * 0.6,
                    width: Math.random() * 100 + 80,
                    height: Math.random() * 40 + 20,
                    speed: 10 + i * 5,
                    opacity: 0.03 + i * 0.01
                });
            }
            this.cloudLayers.push(clouds);
        }
    }

    addMuteButton() {
        const muteBtn = document.createElement('button');
        muteBtn.id = 'muteBtn';
        muteBtn.innerHTML = '🔊';
        muteBtn.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 150;
            background: rgba(0,0,0,0.5);
            border: 2px solid rgba(255,255,255,0.3);
            border-radius: 8px;
            width: 40px;
            height: 40px;
            font-size: 18px;
            cursor: pointer;
        `;
        muteBtn.addEventListener('click', () => this.toggleMusic());
        muteBtn.addEventListener('touchstart', e => { e.preventDefault(); this.toggleMusic(); });
        document.getElementById('gameContainer').appendChild(muteBtn);
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        const btn = document.getElementById('muteBtn');
        btn.innerHTML = this.musicEnabled ? '🔊' : '🔇';
        if (!this.musicEnabled) {
            this.stopMusic();
        } else if (this.state === 'playing') {
            this.startMusic();
        }
    }

    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    }

    startMusic() {
        if (!this.musicEnabled || !this.audioCtx) return;

        this.stopMusic();

        // 斑鸠风格的紧张电子音乐
        const bpm = 140;
        const beatDuration = 60 / bpm;

        // Bass line
        const bassNotes = [55, 55, 73.42, 82.41]; // A1, A1, D2, E2
        let bassIndex = 0;

        const playBass = () => {
            if (!this.musicEnabled || this.state !== 'playing') return;

            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            const filter = this.audioCtx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.value = bassNotes[bassIndex % bassNotes.length];

            filter.type = 'lowpass';
            filter.frequency.value = 400;

            gain.gain.setValueAtTime(0.15, this.audioCtx.currentTime);
            gain.gain.exponentialDecayTo = 0.001;
            gain.gain.setTargetAtTime(0.001, this.audioCtx.currentTime, 0.1);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.audioCtx.destination);

            osc.start();
            osc.stop(this.audioCtx.currentTime + beatDuration * 0.9);

            this.musicNodes.push(osc);

            bassIndex++;
            setTimeout(playBass, beatDuration * 1000);
        };

        // Melody/arp
        const melodyNotes = [220, 261.63, 329.63, 261.63, 220, 196, 220, 261.63];
        let melodyIndex = 0;

        const playMelody = () => {
            if (!this.musicEnabled || this.state !== 'playing') return;

            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();

            osc.type = 'square';
            osc.frequency.value = melodyNotes[melodyIndex % melodyNotes.length];

            gain.gain.setValueAtTime(0.05, this.audioCtx.currentTime);
            gain.gain.setTargetAtTime(0.001, this.audioCtx.currentTime, 0.05);

            osc.connect(gain);
            gain.connect(this.audioCtx.destination);

            osc.start();
            osc.stop(this.audioCtx.currentTime + beatDuration * 0.4);

            this.musicNodes.push(osc);

            melodyIndex++;
            setTimeout(playMelody, beatDuration * 500);
        };

        // Hi-hat
        const playHiHat = () => {
            if (!this.musicEnabled || this.state !== 'playing') return;

            const bufferSize = this.audioCtx.sampleRate * 0.01;
            const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
            const data = buffer.getChannelData(0);

            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.audioCtx.createBufferSource();
            noise.buffer = buffer;

            const gain = this.audioCtx.createGain();
            const filter = this.audioCtx.createBiquadFilter();

            filter.type = 'highpass';
            filter.frequency.value = 7000;

            gain.gain.setValueAtTime(0.03, this.audioCtx.currentTime);
            gain.gain.setTargetAtTime(0.001, this.audioCtx.currentTime, 0.005);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.audioCtx.destination);

            noise.start();

            setTimeout(playHiHat, beatDuration * 250);
        };

        playBass();
        setTimeout(playMelody, beatDuration * 250);
        setTimeout(playHiHat, beatDuration * 125);
    }

    stopMusic() {
        this.musicNodes.forEach(node => {
            try { node.stop(); } catch(e) {}
        });
        this.musicNodes = [];
    }

    bindControls() {
        const bind = (id, key) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            const start = e => { e.preventDefault(); this.keys[key] = true; };
            const end = e => { e.preventDefault(); this.keys[key] = false; };
            btn.addEventListener('touchstart', start, { passive: false });
            btn.addEventListener('touchend', end, { passive: false });
            btn.addEventListener('mousedown', start);
            btn.addEventListener('mouseup', end);
            btn.addEventListener('mouseleave', end);
        };

        bind('btnLeft', 'left');
        bind('btnRight', 'right');
        bind('btnUp', 'up');
        bind('btnDown', 'down');
        bind('btnShoot', 'shoot');

        document.getElementById('btnColor').addEventListener('click', () => this.toggleColor());
        document.getElementById('btnColor').addEventListener('touchstart', e => { e.preventDefault(); this.toggleColor(); });

        document.getElementById('btnUltimate').addEventListener('click', () => this.useUltimate());
        document.getElementById('btnUltimate').addEventListener('touchstart', e => { e.preventDefault(); this.useUltimate(); });

        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('startBtn').addEventListener('touchstart', e => { e.preventDefault(); this.startGame(); });

        document.getElementById('restartBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('touchstart', e => { e.preventDefault(); this.startGame(); });

        // 键盘
        document.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd') this.keys.right = true;
            if (e.key === 'ArrowUp' || e.key === 'w') this.keys.up = true;
            if (e.key === 'ArrowDown' || e.key === 's') this.keys.down = true;
            if (e.key === ' ' || e.key === 'z') this.keys.shoot = true;
            if (e.key === 'x') this.toggleColor();
            if (e.key === 'c') this.useUltimate();
            if (e.key === 'm') this.toggleMusic();
        });

        document.addEventListener('keyup', e => {
            if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd') this.keys.right = false;
            if (e.key === 'ArrowUp' || e.key === 'w') this.keys.up = false;
            if (e.key === 'ArrowDown' || e.key === 's') this.keys.down = false;
            if (e.key === ' ' || e.key === 'z') this.keys.shoot = false;
        });
    }

    toggleColor() {
        this.playerColor = this.playerColor === 'white' ? 'black' : 'white';
        const btn = document.getElementById('btnColor');
        btn.textContent = this.playerColor === 'white' ? '白' : '黑';
        btn.style.background = this.playerColor === 'white' ? '#fff' : '#3366ff';
        btn.style.color = this.playerColor === 'white' ? '#000' : '#fff';
    }

    useUltimate() {
        if (this.energy < 100 || this.state !== 'playing') return;
        this.energy = 0;

        // 释放大量追踪子弹（像小鱼一样飞来飞去）
        const count = 24;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const speed = 200 + Math.random() * 100;
            this.bullets.push({
                x: this.player.x,
                y: this.player.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: this.playerColor,
                damage: this.player.damage * 1.5,
                type: 'homing',
                life: 3, // 3秒后消失
                size: 8
            });
        }
        
        this.updateUI();
    }

    startGame() {
        this.state = 'playing';
        this.score = 0;
        this.energy = 0;
        this.lives = 3;
        this.playerColor = 'white';
        this.gameTime = 0;
        this.bossTimer = 0;
        this.bossActive = false;
        this.bigBossTriggered = false;
        this.boss = null;

        this.player.x = this.width / 2;
        this.player.y = this.height - 100;
        this.player.invincible = 0;
        this.player.fireCooldown = 0;

        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.particles = [];
        this.spawnTimer = 0;

        document.getElementById('menu').style.display = 'none';
        document.getElementById('gameover').style.display = 'none';
        document.getElementById('btnColor').textContent = '白';
        document.getElementById('btnColor').style.background = '#fff';
        document.getElementById('btnColor').style.color = '#000';

        this.initAudio();
        this.startMusic();
        this.updateUI();
    }

    updateUI() {
        document.getElementById('scoreDisplay').textContent = this.score;
        document.getElementById('livesDisplay').textContent = '❤'.repeat(this.lives);
        document.getElementById('energyDisplay').style.width = this.energy + '%';

        const ultBtn = document.getElementById('btnUltimate');
        if (this.energy >= 100) {
            ultBtn.classList.add('ready');
        } else {
            ultBtn.classList.remove('ready');
        }
    }

    addParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 200,
                vy: (Math.random() - 0.5) * 200,
                life: 1,
                color: color
            });
        }
    }

    spawnEnemy() {
        const types = ['basic', 'basic', 'shooter', 'elite'];
        const type = types[Math.floor(Math.random() * types.length)];
        const color = Math.random() > 0.5 ? 'white' : 'black';

        const enemy = {
            x: Math.random() * (this.width - 60) + 30,
            y: -40,
            type,
            color,
            hp: type === 'basic' ? 1 : type === 'shooter' ? 2 : 4,
            maxHp: type === 'basic' ? 1 : type === 'shooter' ? 2 : 4,
            speed: type === 'basic' ? 80 : type === 'shooter' ? 60 : 40,
            fireTimer: Math.random() * 2,
            fireRate: type === 'basic' ? 2 : type === 'shooter' ? 1 : 0.5,
            bulletType: type === 'basic' ? 'straight' :
                       type === 'shooter' ? 'spread' :
                       type === 'elite' ? 'sine' : 'straight',
            width: type === 'elite' ? 50 : 35,
            height: type === 'elite' ? 50 : 35,
            angle: 0
        };

        this.enemies.push(enemy);
    }

    spawnBoss() {
        this.bossActive = true;
        const color = Math.random() > 0.5 ? 'white' : 'black';

        this.boss = {
            x: this.width / 2,
            y: -80,
            targetY: 100,
            color,
            hp: 50,
            maxHp: 50,
            speed: 50,
            fireTimer: 0,
            attackPattern: 0,
            patternTimer: 0,
            angle: 0,
            width: 120,
            height: 100,
            laserCharge: 0,
            laserActive: false,
            isBigBoss: false
        };

        this.addParticles(this.boss.x, this.boss.y, color, 30);
    }
    
    // 检查是否触发大Boss（2万分）
    checkBigBoss() {
        if (this.score >= 20000 && !this.bigBossTriggered) {
            this.bigBossTriggered = true;
            this.spawnBigBoss();
        }
    }
    
    spawnBigBoss() {
        // 清除所有小怪和普通Boss
        this.enemies = [];
        if (this.boss) {
            this.scene && this.scene.remove && this.scene.remove(this.boss);
        }
        
        this.bossActive = true;
        const color = Math.random() > 0.5 ? 'white' : 'black';
        
        this.boss = {
            x: this.width / 2,
            y: -120,
            targetY: 120,
            color,
            hp: 300,  // 血量很厚
            maxHp: 300,
            speed: 30,
            fireTimer: 0,
            attackPattern: 0,
            patternTimer: 0,
            angle: 0,
            width: 180,
            height: 150,
            laserCharge: 0,
            laserActive: false,
            isBigBoss: true,  // 标记为大Boss
            phase: 1  // 阶段
        };
        
        // 切换到大Boss BGM
        if (this.musicEnabled) {
            this.stopMusic();
            this.playBigBossMusic();
        }
        
        this.addParticles(this.boss.x, this.boss.y, color, 50);
    }
    
    playBigBossMusic() {
        // 更紧张的BGM - 更快节奏
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        const playNote = (freq, time, dur, vol = 0.1) => {
            if (!this.musicEnabled) return;
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(vol, time);
            gain.gain.linearRampToValueAtTime(0, time + dur);
            osc.start(time);
            osc.stop(time + dur);
            this.musicNodes.push({ osc, gain });
        };
        
        // 更紧张的旋律
        const bass = [82, 82, 98, 98, 110, 110, 73, 73];
        const melody = [330, 392, 440, 523, 440, 392, 330, 294];
        
        let noteIdx = 0;
        const bpm = 160; // 更快
        const beatDur = 60 / bpm;
        
        const playLoop = () => {
            if (!this.boss || !this.boss.isBigBoss || !this.musicEnabled) return;
            
            const time = this.audioCtx.currentTime;
            const beat = Math.floor(time / beatDur);
            const newIdx = beat % bass.length;
            
            if (newIdx !== noteIdx) {
                noteIdx = newIdx;
                playNote(bass[noteIdx], time, beatDur * 0.7, 0.08);
                playNote(melody[noteIdx], time, beatDur * 0.5, 0.05);
            }
            
            if (this.boss && this.boss.isBigBoss && this.musicEnabled) {
                setTimeout(playLoop, 50);
            }
        };
        
        playLoop();
    }

    fireBossBullet(type, x, y, color) {
        const bullets = [];

        switch(type) {
            case 'spread':
                for (let i = -2; i <= 2; i++) {
                    bullets.push({
                        x, y,
                        vx: i * 50,
                        vy: 120,
                        color,
                        type: 'straight'
                    });
                }
                break;

            case 'homing':
                for (let i = 0; i < 3; i++) {
                    bullets.push({
                        x: x + (i - 1) * 20,
                        y,
                        vx: 0,
                        vy: 80,
                        color,
                        type: 'homing',
                        homingStrength: 30
                    });
                }
                break;

            case 'spiral':
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * Math.PI * 2 + this.boss.angle;
                    bullets.push({
                        x, y,
                        vx: Math.cos(angle) * 100,
                        vy: Math.sin(angle) * 100 + 80,
                        color,
                        type: 'spiral'
                    });
                }
                this.boss.angle += 0.3;
                break;

            case 'laser':
                this.boss.laserCharge = 1;
                setTimeout(() => {
                    if (this.boss) {
                        this.boss.laserActive = true;
                        setTimeout(() => {
                            if (this.boss) {
                                this.boss.laserActive = false;
                                this.boss.laserCharge = 0;
                            }
                        }, 500);
                    }
                }, 800);
                break;
        }

        this.enemyBullets.push(...bullets);
    }

    updateBoss(dt) {
        if (!this.boss) return;

        // 入场
        if (this.boss.y < this.boss.targetY) {
            this.boss.y += 100 * dt;
        } else {
            // 左右移动
            this.boss.x += Math.sin(this.gameTime * 0.5) * 50 * dt;
            this.boss.x = Math.max(60, Math.min(this.width - 60, this.boss.x));
        }

        // 攻击模式
        this.boss.fireTimer -= dt;
        this.boss.patternTimer -= dt;

        if (this.boss.patternTimer <= 0) {
            this.boss.attackPattern = (this.boss.attackPattern + 1) % 4;
            this.boss.patternTimer = 5;
        }

        if (this.boss.fireTimer <= 0) {
            switch(this.boss.attackPattern) {
                case 0:
                    this.fireBossBullet('spread', this.boss.x, this.boss.y + 50, this.boss.color);
                    this.boss.fireTimer = 0.8;
                    break;
                case 1:
                    this.fireBossBullet('homing', this.boss.x, this.boss.y + 50, this.boss.color);
                    this.boss.fireTimer = 1.5;
                    break;
                case 2:
                    this.fireBossBullet('spiral', this.boss.x, this.boss.y + 30, this.boss.color);
                    this.boss.fireTimer = 0.5;
                    break;
                case 3:
                    if (!this.boss.laserCharge && !this.boss.laserActive) {
                        this.fireBossBullet('laser', this.boss.x, this.boss.y + 50, this.boss.color);
                    }
                    this.boss.fireTimer = 3;
                    break;
            }
        }

        // 激光伤害
        if (this.boss.laserActive && this.player.invincible <= 0) {
            const laserWidth = 15;
            if (Math.abs(this.player.x - this.boss.x) < laserWidth &&
                this.player.y < this.boss.y + 50 && this.player.y > this.boss.y - 200) {
                if (this.boss.color !== this.playerColor) {
                    this.lives--;
                    this.player.invincible = 2;
                    this.addParticles(this.player.x, this.player.y, this.playerColor, 10);
                } else {
                    this.energy = Math.min(100, this.energy + 15);
                }
                this.updateUI();
            }
        }

        // Boss死亡
        if (this.boss.hp <= 0) {
            this.addParticles(this.boss.x, this.boss.y, this.boss.color, 50);
            this.score += 2000;
            this.bossActive = false;
            this.boss = null;
            this.bossTimer = 0;
            this.updateUI();
        }
    }

    loop(time) {
        const dt = Math.min((time - this.lastTime) / 1000, 0.05);
        this.lastTime = time;

        this.update(dt);
        this.render();

        requestAnimationFrame(t => this.loop(t));
    }

    update(dt) {
        // 星空闪烁
        this.stars.forEach(s => {
            s.brightness += Math.sin(Date.now() * 0.001 * s.twinkleSpeed) * 0.02;
            s.brightness = Math.max(0.3, Math.min(1, s.brightness));
        });

        // 星云移动
        this.nebulae.forEach(n => {
            n.y += n.speed * dt;
            if (n.y > this.height + n.size) {
                n.y = -n.size;
                n.x = Math.random() * this.width;
            }
        });

        // 云层移动
        this.cloudLayers.forEach(layer => {
            layer.forEach(cloud => {
                cloud.y += cloud.speed * dt;
                if (cloud.y > this.height) {
                    cloud.y = -cloud.height;
                    cloud.x = Math.random() * this.width;
                }
            });
        });

        // 星空移动
        this.stars.forEach(s => {
            s.y += s.speed * dt;
            if (s.y > this.height) {
                s.y = 0;
                s.x = Math.random() * this.width;
            }
        });

        if (this.state !== 'playing') return;

        this.gameTime += dt;

        // Boss生成
        if (!this.bossActive) {
            this.bossTimer += dt;
            if (this.bossTimer >= 30) {
                this.spawnBoss();
            }
        }

        // Boss更新
        if (this.bossActive && this.boss) {
            this.updateBoss(dt);
        }

        // 玩家移动
        if (this.keys.left) this.player.x -= this.player.speed * dt;
        if (this.keys.right) this.player.x += this.player.speed * dt;
        if (this.keys.up) this.player.y -= this.player.speed * dt;
        if (this.keys.down) this.player.y += this.player.speed * dt;

        this.player.x = Math.max(20, Math.min(this.width - 20, this.player.x));
        this.player.y = Math.max(50, Math.min(this.height - 50, this.player.y));

        // 射击
        this.player.fireCooldown -= dt;
        if (this.keys.shoot && this.player.fireCooldown <= 0) {
            this.bullets.push({
                x: this.player.x,
                y: this.player.y - 25,
                vy: -500,
                color: this.playerColor,
                damage: this.player.damage
            });
            this.player.fireCooldown = this.player.fireRate;
        }

        // 生成敌人（Boss战时减少）
        if (!this.bossActive) {
            this.spawnTimer += dt;
            if (this.spawnTimer > 1.5) {
                this.spawnEnemy();
                this.spawnTimer = 0;
            }
        }

        // 更新敌人
        this.enemies = this.enemies.filter(e => {
            e.y += e.speed * dt;
            e.angle += dt * 2;

            e.fireTimer -= dt;
            if (e.fireTimer <= 0) {
                this.fireEnemyBullet(e);
                e.fireTimer = e.fireRate;
            }

            return e.y < this.height + 50 && e.hp > 0;
        });

        // 更新玩家子弹
        this.bullets = this.bullets.filter(b => {
            // 追踪弹逻辑
            if (b.type === 'homing') {
                b.life -= dt;
                if (b.life <= 0) return false;
                
                // 找最近的敌人或Boss追踪
                let target = null;
                let minDist = 300;
                
                for (let e of this.enemies) {
                    const dx = e.x - b.x;
                    const dy = e.y - b.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if (dist < minDist) {
                        minDist = dist;
                        target = e;
                    }
                }
                
                if (this.boss) {
                    const dx = this.boss.x - b.x;
                    const dy = this.boss.y - b.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if (dist < minDist) {
                        target = this.boss;
                    }
                }
                
                if (target) {
                    const dx = target.x - b.x;
                    const dy = target.y - b.y;
                    const angle = Math.atan2(dy, dx);
                    const speed = Math.sqrt(b.vx*b.vx + b.vy*b.vy);
                    // 缓慢转向
                    const targetVx = Math.cos(angle) * speed;
                    const targetVy = Math.sin(angle) * speed;
                    b.vx += (targetVx - b.vx) * 3 * dt;
                    b.vy += (targetVy - b.vy) * 3 * dt;
                }
                
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                
                // 边界检查
                if (b.x < -20 || b.x > this.width + 20 || b.y < -20 || b.y > this.height + 20) {
                    return false;
                }
            } else {
                b.y += b.vy * dt;
            }

            // 碰撞敌人
            for (let e of this.enemies) {
                const dx = b.x - e.x;
                const dy = b.y - e.y;
                if (Math.abs(dx) < e.width/2 && Math.abs(dy) < e.height/2) {
                    let dmg = b.damage;
                    if (b.color !== e.color) dmg *= 2;
                    else dmg *= 0.5;
                    e.hp -= dmg;
                    this.addParticles(b.x, b.y, b.color, 3);
                    if (e.hp <= 0) {
                        this.score += e.type === 'basic' ? 100 : e.type === 'shooter' ? 200 : 500;
                        this.addParticles(e.x, e.y, e.color, 10);
                        this.checkBigBoss();
                        this.updateUI();
                    }
                    return false;
                }
            }

            // 碰撞Boss
            if (this.boss) {
                const dx = b.x - this.boss.x;
                const dy = b.y - this.boss.y;
                if (Math.abs(dx) < this.boss.width/2 && Math.abs(dy) < this.boss.height/2) {
                    let dmg = b.damage;
                    if (b.color !== this.boss.color) dmg *= 2;
                    else dmg *= 0.5;
                    this.boss.hp -= dmg;
                    this.addParticles(b.x, b.y, b.color, 3);
                    this.updateUI();
                    return false;
                }
            }

            return b.y > -10 && b.y < this.height + 10;
        });

        // 更新敌人子弹
        this.enemyBullets = this.enemyBullets.filter(b => {
            // 不同子弹类型的移动逻辑
            switch(b.type) {
                case 'straight':
                    b.y += b.vy * dt;
                    if (b.vx) b.x += b.vx * dt;
                    break;
                case 'sine':
                    b.y += b.vy * dt;
                    b.sineAngle = (b.sineAngle || 0) + dt * 5;
                    b.x += Math.sin(b.sineAngle) * 100 * dt;
                    break;
                case 'homing':
                    if (this.player.invincible <= 0) {
                        const dx = this.player.x - b.x;
                        const dy = this.player.y - b.y;
                        const dist = Math.sqrt(dx*dx + dy*dy);
                        if (dist > 0) {
                            b.vx += (dx / dist) * b.homingStrength * dt;
                            b.vy += (dy / dist) * b.homingStrength * dt;
                        }
                    }
                    // 限制速度
                    const speed = Math.sqrt(b.vx*b.vx + b.vy*b.vy);
                    if (speed > 150) {
                        b.vx = (b.vx / speed) * 150;
                        b.vy = (b.vy / speed) * 150;
                    }
                    b.x += b.vx * dt;
                    b.y += b.vy * dt;
                    break;
                case 'spiral':
                    b.spiralAngle = (b.spiralAngle || 0) + dt * 3;
                    b.x += Math.cos(b.spiralAngle) * 80 * dt;
                    b.y += (b.vy || 80) * dt;  // 确保 vy 有值
                    break;
            }

            // 碰撞玩家
            if (this.player.invincible <= 0) {
                const dx = b.x - this.player.x;
                const dy = b.y - this.player.y;
                if (Math.abs(dx) < 20 && Math.abs(dy) < 25) {
                    if (b.color !== this.playerColor) {
                        this.lives--;
                        this.player.invincible = 2;
                        this.addParticles(this.player.x, this.player.y, this.playerColor, 10);
                    } else {
                        this.energy = Math.min(100, this.energy + 10);
                    }
                    this.updateUI();

                    if (this.lives <= 0) {
                        this.state = 'gameover';
                        this.stopMusic();
                        document.getElementById('finalScore').textContent = '得分: ' + this.score;
                        document.getElementById('gameover').style.display = 'flex';
                    }
                    return false;
                }
            }

            // 边界检测 - 确保坐标有效
            if (isNaN(b.x) || isNaN(b.y)) return false;
            // 更严格的边界检测
            const margin = 100;
            return b.y < this.height + margin && b.y > -margin && b.x > -margin && b.x < this.width + margin;
        });

        // 更新粒子
        this.particles = this.particles.filter(p => {
            if (isNaN(p.x) || isNaN(p.y)) return false;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 2;
            return p.life > 0;
        });
        
        // 清理玩家子弹
        this.bullets = this.bullets.filter(b => {
            if (isNaN(b.x) || isNaN(b.y)) return false;
            if (b.type === 'homing' && b.life <= 0) return false;
            if (b.y < -20 || b.y > this.height + 20 || b.x < -20 || b.x > this.width + 20) return false;
            return true;
        });

        if (this.player.invincible > 0) {
            this.player.invincible -= dt;
        }
    }

    fireEnemyBullet(enemy) {
        const bullet = {
            x: enemy.x,
            y: enemy.y + 20,
            vy: 120,
            vx: 0,
            color: enemy.color,
            type: enemy.bulletType || 'straight'
        };

        switch(enemy.bulletType) {
            case 'spread':
                const bullets = [];
                for (let i = -1; i <= 1; i++) {
                    bullets.push({
                        ...bullet,
                        vx: i * 40,
                        x: enemy.x + i * 5
                    });
                }
                this.enemyBullets.push(...bullets);
                return;
        }

        this.enemyBullets.push(bullet);
    }

    render() {
        const ctx = this.ctx;

        // 渐变背景
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0a0a2a');
        gradient.addColorStop(0.5, '#0f0f25');
        gradient.addColorStop(1, '#050515');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // 星云
        this.nebulae.forEach(n => {
            if (isNaN(n.x) || isNaN(n.y) || isNaN(n.size)) return;
            ctx.fillStyle = n.color;
            ctx.beginPath();
            ctx.ellipse(n.x, n.y, Math.max(1, n.size), Math.max(1, n.size * 0.6), 0, 0, Math.PI * 2);
            ctx.fill();
        });

        // 云层
        this.cloudLayers.forEach(layer => {
            layer.forEach(cloud => {
                if (isNaN(cloud.x) || isNaN(cloud.y) || isNaN(cloud.width) || isNaN(cloud.height)) return;
                const opacity = cloud.opacity || 0.03;
                ctx.fillStyle = `rgba(100, 100, 150, ${opacity})`;
                ctx.beginPath();
                ctx.ellipse(cloud.x, cloud.y, Math.max(1, cloud.width), Math.max(1, cloud.height), 0, 0, Math.PI * 2);
                ctx.fill();
            });
        });

        // 星空
        this.stars.forEach(s => {
            ctx.globalAlpha = s.brightness * 0.8;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        if (this.state === 'playing') {
            // 敌人
            this.enemies.forEach(e => {
                ctx.save();
                ctx.translate(e.x, e.y);

                const fill = e.color === 'white' ? '#ffffff' : '#3366ff';
                const stroke = e.color === 'white' ? '#aaaaaa' : '#1144aa';

                ctx.fillStyle = fill;
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 2;

                this.drawEnemyShip(ctx, e.type, fill, stroke);

                ctx.restore();
            });

            // Boss
            if (this.boss) {
                this.drawBoss(ctx);
            }

            // 玩家
            if (this.player.invincible <= 0 || Math.floor(this.player.invincible * 10) % 2 === 0) {
                ctx.save();
                ctx.translate(this.player.x, this.player.y);

                const fill = this.playerColor === 'white' ? '#ffffff' : '#3366ff';
                const stroke = this.playerColor === 'white' ? '#cccccc' : '#2255cc';

                ctx.fillStyle = fill;
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 2;

                // 机身
                ctx.beginPath();
                ctx.moveTo(0, -25);
                ctx.lineTo(-12, 10);
                ctx.lineTo(-5, 10);
                ctx.lineTo(-5, 20);
                ctx.lineTo(5, 20);
                ctx.lineTo(5, 10);
                ctx.lineTo(12, 10);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 机翼
                ctx.beginPath();
                ctx.moveTo(-8, 0);
                ctx.lineTo(-25, 15);
                ctx.lineTo(-8, 12);
                ctx.closePath();
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(8, 0);
                ctx.lineTo(25, 15);
                ctx.lineTo(8, 12);
                ctx.closePath();
                ctx.fill();

                // 引擎火焰
                ctx.fillStyle = this.playerColor === 'white' ? '#ffaa00' : '#00aaff';
                ctx.beginPath();
                ctx.moveTo(-3, 20);
                ctx.lineTo(0, 25 + Math.random() * 10);
                ctx.lineTo(3, 20);
                ctx.closePath();
                ctx.fill();

                ctx.restore();
            }

            // 玩家子弹
            this.bullets.forEach(b => {
                if (isNaN(b.x) || isNaN(b.y)) return;
                ctx.fillStyle = b.color === 'white' ? '#ffffff' : '#3366ff';
                ctx.shadowColor = b.color === 'white' ? '#ffffff' : '#3366ff';
                ctx.shadowBlur = 10;
                
                if (b.type === 'homing') {
                    // 追踪弹画大圆形
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, b.size || 6, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.ellipse(b.x, b.y, 4, 10, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
            });

            // 敌人子弹
            this.enemyBullets.forEach(b => {
                if (isNaN(b.x) || isNaN(b.y)) return;
                ctx.fillStyle = b.color === 'white' ? '#ffffff' : '#3366ff';
                ctx.shadowColor = b.color === 'white' ? '#ffffff' : '#3366ff';
                ctx.shadowBlur = 8;

                if (b.type === 'spiral') {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(b.spiralAngle || 0);
                    ctx.beginPath();
                    ctx.moveTo(0, -6);
                    ctx.lineTo(-4, 4);
                    ctx.lineTo(4, 4);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
            });

            // 粒子
            this.particles.forEach(p => {
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color === 'white' ? '#ffffff' : '#3366ff';
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
        }
    }

    drawEnemyShip(ctx, type, fill, stroke) {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;

        switch(type) {
            case 'basic':
                // 三角形战斗机
                ctx.beginPath();
                ctx.moveTo(0, -18);
                ctx.lineTo(-15, 15);
                ctx.lineTo(-5, 12);
                ctx.lineTo(-5, 18);
                ctx.lineTo(5, 18);
                ctx.lineTo(5, 12);
                ctx.lineTo(15, 15);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 机翼细节
                ctx.fillStyle = stroke;
                ctx.beginPath();
                ctx.moveTo(-12, 8);
                ctx.lineTo(-18, 14);
                ctx.lineTo(-10, 12);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(12, 8);
                ctx.lineTo(18, 14);
                ctx.lineTo(10, 12);
                ctx.closePath();
                ctx.fill();

                // 驾驶舱
                ctx.fillStyle = fill === '#ffffff' ? '#aaccff' : '#224488';
                ctx.beginPath();
                ctx.ellipse(0, -5, 4, 6, 0, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'shooter':
                // 菱形重装机
                ctx.beginPath();
                ctx.moveTo(0, -20);
                ctx.lineTo(-18, 0);
                ctx.lineTo(-12, 0);
                ctx.lineTo(0, 20);
                ctx.lineTo(12, 0);
                ctx.lineTo(18, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 装甲板
                ctx.fillStyle = stroke;
                ctx.beginPath();
                ctx.moveTo(-8, -5);
                ctx.lineTo(-14, 0);
                ctx.lineTo(-8, 5);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(8, -5);
                ctx.lineTo(14, 0);
                ctx.lineTo(8, 5);
                ctx.closePath();
                ctx.fill();

                // 引擎口
                ctx.fillStyle = fill === '#ffffff' ? '#ff6600' : '#ff3300';
                ctx.beginPath();
                ctx.arc(-6, 8, 3, 0, Math.PI * 2);
                ctx.arc(6, 8, 3, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'elite':
                // 六边形精英机
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = i * Math.PI / 3;
                    const r = i % 2 === 0 ? 22 : 18;
                    const px = Math.cos(a) * r;
                    const py = Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 内部装饰
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 1;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = i * Math.PI / 3;
                    ctx.moveTo(0, 0);
                    ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
                }
                ctx.stroke();

                // 核心
                ctx.fillStyle = fill === '#ffffff' ? '#aaddff' : '#2255aa';
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }

    drawBoss(ctx) {
        const boss = this.boss;
        if (!boss) return;
        
        ctx.save();
        ctx.translate(boss.x, boss.y);

        const fill = boss.color === 'white' ? '#ffffff' : '#3366ff';
        const stroke = boss.color === 'white' ? '#9999aa' : '#2244aa';
        const scale = boss.isBigBoss ? 1.4 : 1;
        ctx.scale(scale, scale);

        // 激光预警
        if (boss.laserCharge > 0) {
            ctx.fillStyle = `rgba(255, 0, 0, ${boss.laserCharge * 0.3})`;
            ctx.fillRect(-15, -180, 30, 230);
        }

        // 激光
        if (boss.laserActive) {
            ctx.fillStyle = boss.color === 'white' ?
                'rgba(255, 100, 100, 0.9)' :
                'rgba(100, 100, 255, 0.9)';
            ctx.shadowColor = boss.color === 'white' ? '#ff0000' : '#0000ff';
            ctx.shadowBlur = 20;
            ctx.fillRect(-8, -180, 16, 230);
            ctx.shadowBlur = 0;
        }
        
        // 大Boss特殊造型
        if (boss.isBigBoss) {
            ctx.fillStyle = fill;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 4;
            
            // 外环（八边形）
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4 + (boss.angle || 0) * 0.5;
                const r = 50;
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            // 内环
            ctx.beginPath();
            ctx.arc(0, 0, 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // 核心（脉动）
            const coreSize = 18 + Math.sin((this.gameTime || 0) * 5) * 4;
            ctx.fillStyle = boss.color === 'white' ? '#aaddff' : '#4466dd';
            ctx.beginPath();
            ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
            ctx.fill();
            
            // 触手/机翼
            for (let i = 0; i < 6; i++) {
                const a = i * Math.PI / 3 + (boss.angle || 0);
                ctx.save();
                ctx.rotate(a);
                ctx.fillStyle = fill;
                ctx.beginPath();
                ctx.moveTo(32, 0);
                ctx.lineTo(60, -8);
                ctx.lineTo(65, 0);
                ctx.lineTo(60, 8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
            
            // 眼睛
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.arc(-10, -6, 4, 0, Math.PI * 2);
            ctx.arc(10, -6, 4, 0, Math.PI * 2);
            ctx.fill();
            
            boss.angle = (boss.angle || 0) + 0.01;
        } else {
            // 普通Boss造型
            ctx.fillStyle = fill;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.arc(0, 0, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = boss.color === 'white' ? '#aaddff' : '#2244aa';
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = fill;
            // 上装甲
            ctx.beginPath();
            ctx.moveTo(-30, -20);
            ctx.lineTo(-20, -35);
            ctx.lineTo(20, -35);
            ctx.lineTo(30, -20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 下装甲
            ctx.beginPath();
            ctx.moveTo(-30, 20);
            ctx.lineTo(-20, 35);
            ctx.lineTo(20, 35);
            ctx.lineTo(30, 20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 机翼
            ctx.beginPath();
            ctx.moveTo(-30, 0);
            ctx.lineTo(-55, -15);
            ctx.lineTo(-50, 10);
            ctx.lineTo(-30, 15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(30, 0);
            ctx.lineTo(55, -15);
            ctx.lineTo(50, 10);
            ctx.lineTo(30, 15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 引擎火焰
            ctx.fillStyle = '#ffaa00';
            const flameLen = 10 + Math.random() * 8;
            ctx.beginPath();
            ctx.moveTo(-50, 0);
            ctx.lineTo(-45, -flameLen);
            ctx.lineTo(-40, 0);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(40, 0);
            ctx.lineTo(45, -flameLen);
            ctx.lineTo(50, 0);
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();

        // Boss血条
        const barWidth = boss.isBigBoss ? 250 : 180;
        const barHeight = boss.isBigBoss ? 14 : 10;
        const barX = (this.width - barWidth) / 2;
        const barY = 25;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        const hpPercent = boss.hp / boss.maxHp;
        const hpColor = hpPercent > 0.5 ? '#00ff00' : hpPercent > 0.25 ? '#ffff00' : '#ff0000';
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        // Boss名称
        ctx.fillStyle = boss.isBigBoss ? '#ff0000' : '#fff';
        ctx.font = boss.isBigBoss ? 'bold 16px sans-serif' : 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(boss.isBigBoss ? '★★★ BIG BOSS ★★★' : 'BOSS', this.width / 2, barY - 5);
    }
}

window.onload = () => new Game();
