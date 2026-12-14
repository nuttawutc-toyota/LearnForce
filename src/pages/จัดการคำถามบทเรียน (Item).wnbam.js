import wixData from "wix-data";
import { session } from "wix-storage";
import wixLocation from 'wix-location';

const DISPLAY_TIME = 6000;

let courseLessonId; // เก็บ id ของ item ปัจจุบัน
let slugCodePage; // เก็บ slug ของคอร์สเรียน
let questionId; // เก็บ id 
let questionName;


$w.onReady(() => {

    $w("#answer").options = [
        { label: "ตัวเลือก A", value: "choiceone" },
        { label: "ตัวเลือก B", value: "choicetwo" },
        { label: "ตัวเลือก C", value: "choicethree" },
        { label: "ตัวเลือก D", value: "choicefour" }
    ];

    const textStatus = $w("#textStatus");
    textStatus.hide();

    const tableDataset = $w("#dataset1");

    // โหลด Repeater ตอนเปิดหน้า
   

    // รอ dynamicDataset ของ course
    $w("#dynamicDataset").onReady(async() => {
        
        const currentItem = $w("#dynamicDataset").getCurrentItem();
        const lessonId = currentItem._id;

        const numQ = currentItem.number;
        const percentage = currentItem.percentage;

        $w("#textNumQuestion").text = `${numQ} รายการ`;
        $w("#percentageQuestion").text = `ไม่ต่ำกว่า ${percentage} %`;


        // ✅ ดึง id หลักสูตรจากบทเรียน (reference)
        courseLessonId = currentItem.reference;
        console.log("📘 courseLessonId (จากคอร์สเรียนเรียน):", courseLessonId);

        if (!courseLessonId) {
            console.warn("⚠️ ไม่มีค่า reference (คอร์สเรียน) ในบทเรียนนี้");
            return;
        }

        // ✅ ดึงข้อมูลหลักสูตรจาก collection 42c6b0ada5bt1e3esf
        const courseData = await wixData.get("42c6b0ada5bt1e3esf", courseLessonId);
        slugCodePage = courseData["link-kh-rseriiyn-1-title_fld"]; // มันคือ id filed
        console.log("📘 slugCodePage คือ :", slugCodePage);



        $w("#btnAddQuestion").onClick(async () => {

            const questionName = $w("#questionName").value.trim();
			const choiceone = $w("#choiceone").value.trim();
			const choicetwo = $w("#choicetwo").value.trim();
			const choicethree = $w("#choicethree").value.trim();
			const choicefour = $w("#choicefour").value.trim();
			const answer = $w("#answer").value;
            const uploadImage = $w("#uploadImage");
   

            if (!questionName) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }
            if (!choiceone) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }
			
            if (!choicetwo) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            if (!choicethree) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            if (!choicefour) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            if (!answer) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }



            try {

                textStatus.text = "กำลังบันทึกข้อมูล...";
                textStatus.style.color = "#00b050";
                textStatus.show();


                // Upload Cover
                let uploadedImageUrl = null;
                if (uploadImage.value.length > 0) {
                    const uploaded = await uploadImage.uploadFiles();
                    if (uploaded[0]?.fileUrl) {
                        uploadedImageUrl = uploaded[0].fileUrl;
                    }
                }

         
                // record ใหม่
                const newQuestion = {
                    title: questionName,
                    lesson_Id: lessonId,
					choiceone: choiceone,
					choicetwo: choicetwo,
					choicethree: choicethree,
					choicefour: choicefour,
					answer: answer,
                    image: uploadedImageUrl || null,
                };

                await wixData.insert("l3cfiac9gva8m", newQuestion);

                textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
                textStatus.style.color = "#00b050";
                textStatus.show();

                await tableDataset.refresh();
                $w("#questionName").value = "";
                $w("#choiceone").value = "";
                $w("#choicetwo").value = "";
				$w("#choicethree").value = "";
                $w("#choicefour").value = "";
				$w("#answer").value = "";
                uploadImage.reset();
             


                setTimeout(() => textStatus.hide(), DISPLAY_TIME);

            } catch (err) {
                console.error("❌ ERR:", err);
                textStatus.text = "❌ เพิ่มคำถามผิดพลาด";
                textStatus.show();
            }
        });
    });
});


$w.onReady(() => {
    const dataset = $w("#dataset1");

    dataset.onReady(async () => {
        const savedId = session.getItem("lastQuestionId");
        if (!savedId) return;
        
        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง lastQuestionId เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ lastQuestionId ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastQuestionId");
    });
});


$w("#buttonGoToLesson").onClick(() => {

    // redirect ไปหน้า Dynamic Page โดยใช้ field link ของ Wix
    if (slugCodePage) {
      console.log("➡️ Redirecting to:", slugCodePage);
      wixLocation.to(slugCodePage);
    } else {
      console.warn("⚠️ ไม่พบลิงก์ Dynamic Page ในข้อมูล item");
    }


});


$w("#repeater1").onItemReady(($item, itemData) => {

    $item("#buttonDelete").onClick(async () => {

        questionId = itemData._id;     // เก็บ ID คอร์สที่เลือก
        questionName = itemData.title;     // เก็บ ID คอร์สที่เลือก
        //console.log("questionID:", questionId);
        //console.log("questionName:", questionName);
        $w('#boxPopupConfrim').show();
    });


});


$w("#buttonDeleteQuestion").onClick(async () => {
    $w('#boxPopupConfrim').hide();
    if (!questionId) {
        console.error("❌ ไม่มี questionId ให้ลบ");
        return;
    }
    $w("#boxPopupDelete").show();
    try {
        await wixData.remove("l3cfiac9gva8m", questionId);
        console.log("✅ ลบสำเร็จ:", questionId);
        await $w("#dataset1").refresh();

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

       
    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        console.error("ID:", questionId);
        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }


});




$w.onReady(() => {
    // ตั้งค่าเริ่มต้นให้ซ่อน popup
    $w('#boxPopupConfrim').hide();
    $w('#boxPopupDelete').hide();
    $w('#boxPopupSuccess').hide();
    $w('#boxPopupError').hide();
    // ปุ่มปิด popup
    $w('#buttonCancel').onClick(() => {
        $w('#boxPopupConfrim').hide();
    });

});
