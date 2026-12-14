import wixData from "wix-data";
import wixLocation from 'wix-location';
import { session } from "wix-storage";


let currentItemId; // เก็บ id ของ item ปัจจุบัน
let slugCodePage; // เก็บ slug ของคอร์สเรียน
let courseId; // เก็บ id เอาไว้มาแสดงชื่อคอร์สเรียน

$w.onReady(function () {
  $w("#textStatus").hide();
  $w("#answer").options = [
      { label: "ช้อยส์ A", value: "choiceone" },
      { label: "ช้อยส์ B", value: "choicetwo" },
      { label: "ช้อยส์ C", value: "choicethree" },
      { label: "ช้อยส์ D", value: "choicefour" }
  ];

  // ✅ รอให้ dynamicDataset โหลดข้อมูลของหน้านี้ก่อน
  $w("#dynamicDataset").onReady(async () => {

    // ดึงข้อมูลของ item ปัจจุบัน
    const currentItem = $w("#dynamicDataset").getCurrentItem();
    console.log("🟢 ข้อมูลของหน้านี้:", currentItem);
    currentItemId = currentItem._id; // เก็บ _id ไว้ใช้ตอนอัปเดต
    // ✅ ค่าพื้นฐานจาก collection ปัจจุบัน
    const lessonId = currentItem.lesson_Id;       // id lesson
    const question = currentItem.title; 		  //ชื่อคำถาม
    const choiceone = currentItem.choiceone; 	  //ช้อย A
    const choicetwo = currentItem.choicetwo; 	  //ช้อย B
    const choicethree = currentItem.choicethree;  //ช้อย C
    const choicefour = currentItem.choicefour; 	  //ช้อย D
    const answer = currentItem.answer; 			  //เฉลย
    const image = currentItem.image; 			  //รูปภาพ	
  

    if (answer) {
        $w("#answer").value = answer;   
    } else {
        $w("#answer").value = "";       
    }

    if (!image) {
        $w("#boxshownoimage").expand();
    } else {
        $w("#boxshownoimage").collapse();  // ถ้ามีรูปให้ซ่อน
    }

    $w("#image1").fitMode = "fit";




    // ✅ ใส่ค่าที่มีอยู่แล้วลง input
    $w("#questionName").value = question || "";
    $w("#choiceone").value = choiceone || "";
    $w("#choicetwo").value = choicetwo || "";
    $w("#choicethree").value = choicethree || "";
	  $w("#choicefour").value = choicefour || "";

    // ✅ ดึงชื่อหลักสูตรโดยใช้ id
    if (lessonId) {
      try {
        const lessonData = await wixData.get("o3ceb7ae2i5c", lessonId);
		    courseId = lessonData.reference;
        slugCodePage = lessonData["link-btheriiyn-1-title_fld"];
        console.log(slugCodePage);
        if (lessonData) {
          console.log("📘 ข้อมูลบทเรียนที่ดึงได้:", lessonData);
          $w("#lessonname").value = lessonData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบบทเรียนที่มี ID นี้:", lessonId);
          $w("#lessonname").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลบทเรียนไม่สำเร็จ:", err);
        $w("#lessonname").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#lessonname").value = "";
    }

    // ✅ ดึงชื่อหมวดหมู่หลักโดยใช้ id
    if (courseId) {
      try {
        const courseData = await wixData.get("42c6b0ada5bt1e3esf", courseId);

        if (courseData) {
          console.log("📘 ข้อมูลหมวดหลักที่ดึงได้:", courseData);
          $w("#courseName").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหมวดหลักที่มี ID นี้:", courseId);
          $w("#courseName").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลคอร์สไม่สำเร็จ:", err);
        $w("#courseName").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#courseName").value = "";
    }
    
  });
});


const textStatus = $w("#textStatus");
        

$w("#buttonSave").onClick(async () => {
  const newQuestion = $w("#questionName").value;
  const newchoiceone = $w("#choiceone").value;
  const newchoicetwo = $w("#choicetwo").value;
  const newchoicethree = $w("#choicethree").value;
  const newchoicefour = $w("#choicefour").value;
  const newanswer = $w("#answer").value;


  try {
    textStatus.text = "กำลังบันทึกข้อมูล...";
    textStatus.show();
    // ✅ ดึงข้อมูล item เดิมจาก collection
    const currentItem = await wixData.get("l3cfiac9gva8m", currentItemId);
    currentItem.title = newQuestion;
    currentItem.choiceone = newchoiceone;
    currentItem.choicetwo = newchoicetwo;
    currentItem.choicethree = newchoicethree;
    currentItem.choicefour = newchoicefour;
    currentItem.answer = newanswer;


    // ✅ ถ้ามีอัปโหลดรูปใหม่
    if ($w("#uploadImage").value.length > 0) {
        const uploaded = await $w("#uploadImage").uploadFiles();
        if (uploaded[0]?.fileUrl) {
        currentItem.image = uploaded[0].fileUrl; // ✅ เฉพาะตอนมีไฟล์ใหม่
        }
    }


    
    // ✅ ส่งกลับไปอัปเดต พร้อมฟิลด์อื่นๆ ที่ยังอยู่ครบ
    const updated = await wixData.update("l3cfiac9gva8m", currentItem);

    console.log("✅ อัปเดตสำเร็จ:", updated);
    $w("#textStatus").text = "บันทึกสำเร็จ ✅";
            
    // redirect ไปหน้า Dynamic Page โดยใช้ field link ของ Wix
    if (slugCodePage) {
      session.setItem("lastQuestionId", currentItemId);
      console.log("➡️ Redirecting to:", slugCodePage);
      wixLocation.to(slugCodePage);
    } else {
      console.warn("⚠️ ไม่พบลิงก์ Dynamic Page ในข้อมูล item");
    }


  } catch (err) {
    console.error("❌ อัปเดตไม่สำเร็จ:", err);
    textStatus.style.color = "#ff3b30";
    $w("#textStatus").text = "เกิดข้อผิดพลาด ❌";
  }
});

$w("#goToAllQuestion").onClick(() => {

    // redirect ไปหน้า Dynamic Page โดยใช้ field link ของ Wix
    if (slugCodePage) {
	    session.setItem("lastQuestionId", currentItemId);
      console.log("➡️ Redirecting to:", slugCodePage);
      wixLocation.to(slugCodePage);
    } else {
      console.warn("⚠️ ไม่พบลิงก์ Dynamic Page ในข้อมูล item");
    }

});

