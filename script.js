// ==========================================
// 1. ROOM DATA & CONFIGURATION
// ==========================================
const roomsData = {
  silly: {
    title: "Silly Zone 🤪",
    warning: "WARNING: This room contains silly content!",
    images: ["1", "10", "16", "18", "21", "22", "23", "24", "28", "36", "37"]
  },
  us: {
    title: "Us ❤️",
    warning: "Oh! It's us!",
    images: ["3", "4", "5", "6", "9", "12", "13", "17", "25", "29", "31", "32", "35", "38", "39"]
  },
  young: {
    title: "Throwback Room 👶",
    warning: "WARNING: There are young people in this room!",
    images: ["7", "8"]
  },
  silliest: {
    title: "Maximum Silliness 🤡",
    warning: "WARNING: This room is the silliest of them all!",
    images: ["2", "11", "19", "26", "27", "30", "33", "34"]
  }
};

function getImagePath(imgNum) {
  if (imgNum === "20") return "images/20.png";
  if (imgNum === "21") return "images/21.webp";
  return `images/${imgNum}.jpg`;
}

const visitedRooms = new Set();
let kitchenUnlocked = false;
let selectedRoomKey = null;
let introChatFinished = false;

// ==========================================
// 2. STAGE 1: RAINBOW SCRATCH PAPER & HEART DETECTION
// ==========================================
const canvas = document.getElementById('scratch-canvas');
const ctx = canvas.getContext('2d');
const scratchInstruction = document.getElementById('scratch-instruction');
const scratchSub = document.getElementById('scratch-sub');
const resetScratchBtn = document.getElementById('reset-scratch-btn');
const progressBarContainer = document.getElementById('progress-bar-container');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

let isDrawing = false;
let heartValidated = false;
let strokePoints = [];

function initScratchPaper() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  canvas.style.background = `linear-gradient(
    135deg,
    #ff0000 0%,
    #ff7f00 16%,
    #ffff00 33%,
    #00ff00 50%,
    #0000ff 66%,
    #4b0082 83%,
    #9400d3 100%
  )`;

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  for (let i = 0; i < canvas.height; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(canvas.width, i);
    ctx.stroke();
  }

  heartValidated = false;
  strokePoints = [];
  scratchInstruction.innerText = "Draw a heart on the scratch paper to enter!";
  scratchSub.innerText = "Draw it in one continuous motion ❤️";
  progressBarContainer.classList.add('hidden');
}

function getPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

function scratchAt(x, y) {
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  const radius = heartValidated ? 48 : 16;
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function validateHeartShape(points) {
  if (points.length < 25) return false;

  const start = points[0];
  const end = points[points.length - 1];
  const closeDist = Math.hypot(end.x - start.x, end.y - start.y);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  points.forEach(p => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  const width = maxX - minX;
  const height = maxY - minY;

  if (width < 80 || height < 80) return false;
  if (closeDist > Math.max(width, height) * 0.45) return false;

  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const leftTopPoints = points.filter(p => p.x < midX && p.y < midY);
  const rightTopPoints = points.filter(p => p.x > midX && p.y < midY);
  const bottomPoints = points.filter(p => p.y > midY && Math.abs(p.x - midX) < width * 0.35);

  const topCenterPoints = points.filter(p => Math.abs(p.x - midX) < width * 0.2 && p.y < midY);
  let hasCenterDip = false;
  if (topCenterPoints.length > 0 && leftTopPoints.length > 0 && rightTopPoints.length > 0) {
    const highestLeftY = Math.min(...leftTopPoints.map(p => p.y));
    const highestRightY = Math.min(...rightTopPoints.map(p => p.y));
    const lowestCenterDipY = Math.max(...topCenterPoints.map(p => p.y));
    if (lowestCenterDipY > highestLeftY + 8 && lowestCenterDipY > highestRightY + 8) {
      hasCenterDip = true;
    }
  }

  return leftTopPoints.length > 3 && rightTopPoints.length > 3 && bottomPoints.length > 2 && hasCenterDip;
}

function checkScratchedPercentage() {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  let transparentPixels = 0;
  const step = 16;
  const totalSampled = pixels.length / (4 * step);

  for (let i = 3; i < pixels.length; i += 4 * step) {
    if (pixels[i] < 128) {
      transparentPixels++;
    }
  }

  const percent = Math.min(100, Math.round((transparentPixels / totalSampled) * 100));
  progressBar.style.width = `${percent}%`;
  progressText.innerText = `${percent}% Scratched (Goal: 80%)`;

  if (percent >= 80) {
    switchStage('hallway-stage');
    if (!introChatFinished) {
      startIntroPhoneScene();
    }
  }
}

canvas.addEventListener('mousedown', (e) => {
  isDrawing = true;
  const pos = getPointerPos(e);
  if (!heartValidated) strokePoints = [pos];
  scratchAt(pos.x, pos.y);
});

canvas.addEventListener('mousemove', (e) => {
  if (!isDrawing) return;
  const pos = getPointerPos(e);
  scratchAt(pos.x, pos.y);
  if (!heartValidated) {
    strokePoints.push(pos);
  }
});

window.addEventListener('mouseup', () => {
  if (!isDrawing) return;
  isDrawing = false;

  if (!heartValidated) {
    if (validateHeartShape(strokePoints)) {
      heartValidated = true;
      scratchInstruction.innerText = "Awesome heart! Now scratch off at least 80% of the paper!";
      scratchSub.innerText = "Keep scratching to reveal the entrance ✨";
      progressBarContainer.classList.remove('hidden');
      checkScratchedPercentage();
    } else {
      scratchSub.innerText = "Hmm, not quite a heart! Click 'Reset Paper' and try drawing a clearer heart ❤️";
    }
  } else {
    checkScratchedPercentage();
  }
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  isDrawing = true;
  const pos = getPointerPos(e);
  if (!heartValidated) strokePoints = [pos];
  scratchAt(pos.x, pos.y);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (!isDrawing) return;
  const pos = getPointerPos(e);
  scratchAt(pos.x, pos.y);
  if (!heartValidated) strokePoints.push(pos);
}, { passive: false });

canvas.addEventListener('touchend', () => {
  window.dispatchEvent(new Event('mouseup'));
});

resetScratchBtn.addEventListener('click', initScratchPaper);
window.addEventListener('load', initScratchPaper);

// ==========================================
// 3. IPHONE IMESSAGE INTRO SCENE
// ==========================================
const iphoneOverlay = document.getElementById('iphone-intro-overlay');
const imessageBody = document.getElementById('imessage-body');
const imessageChoices = document.getElementById('imessage-choices');

const initialChatHTML = `
  <div class="chat-timestamp">Yesterday 8:42 PM</div>
  <div class="msg-bubble msg-grey">did you finish your homework yet</div>
  <div class="msg-bubble msg-blue">no im literally procrastinating so hard rn</div>
  <div class="msg-bubble msg-grey">classic 😭 go sleep soon</div>
  <div class="chat-timestamp">Today 4:15 PM</div>
  <div class="msg-bubble msg-blue">on my way back!!</div>
`;

function appendBubble(text, sender) {
  const div = document.createElement('div');
  div.className = `msg-bubble ${sender === 'banhbao' ? 'msg-grey' : 'msg-blue'}`;
  div.innerText = text;
  imessageBody.appendChild(div);
  imessageBody.scrollTop = imessageBody.scrollHeight;
}

function showReplyOptions(niceText, onNiceClick) {
  imessageChoices.innerHTML = '';

  const niceBtn = document.createElement('button');
  niceBtn.className = 'choice-btn choice-nice';
  niceBtn.innerText = niceText;
  niceBtn.addEventListener('click', () => {
    imessageChoices.innerHTML = '';
    appendBubble(niceText, 'user');
    onNiceClick();
  });

  const meanBtn = document.createElement('button');
  meanBtn.className = 'choice-btn choice-mean';
  meanBtn.innerText = "SHUT UP I HATE YOU";
  meanBtn.addEventListener('click', () => {
    imessageChoices.innerHTML = '';
    appendBubble("SHUT UP I HATE YOU", 'user');
    setTimeout(() => {
      iphoneOverlay.classList.add('hidden');
      initScratchPaper();
      switchStage('scratch-stage');
      scratchInstruction.innerText = "Excuse me?! Try again and draw a heart ❤️";
    }, 650);
  });

  imessageChoices.appendChild(niceBtn);
  imessageChoices.appendChild(meanBtn);
}

function startIntroPhoneScene() {
  imessageBody.innerHTML = initialChatHTML;
  imessageChoices.innerHTML = '';
  iphoneOverlay.classList.remove('hidden');

  setTimeout(() => {
    const nowStamp = document.createElement('div');
    nowStamp.className = 'chat-timestamp';
    nowStamp.innerText = 'Now';
    imessageBody.appendChild(nowStamp);

    appendBubble("Hey! Are you home?", 'banhbao');

    showReplyOptions("Yeah, I just got home, why?", () => {
      setTimeout(() => {
        appendBubble("You'll see... Look around the house!", 'banhbao');

        showReplyOptions("Okay..?", () => {
          setTimeout(() => {
            iphoneOverlay.classList.add('hidden');
            introChatFinished = true;
          }, 700);
        });
      }, 750);
    });
  }, 500);
}

// ==========================================
// 4. STAGE NAVIGATION & HALLWAY LOGIC
// ==========================================
function switchStage(stageId) {
  document.querySelectorAll('.stage').forEach(s => s.classList.remove('active'));
  document.getElementById(stageId).classList.add('active');
}

const phoneNotif = document.getElementById('phone-notification');
const phoneNotifText = document.getElementById('phone-notif-text');
let notifTimeout;

function showPhoneNotification(text) {
  clearTimeout(notifTimeout);
  phoneNotifText.innerText = text;
  phoneNotif.classList.remove('hidden');
  notifTimeout = setTimeout(() => {
    phoneNotif.classList.add('hidden');
  }, 4500);
}

// Hallway Family Photo Zoom
document.getElementById('family-photo-frame').addEventListener('click', () => {
  if (!introChatFinished) return;
  openZoomPhoto('images/14.jpg');
});

// Kitchen Door Click
document.getElementById('kitchen-door').addEventListener('click', () => {
  if (!introChatFinished) return;

  if (!kitchenUnlocked) {
    showPhoneNotification("Come back later fatty");
  } else {
    switchStage('kitchen-stage');
    setTimeout(() => {
      showPhoneNotification("SURPRISE!!!!");
    }, 350);
  }
});

// Side Doors Click -> Show Warning Modal
const warningModal = document.getElementById('warning-modal');
const warningMessage = document.getElementById('warning-message');

document.querySelectorAll('.side-door').forEach(door => {
  door.addEventListener('click', () => {
    if (!introChatFinished) return;

    selectedRoomKey = door.getAttribute('data-room');
    warningMessage.innerText = roomsData[selectedRoomKey].warning;
    warningModal.classList.remove('hidden');
  });
});

document.getElementById('cancel-enter-btn').addEventListener('click', () => {
  warningModal.classList.add('hidden');
  selectedRoomKey = null;
});

document.getElementById('confirm-enter-btn').addEventListener('click', () => {
  warningModal.classList.add('hidden');
  if (selectedRoomKey) {
    enterRoom(selectedRoomKey);
  }
});

// ==========================================
// 5. MEMORY ROOMS & TV / POSTERS
// ==========================================
function enterRoom(roomKey) {
  const data = roomsData[roomKey];
  visitedRooms.add(roomKey);
  document.getElementById(`badge-${roomKey}`).innerText = "✅";

  document.getElementById('room-title').innerText = data.title;

  const tvImg = document.getElementById('tv-image');
  tvImg.src = getImagePath(data.images[0]);

  const postersWall = document.getElementById('posters-wall');
  postersWall.innerHTML = '';

  const rotations = [-4, 3, -2, 4, -3, 2];
  data.images.slice(1).forEach((imgNum, idx) => {
    const frame = document.createElement('div');
    frame.className = 'poster-frame';
    frame.style.transform = `rotate(${rotations[idx % rotations.length]}deg)`;

    const img = document.createElement('img');
    img.src = getImagePath(imgNum);
    img.alt = `Memory ${imgNum}`;

    frame.addEventListener('click', () => openZoomPhoto(img.src));
    frame.appendChild(img);
    postersWall.appendChild(frame);
  });

  switchStage('room-stage');
}

document.getElementById('tv-image').addEventListener('click', (e) => {
  openZoomPhoto(e.target.src);
});

document.getElementById('back-to-hallway-btn').addEventListener('click', () => {
  switchStage('hallway-stage');

  if (visitedRooms.size === 4 && !kitchenUnlocked) {
    kitchenUnlocked = true;
    setTimeout(() => {
      showPhoneNotification("Come to the kitchen it's a surprise!");
    }, 500);
  }
});

// ==========================================
// 6. KITCHEN & FRIDGE INTERACTION
// ==========================================
document.getElementById('kitchen-back-btn').addEventListener('click', () => {
  switchStage('hallway-stage');
});

const fridge = document.getElementById('fridge');
fridge.addEventListener('click', () => {
  fridge.classList.toggle('open');
});

// ==========================================
// 7. PHOTO ZOOM LIGHTBOX
// ==========================================
const photoModal = document.getElementById('photo-modal');
const zoomedPhoto = document.getElementById('zoomed-photo');

function openZoomPhoto(src) {
  zoomedPhoto.src = src;
  photoModal.classList.remove('hidden');
}

document.getElementById('close-zoom-btn').addEventListener('click', () => {
  photoModal.classList.add('hidden');
});