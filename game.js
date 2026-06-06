// 画用紙（キャンバス）の準備
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// --- ゲームのルール（データ） ---
const GROUND_Y = canvas.height - 150;
let totalCash = 0;          // 合計所持金（銀行）
let stageScore = 0;         // このステージで稼いだ分
let currentStage = 1;       // 今のステージ
let stageGoalDist = 5000;   // ゴールまでの距離
let gameState = 'home';     // 'home', 'playing', 'clear', 'gameover', 'zukan', 'gacha', 'evolve'
let platforms = [];         // アスレ用床データ
let activeTargets = [];     // ターゲット
let floatingTexts = [];     // 切った時の「+ $〇」アニメーション用
let discoveredItems = [false, false, false, false];
let lastMultiplier = 1;
let lastEarned = 0;
let highScore = localStorage.getItem('sweetscut_highscore') || 0; // ベストスコアの保存

// 画面を閉じるための「×」ボタンを描くスタンプ（関数）だよ
function drawXButton() {
    ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(canvas.width - 50, 50, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(canvas.width - 65, 35); ctx.lineTo(canvas.width - 35, 65); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(canvas.width - 35, 35); ctx.lineTo(canvas.width - 65, 65); ctx.stroke();
}

let currentGameOverMsg = "つぎはがんばろう！";
const gameOverMessages = [
    "おしい！つぎはもっとうまく切れるよ！",
    "あきらめないで！おうえんしてるよ！",
    "もう一回チャレンジしてみよう！",
    "スイーツたちがきみをまってるよ！",
    "次はきっとゴールできるよ！"
];

const knifeStyles = [
    { name: 'クラシック', hCol: '#4e342e', bCol: '#b0bec5', isRare: false, type: 'knife', shape: 'standard', category: 'food', weight: 40, desc: 'ごくふつうのナイフ。いちばん使いやすくて安心だね。', evolveTo: 'ダイヤモンドナイフ' },
    { name: 'チョコナイフ', hCol: '#3e2723', bCol: '#5d4037', isRare: false, type: 'knife', shape: 'standard', category: 'food', weight: 30, desc: '本物のチョコでできているかも？甘いケーキを切るのにぴったり！', evolveTo: '虹色チョコナイフ' },
    { name: 'いちごナイフ', hCol: '#ad1457', bCol: '#f8bbd0', isRare: false, type: 'knife', shape: 'standard', category: 'food', weight: 30, desc: 'いちごみるく色のとってもキュートなナイフ。甘い香りがしそう。' },
    { name: 'バターナイフ', hCol: '#fdd835', bCol: '#e0e0e0', isRare: false, type: 'knife', shape: 'butter', category: 'food', weight: 30, desc: 'パンにバターをぬるときに使うナイフ。銀色に光ってきれいだね。' },
    { name: 'メロンナイフ', hCol: '#4caf50', bCol: '#c8e6c9', isRare: false, type: 'knife', shape: 'melon', category: 'food', weight: 20, desc: '完熟メロンのような緑色のナイフ。とっても甘い香りがしそう。' },
    { name: 'オレンジナイフ', hCol: '#ff9800', bCol: '#fff9c4', isRare: false, type: 'knife', shape: 'standard', category: 'food', weight: 20, desc: '元気いっぱいオレンジ色のナイフ。ビタミンたっぷりで鋭いぞ！' },
    { name: '抹茶ナイフ', hCol: '#2e7d32', bCol: '#a5d6a7', isRare: false, type: 'knife', shape: 'standard', category: 'food', weight: 20, desc: 'しぶい緑色の抹茶ナイフ。和菓子を切るのにもぴったりだね。' },
    { name: 'チョコバナナナイフ', hCol: '#795548', bCol: '#fff176', isRare: false, type: 'knife', shape: 'banana', category: 'food', weight: 15, desc: 'チョコとバナナの最強コンビ！お祭り気分でスイーツを切ろう。' },
    { name: 'キャンディナイフ', hCol: '#f06292', bCol: '#ffffff', isRare: false, type: 'knife', shape: 'candy', category: 'food', weight: 15, desc: 'ペロペロキャンディみたいにカラフルでかわいいナイフだよ。' },
    { name: 'ねこナイフ', hCol: '#ffcc80', bCol: '#eee', isRare: true, type: 'animal', shape: 'cat', category: 'animal', weight: 10, desc: 'かわいいネコちゃんのナイフ。耳がついてるよ！', evolveTo: 'ねこ神さまのナイフ' },
    { name: 'くまナイフ', hCol: '#795548', bCol: '#eee', isRare: true, type: 'animal', shape: 'bear', category: 'animal', weight: 10, desc: '強そうなクマさんのナイフ。とってもパワフル！' },
    { name: 'うさぎナイフ', hCol: '#f8bbd0', bCol: '#fff', isRare: true, type: 'animal', shape: 'rabbit', category: 'animal', weight: 10, desc: '長い耳がついたうさぎナイフ。ぴょんぴょん跳ねそう！' },
    // 進化したレアナイフ（ガチャからは出ないよ）
    { name: 'ダイヤモンドナイフ', hCol: '#00bcd4', bCol: '#e0f7fa', isRare: true, type: 'knife', shape: 'standard', category: 'rare', weight: 0, desc: 'クラシックが50個集まって進化した！ダイヤのように硬くて鋭い。' },
    { name: '虹色チョコナイフ', hCol: '#7b1fa2', bCol: '#f3e5f5', isRare: true, type: 'knife', shape: 'standard', category: 'rare', weight: 0, desc: 'チョコナイフが50個集まった！七色に輝く伝説のチョコナイフ. ' },
    { name: 'ねこ神さまのナイフ', hCol: '#ffd600', bCol: '#fff9c4', isRare: true, type: 'animal', shape: 'cat', category: 'rare', weight: 0, desc: 'ねこナイフが50個集まった！ねこの神さまの力が宿った黄金のナイフ。' },
];
let ownedKnives = Array(knifeStyles.length).fill(0); // 0個で初期化（個数をかぞえるよ）
ownedKnives[0] = 1; // 最初のナイフは1個持ってるよ
let selectedKnife = 0;
let gachaResult = -1;
let gachaTimer = 0;
let gachaItems = [];
let gachaOffset = 0;
let sparkles = []; // キラキラエフェクト用
let confetti = []; // クリア時の紙吹雪用
let gachaProbability = 0; // 当たったナイフの確率表示用
let gachaResults = []; // 10連ガチャ用
let shopTab = 'food'; // 'food', 'animal', 'gacha'
let shopPage = 1; // 1:ガチャ, 2:レシピ

let knife = {
    x: 100, y: 300, vx: 0, vy: 0, angle: 0, va: 0,
    gravity: 0.25, jumpPowerX: 7, jumpPowerY: -10, rotatePower: 0.15
};

function setupStage(stageNum) {
    currentStage = stageNum;
    stageGoalDist = knife.x + 5000 + Math.random() * 3000;
    activeTargets = [];
    platforms = [];
    stageScore = 0; // Reset stage score at start of level

    let theme = (currentStage - 1) % 2; // 0:Desert, 1:Meadow

    // Start Platform
    platforms.push({ x: knife.x - 200, w: 1000 });

    let curX = knife.x + 800;
    while (curX < stageGoalDist - 800) { // ゴールの少し前まで島を生成
        let pW = 300 + Math.random() * 600;
        platforms.push({ x: curX, w: pW });

        // スイーツの生成（もっと高く積むようにしたよ！）
        let stackSize = Math.floor(Math.random() * 5) + 4;
        let stackType;
        if (theme === 1) {
            // 草原ステージ：ショートケーキ、ロールケーキ、クッキー
            let types = [1, 5, 6];
            stackType = types[Math.floor(Math.random() * types.length)];
        } else {
            // 砂漠ステージ：チョコ、パンケーキ、ドーナツ、クッキー
            let types = [0, 2, 3, 6];
            stackType = types[Math.floor(Math.random() * types.length)];
        }

        for (let j = 0; j < stackSize; j++) {
            // スイーツの間隔を少しつめたよ
            activeTargets.push({ x: curX + pW / 2 - 40, y: GROUND_Y - j * 42, type: stackType, isCut: false, cutAnim: 0 });
        }

        // ときどき、スイーツのとなりにトゲトゲ（4番）を1個だけ置くよ
        if (Math.random() < 0.3) {
            // 左か右かをランダムで決める
            let offset = Math.random() < 0.5 ? -120 : 60;
            activeTargets.push({ x: curX + pW / 2 - 40 + offset, y: GROUND_Y, type: 4, isCut: false, cutAnim: 0 });
        }

        curX += pW + 150 + Math.random() * 100;
    }

    // ゴール用の島を生成（スイーツは置かない）
    platforms.push({ x: stageGoalDist - 100, w: 800 });
}
setupStage(1);

// パソコンのクリックとスマホのタップ、どちらにも対応する関数（命令のまとまり）を作るよ
function handleTapOrClick(e) {
    let mx, my;
    // もしスマホの画面をタップした時なら
    if (e.type === 'touchstart') {
        e.preventDefault(); // 画面がスクロールしたり、二重に反応するのを防ぐよ
        mx = e.touches[0].clientX;
        my = e.touches[0].clientY;
    } else {
        // パソコンのマウスでクリックした時なら
        mx = e.clientX;
        my = e.clientY;
    }
    if (gameState === 'home') {
        // START button
        if (mx > canvas.width / 2 - 150 && mx < canvas.width / 2 + 150 && my > canvas.height / 2 && my < canvas.height / 2 + 80) {
            gameState = 'playing';
            return;
        }
        // 左側のメニュー（ガチャ、進化、図鑑）のクリック
        if (mx > 70 && mx < 170) {
            if (my > 110 && my < 190) { gameState = 'shop'; return; }
            if (my > 240 && my < 320) { gameState = 'evolve'; return; }
            if (my > 370 && my < 450) { gameState = 'zukan'; return; }
        }
        // ナイフの左右切りかえ（ホーム画面）
        if (my > canvas.height / 2 - 180 && my < canvas.height / 2 - 30) {
            if (mx < canvas.width / 2) {
                do { selectedKnife = (selectedKnife - 1 + knifeStyles.length) % knifeStyles.length; } while (!ownedKnives[selectedKnife]);
            } else {
                do { selectedKnife = (selectedKnife + 1) % knifeStyles.length; } while (!ownedKnives[selectedKnife]);
            }
        }
        return;
    }
    if (gameState === 'shop') {
        // ガチャを引くプログラム
        function tryGacha(category) {
            if (totalCash >= 1000) {
                totalCash -= 1000;
                let pool = knifeStyles.filter(k => k.category === category);
                let totalWeight = pool.reduce((sum, k) => sum + k.weight, 0);
                let random = Math.random() * totalWeight;
                let currentWeight = 0;
                for (let i = 0; i < pool.length; i++) {
                    currentWeight += pool[i].weight;
                    if (random < currentWeight) {
                        gachaResult = knifeStyles.findIndex(k => k.name === pool[i].name);
                        break;
                    }
                }
                gachaProbability = (knifeStyles[gachaResult].weight / totalWeight * 100).toFixed(2);
                ownedKnives[gachaResult]++; // 個数を増やすよ
                gameState = 'gacha';
                gachaTimer = 120;

                let minWeight = Math.min(...knifeStyles.map(k => k.weight));
                sparkles = [];
                if (knifeStyles[gachaResult].weight === minWeight) {
                    for (let i = 0; i < 50; i++) sparkles.push({ x: canvas.width / 2, y: canvas.height / 2, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, size: Math.random() * 10 + 5, color: `hsl(${Math.random() * 360}, 100%, 70%)`, life: 100 + Math.random() * 50 });
                }
            }
        }
        // 10連ガチャ
        function tryGacha10(category) {
            if (totalCash >= 10000) {
                totalCash -= 10000;
                gachaResults = [];
                let pool = knifeStyles.filter(k => k.category === category);
                let totalWeight = pool.reduce((sum, k) => sum + k.weight, 0);
                for (let i = 0; i < 10; i++) {
                    let random = Math.random() * totalWeight;
                    let currentWeight = 0;
                    for (let j = 0; j < pool.length; j++) {
                        currentWeight += pool[j].weight;
                        if (random < currentWeight) {
                            let idx = knifeStyles.findIndex(k => k.name === pool[j].name);
                            gachaResults.push(idx);
                            ownedKnives[idx]++;
                            break;
                        }
                    }
                }
                gameState = 'gacha10';
            }
        }

        // 左側：たべものガチャ
        if (mx > 100 && mx < 350 && my > 200 && my < 450) { tryGacha('food'); return; }
        if (mx > 100 && mx < 350 && my > 460 && my < 540) { tryGacha10('food'); return; }
        // 右側：どうぶつガチャ
        if (mx > canvas.width - 350 && mx < canvas.width - 100 && my > 200 && my < 450) { tryGacha('animal'); return; }
        if (mx > canvas.width - 350 && mx < canvas.width - 100 && my > 460 && my < 540) { tryGacha10('animal'); return; }

        // (図鑑ボタンはホーム画面に移動したよ)

        // 右上の「×」ボタンをクリックしたらホームにもどるよ
        if (mx > canvas.width - 80 && my < 80) gameState = 'home';
        return;
    }
    if (gameState === 'gacha' || gameState === 'gacha10') {
        // 右上の「×」ボタンをクリックしたらショップにもどるよ
        if (mx > canvas.width - 80 && my < 80) gameState = 'shop';
        return;
    }
    if (gameState === 'evolve') {
        let recipes = knifeStyles.filter(k => k.evolveTo);
        recipes.forEach((sK, i) => {
            let rx = canvas.width / 2, ry = 250 + i * 120;
            if (mx > rx + 150 && mx < rx + 300 && my > ry - 30 && my < ry + 30) {
                let sourceIdx = knifeStyles.findIndex(k => k.name === sK.name);
                if (ownedKnives[sourceIdx] >= 50) {
                    ownedKnives[sourceIdx] -= 50;
                    let targetIdx = knifeStyles.findIndex(k => k.name === sK.evolveTo);
                    ownedKnives[targetIdx]++;
                    // エフェクト
                    for (let j = 0; j < 30; j++) sparkles.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, size: Math.random() * 10 + 5, color: '#fff', life: 100 });
                }
            }
        });
        // 右上の「×」ボタンをクリックしたらホームにもどるよ
        if (mx > canvas.width - 80 && my < 80) gameState = 'home';
        return;
    }
    if (gameState === 'zukan') {
        let startY = 200;

        // たべものグループのクリック
        let foodKnives = knifeStyles.map((s, i) => ({ s, i })).filter(item => item.s.category === 'food' || item.s.category === 'rare');
        foodKnives.forEach((item, i) => {
            let colsInRow = Math.min(5, foodKnives.length - Math.floor(i / 5) * 5); // 1列に最大5個
            let rx = (canvas.width / 2) - ((colsInRow - 1) * 110) / 2 + (i % 5) * 110;
            let ry = startY + 50 + Math.floor(i / 5) * 100;
            if (mx > rx - 45 && mx < rx + 45 && my > ry - 35 && my < ry + 35) {
                if (ownedKnives[item.i] > 0) selectedKnife = item.i;
            }
        });
        // どうぶつグループのクリック
        let animalKnives = knifeStyles.map((s, i) => ({ s, i })).filter(item => item.s.category === 'animal');
        animalKnives.forEach((item, i) => {
            let colsInRow = Math.min(5, animalKnives.length - Math.floor(i / 5) * 5); // 1列に最大5個
            let rx = (canvas.width / 2) - ((colsInRow - 1) * 110) / 2 + (i % 5) * 110;
            let ry = startY + 280 + Math.floor(i / 5) * 100;
            if (mx > rx - 45 && mx < rx + 45 && my > ry - 35 && my < ry + 35) {
                if (ownedKnives[item.i] > 0) selectedKnife = item.i;
            }
        });

        let sK = knifeStyles[selectedKnife];
        if (sK.evolveTo) {
            let btnX = canvas.width / 2, btnY = canvas.height - 120 + 40;
            if (mx > btnX - 100 && mx < btnX + 100 && my > btnY - 30 && my < btnY + 30) {
                gameState = 'evolve';
                return;
            }
        }

        // 右上の「×」ボタンをクリックしたらホームにもどるよ
        if (mx > canvas.width - 80 && my < 80) gameState = 'home';
        return;
    }
    if (gameState === 'playing') { knife.vx = knife.jumpPowerX; knife.vy = knife.jumpPowerY; knife.va = knife.rotatePower; }
    if (gameState === 'clear') {
        // CLAIM button area
        let btnY = canvas.height - 100;
        if (mx > canvas.width / 2 - 150 && mx < canvas.width / 2 + 150 && my > btnY - 40 && my < btnY + 40) {
            setupStage(currentStage + 1);
            gameState = 'home';
        }
        return;
    }
    if (gameState === 'gameover') { knife = { x: 100, y: 300, vx: 0, vy: 0, angle: 0, va: 0, gravity: 0.25, jumpPowerX: 7, jumpPowerY: -10, rotatePower: 0.15 }; setupStage(1); gameState = 'home'; }
    if (gameState === 'gacha') { if (gachaTimer <= 0) gameState = 'home'; }
}

// パソコンの「クリック」とスマホの「タップ」のときに、上の命令を実行するように設定するよ
window.addEventListener('mousedown', handleTapOrClick);
// { passive: false } は、スマホのスクロールを止めるために必要な設定だよ
window.addEventListener('touchstart', handleTapOrClick, { passive: false });

function draw3DBox(tx, ty, width, height, depth, frontColor, topColor, sideColor) {
    ctx.fillStyle = topColor; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + depth, ty - depth);
    ctx.lineTo(tx + width + depth, ty - depth); ctx.lineTo(tx + width, ty); ctx.closePath(); ctx.fill();
    ctx.fillStyle = sideColor; ctx.beginPath(); ctx.moveTo(tx + width, ty); ctx.lineTo(tx + width + depth, ty - depth);
    ctx.lineTo(tx + width + depth, ty + height - depth); ctx.lineTo(tx + width, ty + height); ctx.closePath(); ctx.fill();
    ctx.fillStyle = frontColor; ctx.fillRect(tx, ty, width, height);
}

function drawTarget(type, tx, ty) {
    ctx.save();
    if (type === 0) { // チョコケーキ（層を増やしたよ！）
        ctx.fillStyle = '#3e2723'; ctx.beginPath(); // 土台
        ctx.moveTo(tx + 10, ty); ctx.lineTo(tx + 70, ty); ctx.lineTo(tx + 75, ty - 35); ctx.lineTo(tx + 25, ty - 45); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5d4037'; ctx.fillRect(tx + 15, ty - 15, 58, 4); // クリーム層1
        ctx.fillStyle = '#5d4037'; ctx.fillRect(tx + 22, ty - 28, 52, 4); // クリーム層2
        ctx.fillStyle = '#21100b'; ctx.beginPath(); // 上のチョコ
        ctx.moveTo(tx + 25, ty - 45); ctx.lineTo(tx + 75, ty - 35); ctx.lineTo(tx + 75, ty - 40); ctx.lineTo(tx + 25, ty - 50); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d32f2f'; ctx.beginPath(); ctx.arc(tx + 55, ty - 42, 8, 0, Math.PI * 2); ctx.fill(); // チェリー
    } else if (type === 1) { // ショートケーキ（もっとおいしそうに！）
        ctx.fillStyle = '#fff'; ctx.beginPath(); // スポンジ
        ctx.moveTo(tx + 10, ty); ctx.lineTo(tx + 70, ty); ctx.lineTo(tx + 75, ty - 35); ctx.lineTo(tx + 25, ty - 50); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff80ab'; ctx.fillRect(tx + 18, ty - 22, 54, 5); // いちごソース
        ctx.fillStyle = '#ff1744'; ctx.beginPath(); ctx.arc(tx + 50, ty - 55, 12, 0, Math.PI * 2); ctx.fill(); // いちご
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tx + 40, ty - 45, 6, 0, Math.PI * 2); ctx.fill(); // 生クリーム
        ctx.arc(tx + 60, ty - 45, 6, 0, Math.PI * 2); ctx.fill();
    } else if (type === 2) { // パンケーキ（ふっくら！）
        for (let i = 0; i < 3; i++) {
            ctx.fillStyle = '#ffcc80'; ctx.beginPath();
            ctx.ellipse(tx + 40, ty - 8 - i * 10, 38, 14, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef6c00'; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.fillStyle = 'rgba(121, 85, 72, 0.6)'; ctx.beginPath(); // シロップのとろーり
        ctx.moveTo(tx + 10, ty - 25); ctx.quadraticCurveTo(tx + 40, ty - 10, tx + 70, ty - 25); ctx.fill();
        ctx.fillStyle = '#fdd835'; ctx.fillRect(tx + 30, ty - 45, 20, 10); // バター
    } else if (type === 3) { // ドーナツ（ツヤツヤ！）
        ctx.fillStyle = '#ffe0b2'; ctx.beginPath(); ctx.ellipse(tx + 40, ty - 25, 35, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f06292'; ctx.beginPath(); ctx.ellipse(tx + 40, ty - 28, 32, 18, 0, 0, Math.PI * 2); ctx.fill(); // いちごチョコ
        const colors = ['#fff', '#ffeb3b', '#b2ff59', '#00e5ff']; // カラースプレー
        for (let i = 0; i < 12; i++) {
            ctx.fillStyle = colors[i % 4];
            ctx.fillRect(tx + 15 + i * 5, ty - 38 + (i * 7 % 15), 4, 2);
        }
        ctx.globalCompositeOperation = 'destination-out'; // 穴をあける
        ctx.beginPath(); ctx.ellipse(tx + 40, ty - 25, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
    } else if (type === 4) { // トゲトゲ（あぶない！）
        // 薄い青色だけどわかりやすいように、濃い青のフチドリをつけるよ
        ctx.fillStyle = '#81d4fa'; ctx.beginPath();
        for (let i = 0; i < 3; i++) { ctx.moveTo(tx + i * 30, ty); ctx.lineTo(tx + 15 + i * 30, ty - 70); ctx.lineTo(tx + 30 + i * 30, ty); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0d47a1'; ctx.lineWidth = 4; ctx.stroke();
    } else if (type === 5) { // ロールケーキ
        ctx.fillStyle = '#fff9c4'; ctx.beginPath(); ctx.ellipse(tx + 40, ty - 25, 32, 32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 5; ctx.beginPath(); // のの字
        ctx.arc(tx + 40, ty - 25, 18, 0, Math.PI * 1.7); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tx + 40, ty - 25, 6, 0, Math.PI * 2); ctx.fill();
    } else if (type === 6) { // クッキー（新登場！）
        ctx.fillStyle = '#dcb35c'; ctx.beginPath(); ctx.arc(tx + 40, ty - 20, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3e2723'; // チョコチップ
        for (let i = 0; i < 6; i++) {
            ctx.beginPath(); ctx.arc(tx + 25 + (i * 13 % 35), ty - 30 + (i * 9 % 25), 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
}

function drawWeapon(styleIndex) {
    let style = knifeStyles[styleIndex];
    if (style.shape === 'melon') {
        // メロンの形を描くよ
        ctx.fillStyle = style.hCol; ctx.beginPath(); ctx.arc(-20, 0, 25, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(-10, 10); ctx.stroke();
        ctx.fillStyle = style.bCol; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(70, -5); ctx.lineTo(80, 0); ctx.lineTo(70, 5); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
    } else if (style.shape === 'candy') {
        // キャンディの形を描くよ
        ctx.fillStyle = style.hCol; ctx.beginPath(); ctx.arc(-25, 0, 30, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-25, 0, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(-5, -5, 60, 10); // ぼうの部分
    } else if (style.shape === 'banana') {
        // バナナの形を描くよ
        ctx.fillStyle = style.hCol; ctx.beginPath(); ctx.arc(-30, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = style.bCol; ctx.beginPath(); ctx.moveTo(-15, -10); ctx.quadraticCurveTo(40, -30, 80, 0); ctx.quadraticCurveTo(40, 30, -15, 10); ctx.closePath(); ctx.fill();
    } else if (style.shape === 'butter') {
        // バターナイフの形を描くよ
        draw3DBox(-40, -5, 40, 10, 8, style.hCol, style.hCol, style.hCol);
        ctx.fillStyle = style.bCol; ctx.beginPath(); ctx.ellipse(30, 0, 50, 8, 0, 0, Math.PI * 2); ctx.fill();
    } else if (style.type === 'animal') {
        // どうぶつナイフの体
        draw3DBox(-40, -10, 40, 20, 10, style.hCol, style.hCol, style.hCol);
        ctx.fillStyle = style.hCol;
        if (style.shape === 'cat') {
            ctx.beginPath(); ctx.moveTo(-35, -10); ctx.lineTo(-45, -25); ctx.lineTo(-25, -10); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(-5, -25); ctx.lineTo(-5, -10); ctx.fill();
        } else if (style.shape === 'bear') {
            ctx.beginPath(); ctx.arc(-35, -10, 10, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-10, -10, 10, 0, Math.PI * 2); ctx.fill();
        } else if (style.shape === 'rabbit') {
            ctx.beginPath(); ctx.ellipse(-35, -20, 7, 20, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(-10, -20, 7, 20, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = style.bCol; ctx.beginPath(); ctx.moveTo(5, -8); ctx.lineTo(65, -4); ctx.lineTo(75, 0); ctx.lineTo(65, 4); ctx.lineTo(5, 8); ctx.closePath(); ctx.fill();
    } else {
        draw3DBox(-40, -8, 40, 16, 12, style.hCol, style.hCol, style.hCol);
        draw3DBox(-5, -16, 10, 32, 10, '#555', '#666', '#444');
        ctx.fillStyle = style.bCol; ctx.beginPath();
        ctx.moveTo(5, -8); ctx.lineTo(65, -4); ctx.lineTo(75, 0); ctx.lineTo(65, 4); ctx.lineTo(5, 8); ctx.closePath(); ctx.fill();
    }
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let cameraX = knife.x - 200;

    if (gameState === 'home') {
        // Sky/Wall behind shop
        ctx.fillStyle = '#e1f5fe'; ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Shop Wall
        ctx.fillStyle = '#fff9c4'; ctx.fillRect(0, 100, canvas.width, canvas.height - 100);

        // Window Frame
        ctx.fillStyle = '#8d6e63'; ctx.fillRect(canvas.width / 2 - 400, 150, 800, 500);
        ctx.fillStyle = '#bbdefb'; ctx.fillRect(canvas.width / 2 - 380, 170, 760, 460); // Glass

        // Shelves inside window
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 10;
        for (let i = 0; i < 2; i++) {
            ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 380, 350 + i * 150); ctx.lineTo(canvas.width / 2 + 380, 350 + i * 150); ctx.stroke();
            // Draw some cakes on the shelves
            for (let k = 0; k < 3; k++) {
                ctx.save();
                ctx.translate(canvas.width / 2 - 250 + k * 250, 350 + i * 150);
                ctx.scale(0.8, 0.8);
                drawTarget(k + i * 3, -40, 0);
                ctx.restore();
            }
        }

        // Glass Reflection
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 40;
        ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 380, 170); ctx.lineTo(canvas.width / 2 + 200, 630); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 200, 170); ctx.lineTo(canvas.width / 2 - 380, 350); ctx.stroke();

        // Awning at top
        for (let i = 0; i < 10; i++) {
            ctx.fillStyle = (i % 2 === 0) ? '#ff80ab' : '#fff';
            ctx.fillRect(canvas.width / 2 - 420 + i * 84, 100, 84, 80);
        }

    } else {
        let theme = (currentStage - 1) % 2; // 0:Candy Desert, 1:Sunny Meadow
        if (theme === 0) {
            // Candy Desert Theme - Brighter and Pinkish
            let skyG = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            skyG.addColorStop(0, '#ffccbc'); skyG.addColorStop(1, '#fff9c4');
            ctx.fillStyle = skyG; ctx.fillRect(0, 0, canvas.width, GROUND_Y);
            ctx.fillStyle = '#ffecb3'; // Bright Sand
            for (let i = 0; i < 3; i++) {
                let px = (i * 800 - cameraX * 0.2) % (canvas.width + 1000);
                ctx.beginPath(); ctx.moveTo(px, GROUND_Y); ctx.lineTo(px + 150, GROUND_Y - 150); ctx.lineTo(px + 300, GROUND_Y); ctx.fill();
            }
            ctx.fillStyle = '#fffde7'; ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
        } else {
            // Sunny Meadow Theme - Vibrant Blue and Green
            let skyG = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            skyG.addColorStop(0, '#4fc3f7'); skyG.addColorStop(1, '#e1f5fe');
            ctx.fillStyle = skyG; ctx.fillRect(0, 0, canvas.width, GROUND_Y);

            // Rolling Hills
            ctx.fillStyle = '#a5d6a7';
            for (let i = 0; i < 4; i++) {
                let px = (i * 600 - cameraX * 0.1) % (canvas.width + 1000);
                ctx.beginPath(); ctx.arc(px, GROUND_Y + 100, 300, 0, Math.PI * 2); ctx.fill();
            }
            // Simple Trees
            ctx.fillStyle = '#66bb6a';
            for (let i = 0; i < 10; i++) {
                let tx = (i * 300 - cameraX * 0.3) % (canvas.width + 600);
                ctx.beginPath(); ctx.moveTo(tx, GROUND_Y); ctx.lineTo(tx + 20, GROUND_Y - 60); ctx.lineTo(tx + 40, GROUND_Y); ctx.fill();
            }

            ctx.fillStyle = '#ccff90'; ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
        }
    }

    if (gameState === 'playing') {
        knife.vy += knife.gravity; knife.x += knife.vx; knife.y += knife.vy; knife.angle += knife.va;
        let bladeTip = { x: knife.x + Math.cos(knife.angle) * 50, y: knife.y + Math.sin(knife.angle) * 50 };

        for (let t of activeTargets) {
            if (!t.isCut && t.x > cameraX - 100 && t.x < cameraX + canvas.width) {
                if (bladeTip.x > t.x && bladeTip.x < t.x + 80 && bladeTip.y > t.y - 70 && bladeTip.y < t.y) {
                    if (t.type === 4) {
                        gameState = 'gameover';
                        currentGameOverMsg = gameOverMessages[Math.floor(Math.random() * gameOverMessages.length)];
                    } else {
                        t.isCut = true; stageScore += 10;
                        floatingTexts.push({ x: t.x + 40, y: t.y - 40, alpha: 1.0 });
                    }
                }
            }
        }
        if (knife.y > GROUND_Y) {
            let onP = false;
            for (let p of platforms) if (knife.x > p.x && knife.x < p.x + p.w) onP = true;
            if (onP) {
                knife.vx = 0; knife.vy = 0; knife.va = 0;
                knife.angle = Math.round(knife.angle / Math.PI) * Math.PI;
                knife.y = GROUND_Y - 10;
            } else if (knife.y > GROUND_Y + 150) {
                // If fell off a platform
                gameState = 'gameover';
                currentGameOverMsg = gameOverMessages[Math.floor(Math.random() * gameOverMessages.length)];
            }
        }
        if (knife.x > stageGoalDist) {
            let hitY = GROUND_Y - 50 - knife.y;
            let mult = 1;

            // 下から順に判定
            if (hitY < 0) mult = 1;
            else if (hitY < 120) mult = 2;
            else if (hitY < 220) mult = 5;
            else if (hitY < 300) mult = 10;
            else if (hitY < 330) mult = 25;
            else if (hitY < 345) mult = 50;
            else mult = 1; // 50倍より上は1倍

            lastEarned = stageScore * mult;
            totalCash += lastEarned;
            lastMultiplier = mult;
            if (lastEarned > highScore) {
                highScore = lastEarned;
                localStorage.setItem('sweetscut_highscore', highScore);
            }
            // 紙吹雪の生成
            confetti = [];
            for (let i = 0; i < 100; i++) {
                confetti.push({
                    x: Math.random() * canvas.width,
                    y: -20,
                    vx: (Math.random() - 0.5) * 4,
                    vy: Math.random() * 5 + 2,
                    size: Math.random() * 8 + 4,
                    color: `hsl(${Math.random() * 360}, 100%, 70%)`,
                    angle: Math.random() * Math.PI * 2,
                    va: (Math.random() - 0.5) * 0.2
                });
            }
            gameState = 'clear';
            knife.vx = 0; knife.vy = 0; knife.va = 0;
        }
    }

    ctx.save(); ctx.translate(-cameraX, 0);
    for (let p of platforms) draw3DBox(p.x, GROUND_Y, p.w, 400, 30, '#fff', '#fff', '#ddd');
    for (let t of activeTargets) {
        if (t.isCut) {
            t.cutAnim += 5;
            // 左半分（クリップ領域も一緒に移動させるよ！）
            ctx.save();
            ctx.translate(-t.cutAnim, t.cutAnim * 0.5);
            ctx.beginPath(); ctx.rect(t.x - 100, t.y - 100, 140, 200); ctx.clip();
            drawTarget(t.type, t.x, t.y);
            ctx.restore();
            // 右半分
            ctx.save();
            ctx.translate(t.cutAnim, t.cutAnim * 0.5);
            ctx.beginPath(); ctx.rect(t.x + 40, t.y - 100, 140, 200); ctx.clip();
            drawTarget(t.type, t.x, t.y);
            ctx.restore();
        } else {
            drawTarget(t.type, t.x, t.y);
        }
    }

    // Wall
    if (stageGoalDist > cameraX - 100) {
        // Checkered Base
        ctx.fillStyle = '#fff'; ctx.fillRect(stageGoalDist - 50, GROUND_Y - 50, 180, 50);
        ctx.fillStyle = '#333';
        for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) ctx.fillRect(stageGoalDist - 50 + c * 45, GROUND_Y - 50 + r * 25, 45, 25);

        // Multiplier Stack
        let wallH = [
            { h: 120, m: 'x2', c: '#2196f3' },  // Blue
            { h: 100, m: 'x5', c: '#9c27b0' },  // Purple
            { h: 80, m: 'x10', c: '#009688' },  // Teal
            { h: 30, m: 'x25', c: '#4caf50' },  // Green (Small)
            { h: 15, m: 'x50', c: '#ffeb3b' },  // Yellow (Very Small)
            { h: 2000, m: 'x1', c: '#9e9e9e' }, // Gray (Sky - extended)
        ];
        let cy = GROUND_Y - 50;
        for (let b of wallH) {
            ctx.fillStyle = b.c;
            ctx.fillRect(stageGoalDist, cy - b.h, 100, b.h);

            // テキスト表示（小さいブロックは文字を小さくするか、はみ出さないように）
            ctx.fillStyle = '#fff';
            let fontSize = b.h < 30 ? 12 : 24;
            ctx.font = `bold ${fontSize}px sans-serif`;
            ctx.textAlign = 'center';
            if (b.h > 10) {
                ctx.fillText(b.m, stageGoalDist + 50, cy - b.h / 2 + fontSize / 3);
            }
            cy -= b.h;
        }
        ctx.textAlign = 'left';
    }

    // Draw the Knife (Player) - Moved outside the Goal check
    if (gameState === 'playing' || gameState === 'home' || gameState === 'clear') {
        // Shadow
        let distToGround = GROUND_Y - knife.y;
        let shadowSize = Math.max(10, 60 - distToGround * 0.15);
        ctx.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.2 - distToGround * 0.001)})`;
        ctx.beginPath(); ctx.ellipse(knife.x, GROUND_Y + 5, shadowSize, shadowSize / 4, 0, 0, Math.PI * 2); ctx.fill();

        // Weapon
        ctx.save();
        ctx.translate(knife.x, knife.y);
        ctx.rotate(knife.angle);
        drawWeapon(selectedKnife);
        ctx.restore();
    }
    ctx.restore();

    // 切った時の「+ $10」アニメーション
    floatingTexts.forEach((ft, idx) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${ft.alpha})`;
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        // 画面のカメラに合わせて位置をずらすよ
        ctx.fillText("+$10", ft.x - cameraX, ft.y);
        ft.y -= 2;
        ft.alpha -= 0.02;
    });
    // 透明になった文字はリストから消すよ
    floatingTexts = floatingTexts.filter(ft => ft.alpha > 0);

    // HUD - Top Center Cash (大きく白く表示！)
    ctx.textAlign = 'center'; ctx.font = 'bold 60px sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillText(`マネー: $${totalCash}`, canvas.width / 2 + 4, 84);
    ctx.fillStyle = '#ffffff'; ctx.fillText(`マネー: $${totalCash}`, canvas.width / 2, 80);

    // Stage Score HUD (Small)
    if (gameState === 'playing') {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 30px sans-serif';
        ctx.fillText(`+ $${stageScore}`, canvas.width / 2, 130);
    }
    ctx.textAlign = 'left';

    if (gameState === 'home') {
        // Weapon Display & Selector
        ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(canvas.width / 2 - 200, canvas.height / 2 - 180, 400, 150);
        ctx.save(); ctx.translate(canvas.width / 2, canvas.height / 2 - 100); ctx.scale(1.5, 1.5);
        drawWeapon(selectedKnife); ctx.restore();
        ctx.fillStyle = '#01579b'; ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`<- ${knifeStyles[selectedKnife].name} ->`, canvas.width / 2, canvas.height / 2 - 15);

        // START button
        ctx.fillStyle = '#ff4081'; ctx.beginPath();
        ctx.roundRect(canvas.width / 2 - 150, canvas.height / 2, 300, 80, 20); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif';
        ctx.fillText("スタート", canvas.width / 2, canvas.height / 2 + 50);

        // 左側のメニュー（ガチャ、進化、図鑑）
        const menus = [
            { id: 'shop', name: 'ガチャ', color: '#ff4081', y: 150, icon: 'capsule' },
            { id: 'evolve', name: '進化', color: '#ff9800', y: 280, icon: 'star' },
            { id: 'zukan', name: '図鑑', color: '#4fc3f7', y: 410, icon: 'book' }
        ];

        menus.forEach(m => {
            ctx.save();
            ctx.translate(120, m.y);

            // 丸いボタンの背景
            ctx.fillStyle = m.color;
            ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
            ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();

            // アイコンの描画
            if (m.icon === 'capsule') {
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 3, 16, 0, Math.PI, true); ctx.fill();
                ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(0, 3, 16, 0, Math.PI, false); ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-6, -4, 4, 0, Math.PI * 2); ctx.fill();
            } else if (m.icon === 'star') {
                ctx.fillStyle = '#fff'; ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    ctx.lineTo(Math.cos((i * 72 - 90) * Math.PI / 180) * 20, Math.sin((i * 72 - 90) * Math.PI / 180) * 20);
                    ctx.lineTo(Math.cos((i * 72 - 54) * Math.PI / 180) * 8, Math.sin((i * 72 - 54) * Math.PI / 180) * 8);
                }
                ctx.closePath(); ctx.fill();
            } else if (m.icon === 'book') {
                ctx.fillStyle = '#fff'; ctx.fillRect(-16, -12, 32, 24);
                ctx.fillStyle = '#1e88e5'; ctx.fillRect(-18, -14, 16, 28); ctx.fillRect(2, -14, 16, 28);
                ctx.fillStyle = '#fff'; ctx.fillRect(-14, -8, 8, 3); ctx.fillRect(-14, -2, 8, 3); ctx.fillRect(6, -8, 8, 3);
            }

            // ラベル
            ctx.fillStyle = m.color; ctx.beginPath(); ctx.roundRect(-35, 45, 70, 20, 10); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(m.name, 0, 60);
            ctx.restore();
        });
    }
    if (gameState === 'shop') {
        ctx.fillStyle = 'rgba(0,0,0,0.95)'; ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText("ガチャガチャ", canvas.width / 2, 60);

        // 左側：たべものガチャ
        ctx.save(); ctx.translate(220, 320);
        ctx.fillStyle = '#f44336'; ctx.beginPath(); ctx.roundRect(-80, -20, 160, 120, 10); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(0, -20, 80, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffd600'; ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(Math.cos((i * 72 - 90) * Math.PI / 180) * 30, 40 + Math.sin((i * 72 - 90) * Math.PI / 180) * 30);
            ctx.lineTo(Math.cos((i * 72 - 54) * Math.PI / 180) * 15, 40 + Math.sin((i * 72 - 54) * Math.PI / 180) * 15);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText("たべものガチャ", 0, 140);
        ctx.fillStyle = '#ffca28'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("$1000", 0, 170);
        // 10連ボタン
        ctx.fillStyle = '#e91e63'; ctx.beginPath(); ctx.roundRect(-70, 190, 140, 50, 10); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText("10連 $10000", 0, 222);
        ctx.restore();

        // 右側：どうぶつガチャ
        ctx.save(); ctx.translate(canvas.width - 220, 320);
        ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.roundRect(-80, -20, 160, 120, 10); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(0, -20, 80, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffd600'; ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(Math.cos((i * 72 - 90) * Math.PI / 180) * 30, 40 + Math.sin((i * 72 - 90) * Math.PI / 180) * 30);
            ctx.lineTo(Math.cos((i * 72 - 54) * Math.PI / 180) * 15, 40 + Math.sin((i * 72 - 54) * Math.PI / 180) * 15);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText("どうぶつガチャ", 0, 140);
        ctx.fillStyle = '#ffca28'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("$1000", 0, 170);
        // 10連ボタン
        ctx.fillStyle = '#e91e63'; ctx.beginPath(); ctx.roundRect(-70, 190, 140, 50, 10); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText("10連 $10000", 0, 222);
        ctx.restore();

        // (図鑑ボタンはホーム画面に移動したよ)

        // 右上の「×」ボタンを描くよ
        drawXButton();
    }
    if (gameState === 'evolve') {
        ctx.fillStyle = 'rgba(0,0,0,0.95)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText("進化ページ", canvas.width / 2, 60);

        // レシピリスト
        let recipes = knifeStyles.filter(k => k.evolveTo);
        recipes.forEach((sK, i) => {
            let rx = canvas.width / 2, ry = 200 + i * 120;
            ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.roundRect(rx - 380, ry - 50, 760, 100, 15); ctx.fill();

            // 元のナイフ
            ctx.save(); ctx.translate(rx - 300, ry); ctx.scale(0.6, 0.6); drawWeapon(knifeStyles.findIndex(k => k.name === sK.name)); ctx.restore();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
            let sourceIdx = knifeStyles.findIndex(k => k.name === sK.name);
            ctx.fillText(`${sK.name} x 50`, rx - 240, ry + 8);
            ctx.fillStyle = '#999'; ctx.font = '16px sans-serif'; ctx.fillText(`(いま: ${ownedKnives[sourceIdx]}個)`, rx - 240, ry + 30);

            // 矢印
            ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText("➔", rx, ry + 10);

            // 進化後のナイフ
            ctx.save(); ctx.translate(rx + 80, ry); ctx.scale(0.6, 0.6); drawWeapon(knifeStyles.findIndex(k => k.name === sK.evolveTo)); ctx.restore();
            ctx.fillStyle = '#ffca28'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(sK.evolveTo, rx + 140, ry + 8);

            // 作るボタン
            let canCraft = ownedKnives[sourceIdx] >= 50;
            ctx.fillStyle = canCraft ? '#ff9800' : '#333';
            ctx.beginPath(); ctx.roundRect(rx + 230, ry - 30, 120, 60, 10); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText("つくる", rx + 290, ry + 8);
        });

        // 右上の「×」ボタンを描くよ
        drawXButton();
    }
    if (gameState === 'zukan') {
        ctx.fillStyle = 'rgba(0,0,0,0.95)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 50px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText("ナイフ図鑑", canvas.width / 2, 60);

        let startY = 200;
        // たべものグループ
        ctx.fillStyle = '#ff80ab'; ctx.font = 'bold 24px sans-serif';
        ctx.fillText("たべものナイフ", canvas.width / 2, startY - 20);
        let foodKnives = knifeStyles.map((s, i) => ({ s, i })).filter(item => item.s.category === 'food' || item.s.category === 'rare');
        foodKnives.forEach((item, i) => {
            let colsInRow = Math.min(5, foodKnives.length - Math.floor(i / 5) * 5); // 1列に最大5個
            let rx = (canvas.width / 2) - ((colsInRow - 1) * 110) / 2 + (i % 5) * 110;
            let ry = startY + 50 + Math.floor(i / 5) * 100;

            ctx.fillStyle = (selectedKnife === item.i) ? '#ffca28' : 'rgba(255,255,255,0.1)';
            ctx.beginPath(); ctx.roundRect(rx - 45, ry - 35, 90, 70, 10); ctx.fill();
            ctx.save(); ctx.translate(rx, ry); ctx.scale(0.6, 0.6);
            if (ownedKnives[item.i] === 0) ctx.globalAlpha = 0.1;
            drawWeapon(item.i); ctx.restore();
            // 個数を表示
            if (ownedKnives[item.i] > 0) {
                ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
                ctx.fillText("x" + ownedKnives[item.i], rx + 30, ry + 25);
            }
        });

        // どうぶつグループ
        ctx.fillStyle = '#81c784'; ctx.font = 'bold 24px sans-serif';
        ctx.fillText("どうぶつナイフ", canvas.width / 2, startY + 230);
        let animalKnives = knifeStyles.map((s, i) => ({ s, i })).filter(item => item.s.category === 'animal');
        animalKnives.forEach((item, i) => {
            let colsInRow = Math.min(5, animalKnives.length - Math.floor(i / 5) * 5); // 1列に最大5個
            let rx = (canvas.width / 2) - ((colsInRow - 1) * 110) / 2 + (i % 5) * 110;
            let ry = startY + 280 + Math.floor(i / 5) * 100;

            ctx.fillStyle = (selectedKnife === item.i) ? '#ffca28' : 'rgba(255,255,255,0.1)';
            ctx.beginPath(); ctx.roundRect(rx - 45, ry - 35, 90, 70, 10); ctx.fill();
            ctx.save(); ctx.translate(rx, ry); ctx.scale(0.6, 0.6);
            if (ownedKnives[item.i] === 0) ctx.globalAlpha = 0.1;
            drawWeapon(item.i); ctx.restore();
            // 個数を表示
            if (ownedKnives[item.i] > 0) {
                ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
                ctx.fillText("x" + ownedKnives[item.i], rx + 30, ry + 25);
            }
        });

        let sK = knifeStyles[selectedKnife];
        // 詳しい説明の代わりのシンプルな表示
        let detailY = canvas.height - 120;
        ctx.fillStyle = '#ffca28'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(sK.name + (ownedKnives[selectedKnife] > 0 ? "" : " (？)"), canvas.width / 2, detailY);

        if (sK.evolveTo) {
            let btnX = canvas.width / 2, btnY = detailY + 40;
            ctx.fillStyle = '#ff9800'; ctx.beginPath(); ctx.roundRect(btnX - 100, btnY - 30, 200, 60, 20); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText("🌟 進化", btnX, btnY + 10);
        }

        // 右上の「×」ボタンを描くよ
        drawXButton();
    }
    if (gameState === 'gacha10') {
        ctx.fillStyle = 'rgba(0,0,0,0.95)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ff4081'; ctx.font = 'bold 50px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText("10連ガチャ結果！", canvas.width / 2, 80);

        // 10個並べる
        gachaResults.forEach((resIdx, i) => {
            let row = Math.floor(i / 5);
            let col = i % 5;
            let rx = (canvas.width / 2 - 320) + col * 160;
            let ry = 250 + row * 180;

            ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.roundRect(rx - 70, ry - 60, 140, 140, 15); ctx.fill();
            ctx.save(); ctx.translate(rx, ry); ctx.scale(0.8, 0.8); drawWeapon(resIdx); ctx.restore();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
            ctx.fillText(knifeStyles[resIdx].name, rx, ry + 60);
        });

        // 右上の「×」ボタンを描くよ
        drawXButton();
    }

    // キラキラエフェクトの描画と更新（進化の時やガチャの時など、どこでも出るようにするよ）
    sparkles.forEach((s, index) => {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.98;
        s.vy *= 0.98;
        s.life--;
        if (s.life <= 0) sparkles.splice(index, 1);
    });

    // ガチャの結果画面（ガチャを引いたときだけ表示するよ）
    if (gameState === 'gacha' && gachaResult !== -1) {
        ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.fillText("ガチャの結果！", canvas.width / 2, canvas.height / 2 - 150);

        ctx.save(); ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(3, 3);
        ctx.rotate(Date.now() * 0.005); drawWeapon(gachaResult); ctx.restore();

        ctx.fillStyle = '#ffca28'; ctx.font = 'bold 50px sans-serif';
        ctx.fillText(knifeStyles[gachaResult].name.toUpperCase(), canvas.width / 2, canvas.height / 2 + 150);

        // 確率の表示
        ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif';
        ctx.fillText(`出現確率: ${gachaProbability}%`, canvas.width / 2, canvas.height / 2 + 200);

        ctx.fillStyle = '#9e9e9e'; ctx.font = 'bold 24px sans-serif';
        // 右上の「×」ボタンを描くよ
        drawXButton();
        if (gachaTimer > 0) gachaTimer--;
    }

    if (gameState === 'clear') {
        // 背景グラデーション
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#4a148c'); grad.addColorStop(1, '#1a237e');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 後ろの光の演出（サンバースト）
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.globalAlpha = 0.2;
        let rays = 12;
        for (let i = 0; i < rays; i++) {
            ctx.rotate((Math.PI * 2) / rays + Date.now() * 0.0005);
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-50, -canvas.width);
            ctx.lineTo(50, -canvas.width);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // 紙吹雪の描画と更新
        confetti.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
            p.y += p.vy;
            p.x += p.vx;
            p.angle += p.va;
            if (p.y > canvas.height) p.y = -20;
        });

        // 基本となるY座標の計算
        let baseGap = Math.min(canvas.height / 8, 100);
        let curY = 80;

        // バナー (アニメーションで少し揺らす)
        ctx.save();
        ctx.translate(canvas.width / 2, curY + Math.sin(Date.now() * 0.005) * 5);
        ctx.rotate(-0.05 + Math.sin(Date.now() * 0.002) * 0.02);
        ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.roundRect(-250, -40, 500, 80, 10); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'italic bold 32px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`LEVEL ${currentStage} COMPLETED!`, 0, 12);
        ctx.restore();

        curY += baseGap + 20;
        ctx.textAlign = 'center';

        // SCORE
        ctx.fillStyle = '#b39ddb'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("SCORE", canvas.width / 2, curY);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 50px sans-serif';
        ctx.fillText(stageScore, canvas.width / 2 - 20, curY + 60);
        // Cash Icon
        ctx.save(); ctx.translate(canvas.width / 2 + 50, curY + 45); ctx.rotate(0.3);
        ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.roundRect(-15, -10, 30, 20, 4); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText("$", 0, 4);
        ctx.restore();

        curY += baseGap;
        // BONUS
        ctx.fillStyle = '#b39ddb'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("BONUS", canvas.width / 2, curY);
        ctx.fillStyle = '#76ff03'; ctx.font = 'italic bold 60px sans-serif';
        ctx.fillText(`x ${lastMultiplier}`, canvas.width / 2, curY + 60);

        curY += baseGap - 10;
        // 点線
        ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 150, curY + 10); ctx.lineTo(canvas.width / 2 + 150, curY + 10); ctx.stroke();
        ctx.setLineDash([]);

        curY += baseGap - 20;
        // RESULT
        ctx.fillStyle = '#b39ddb'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("RESULT", canvas.width / 2, curY + 30);
        // 数字を少し光らせる
        ctx.shadowBlur = 20; ctx.shadowColor = '#fff';
        ctx.fillStyle = '#fff'; ctx.font = 'bold 90px sans-serif';
        ctx.fillText(lastEarned, canvas.width / 2 - 30, curY + 100);
        ctx.shadowBlur = 0;
        // Big Cash Icon
        ctx.save(); ctx.translate(canvas.width / 2 + 90, curY + 75); ctx.rotate(0.3);
        ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.roundRect(-30, -18, 60, 36, 6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("$", 0, 8);
        ctx.restore();

        curY += baseGap + 40;
        // BEST
        ctx.fillStyle = '#ffd600'; ctx.font = 'bold 20px sans-serif'; ctx.fillText("BEST", canvas.width / 2, curY);
        ctx.fillStyle = '#ffd600'; ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`🏆 ${highScore} 🏆`, canvas.width / 2, curY + 40);

        // CLAIM Button (画面の下の方に配置)
        let btnY = canvas.height - 100;
        // ボタンを少し脈動させる
        let pulse = Math.sin(Date.now() * 0.01) * 5;
        ctx.fillStyle = '#76ff03'; ctx.beginPath(); ctx.roundRect(canvas.width / 2 - 150 - pulse, btnY - 40 - pulse, 300 + pulse * 2, 80 + pulse * 2, 40); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 32px sans-serif'; ctx.fillText("CLAIM", canvas.width / 2, btnY + 12);
    }
    if (gameState === 'gameover') {
        // 背景を空色のグラデーションにするよ（さわやかに！）
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#b3e5fc'); grad.addColorStop(1, '#81d4fa');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 文字を白くして、やさしい影（かげ）をつけるよ
        ctx.shadowBlur = 15; ctx.shadowColor = 'rgba(0,0,0,0.2)';
        ctx.fillStyle = '#fff'; ctx.font = 'bold 80px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText("ざんねんっ！", canvas.width / 2, canvas.height / 2 - 40);

        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(currentGameOverMsg, canvas.width / 2, canvas.height / 2 + 50);
        ctx.fillText("画面をクリックしてもう一度あそぼう", canvas.width / 2, canvas.height / 2 + 120);
        ctx.shadowBlur = 0;
    }
    requestAnimationFrame(gameLoop);
}
gameLoop();
