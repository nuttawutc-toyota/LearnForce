
import wixData from "wix-data";
import { session } from 'wix-storage';


$w.onReady(function () {
    const tableDataset = $w("#dataset1"); 
    const textStatus = $w("#textStatus");
    const displayTime = 4000;

    // ✅ จำกัด inputCode ให้พิมพ์ได้แค่ A-Z 2 ตัว
    $w('#inputCode').onInput( () => {
        let v = $w('#inputCode').value;
        v = v.toUpperCase();      // <<<< บังคับเป็นตัวใหญ่
        v = v.replace(/[^A-Z]/g, "");  // ไม่เอาตัวอื่นนอกจาก A-Z
        v = v.substring(0,2);     // จำกัด 2 ตัว
        $w('#inputCode').value = v;
    });

    $w("#buttonSave").onClick(async () => {
        const inputName = $w("#inputName").value.trim();
        const inputCode = $w("#inputCode").value.trim();

        // ✅ ตรวจว่ากรอกครบหรือยัง
        if (!inputName || !inputCode) {
            showStatus("⚠️ กรุณากรอกข้อมูลให้ครบถ้วน", true);
            return;
        }
     

        // 🕒 แสดงสถานะกำลังดำเนินการ
        showStatus("กำลังบันทึกข้อมูล...", false);
        

        try {
            // ✅ 1. ตรวจว่ารหัสซ้ำไหม
            const duplicate = await wixData.query("12c4b1bf0ad7b1d")
                .eq("description_fld", inputCode)
                .find();

            if (duplicate.items.length > 0) {
                showStatus("❌ มีรายการ Code นี้แล้ว", true);
                return;
            }

            // ✅ 2. เพิ่มข้อมูลใหม่
            const newItem = {
                title_fld: inputName,
                description_fld: inputCode
            };
            await wixData.insert("12c4b1bf0ad7b1d", newItem);

            // ✅ 3. รีเฟรชตาราง
            await tableDataset.refresh();

            // ✅ 4. ล้างช่อง input
            $w("#inputName").value = "";
            $w("#inputCode").value = "";

            // ✅ 5. แสดงข้อความสำเร็จ
            showStatus("✅ เพิ่มข้อมูลสำเร็จ!", false);

        } catch (err) {
            showStatus("❌ เกิดข้อผิดพลาด: " + err.message, true);
        }
    });

    // ---------- ฟังก์ชันแสดงสถานะ ----------
    function showStatus(message, isError = false) {
        textStatus.text = message;
        textStatus.style.color = isError ? "#ff3b30" : "#00b050"; // แดง/เขียว
        textStatus.show();
        setTimeout(() => textStatus.hide(), displayTime);
    }
});


/// ลบหลักสูตร


let selectedCourseCategoryId = null;
let selectedSubIds = [];
let selectedCourseLessonIds = [];

$w("#repeater1").onItemReady(($item, itemData) => {

    $item("#buttonDelete").onClick(async () => {

        // เก็บ ID ของรายการที่เลือก
        selectedCourseCategoryId = itemData._id;

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];

        if (targetItem) {
            session.setItem("lastCourseId", targetItem._id);
        } else {
            session.removeItem("lastCourseId");
        }

        const coursecategorCMS   = "12c4b1bf0ad7b1d";
        const subcategorCMS      = "72cz1bbkv0adu2j7g";
        const courseLessonCMS    = "42c6b0ada5bt1e3esf";
        const lessonCMS          = "o3ceb7ae2i5c";

        try {

            // 1) หา subcategory
            const resSub = await wixData.query(subcategorCMS)
                .eq("reference1", selectedCourseCategoryId)
                .find();

            selectedSubIds = resSub.items.map(sub => sub._id);

            // 2) หา courseLesson
            selectedCourseLessonIds = [];
            for (const subId of selectedSubIds) {
                const resCourse = await wixData.query(courseLessonCMS)
                    .eq("reference2", subId)
                    .find();

                selectedCourseLessonIds.push(...resCourse.items.map(c => c._id));
            }

            // 3) หา lesson ทั้งหมด
            let countLesson = 0;
            if (selectedCourseLessonIds.length > 0) {
                const lessonCounts = await Promise.all(
                    selectedCourseLessonIds.map(courseId =>
                        wixData.query(lessonCMS).eq("reference", courseId).count()
                    )
                );
                countLesson = lessonCounts.reduce((a, b) => a + b, 0);
            }

            // แสดงผล popup
            $w("#textCountSubCategory").text =
                `จำนวนหมวดหมู่รอง ${selectedSubIds.length} รายการ`;
            $w("#textCountCourseLesson").text =
                `จำนวนคอร์สเรียน ${selectedCourseLessonIds.length} คอร์สเรียน`;
            $w("#textCountLesson").text =
                `จำนวนบทเรียนในคอร์สเรียน ${countLesson} บทเรียน`;

            $w('#boxPopupConfrim').show();

        } catch (err) {
            console.error("เกิดข้อผิดพลาดในการลบ:", err);
        }
    });

    // ปุ่ม edit เดิม ไม่แก้
    $item("#buttonEdit").onClick(() => {
        session.setItem("lastCourseId", itemData._id);
    });


});


$w("#buttonDeleteCourselesson").onClick(async () => {

    const coursecategorCMS   = "12c4b1bf0ad7b1d";
    const subcategorCMS      = "72cz1bbkv0adu2j7g";
    const courseLessonCMS    = "42c6b0ada5bt1e3esf";
    const lessonCMS          = "o3ceb7ae2i5c";
    const questionCMS        = "l3cfiac9gva8m";
    const evaluationCMS      = "12c2bigibg5brdq2ewb8a7a3a6r";

    $w('#boxPopupConfrim').hide();
    $w("#boxPopupDelete").show();
    try {

        /*
        // 1) ลบ lesson
        for (const courseId of selectedCourseLessonIds) {
            const resLesson = await wixData.query(lessonCMS)
                .eq("reference", courseId)
                .find();

            for (const lesson of resLesson.items) {
                await wixData.remove(lessonCMS, lesson._id);
            }

            await wixData.remove(courseLessonCMS, courseId);
        }

        // 2) ลบ subcategory
        for (const subId of selectedSubIds) {
            await wixData.remove(subcategorCMS, subId);
        }

        // 3) ลบ course category
        await wixData.remove(coursecategorCMS, selectedCourseCategoryId);
        */


        ////////////////// 1) ลบ lesson + ลูกทั้งหมด
        for (const courseId of selectedCourseLessonIds) {

            let lessonResults = await wixData.query(lessonCMS)
                .eq("reference", courseId)
                .limit(100)
                .find();

            while (true) {

                for (const lesson of lessonResults.items) {

                    const lessonId = lesson._id;

                    ////////////////// 1.1 ลบ Questions
                    let qResults = await wixData.query(questionCMS)
                        .eq("lesson_Id", lessonId)
                        .limit(100)
                        .find();

                    while (true) {
                        for (let q of qResults.items) {
                            await wixData.remove(questionCMS, q._id);
                        }

                        if (!qResults.hasNext()) break;
                        qResults = await qResults.next();
                    }

                    ////////////////// 1.2 ลบ Evaluations
                    let eResults = await wixData.query(evaluationCMS)
                        .eq("lessonID", lessonId)
                        .limit(100)
                        .find();

                    while (true) {
                        for (let e of eResults.items) {
                            await wixData.remove(evaluationCMS, e._id);
                        }

                        if (!eResults.hasNext()) break;
                        eResults = await eResults.next();
                    }

                    ////////////////// 1.3 ลบ Lesson
                    await wixData.remove(lessonCMS, lessonId);
                }

                if (!lessonResults.hasNext()) break;
                lessonResults = await lessonResults.next();
            }

            ////////////////// 1.4 ลบ CourseLesson
            await wixData.remove(courseLessonCMS, courseId);
        }

        ////////////////// 2) ลบ subcategory
        for (const subId of selectedSubIds) {
            await wixData.remove(subcategorCMS, subId);
        }

        ////////////////// 3) ลบ course category
        await wixData.remove(coursecategorCMS, selectedCourseCategoryId);

        await $w("#dataset1").refresh();

        // =========================
        // ไปยังIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastCourseId");
        console.log("🔍 savedId หลัง refresh:", savedId);
        if (savedId) {
            const total = $w("#dataset1").getTotalCount();
            const result = await $w("#dataset1").getItems(0, total);
            //console.log("📋 items หลัง refresh:", result.items.map(i => i._id));
            const foundIndex = result.items.findIndex(item => item._id === savedId);
            //console.log("📍 foundIndex:", foundIndex);
            if (foundIndex !== -1) {
                await $w("#dataset1").setCurrentItemIndex(foundIndex);
            }
            session.removeItem("lastCourseId");
        }


        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);


        console.log("ลบครบทุกชั้นแล้ว");

    } catch (err) {
        console.error("เกิดข้อผิดพลาดในการลบ:", err);

        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }

});



$w.onReady(() => {
    const dataset = $w("#dataset1");

    dataset.onReady(async () => {
        const savedId = session.getItem("lastCourseId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง lastCourseId เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ lastCourseId ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastCourseId");
    });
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

