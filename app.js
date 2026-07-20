const MODES = {
    4: {
        blockWidth: 510,
        blockHeight: 123,
        photoSize: 123,
        gap: 6,
        outputWidth: 246,
        outputHeight: 246
    },
    5: {
        blockWidth: 390,
        blockHeight: 45,
        photoSize: 75,
        gap: 3,
        outputWidth: 150,
        outputHeight: 90
    },
    6: {
        blockWidth: 508,
        blockHeight: 338,
        photoSize: 168,
        gap: 2,
        outputWidth: 168,
        outputHeight: 168,
        cols: 3,
        rows: 2
    }
};

let mode = 4;

const fileInput = document.getElementById('fileInput');
const fileBtn = document.getElementById('fileBtn');
const stageMode = document.getElementById('stage-mode');
const stageUpload = document.getElementById('stage-upload');
const stageCanvas = document.getElementById('stage-canvas');
const stageResults = document.getElementById('stage-results');
const modeNextBtn = document.getElementById('modeNextBtn');
const backBtn = document.getElementById('backBtn');
const sourceImg = document.getElementById('sourceImg');
const resetBtn = document.getElementById('resetBtn');
const generateBtn = document.getElementById('generateBtn');
const dlZip = document.getElementById('dlZip');
const previewStrip = document.getElementById('previewStrip');
const modeInputs = document.querySelectorAll('input[name="mode"]');
const modePreview = document.getElementById('modePreview');
const modeSubtitleTexts = document.querySelectorAll('.mode-subtitle-text');
const stagesTrack = document.getElementById('stagesTrack');

const stages = [stageMode, stageUpload, stageCanvas, stageResults];
const stageNames = ['mode', 'upload', 'canvas', 'results'];

let image = null;
let cropper = null;
let originalName = 'photo';
let zipUrl = null;
let currentStage = 'mode';

modeInputs.forEach(input => {
    input.addEventListener('change', () => {
        mode = parseInt(input.value, 10);
        if (modePreview) {
            modePreview.classList.remove('mode-4', 'mode-5', 'mode-6');
            modePreview.classList.add('mode-' + mode);
        }
        updateModeSubtitles();
    });
});

function updateModeSubtitles() {
    modeSubtitleTexts.forEach(el => {
        el.textContent = mode + ' фото';
    });
}

modeNextBtn.addEventListener('click', () => {
    showStage('upload');
});

function getMode() {
    return MODES[mode];
}

fileBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    originalName = file.name.replace(/\.[^.]+$/, '') || 'photo';

    const reader = new FileReader();
    reader.onload = (evt) => {
        const dataUrl = evt.target.result;
        image = new Image();
        image.onload = () => {
            sourceImg.addEventListener('load', () => {
                showStage('canvas');
                initCropper();
            }, { once: true });
            sourceImg.src = dataUrl;
        };
        image.src = dataUrl;
    };
    reader.readAsDataURL(file);
});

function initCropper() {
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }
    const cfg = getMode();
    cropper = new Cropper(sourceImg, {
        aspectRatio: cfg.blockWidth / cfg.blockHeight,
        viewMode: 1,
        autoCropArea: 1,
        dragMode: 'crop',
        cropBoxMovable: true,
        cropBoxResizable: true,
        rotatable: false,
        scalable: false,
        zoomable: true,
        guides: true,
        center: false,
        background: false,
        checkCrossOrigin: false
    });
}

resetBtn.addEventListener('click', () => {
    if (cropper) cropper.reset();
});

function goBack() {
    if (currentStage === 'upload') showStage('mode');
    else if (currentStage === 'canvas') {
        if (cropper) {
            cropper.destroy();
            cropper = null;
        }
        showStage('upload');
    } else if (currentStage === 'results') showStage('canvas');
}

backBtn.addEventListener('click', goBack);

function showStage(name) {
    currentStage = name;

    const index = stageNames.indexOf(name);
    if (index === -1) return;

    stages.forEach((stage, i) => {
        stage.classList.toggle('active', i === index);
    });

    if (stagesTrack) {
        stagesTrack.style.transform = `translateX(-${index * 25}%)`;
    }

    if (backBtn) {
        backBtn.classList.toggle('hidden', name === 'mode');
    }
}

function getCropInNaturalCoords() {
    if (!cropper) return null;
    const data = cropper.getData();
    return {
        x: data.x,
        y: data.y,
        w: data.width,
        h: data.height
    };
}

function cropPart(srcX, srcY, srcW, srcH, outputWidth, outputHeight) {
    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(
        image,
        srcX, srcY, srcW, srcH,
        0, 0, outputWidth, outputHeight
    );
    return canvas.toDataURL('image/png');
}

function downloadDataUrl(dataUrl, filename) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);

    try {
        link.click();
    } catch (e) {
        console.error('Download click failed:', e);
    }

    setTimeout(() => {
        if (link.parentNode) document.body.removeChild(link);
    }, 1000);
}

function makeFilename(i) {
    return originalName + '_фотостатус_' + (i + 1) + '.png';
}

function dataUrlToBase64(dataUrl) {
    return dataUrl.split(',')[1];
}

async function buildZip(dataUrls) {
    if (typeof JSZip === 'undefined') {
        throw new Error('JSZip not loaded');
    }
    const zip = new JSZip();
    dataUrls.forEach((dataUrl, i) => {
        zip.file(makeFilename(i), dataUrlToBase64(dataUrl), { base64: true });
    });
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    return URL.createObjectURL(blob);
}

function renderPreviews(dataUrls, outputWidth, outputHeight) {
    previewStrip.innerHTML = '';
    previewStrip.classList.toggle('preview-strip-grid', mode === 6);
    const previewScale = mode === 6 ? 0.75 : 0.5;
    dataUrls.forEach((dataUrl, i) => {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = 'Фото ' + (i + 1);
        img.style.width = Math.round(outputWidth * previewScale) + 'px';
        img.style.height = Math.round(outputHeight * previewScale) + 'px';
        previewStrip.appendChild(img);
    });
}

generateBtn.addEventListener('click', () => {
    if (!image || !cropper) return;

    const cfg = getMode();
    const crop = getCropInNaturalCoords();
    if (!crop) return;

    const generated = [];
    if (cfg.cols && cfg.rows) {
        for (let row = 0; row < cfg.rows; row++) {
            for (let col = 0; col < cfg.cols; col++) {
                const srcX = crop.x + ((col * (cfg.photoSize + cfg.gap)) / cfg.blockWidth) * crop.w;
                const srcY = crop.y + ((row * (cfg.photoSize + cfg.gap)) / cfg.blockHeight) * crop.h;
                const srcW = (cfg.photoSize / cfg.blockWidth) * crop.w;
                const srcH = (cfg.photoSize / cfg.blockHeight) * crop.h;
                generated.push(cropPart(srcX, srcY, srcW, srcH, cfg.outputWidth, cfg.outputHeight));
            }
        }
    } else {
        for (let i = 0; i < mode; i++) {
            const offset = i * (cfg.photoSize + cfg.gap);
            const srcX = crop.x + (offset / cfg.blockWidth) * crop.w;
            const srcY = crop.y;
            const srcW = (cfg.photoSize / cfg.blockWidth) * crop.w;
            const srcH = crop.h;
            generated.push(cropPart(srcX, srcY, srcW, srcH, cfg.outputWidth, cfg.outputHeight));
        }
    }

    renderPreviews(generated, cfg.outputWidth, cfg.outputHeight);

    if (zipUrl) {
        URL.revokeObjectURL(zipUrl);
        zipUrl = null;
    }
    dlZip.disabled = true;
    dlZip.textContent = 'Создаётся архив…';

    buildZip(generated)
        .then(url => {
            zipUrl = url;
            dlZip.disabled = false;
            dlZip.textContent = 'Скачать архивом';
        })
        .catch(e => {
            console.error('Failed to build zip:', e);
            dlZip.disabled = false;
            dlZip.textContent = 'Скачать архивом';
        });

    showStage('results');
});

dlZip.addEventListener('click', () => {
    if (!zipUrl) return;
    downloadDataUrl(zipUrl, originalName + '_фотостатус.zip');
});
