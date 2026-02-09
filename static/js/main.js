
// ==========================================
// TRANG THAI TOAN CUC
// selectedFile: file nguoi dung chon de phan tich
// currentResult: payload ket qua moi nhat tu backend
// ==========================================

let selectedFile = null;
let currentResult = null;

// ==========================================
// THAM CHIEU DOM (cache mot lan de tranh query lap lai)
// ==========================================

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


// Bam de chon file (ho tro nut nam trong vung keo tha)
selectFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
});

uploadArea.addEventListener('click', (e) => {
    if (!selectFileBtn.contains(e.target)) {
        fileInput.click();
    }
});

// File input thay doi (duong dan chon file thu cong)
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFileSelect(file);
        e.target.value = '';
    }
});

// Keo tha file vao vung upload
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

// Dong khung xem truoc va quay lai trang thai upload
closePreview.addEventListener('click', () => {
    resetUpload();
});

// Goi xu ly phan tich o backend
analyzeBtn.addEventListener('click', () => {
    if (selectedFile) {
        analyzeImage();
    }
});

// Bat dau lai tu dau
newAnalysisBtn.addEventListener('click', () => {
    resetAll();
});

// Cuon mem cho nav links va doi trang thai active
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


// ==========================================
// CAC HAM CHINH
// ==========================================

/**
 * Kiem tra file co phai anh hop le
 */
function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/gif'];
    return validTypes.includes(file.type);
}

/**
 * Xu ly file duoc chon: kiem tra, xem truoc, luu trang thai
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
    
    // Hien thi xem truoc tu file local truoc khi upload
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
 * Phan tich anh: POST len backend, hien thi ket qua, xu ly loi
 */
async function analyzeImage() {
    if (!selectedFile) {
        showToast('Vui lòng chọn ảnh trước!', 'error');
        return;
    }
    
    // Hien overlay loading trong khi cho server tra ve
    showLoading();
    
    // Tao form-data multipart gui file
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
 * Hien ket qua - don gian (chi hien anh)
 */
function displayResults(data) {
    previewArea.style.display = 'none';
    resultSection.style.display = 'block';
    resultSection.classList.add('fade-in-up');
    
    // Uu tien base64 tra ve; neu khong co thi dung duong dan anh
    if (data.result_image_base64) {
        resultImage.src = 'data:image/jpeg;base64,' + data.result_image_base64;
    } else if (data.result_image) {
        resultImage.src = data.result_image;
    }
    
    // Cuon xuong khu vuc ket qua sau mot khoang delay nho de ra hieu ung
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: 'smooth' });
    }, 300);
}

/**
 * Dua khu vuc upload ve trang thai mac dinh
 */
function resetUpload() {
    selectedFile = null;
    fileInput.value = '';
    previewArea.style.display = 'none';
    uploadArea.style.display = 'block';
    uploadArea.classList.add('fade-in-up');
}

/**
 * Reset toan bo luong: upload + ket qua
 */
function resetAll() {
    resetUpload();
    resultSection.style.display = 'none';
    currentResult = null;
    
    document.querySelector('.upload-section').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Bat overlay loading
 */
function showLoading() {
    loadingOverlay.classList.add('active');
}

/**
 * Tat overlay loading
 */
function hideLoading() {
    loadingOverlay.classList.remove('active');
}

/**
 * Hien thong bao toast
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
 * Khoi tao UI khi page load: animation hero + observer cuon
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
// PHIM TAT BAN PHIM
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

// =============+==============
// XU LY LOI TOAN CUC
// ===========================
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
});
