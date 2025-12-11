"""
UTILITY: Tạo label file tự động từ tên file
Nếu tên file có chứa biển số
"""

import os
from pathlib import Path

def auto_label_from_filename():
    """
    Tự động tạo label nếu tên file chứa biển số
    Ví dụ: 51H12345_001.jpg → 51H12345
    """
    
    print("=" * 60)
    print("🤖 AUTO LABEL FROM FILENAME")
    print("=" * 60)
    
    base_path = Path(__file__).parent.parent
    ocr_images = base_path / "ocr" / "dataset" / "images"
    
    if not ocr_images.exists():
        print("❌ Thư mục OCR images không tồn tại")
        return
    
    import re
    
    # Pattern biển số VN: 2-3 số + 1 chữ + 4-5 số
    pattern = r'\d{2,3}[A-Z]\d{4,5}'
    
    count = 0
    
    for img_file in ocr_images.glob("*.jpg"):
        txt_file = img_file.with_suffix('.txt')
        
        # Nếu đã có label thì skip
        if txt_file.exists():
            continue
        
        # Tìm biển số trong tên file
        filename = img_file.stem
        match = re.search(pattern, filename.upper())
        
        if match:
            plate = match.group(0)
            
            # Tạo label file
            with open(txt_file, 'w') as f:
                f.write(plate)
            
            print(f"✅ {img_file.name} → {plate}")
            count += 1
    
    print(f"\n✅ Đã tạo {count} label files")
    print("\n⚠️ LƯU Ý: Hãy kiểm tra lại các label tự động!")

if __name__ == "__main__":
    auto_label_from_filename()
