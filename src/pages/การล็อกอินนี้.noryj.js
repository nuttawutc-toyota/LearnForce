import { session } from 'wix-storage';

$w.onReady(function () {
    // 🔥 ล้างข้อมูล session ทั้งหมด
    session.clear();

    console.log("Session ถูกล้างแล้ว (หน้า Login)");
});