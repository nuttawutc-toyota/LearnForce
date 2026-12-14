import wixData from "wix-data";
import { session } from "wix-storage";

$w.onReady(function () {
    $w("#textStatus").hide(); // 🔹 ซ่อนข้อความตอนเริ่มหน้า

    const DISPLAY_TIME = 6000;
    const COLLECTION_NAME = "12c1bybbuj0adb5dve2i";
    const textStatus = $w("#textStatus");

    $w("#buttonSave").onClick(async () => {
        const name = $w("#inputName").value.trim();
        const tableDataset = $w("#dataset1");

        if (!name) {
            textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน"; // กำหนดข้อความ
            textStatus.style.color = "#ff9900"; // สีส้มเตือน
            textStatus.show(); // แสดง element
            setTimeout(() => textStatus.hide(), DISPLAY_TIME); // ซ่อนอัตโนมัติหลังเวลา
            return;
        }

        try {
            // 🕒 แสดงสถานะกำลังตรวจสอบ
            textStatus.text = "กำลังบันทึกข้อมูล...";
            textStatus.style.color = "#00b050"; // เขียว
            textStatus.show();

            // ✅ 1️⃣ ตรวจสอบชื่อซ้ำ
            const duplicate = await wixData.query(COLLECTION_NAME)
                .eq("title_fld", name)
                .find();

            if (duplicate.items.length > 0) {
                // ❌ ถ้าชื่อซ้ำ
                textStatus.text = "❌ มีรายการหมวดหมู่หลักนี้แล้ว";
                textStatus.style.color = "#ff3b30"; // แดง
                setTimeout(() => textStatus.hide(), DISPLAY_TIME);
                return;
            }

            // ✅ 2️⃣ ดึงข้อมูลล่าสุดจากฟิลด์ number
            const lastItem = await wixData.query(COLLECTION_NAME)
                .limit(1)
                .descending("number")
                .find();

            let nextSerialNumber = 1;
            if (lastItem.items.length > 0) {
                const lastSerialNum = Number(lastItem.items[0].number);
                if (!isNaN(lastSerialNum)) {
                    nextSerialNumber = lastSerialNum + 1;
                }
            }

            // ✅ 3️⃣ เตรียมข้อมูลใหม่
            const newRecord = {
                title_fld: name,
                number: nextSerialNumber
            };

            // ✅ 4️⃣ บันทึกข้อมูล
            await wixData.insert(COLLECTION_NAME, newRecord);

            // ✅ 5️⃣ รีเฟรชตาราง
            await tableDataset.refresh();
            $w("#inputName").value = "";

            // ✅ 6️⃣ แสดงผลสำเร็จ
            textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
            textStatus.style.color = "#00b050"; // เขียว

        } catch (error) {
            console.error("❌ Error:", error);
            textStatus.text = "❌ เกิดข้อผิดพลาด: " + (error.message || error);
            textStatus.style.color = "#ff3b30"; // แดง
            textStatus.show();
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);
        }
    });
});

///// ลบข้อมูลตารางหมวดหมู่หลัก 

/// ลบหมวดหมู่หลัก




let selectedMainCategoryId = null;
let selectedSubIds = [];
let selectedCourseLessonIds = [];

// ---------------------------------------
// 1) onItemReady ของ Repeater
// ---------------------------------------
$w("#repeater1").onItemReady(($item, itemData) => {

    // --------------------------
    // ปุ่มลบ (เลือก item)
    // --------------------------
    $item("#buttonDelete").onClick(async () => {

        // เก็บค่า main category ที่เลือกไว้ใช้ตอนกดลบจริง
        selectedMainCategoryId = itemData._id;

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];

        if (targetItem) {
            session.setItem("lastMainCatagoryId", targetItem._id);
        } else {
            session.removeItem("lastMainCatagoryId");
        }

        const maincategorCMS = "12c1bybbuj0adb5dve2i";
        const subcategorCMS = "72cz1bbkv0adu2j7g";
        const courseLessonCMS = "42c6b0ada5bt1e3esf";
        const lessonCMS = "o3ceb7ae2i5c";


        try {
            // --------------------------
            // 1) หา Sub Category
            // --------------------------
            const resSub = await wixData.query(subcategorCMS)
                .eq("reference", selectedMainCategoryId)
                .find();

            selectedSubIds = resSub.items.map((sub) => sub._id);

            // --------------------------
            // 2) หา CourseLesson
            // --------------------------
            selectedCourseLessonIds = [];
            for (const subId of selectedSubIds) {
                const resCourse = await wixData.query(courseLessonCMS)
                    .eq("reference2", subId)
                    .find();

                selectedCourseLessonIds.push(...resCourse.items.map(c => c._id));
            }

            // --------------------------
            // 3) หา Lesson ทั้งหมด
            // --------------------------
            let totalLessons = 0;
            if (selectedCourseLessonIds.length > 0) {
                const lessonCounts = await Promise.all(
                    selectedCourseLessonIds.map(courseId =>
                        wixData.query(lessonCMS)
                            .eq("reference", courseId)
                            .count()
                    )
                );

                totalLessons = lessonCounts.reduce((a, b) => a + b, 0);
            }

            // --------------------------
            // อัปเดต popup
            // --------------------------
            $w("#textCountSubCategory").text =
                `จำนวนหมวดหมู่รอง ${selectedSubIds.length} รายการ`;

            $w("#textCountCourseLesson").text =
                `จำนวนคอร์สเรียน ${selectedCourseLessonIds.length} คอร์สเรียน`;

            $w("#textCountLesson").text =
                `จำนวนบทเรียนในคอร์สเรียน ${totalLessons} บทเรียน`;

            // แสดง Popup
            $w("#boxPopupConfrim").show();

        } catch (err) {
            console.error("เกิดข้อผิดพลาดในการโหลดข้อมูลก่อนลบ:", err);
        }
    });

    // --------------------------
    // ปุ่มแก้ไข
    // --------------------------
    // ปุ่ม edit เดิม ไม่แก้
    $item("#buttonEdit").onClick(() => {
        session.setItem("lastMainCatagoryId", itemData._id);
    });


});


// ---------------------------------------
// 2) ปุ่มลบจริง (อยู่นอก onItemReady)
// ---------------------------------------
$w("#buttonDeleteCourselesson").onClick(async () => {

    const maincategorCMS = "12c1bybbuj0adb5dve2i";
    const subcategorCMS = "72cz1bbkv0adu2j7g";
    const courseLessonCMS = "42c6b0ada5bt1e3esf";
    const lessonCMS = "o3ceb7ae2i5c";
    const questionCMS      = "l3cfiac9gva8m";
    const evaluationCMS    = "12c2bigibg5brdq2ewb8a7a3a6r";
    $w('#boxPopupConfrim').hide();
    $w("#boxPopupDelete").show();

    try {

        /*

        // --------------------------
        // ลบ Lesson → Course
        // --------------------------
        for (const courseId of selectedCourseLessonIds) {

            // หา Lessons
            const resLesson = await wixData.query(lessonCMS)
                .eq("reference", courseId)
                .find();

            // ลบ lessons
            for (const lesson of resLesson.items) {
                await wixData.remove(lessonCMS, lesson._id);
            }

            // ลบ course
            await wixData.remove(courseLessonCMS, courseId);
        }

        // --------------------------
        // ลบ Subcategory
        // --------------------------
        for (const subId of selectedSubIds) {
            await wixData.remove(subcategorCMS, subId);
        }

        // --------------------------
        // ลบ Main Category
        // --------------------------
        await wixData.remove(maincategorCMS, selectedMainCategoryId);
        */

        ////////////////// 1) ลบ Lesson + ลูกทั้งหมด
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

            ////////////////// 1.4 ลบ Course
            await wixData.remove(courseLessonCMS, courseId);
        }

        ////////////////// 2) ลบ Subcategory
        for (const subId of selectedSubIds) {
            await wixData.remove(subcategorCMS, subId);
        }

        ////////////////// 3) ลบ Main Category
        await wixData.remove(maincategorCMS, selectedMainCategoryId);

        // รีเฟรช dataset
        await $w("#dataset1").refresh();

        // =========================
        // ไปยังIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastMainCatagoryId");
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
            session.removeItem("lastMainCatagoryId");
        }

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

        console.log("ลบข้อมูลทุกชั้นเสร็จแล้ว");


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
        const savedId = session.getItem("lastMainCatagoryId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง lastMainCatagoryId เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ lastMainCatagoryId ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastMainCatagoryId");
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
