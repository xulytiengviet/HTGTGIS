"""
SCRIPT 6: TEST VÀ INFERENCE
Test trained models trên ảnh mới
"""

import cv2
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent))

from integrate_models import AILicensePlateDetector

def test_on_image(image_path):
    """
    Test model trên 1 ảnh
    """
    print("=" * 60)
    print("🧪 TEST TRAINED MODEL")
    print("=" * 60)
    
    print(f"\n📷 Image: {image_path}")
    
    # Load detector
    print("\n⏳ Loading models...")
    detector = AILicensePlateDetector()
    
    # Detect
    print("\n🔍 Detecting...")
    output_image, text, status, message, confidence = detector.detect(image_path)
    
    # Result
    print("\n" + "=" * 60)
    print("📊 KẾT QUẢ")
    print("=" * 60)
    print(f"Status: {status}")
    print(f"Biển số: {text}")
    print(f"Confidence: {confidence:.2%}")
    print(f"Message: {message}")
    
    # Save result
    if output_image is not None:
        output_path = Path(image_path).parent / f"result_{Path(image_path).name}"
        cv2.imwrite(str(output_path), output_image)
        print(f"\n💾 Result saved: {output_path}")
    
    # Show image (optional)
    try:
        import matplotlib.pyplot as plt
        plt.figure(figsize=(12, 6))
        plt.imshow(cv2.cvtColor(output_image, cv2.COLOR_BGR2RGB))
        plt.title(f"Result: {text} ({confidence:.1%})")
        plt.axis('off')
        plt.tight_layout()
        plt.show()
    except:
        print("(Matplotlib not available for display)")

def test_all_in_folder(folder_path):
    """
    Test trên tất cả ảnh trong thư mục
    """
    print("=" * 60)
    print("🧪 TEST ON FOLDER")
    print("=" * 60)
    
    folder = Path(folder_path)
    images = list(folder.glob("*.jpg")) + list(folder.glob("*.png"))
    
    print(f"\n📂 Folder: {folder}")
    print(f"🖼️ Found {len(images)} images")
    
    detector = AILicensePlateDetector()
    
    results = []
    
    for img_path in images:
        print(f"\n{'='*60}")
        print(f"Testing: {img_path.name}")
        
        output_image, text, status, message, confidence = detector.detect(str(img_path))
        
        results.append({
            'image': img_path.name,
            'text': text,
            'confidence': confidence,
            'status': status
        })
        
        print(f"Result: {text} ({confidence:.1%})")
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 SUMMARY")
    print("=" * 60)
    
    success_count = sum(1 for r in results if r['status'] == 'success')
    print(f"Total: {len(results)}")
    print(f"Success: {success_count}")
    print(f"Failed: {len(results) - success_count}")
    print(f"Success Rate: {success_count/len(results)*100:.1f}%")
    
    print("\n" + "=" * 60)
    print("CHI TIẾT")
    print("=" * 60)
    for r in results:
        status_icon = "✅" if r['status'] == 'success' else "❌"
        print(f"{status_icon} {r['image']}: {r['text']} ({r['confidence']:.1%})")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python test_model.py <image_path>")
        print("  python test_model.py <folder_path> --folder")
        print("\nExample:")
        print("  python test_model.py ../yolov8/dataset/images/train/img1.jpg")
        print("  python test_model.py ../yolov8/dataset/images/train/ --folder")
    else:
        path = sys.argv[1]
        
        if len(sys.argv) > 2 and sys.argv[2] == '--folder':
            test_all_in_folder(path)
        else:
            test_on_image(path)
