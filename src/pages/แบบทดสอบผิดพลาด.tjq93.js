import wixWindow from 'wix-window';
import { session } from "wix-storage";

$w.onReady(() => {
    // 📌 ดึงค่าที่ส่งมาจากหน้าแม่
    const context = wixWindow.lightbox.getContext();

    if (context?.message) {
        $w("#textDetail").text = context.message;
    } else {
        $w("#textDetail").text = "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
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




