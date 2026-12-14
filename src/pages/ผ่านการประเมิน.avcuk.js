import wixWindow from 'wix-window';
import { session } from "wix-storage";

$w.onReady(() => {
    // รับค่าที่ส่งมาจากหน้า Quiz
    const receivedData = wixWindow.lightbox.getContext();
    if (receivedData) {
        $w('#score').text = `${receivedData.score}`;
        $w('#total').text = `${receivedData.total}`;
        $w('#percentage').text = `${receivedData.percent}`;

        if (receivedData.pdfUrl) {
            // ✅ มี pdfUrl → ใช้งานได้
            $w('#downloadBtn').link = receivedData.pdfUrl;
            $w('#downloadBtn').enable();
        } else {
            // ❌ ไม่มี pdfUrl → disable
            $w('#downloadBtn').disable();
        }
    }
});


// ✅ เพิ่มแค่ตรงนี้
$w("#buttonCancel").onClick(() => {

    // 📌 1) ดึง slug จาก sessionStorage
    const slugCoursePage = session.getItem("slugCoursePage");

    // 📌 2) ปิด Lightbox พร้อมส่ง slug กลับไปหน้าแม่
    wixWindow.lightbox.close({
        redirect: slugCoursePage
    });
});



