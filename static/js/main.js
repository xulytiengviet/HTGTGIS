// ===========================
// GLOBAL VARIABLES
// ===========================
let selectedFile = null;
let currentResult = null;

// ===========================
// DOM ELEMENTS
// ===========================
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const selectFileBtn = document.getElementById('selectFileBtn');
const previewArea = document.getElementById('previewArea');
const previewImage = document.getElementById('previewImage');
const closePreview = document.getElementById('closePreview');
const analyzeBtn = document.getElementById('analyzeBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const resultSection = document.getElementById('resultSection');
const resultImage = document.getElementById('resultImage');
const newAnalysisBtn = document.getElementById('newAnalysisBtn');
const toast = document.getElementById('toast');

// ===========================
// EVENT LISTENERS
// ===========================

// Click to select file
selectFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
});

uploadArea.addEventListener('click', (e) => {
    if (!selectFileBtn.contains(e.target)) {
        fileInput.click();
    }
});

// File input change
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFileSelect(file);
        e.target.value = '';
    }
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    const file = e.dataTransfer.files[0];
    if (file && isValidImageFile(file)) {
        handleFileSelect(file);
    } else {
        showToast('Vui lòng chọn file ảnh hợp lệ', 'error');
    }
});

// Close preview
closePreview.addEventListener('click', () => {
    resetUpload();
});

// Analyze button
analyzeBtn.addEventListener('click', () => {
    if (selectedFile) {
        analyzeImage();
    }
});

// New analysis button
newAnalysisBtn.addEventListener('click', () => {
    resetAll();
});

// Smooth scroll for navigation
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
            
            // Update active link
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        }
    });
});

// ===========================
// FUNCTIONS
// ===========================

/**
 * Validate if file is an image
 */
function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/gif'];
    return validTypes.includes(file.type);
}

/**
 * Handle file selection
 */
function handleFileSelect(file) {
    if (!isValidImageFile(file)) {
        showToast('Định dạng file không hợp lệ. Vui lòng chọn file ảnh.', 'error');
        return;
    }
    
    if (file.size > 16 * 1024 * 1024) {
        showToast('File quá lớn. Kích thước tối đa là 16MB.', 'error');
        return;
    }
    
    selectedFile = file;
    
    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        uploadArea.style.display = 'none';
        previewArea.style.display = 'block';
        previewArea.classList.add('fade-in-up');
    };
    reader.readAsDataURL(file);
}

/**
 * Analyze image
 */
async function analyzeImage() {
    if (!selectedFile) {
        showToast('Vui lòng chọn ảnh trước!', 'error');
        return;
    }
    
    // Show loading
    showLoading();
    
    // Prepare form data
    const formData = new FormData();
    formData.append('file', selectedFile);
    
    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (response.ok && data.status === 'success') {
            currentResult = data;
            displayResults(data);
            const message = data.count > 0 ? `Tìm thấy ${data.count} biển số!` : 'Đã phân tích xong!';
            showToast(message, 'success');
        } else {
            showToast(data.message || 'Có lỗi xảy ra khi xử lý ảnh', 'error');
            
            if (data.result_image_base64) {
                currentResult = data;
                displayResults(data);
            }
        }
    } catch (error) {
        hideLoading();
        console.error('Error:', error);
        showToast('Không thể kết nối đến server. Vui lòng thử lại.', 'error');
    }
}

/**
 * Display results - Simplified (only show image)
 */
function displayResults(data) {
    previewArea.style.display = 'none';
    resultSection.style.display = 'block';
    resultSection.classList.add('fade-in-up');
    
    // Display result image
    if (data.result_image_base64) {
        resultImage.src = 'data:image/jpeg;base64,' + data.result_image_base64;
    } else if (data.result_image) {
        resultImage.src = data.result_image;
    }
    
    // Scroll to results
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: 'smooth' });
    }, 300);
}

/**
 * Reset upload area
 */
function resetUpload() {
    selectedFile = null;
    fileInput.value = '';
    previewArea.style.display = 'none';
    uploadArea.style.display = 'block';
    uploadArea.classList.add('fade-in-up');
}

/**
 * Reset all
 */
function resetAll() {
    resetUpload();
    resultSection.style.display = 'none';
    currentResult = null;
    
    document.querySelector('.upload-section').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Show loading overlay
 */
function showLoading() {
    loadingOverlay.classList.add('active');
}

/**
 * Hide loading overlay
 */
function hideLoading() {
    loadingOverlay.classList.remove('active');
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = toast.querySelector('i');
    
    toastMessage.textContent = message;
    
    if (type === 'success') {
        toast.style.background = '#10b981';
        toastIcon.className = 'fas fa-check-circle';
    } else if (type === 'error') {
        toast.style.background = '#ef4444';
        toastIcon.className = 'fas fa-exclamation-circle';
    } else if (type === 'info') {
        toast.style.background = '#3b82f6';
        toastIcon.className = 'fas fa-info-circle';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 License Plate Recognition System Initialized');
    
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        heroContent.classList.add('fade-in-up');
    }
    
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
            }
        });
    }, observerOptions);
    
    document.querySelectorAll('.feature-card').forEach(el => {
        observer.observe(el);
    });
});

// ===========================
// KEYBOARD SHORTCUTS
// ===========================
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
        e.preventDefault();
        fileInput.click();
    }
    
    if (e.key === 'Escape') {
        if (previewArea.style.display !== 'none') {
            resetUpload();
        } else if (resultSection.style.display !== 'none') {
            resetAll();
        }
    }
    
    if (e.key === 'Enter' && selectedFile && previewArea.style.display !== 'none') {
        analyzeImage();
    }
});

// ===========================
// ERROR HANDLING
// ===========================
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
});
