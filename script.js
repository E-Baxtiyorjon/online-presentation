let blocks = JSON.parse(localStorage.getItem('lessonBlocks')) || [];
let currentBlockType = null;

const slidesContainer = document.getElementById('slidesContainer');
const emptyState = document.getElementById('emptyState');
const editorModal = document.getElementById('editorModal');
const modalTitle = document.getElementById('modalTitle');
const modalFields = document.getElementById('modalFields');
const blockForm = document.getElementById('blockForm');
const themeToggle = document.getElementById('themeToggle');
const lessonTitleInput = document.getElementById('lessonTitle');
const pptInput = document.getElementById('pptInput');
const clearBtn = document.getElementById('clearBtn');
const replayAllBtn = document.getElementById('replayAllBtn');
const deviceTabs = document.querySelectorAll('.device-tab');
const pillIndicator = document.getElementById('pillIndicator');
const modeBadge = document.getElementById('modeBadge');

const LARGE_VIDEO_WARNING = "Hurmatli foydalanuvchi, yuklanayotgan video hajmi 10 MB dan ortiq bo‘lsa, sahifa qulay va tez ishlashi uchun uni YouTube’ga joylab yoki YouTube’dagi tayyor videoning havolasini olib kiritganingiz ma’qul!";

function toNewUzbek(text) {
    if (!text) return '';
    return text
        .replace(/O['ʻ‘’`]/g, 'Õ')
        .replace(/o['ʻ‘’`]/g, 'õ')
        .replace(/G['ʻ‘’`]/g, 'Ğ')
        .replace(/g['ʻ‘’`]/g, 'ğ')
        .replace(/SH/g, 'Ş')
        .replace(/Sh/g, 'Ş')
        .replace(/sh/g, 'ş')
        .replace(/CH/g, 'Ç')
        .replace(/Ch/g, 'Ç')
        .replace(/ch/g, 'ç');
}

function positionPill(targetTab) {
    if (!targetTab || !pillIndicator) return;
    pillIndicator.style.width = `${targetTab.offsetWidth}px`;
    pillIndicator.style.transform = `translateX(${targetTab.offsetLeft - 4}px)`;
}

function setDeviceMode(mode) {
    document.body.classList.remove('view-desktop', 'view-tablet', 'view-mobile');
    document.body.classList.add(`view-${mode}`);

    let activeTab = null;
    deviceTabs.forEach(tab => {
        const isMatch = tab.dataset.mode === mode;
        tab.classList.toggle('active', isMatch);
        if (isMatch) activeTab = tab;
    });

    if (mode === 'desktop') modeBadge.textContent = 'A4 • Kompyuter';
    if (mode === 'tablet') modeBadge.textContent = 'Planşet • Tikka';
    if (mode === 'mobile') modeBadge.textContent = 'Telefon / TV';

    positionPill(activeTab);
}

deviceTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        setDeviceMode(tab.dataset.mode);
    });
});

window.addEventListener('resize', () => {
    const activeTab = document.querySelector('.device-tab.active');
    positionPill(activeTab);
});

function initTheme() {
    const savedTheme = localStorage.getItem('themeMode');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
    setDeviceMode('desktop');
}

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('themeMode', isDark ? 'dark' : 'light');
});

lessonTitleInput.value = toNewUzbek(localStorage.getItem('lessonTitle') || 'Yangi Onlayn Dars');
lessonTitleInput.addEventListener('input', (e) => {
    const converted = toNewUzbek(e.target.value);
    e.target.value = converted;
    localStorage.setItem('lessonTitle', converted);
});

replayAllBtn.addEventListener('click', () => {
    const allQuizOptions = document.querySelectorAll('.quiz-option');
    allQuizOptions.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('correct', 'wrong');
    });
});

clearBtn.addEventListener('click', () => {
    if (confirm(toNewUzbek("Barcha slayd va ma'lumotlarni o'chirmoqchimisiz?"))) {
        blocks = [];
        saveAndRender();
    }
});

pptInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileUrl = URL.createObjectURL(file);
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);

    blocks.push({
        id: Date.now(),
        type: 'ppt',
        fileName: file.name,
        fileSize: `${sizeMB} MB`,
        fileUrl: fileUrl
    });

    saveAndRender();
    pptInput.value = '';
});

function openModal(type) {
    currentBlockType = type;
    modalFields.innerHTML = '';

    if (type === 'text') {
        modalTitle.textContent = "Ma'lumot qõşiş";
        modalFields.innerHTML = `
            <div class="form-group">
                <label>Sarlavha</label>
                <input type="text" id="fieldTitle" required placeholder="Mavzu sarlavhasi">
            </div>
            <div class="form-group">
                <label>Matn</label>
                <textarea id="fieldText" required placeholder="Dars matnini kiriting..."></textarea>
            </div>
        `;
    } else if (type === 'image') {
        modalTitle.textContent = "Rasm joylaş";
        modalFields.innerHTML = `
            <div class="form-group">
                <label>Rasm sarlavhasi (ixtiyoriy)</label>
                <input type="text" id="fieldTitle" placeholder="Rasm izohi">
            </div>
            <div class="form-group">
                <label>Qurilmadan rasm tanlang</label>
                <input type="file" id="fieldImageFile" accept="image/*">
            </div>
            <div class="form-group">
                <label>Yoki rasm havolasini (URL) kiriting</label>
                <input type="url" id="fieldImageUrl" placeholder="https://...">
            </div>
        `;
    } else if (type === 'text-image') {
        modalTitle.textContent = "Rasm va Ma'lumot qõşiş";
        modalFields.innerHTML = `
            <div class="form-group">
                <label>Sarlavha</label>
                <input type="text" id="fieldTitle" required placeholder="Slayd sarlavhasi">
            </div>
            <div class="form-group">
                <label>Ma'lumot matni</label>
                <textarea id="fieldText" required placeholder="Rasm yonida turuvçi matn..."></textarea>
            </div>
            <div class="form-group">
                <label>Qurilmadan rasm tanlang</label>
                <input type="file" id="fieldImageFile" accept="image/*">
            </div>
            <div class="form-group">
                <label>Yoki rasm havolasi (URL) kiriting</label>
                <input type="url" id="fieldImageUrl" placeholder="https://...">
            </div>
        `;
    } else if (type === 'video') {
        modalTitle.textContent = "Video joylaş";
        modalFields.innerHTML = `
            <div class="form-group">
                <label>Video sarlavhasi</label>
                <input type="text" id="fieldTitle" required placeholder="Video dars nomi">
            </div>
            <div class="form-group">
                <label>YouTube havolasi</label>
                <input type="url" id="fieldVideoUrl" placeholder="https://www.youtube.com/watch?v=...">
            </div>
            <div class="form-group">
                <label>Yoki kompyuterdan video fayl yuklang (10 MB gacha)</label>
                <input type="file" id="fieldVideoFile" accept="video/*">
            </div>
        `;
    } else if (type === 'quiz') {
        modalTitle.textContent = "Test savoli tuziş";
        modalFields.innerHTML = `
            <div class="form-group">
                <label>Savol matni</label>
                <input type="text" id="fieldQuestion" required placeholder="Savolni yozing...">
            </div>
            <div class="form-group">
                <label>A variant</label>
                <input type="text" id="opt0" required placeholder="1-javob">
            </div>
            <div class="form-group">
                <label>B variant</label>
                <input type="text" id="opt1" required placeholder="2-javob">
            </div>
            <div class="form-group">
                <label>C variant</label>
                <input type="text" id="opt2" required placeholder="3-javob">
            </div>
            <div class="form-group">
                <label>Tõğri javob</label>
                <select id="correctOpt">
                    <option value="0">A variant</option>
                    <option value="1">B variant</option>
                    <option value="2">C variant</option>
                </select>
            </div>
        `;
    }

    editorModal.classList.remove('hidden');
}

function closeModal() {
    editorModal.classList.add('hidden');
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function convertYoutubeUrl(url) {
    const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regExp);
    return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

blockForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = Date.now();

    if (currentBlockType === 'text') {
        blocks.push({
            id,
            type: 'text',
            title: toNewUzbek(document.getElementById('fieldTitle').value),
            text: toNewUzbek(document.getElementById('fieldText').value)
        });
    } else if (currentBlockType === 'image' || currentBlockType === 'text-image') {
        const fileInput = document.getElementById('fieldImageFile');
        const urlInput = document.getElementById('fieldImageUrl').value;
        let imgSrc = urlInput;

        if (fileInput.files && fileInput.files[0]) {
            imgSrc = await readFileAsDataURL(fileInput.files[0]);
        }

        if (!imgSrc) {
            alert("Iltimos, rasm tanlang yoki URL kiriting!");
            return;
        }

        blocks.push({
            id,
            type: currentBlockType,
            title: toNewUzbek(document.getElementById('fieldTitle').value),
            text: currentBlockType === 'text-image' ? toNewUzbek(document.getElementById('fieldText').value) : '',
            image: imgSrc
        });
    } else if (currentBlockType === 'video') {
        const videoUrl = document.getElementById('fieldVideoUrl').value;
        const videoFile = document.getElementById('fieldVideoFile').files[0];

        if (videoFile) {
            if (videoFile.size > 10 * 1024 * 1024) {
                alert(LARGE_VIDEO_WARNING);
                return;
            }
            const base64Video = await readFileAsDataURL(videoFile);
            blocks.push({
                id,
                type: 'video',
                isLocal: true,
                title: toNewUzbek(document.getElementById('fieldTitle').value),
                src: base64Video
            });
        } else if (videoUrl) {
            blocks.push({
                id,
                type: 'video',
                isLocal: false,
                title: toNewUzbek(document.getElementById('fieldTitle').value),
                src: convertYoutubeUrl(videoUrl)
            });
        } else {
            alert("YouTube havola yoki video fayl kiriting!");
            return;
        }
    } else if (currentBlockType === 'quiz') {
        blocks.push({
            id,
            type: 'quiz',
            question: toNewUzbek(document.getElementById('fieldQuestion').value),
            options: [
                toNewUzbek(document.getElementById('opt0').value),
                toNewUzbek(document.getElementById('opt1').value),
                toNewUzbek(document.getElementById('opt2').value)
            ],
            correct: parseInt(document.getElementById('correctOpt').value)
        });
    }

    closeModal();
    saveAndRender();
});

function deleteBlock(id) {
    blocks = blocks.filter(b => b.id !== id);
    saveAndRender();
}

function moveBlock(index, direction) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= blocks.length) return;
    [blocks[index], blocks[newIndex]] = [blocks[newIndex], blocks[index]];
    saveAndRender();
}

function checkAnswer(btn, selectedIndex, correctIndex) {
    const parent = btn.parentElement;
    const buttons = parent.querySelectorAll('.quiz-option');

    buttons.forEach((b, idx) => {
        b.disabled = true;
        if (idx === correctIndex) {
            b.classList.add('correct');
        }
    });

    if (selectedIndex !== correctIndex) {
        btn.classList.add('wrong');
    }
}

function replaySingleQuiz(quizId) {
    const container = document.getElementById(`quiz-opts-${quizId}`);
    if (!container) return;
    const buttons = container.querySelectorAll('.quiz-option');
    buttons.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('correct', 'wrong');
    });
}

function saveAndRender() {
    try {
        const persistable = blocks.filter(b => b.type !== 'ppt');
        localStorage.setItem('lessonBlocks', JSON.stringify(persistable));
    } catch (e) {
        alert(LARGE_VIDEO_WARNING);
    }
    renderBlocks();
}

function renderBlocks() {
    slidesContainer.innerHTML = '';

    if (blocks.length === 0) {
        slidesContainer.appendChild(emptyState);
        return;
    }

    blocks.forEach((block, index) => {
        const card = document.createElement('div');
        card.className = 'slide-block';

        const replayBtn = block.type === 'quiz'
            ? `<button class="block-btn replay" onclick="replaySingleQuiz(${block.id})" title="Testni qayta işlaş">🔄 Qayta işlaş</button>`
            : '';

        const controls = `
            <div class="block-top-bar">
                <div class="block-actions">
                    ${replayBtn}
                    <button class="block-btn" onclick="moveBlock(${index}, -1)" title="Yuqoriga">↑</button>
                    <button class="block-btn" onclick="moveBlock(${index}, 1)" title="Pastga">↓</button>
                    <button class="block-btn delete" onclick="deleteBlock(${block.id})" title="Õçiriş">✕</button>
                </div>
            </div>
        `;

        if (block.type === 'text') {
            card.innerHTML = `${controls}<h3>${toNewUzbek(block.title)}</h3><p>${toNewUzbek(block.text)}</p>`;
        } else if (block.type === 'image') {
            card.innerHTML = `${controls}${block.title ? `<h3>${toNewUzbek(block.title)}</h3>` : ''}<img src="${block.image}" class="slide-img" alt="Rasm">`;
        } else if (block.type === 'text-image') {
            card.innerHTML = `
                ${controls}
                <h3>${toNewUzbek(block.title)}</h3>
                <div class="split-layout">
                    <p>${toNewUzbek(block.text)}</p>
                    <img src="${block.image}" alt="Slayd rasmi">
                </div>
            `;
        } else if (block.type === 'video') {
            const player = block.isLocal
                ? `<video src="${block.src}" controls></video>`
                : `<iframe src="${block.src}" allowfullscreen></iframe>`;
            card.innerHTML = `${controls}<h3>${toNewUzbek(block.title)}</h3><div class="video-wrapper">${player}</div>`;
        } else if (block.type === 'quiz') {
            const optionsHtml = block.options.map((opt, idx) => `
                <button class="quiz-option" onclick="checkAnswer(this, ${idx}, ${block.correct})">
                    ${String.fromCharCode(65 + idx)}) ${toNewUzbek(opt)}
                </button>
            `).join('');
            card.innerHTML = `${controls}<h3>❓ ${toNewUzbek(block.question)}</h3><div id="quiz-opts-${block.id}" class="quiz-options">${optionsHtml}</div>`;
        } else if (block.type === 'ppt') {
            card.innerHTML = `
                ${controls}
                <div class="ppt-card">
                    <div class="ppt-info">
                        <span class="ppt-icon">📊</span>
                        <div>
                            <h4>${block.fileName}</h4>
                            <p>PowerPoint taqdimot fayli • ${block.fileSize}</p>
                        </div>
                    </div>
                    <a href="${block.fileUrl}" download="${block.fileName}" class="ppt-download">Yuklab oliş</a>
                </div>
            `;
        }

        slidesContainer.appendChild(card);
    });
}

initTheme();
renderBlocks();