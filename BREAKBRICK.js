// ════════════════════════════════════════════════════
//  BREAKBRICK - VS Code + Live Server 실행용
//  배경음악: 로컬 mp3 파일 (같은 폴더에 위치)
//  효과음: p5.sound 오실레이터
// ════════════════════════════════════════════════════

// ── 공 ──────────────────────────────────────────────
let xPos, xDir;
let yPos, yDir;
let diam;
let speed;

// ── 패드 ────────────────────────────────────────────
let padX;
let padWidth;

// ── 벽돌 ────────────────────────────────────────────
let bricks = [];
let ROWS = 8;
let COLS = 6;
let rowOffsets = [0, 50, 0, 50, 0, 50, 0, 50];

// ── 점수 / 레벨 ──────────────────────────────────────
let score;
let level;

// ── 파티클 ───────────────────────────────────────────
let particles = [];

// ── 벽돌 크기 ────────────────────────────────────────
let brickW = 80;
let brickH = 28;
let brickGap = 5;

// ── 레벨별 색상 팔레트 ───────────────────────────────
let levelColors = [
  [[255,100,100],[255,160,80],[255,220,60],[80,220,120],[80,160,255],[200,100,255]],
  [[255,60,60],[255,120,40],[255,200,20],[40,200,80],[40,120,220],[160,60,220]],
  [[255,20,80],[255,80,0],[255,180,0],[0,200,120],[0,100,255],[180,0,255]],
];

let ballColors = [
  [255, 240, 80],
  [80, 220, 255],
  [255, 100, 200],
];

let padColors = [
  [80, 200, 255],
  [100, 255, 160],
  [255, 150, 80],
];

// ── 별빛 ─────────────────────────────────────────────
let stars = [];
let shootingStars = [];

// ── 사운드 ───────────────────────────────────────────
// 배경음악: 로컬 mp3 파일 7곡 (레벨마다 순환)
// 효과음: 오실레이터 방식
let bgTracks = [];
let currentTrack = null;
let hitSound;
let hitEnv;
let soundStarted = false;

// ── 게임 상태 ─────────────────────────────────────────
let gameState = 'start';


// ════════════════════════════════════════════════════
//  preload()
//  배경음악 7곡 로컬 mp3 로드
//  로드 실패해도 게임은 정상 실행 (null 처리)
// ════════════════════════════════════════════════════
function preload() {
  // 로드 성공 시 배열에 저장, 실패 시 null → playBgTrack에서 건너뜀
  let trackFiles = [
    '별하늘.mp3',
    'outerplanet.mp3',
    'Apocalypse.mp3',
    '아포칼립스 세상 속 홀로.mp3',
    '우거진 풀숲.mp3',
    '우거진 풀숲 2.mp3',
    '우거진 풀숲 3.mp3',
  ];

  let i = 0;
  while (i < trackFiles.length) {
    bgTracks.push(null); // 먼저 null로 자리 잡기
    i++;
  }

  i = 0;
  while (i < trackFiles.length) {
    let idx = i; // 클로저 캡처용
    bgTracks[idx] = loadSound(
      trackFiles[idx],
      function() {}, // 성공 콜백 (아무것도 안 해도 됨)
      function() { bgTracks[idx] = null; } // 실패 시 null로 설정
    );
    i++;
  }
}


// ════════════════════════════════════════════════════
//  playBgTrack()
//  현재 곡 정지 후 지정 인덱스 곡 루프 재생
//  null인 곡(로드 실패)은 건너뜀
// ════════════════════════════════════════════════════
function playBgTrack(index) {
  // 현재 재생 중인 곡 정지
  if (currentTrack !== null && bgTracks[currentTrack] !== null && bgTracks[currentTrack].isPlaying()) {
    bgTracks[currentTrack].stop();
  }

  // null 아닌 곡 찾을 때까지 순환
  let tried = 0;
  while (tried < bgTracks.length) {
    let candidate = (index + tried) % bgTracks.length;
    if (bgTracks[candidate] !== null) {
      currentTrack = candidate;
      bgTracks[currentTrack].setVolume(0.5);
      bgTracks[currentTrack].loop();
      return;
    }
    tried++;
  }
  // 재생 가능한 곡이 하나도 없으면 그냥 종료
}


// ════════════════════════════════════════════════════
//  setup()
//  오실레이터·엔벨로프를 여기서 생성
//  → p5.sound AudioContext가 준비된 후 실행되므로 undefined 방지
// ════════════════════════════════════════════════════
function setup() {
  createCanvas(600, 600);

  // 효과음 오실레이터 생성
  hitSound = new p5.Oscillator('square');
  hitSound.freq(440);
  hitSound.amp(0);
  hitSound.start();

  hitEnv = new p5.Envelope();
  hitEnv.setADSR(0.001, 0.1, 0, 0.1);
  hitEnv.setRange(0.4, 0);

  variableInitialization();
}


// ════════════════════════════════════════════════════
//  mousePressed()
// ════════════════════════════════════════════════════
function mousePressed() {
  if (gameState === 'start') {
    gameState = 'playing';
    userStartAudio();
    soundStarted = true;
    playBgTrack(0); // 시작 클릭과 동시에 첫 번째 곡 재생
    return;
  }

  if (!soundStarted) {
    userStartAudio();
    soundStarted = true;
    playBgTrack(0);
  }
}


// ════════════════════════════════════════════════════
//  drawStartScreen()
// ════════════════════════════════════════════════════
function drawStartScreen() {
  background(15, 10, 35);
  drawStarfield();

  noStroke();
  fill(80, 160, 255, 40);
  textSize(68);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  text("BREAKOUT", width / 2 + 3, height / 2 - 110 + 3);

  fill(200, 220, 255);
  textSize(64);
  text("BREAKOUT", width / 2, height / 2 - 110);

  fill(140, 180, 255, 200);
  textSize(16);
  textStyle(NORMAL);
  text("별이 쏟아지는 밤, 벽돌을 깨며 나아가세요", width / 2, height / 2 - 58);

  stroke(80, 120, 255, 120);
  strokeWeight(1);
  line(width / 2 - 180, height / 2 - 38, width / 2 + 180, height / 2 - 38);

  noStroke();
  fill(180, 200, 255, 200);
  textSize(15);
  text("마우스를 따라 패드가 움직여요", width / 2, height / 2);
  text("벽돌을 다 깨면 다음 단계로 넘어가요 ✦", width / 2, height / 2 + 28);

  if (frameCount % 60 < 40) {
    fill(255, 220, 80);
    textSize(20);
    textStyle(BOLD);
    text("아무 곳이나 눌러서 시작해요", width / 2, height / 2 + 100);
  }

  noStroke();
  fill(100, 120, 180, 160);
  textSize(12);
  textStyle(NORMAL);
  text("made with  p5.js", width / 2, height / 2 + 160);
}


// ════════════════════════════════════════════════════
//  draw()
// ════════════════════════════════════════════════════
function draw() {
  if (gameState === 'start') {
    drawStartScreen();
    return;
  }

  background(15, 10, 35);
  drawStarfield();
  bricksDrawing();
  particlesUpdate();
  ballDrawingMovement();
  padDrawingMovement();
  ballBouncing();
  bricksBallCollision();
  drawHUD();
}


// ════════════════════════════════════════════════════
//  별빛 / 별똥별
// ════════════════════════════════════════════════════
function initStars() {
  stars = [];
  let i = 0;
  while (i < 60) {
    stars.push({
      x: int(random(width)),
      y: int(random(height)),
      s: random(1, 3),
      br: random(100, 255),
      speed: random(0.5, 2)
    });
    i++;
  }
}

function spawnShootingStar() {
  shootingStars.push({
    x: random(width),
    y: 0,
    dx: random(-5, -2),
    dy: random(5, 8),
    s: random(2, 4)
  });
}

function drawStarfield() {
  let i = 0;
  while (i < stars.length) {
    stars[i].br += stars[i].speed;
    if (stars[i].br > 255 || stars[i].br < 100) {
      stars[i].speed *= -1;
    }
    fill(stars[i].br, stars[i].br, 255, 150);
    noStroke();
    ellipse(stars[i].x, stars[i].y, stars[i].s, stars[i].s);
    i++;
  }

  for (let j = shootingStars.length - 1; j >= 0; j--) {
    let s = shootingStars[j];
    fill(255, 255, 200);
    noStroke();
    ellipse(s.x, s.y, s.s, s.s);
    stroke(255, 255, 200, 150);
    line(s.x, s.y, s.x - s.dx * 3, s.y - s.dy * 3);
    s.x += s.dx;
    s.y += s.dy;
    if (s.x < 0 || s.y > height) {
      shootingStars.splice(j, 1);
    }
  }

  if (random(100) < 1) {
    spawnShootingStar();
  }
}


// ════════════════════════════════════════════════════
//  bricksDrawing()
// ════════════════════════════════════════════════════
function bricksDrawing() {
  let palette = levelColors[(level - 1) % levelColors.length];

  let row = 0;
  while (row < ROWS) {
    let col = 0;
    while (col < COLS) {
      if (bricks[row][col] === 1) {
        let bx = rowOffsets[row] + col * (brickW + brickGap);
        let by = 60 + row * (brickH + brickGap);
        let c = palette[col % palette.length];

        noStroke();
        fill(c[0], c[1], c[2], 60);
        rect(bx - 3, by - 3, brickW + 6, brickH + 6, 5);

        fill(c[0], c[1], c[2]);
        stroke(255, 255, 255, 80);
        strokeWeight(1);
        rect(bx, by, brickW, brickH, 4);

        noStroke();
        fill(255, 255, 255, 60);
        rect(bx + 4, by + 3, brickW - 8, 4, 2);
      }
      col++;
    }
    row++;
  }
}


// ════════════════════════════════════════════════════
//  bricksBallCollision()
// ════════════════════════════════════════════════════
function bricksBallCollision() {
  let row = 0;
  while (row < ROWS) {
    let col = 0;
    while (col < COLS) {
      if (bricks[row][col] === 1) {
        let bx = rowOffsets[row] + col * (brickW + brickGap);
        let by = 60 + row * (brickH + brickGap);

        if (
          xPos + diam / 2 > bx &&
          xPos - diam / 2 < bx + brickW &&
          yPos + diam / 2 > by &&
          yPos - diam / 2 < by + brickH
        ) {
          yDir *= -1;
          bricks[row][col] = 0;
          score += 10 * level;

          spawnParticles(
            bx + brickW / 2,
            by + brickH / 2,
            levelColors[(level - 1) % levelColors.length][col % 6]
          );

          if (soundStarted) {
            hitSound.freq(300 + col * 80);
            hitEnv.play(hitSound);
          }
        }
      }
      col++;
    }
    row++;
  }

  if (allBricksCleared()) {
    level++;
    speed += 0.5;
    resetBricks();
    resetBall();
    // 레벨 업마다 다음 곡으로 전환 (7곡 순환)
    if (soundStarted) {
      playBgTrack(level - 1);
    }
  }
}


// ════════════════════════════════════════════════════
//  allBricksCleared()
// ════════════════════════════════════════════════════
function allBricksCleared() {
  let row = 0;
  while (row < ROWS) {
    let col = 0;
    while (col < COLS) {
      if (bricks[row][col] === 1) return false;
      col++;
    }
    row++;
  }
  return true;
}


// ════════════════════════════════════════════════════
//  spawnParticles()
// ════════════════════════════════════════════════════
function spawnParticles(px, py, col) {
  let i = 0;
  while (i < 10) {
    particles.push({
      x: px,
      y: py,
      vx: random(-4, 4),
      vy: random(-5, 1),
      life: 40,
      col: col
    });
    i++;
  }
}


// ════════════════════════════════════════════════════
//  particlesUpdate()
// ════════════════════════════════════════════════════
function particlesUpdate() {
  let alive = [];
  let i = 0;
  while (i < particles.length) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.2;
    p.life -= 1;

    if (p.life > 0) {
      let alpha = p.life * 6;
      fill(p.col[0], p.col[1], p.col[2], alpha);
      noStroke();
      ellipse(p.x, p.y, 6, 6);
      alive.push(p);
    }
    i++;
  }
  particles = alive;
}


// ════════════════════════════════════════════════════
//  ballDrawingMovement()
// ════════════════════════════════════════════════════
function ballDrawingMovement() {
  let bc = ballColors[(level - 1) % ballColors.length];

  noStroke();
  fill(bc[0], bc[1], bc[2], 60);
  ellipse(xPos, yPos, diam + 14, diam + 14);

  fill(bc[0], bc[1], bc[2]);
  stroke(255, 255, 255, 160);
  strokeWeight(2);
  ellipse(xPos, yPos, diam, diam);

  noStroke();
  fill(255, 255, 255, 180);
  ellipse(xPos - diam * 0.18, yPos - diam * 0.18, diam * 0.22, diam * 0.22);

  xPos = xPos + xDir;
  yPos = yPos + yDir;
}


// ════════════════════════════════════════════════════
//  padDrawingMovement()
// ════════════════════════════════════════════════════
function padDrawingMovement() {
  padX = mouseX - padWidth / 2;
  let pc = padColors[(level - 1) % padColors.length];

  noStroke();
  fill(pc[0], pc[1], pc[2], 50);
  rect(padX - 4, height - 34, padWidth + 8, 38, 14);

  fill(pc[0], pc[1], pc[2]);
  stroke(255, 255, 255, 120);
  strokeWeight(1.5);
  rect(padX, height - 30, padWidth, 20, 10);

  noStroke();
  fill(255, 255, 255, 80);
  rect(padX + 8, height - 27, padWidth - 16, 5, 4);
}


// ════════════════════════════════════════════════════
//  ballBouncing()
// ════════════════════════════════════════════════════
function ballBouncing() {
  if (xPos - diam / 2 < 0) xDir = xDir * -1;
  if (xPos + diam / 2 > width) xDir *= -1;
  if (yPos - diam / 2 < 0) yDir *= -1;

  if (yPos + diam / 2 > height) {
    resetBall();
  }

  if (
    xPos > padX &&
    xPos < padX + padWidth &&
    yPos + diam / 2 > height - 30 &&
    yPos - diam / 2 < height - 10 &&
    yDir > 0
  ) {
    yDir *= -1;
    yPos = height - 30 - diam / 2 - 1;
  }
}


// ════════════════════════════════════════════════════
//  drawHUD()
// ════════════════════════════════════════════════════
function drawHUD() {
  noStroke();
  fill(200, 200, 255, 200);
  textSize(16);
  textStyle(BOLD);

  textAlign(LEFT, TOP);
  text("SCORE  " + score, 10, 10);

  textAlign(RIGHT, TOP);
  text("LEVEL  " + level, width - 10, 10);

  textStyle(NORMAL);
}


// ════════════════════════════════════════════════════
//  variableInitialization()
// ════════════════════════════════════════════════════
function variableInitialization() {
  // level과 score를 resetBricks() 호출 전에 먼저 초기화
  // resetBricks() 내부에서 level 값을 참조하기 때문에 순서가 중요함
  score = 0;
  level = 1;
  speed = 4;
  xPos = width / 2;
  xDir = speed;
  yPos = height / 2;
  yDir = speed;
  diam = 20;
  padWidth = 120;
  resetBricks();   // level이 1로 설정된 후 호출해야 undefined 방지
  initStars();
  particles = [];
}


// ════════════════════════════════════════════════════
//  resetBricks()
// ════════════════════════════════════════════════════
function resetBricks() {
  bricks = [];
  rowOffsets = [];

  let r = 0;
  while (r < ROWS) {
    if (level <= 1) {
      if (r % 2 === 0) {
        rowOffsets.push(0);
      } else {
        rowOffsets.push(50);
      }
    } else {
      rowOffsets.push(int(random(0, 81)));
    }
    r++;
  }

  let row = 0;
  while (row < ROWS) {
    let rowArr = [];
    let col = 0;
    while (col < COLS) {
      rowArr.push(1);
      col++;
    }
    bricks.push(rowArr);
    row++;
  }
}


// ════════════════════════════════════════════════════
//  resetBall()
// ════════════════════════════════════════════════════
function resetBall() {
  xPos = width / 2;
  yPos = height / 2;
  xDir = speed;
  yDir = speed;
}
