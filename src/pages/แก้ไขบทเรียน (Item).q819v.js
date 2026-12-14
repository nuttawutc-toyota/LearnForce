import wixData from "wix-data";
import wixLocation from 'wix-location';
import { session } from "wix-storage";


let currentItemId;
let courseLessonId;   // id คอร์สเรียน
let syllabusId;       // reference = หลักสูตร
let mainCategoryId;   // reference1 = หมวดหมู่หลัก
let seconCategoryId;  // reference2 = หมวดหมู่รอง

let slugCodePage; 

// ฟังก์ชันสำหรับกำหนด input ให้รับเฉพาะ 0–100 และจำนวนเต็ม
function setupNumberInput(inputId) {
    $w(inputId).onInput(() => {

        // ⭐ เปลี่ยนเป็นการแปลงเป็น String ก่อนจากนั้นเอาแต่ตัวเลข
        let raw = String($w(inputId).value).replace(/\D/g, "");

        if (raw === "") {
            $w(inputId).value = ""; // ถ้าไม่ป้อนค่าเลยให้ input เป็นค่าว่าง
            return;
        }

        let value = parseInt(raw, 10); // แปลงเป็นจำนวนเต็ม

        if (value < 0) value = 0;  // หากน้อยกว่า 0 ให้เป็น 0
        if (value > 100) value = 100;  // หากมากกว่า 100 ให้เป็น 100

        $w(inputId).value = value;  // กำหนดค่าที่เป็นตัวเลขให้กับ input
    });
}




const DISPLAY_TIME = 6000;

$w.onReady(function () {

  setupNumberInput("#numTest");
  setupNumberInput("#percentagePass"); 

  $w("#dynamicDataset").onReady(async () => {
    try {
      // ✅ ดึงข้อมูลของหน้าไดนามิก (บทเรียน)
      const currentItem = $w("#dynamicDataset").getCurrentItem();
      console.log("🟢 ข้อมูลบทเรียน:", currentItem);

      currentItemId = currentItem._id;
      $w("#courseLessonName").value = currentItem.title_fld || "";
      $w("#numTest").value = currentItem.number || "";
      $w("#percentagePass").value = currentItem.percentage || "";
     // ⭐ แปลงค่าข้อความจาก DB → Boolean สำหรับ Switch
      $w("#switchStatus").checked = currentItem.certificate === "ใช้งาน";


      // ✅ ดึง id หลักสูตรจากบทเรียน (reference)
      courseLessonId = currentItem.reference;
      console.log("📘 courseLessonId (จากคอร์สเรียนเรียน):", courseLessonId);

      if (!courseLessonId) {
        console.warn("⚠️ ไม่มีค่า reference (คอร์สเรียน) ในบทเรียนนี้");
        return;
      }

 

      // ✅ ดึงข้อมูลหลักสูตรจาก collection 42c6b0ada5bt1e3esf
      const courseData = await wixData.get("42c6b0ada5bt1e3esf", courseLessonId);
      console.log("🎓 ข้อมูลหลักสูตร:", courseData);

      // ✅ เอาค่า reference ต่าง ๆ จากหลักสูตรนั้น
      syllabusId = courseData.reference;   // หลักสูตร
      mainCategoryId = courseData.reference1; // หมวดหมู่หลัก
      seconCategoryId = courseData.reference2; // หมวดหมู่รอง
	    $w("#courseName").value = courseData.title_fld || ""; //ชื่อคอร์สเรียน
      
      slugCodePage = courseData["link-kh-rseriiyn-1-title_fld"]; // มันคือ id filed
      console.log("📘 slugCodePage คือ :", slugCodePage);
  

      console.log("📘 syllabusId :", syllabusId);
      console.log("📗 mainCategoryId :", mainCategoryId);
      console.log("📙 seconCategoryId :", seconCategoryId);

      // ✅ ถ้าอยากดูชื่อของแต่ละ reference เพิ่มเติม
      if (syllabusId) {
        const syllabusData = await wixData.get("12c4b1bf0ad7b1d", syllabusId);
        console.log("🎯 ชื่อหลักสูตร:", syllabusData.title_fld || syllabusData.name);
		$w("#syllabusName").value = syllabusData.title_fld || "";
      }

      if (mainCategoryId) {
        const mainCat = await wixData.get("12c1bybbuj0adb5dve2i", mainCategoryId);
        console.log("🏷️ หมวดหมู่หลัก:", mainCat.title_fld);
		$w("#mainCatName").value = mainCat.title_fld || "";
      }

      if (seconCategoryId) {
        const subCat = await wixData.get("72cz1bbkv0adu2j7g", seconCategoryId);
        console.log("📂 หมวดหมู่รอง:", subCat.title_fld);
		$w("#seconCatName").value = subCat.title_fld || "";
      }

    } catch (err) {
      console.error("❌ เกิดข้อผิดพลาด:", err);
    }
  });
});





$w("#buttonSave").onClick(async () => {
  const newLessonName = $w("#courseLessonName").value.trim();
  const newNumTest = Number($w("#numTest").value); 
  const newPercentagePass = Number($w("#percentagePass").value);
  const isOn = $w("#switchStatus").checked;  // true / false
  const newSwitchStatus = isOn ? "ใช้งาน" : "ไม่ใช้งาน";
  
  const textStatus = $w("#textStatus");

  try {
    // 🕐 แสดงสถานะเริ่มบันทึก
    textStatus.text = "กำลังบันทึกข้อมูล...";
    textStatus.show();



    // ✅ ดึงข้อมูล item เดิม
    const currentItem = await wixData.get("o3ceb7ae2i5c", currentItemId);

        // ✅ ถ้ามีอัปโหลดรูปใหม่
    if ($w("#uploadImage").value.length > 0) {
        const uploaded = await $w("#uploadImage").uploadFiles();
        if (uploaded[0]?.fileUrl) {
        currentItem.image_fld = uploaded[0].fileUrl; // ✅ เฉพาะตอนมีไฟล์ใหม่
        }
    }

    // ✅ อัปเดตชื่อบทเรียนและอื่นๆ
    currentItem.title_fld = newLessonName;
    currentItem.number = newNumTest;
    currentItem.percentage = newPercentagePass;
    currentItem.certificate = newSwitchStatus;
    

    // ✅ ถ้ามีอัปโหลดวิดีโอใหม่
    if ($w("#uploadVdio").value.length > 0) {
      const uploadResult = await $w("#uploadVdio").uploadFiles();
      const videoUrl = uploadResult[0].fileUrl;

      currentItem.video = videoUrl;
      console.log("✅ อัปโหลดวิดีโอเรียบร้อย:", videoUrl);
    } else {
      console.log("ไม่มีการอัปโหลดวิดีโอใหม่ — ใช้ของเดิม");
    }

    // ✅ บันทึกข้อมูลกลับไปในฐานข้อมูล
    const updated = await wixData.update("o3ceb7ae2i5c", currentItem);

    console.log("✅ อัปเดตสำเร็จ:", updated);
    textStatus.text = "✅ บันทึกข้อมูลสำเร็จ!";


    // redirect ไปหน้า Dynamic Page โดยใช้ field link ของ Wix
    if (slugCodePage) {
      console.log("➡️ Redirecting to:", slugCodePage);
      wixLocation.to(slugCodePage);
    } else {
      console.warn("⚠️ ไม่พบลิงก์ Dynamic Page ในข้อมูล item");
    }


  } catch (error) {
    console.error("❌ อัปเดตไม่สำเร็จ:", error);
    textStatus.style.color = "#ff3b30"; // แดง
    textStatus.text = "❌ เกิดข้อผิดพลาด: " + (error.message || error);

  }
});



$w("#goToAllLesson").onClick(() => {

    // redirect ไปหน้า Dynamic Page โดยใช้ field link ของ Wix
    if (slugCodePage) {
	    session.setItem("lastLessonId", currentItemId);
      console.log("➡️ Redirecting to:", slugCodePage);
      wixLocation.to(slugCodePage);
    } else {
      console.warn("⚠️ ไม่พบลิงก์ Dynamic Page ในข้อมูล item");
    }

});
