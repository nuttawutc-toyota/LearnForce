import wixData from "wix-data";
import wixLocation from 'wix-location';
import { session } from "wix-storage";


let currentItemId; // เก็บ id ของ item ปัจจุบัน

$w.onReady(function () {
  // ✅ รอให้ dynamicDataset โหลดข้อมูลของหน้านี้ก่อน
  $w("#dynamicDataset").onReady(async () => {

    // ดึงข้อมูลของ item ปัจจุบัน
    const currentItem = $w("#dynamicDataset").getCurrentItem();
    console.log("🟢 ข้อมูลของหน้านี้:", currentItem);

    currentItemId = currentItem._id; // เก็บ _id ไว้ใช้ตอนอัปเดต
    
    // ✅ ค่าพื้นฐานจาก collection ปัจจุบัน
    const courseId = currentItem.reference1;      // id หลักสูตร
    const mainCategoryId = currentItem.reference; // id หมวดหมู่หลัก
    const secondaryCategory = currentItem.title_fld;
    const code = currentItem.code;

    // ✅ ใส่ค่าที่มีอยู่แล้วลง input
    $w("#secondaryCategory").value = secondaryCategory || "";
    $w("#code").value = code || "";

    // ✅ ดึงชื่อหลักสูตรโดยใช้ id
    if (courseId) {
      try {
        const courseData = await wixData.get("12c4b1bf0ad7b1d", courseId);

        if (courseData) {
          console.log("📘 ข้อมูลหลักสูตรที่ดึงได้:", courseData);
          $w("#course").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหลักสูตรที่มี ID นี้:", courseId);
          $w("#course").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลหลักสูตรไม่สำเร็จ:", err);
        $w("#course").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#course").value = "";
    }

    // ✅ ดึงชื่อหมวดหมู่หลักโดยใช้ id
    if (mainCategoryId) {
      try {
        const courseData = await wixData.get("12c1bybbuj0adb5dve2i", mainCategoryId);

        if (courseData) {
          console.log("📘 ข้อมูลหลักสูตรที่ดึงได้:", courseData);
          $w("#mainCategory").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหลักสูตรที่มี ID นี้:", mainCategoryId);
          $w("#mainCategory").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลหลักสูตรไม่สำเร็จ:", err);
        $w("#mainCategory").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#mainCategory").value = "";
    }

    // ✅ แสดงข้อมูลใน console สำหรับ debug
    console.log("🎯 หมวดหมู่รอง:", secondaryCategory);
    console.log("🎯 รหัสหมวดหมู่:", code);
    console.log("🎯 ID หลักสูตร:", courseId);
    
  });
});


$w("#buttonSave").onClick(async () => {
  const newSecondary = $w("#secondaryCategory").value.trim();


  try {

    $w("#textStatus").text = "กำลังบันทึกข้อมูล...";
    $w("#textStatus").show();
    // ✅ ดึงข้อมูล item เดิมจาก collection
    const currentItem = await wixData.get("72cz1bbkv0adu2j7g", currentItemId);

    // ✅ เปลี่ยนแค่ชื่อ
    currentItem.title_fld = newSecondary;

    // ✅ ส่งกลับไปอัปเดต พร้อมฟิลด์อื่นๆ ที่ยังอยู่ครบ
    const updated = await wixData.update("72cz1bbkv0adu2j7g", currentItem);

    console.log("✅ อัปเดตสำเร็จ:", updated);
    $w("#textStatus").text = "บันทึกสำเร็จ ✅";
    session.setItem("lastSubcategoryId", currentItemId);
    wixLocation.to("/จัดการหมวดหมู่รอง"); 

  } catch (err) {
    console.error("❌ อัปเดตไม่สำเร็จ:", err);
    $w("#textStatus").style.color = "#ff3b30"; // แดง
    $w("#textStatus").text = "เกิดข้อผิดพลาด ❌";
  }
});


$w("#goToAllSubcategory").onClick(() => {
    session.setItem("lastSubcategoryId", currentItemId);
    wixLocation.to("/จัดการหมวดหมู่รอง"); 
});

