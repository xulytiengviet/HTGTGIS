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
const licensePlate = document.getElementById('licensePlate');
const confidenceFill = document.getElementById('confidenceFill');
const confidenceText = document.getElementById('confidenceText');
const statusText = document.getElementById('statusText');
const newAnalysisBtn = document.getElementById('newAnalysisBtn');
const downloadBtn = document.getElementById('downloadBtn');
const copyBtn = document.getElementById('copyBtn');
const toast = document.getElementById('toast');

// ===========================
// EVENT LISTENERS
// ===========================

// Click to select file
selectFileBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Ngăn event bubble lên uploadArea
    fileInput.click();
});

uploadArea.addEventListener('click', (e) => {
    // Chỉ trigger khi click vào upload area, không phải button
    if (!selectFileBtn.contains(e.target)) {
        fileInput.click();
    }
});

// File input change
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFileSelect(file);
        // Reset input để có thể chọn lại cùng file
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

// Download button
downloadBtn.addEventListener('click', () => {
    if (currentResult && currentResult.result_image) {
        downloadImage(currentResult.result_image);
    }
});

// Copy button
copyBtn.addEventListener('click', () => {
    if (currentResult && currentResult.license_plate) {
        copyToClipboard(currentResult.license_plate);
    }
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
            // Show results
            currentResult = data;
            displayResults(data);
            showToast('Nhận diện thành công!', 'success');
        } else {
            showToast(data.message || 'Có lỗi xảy ra khi xử lý ảnh', 'error');
            
            // Still show partial results if available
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
 * Display results
 */
function displayResults(data) {
    // Hide preview, show results
    previewArea.style.display = 'none';
    resultSection.style.display = 'block';
    resultSection.classList.add('fade-in-up');
    
    // Display result image
    if (data.result_image_base64) {
        resultImage.src = 'data:image/jpeg;base64,' + data.result_image_base64;
    } else if (data.result_image) {
        resultImage.src = data.result_image;
    }
    
    // Display license plate
    if (data.license_plate && data.license_plate !== 'Không nhận diện được') {
        licensePlate.textContent = data.license_plate;
        licensePlate.style.color = '#10b981';
    } else {
        licensePlate.textContent = 'Không nhận diện được';
        licensePlate.style.color = '#ef4444';
    }
    
    // Display confidence
    const confidence = data.confidence || 0;
    confidenceFill.style.width = confidence + '%';
    confidenceText.textContent = confidence.toFixed(1) + '%';
    
    // Update confidence color based on value
    if (confidence >= 80) {
        confidenceFill.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
    } else if (confidence >= 50) {
        confidenceFill.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
    } else {
        confidenceFill.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
    }
    
    // Display status message
    statusText.textContent = data.message || 'Đã hoàn thành xử lý';
    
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
    
    // Scroll to upload section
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
    
    // Update icon and color based on type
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
 * Download image
 */
function downloadImage(imageUrl) {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = 'license_plate_result.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Đã tải xuống ảnh kết quả!', 'success');
}

/**
 * Copy text to clipboard
 */
function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Đã copy biển số: ' + text, 'success');
        }).catch(err => {
            console.error('Failed to copy:', err);
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

/**
 * Fallback copy method
 */
function fallbackCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();
    
    try {
        document.execCommand('copy');
        showToast('Đã copy biển số: ' + text, 'success');
    } catch (err) {
        console.error('Failed to copy:', err);
        showToast('Không thể copy. Vui lòng copy thủ công.', 'error');
    }
    
    document.body.removeChild(textArea);
}

/**
 * Format file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 License Plate Recognition System Initialized');
    
    // Add animation to hero section
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        heroContent.classList.add('fade-in-up');
    }
    
    // Intersection Observer for animations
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
    
    // Observe sections
    document.querySelectorAll('.feature-card, .result-card').forEach(el => {
        observer.observe(el);
    });
});

// ===========================
// UTILITY FUNCTIONS
// ===========================

/**
 * Debounce function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Throttle function
 */
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ===========================
// KEYBOARD SHORTCUTS
// ===========================
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + U: Upload new image
    if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
        e.preventDefault();
        fileInput.click();
    }
    
    // Escape: Close preview or reset
    if (e.key === 'Escape') {
        if (previewArea.style.display !== 'none') {
            resetUpload();
        } else if (resultSection.style.display !== 'none') {
            resetAll();
        }
    }
    
    // Enter: Analyze if image is selected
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
