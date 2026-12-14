import wixData from "wix-data";
import wixLocation from 'wix-location';
import { session } from 'wix-storage';

let currentItemId; // เก็บ id ของ item ปัจจุบัน
let slugCodePage; // เก็บ slug ของคอร์สเรียน

$w.onReady(function () {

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
  
    if (!image) {
        $w("#boxshownoimage").expand();
    } else {
        $w("#boxshownoimage").collapse();  // ถ้ามีรูปให้ซ่อน
    }

    $w("#image1").fitMode = "fit";

    // ✅ ใส่ค่าที่มีอยู่แล้วลง input
	$w("#questionName").text = question || "";
	$w("#choiceone").text   = `A. ${choiceone || ""}`;
	$w("#choicetwo").text   = `B. ${choicetwo || ""}`;
	$w("#choicethree").text = `C. ${choicethree || ""}`;
	$w("#choicefour").text  = `D. ${choicefour || ""}`;


	console.log(answer)
	// เช็คคำตอบที่ถูก แล้วเปลี่ยนเป็นสีแดง
	if (answer === "choiceone") {
	$w("#choiceone").style.color = "#00b050"; // red
	} else if (answer === "choicetwo") {
	$w("#choicetwo").style.color = "#00b050";
	} else if (answer === "choicethree") {
	$w("#choicethree").style.color = "#00b050";
	} else if (answer === "choicefour") {
	$w("#choicefour").style.color = "#00b050";
	}

    // ✅ ดึงชื่อหลักสูตรโดยใช้ id
	if (lessonId) {
		try {
			const lessonData = await wixData.get("o3ceb7ae2i5c", lessonId);
			slugCodePage = lessonData["link-btheriiyn-1-title_fld"];
			console.log("slugCodePage:", slugCodePage);

		} catch (error) {
			console.error("โหลด lesson ไม่สำเร็จ:", error);
		}
	}

  });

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


