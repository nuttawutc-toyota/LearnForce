import wixData from "wix-data";
import { session } from 'wix-storage';



$w.onReady(async () => {
    const dataset = $w("#dataset1"); // dataset ของ repeater

    // -----------------------
    // ฟังก์ชันกรอง dataset/Repeater
    // -----------------------
    function applyFilter() {
        let filter = wixData.filter();
        const val3 = $w("#dropdown3").value; // ค่า dropdown3
        const val4 = $w("#dropdown4").value; // ค่า dropdown4

        if (val3) filter = filter.eq("reference1", val3);      // กรองตาม course
        if (val4) filter = filter.eq("reference", val4); // กรองตาม main category

        dataset.setFilter(filter)
            .then(() => console.log("✅ Repeater filtered"))
            .catch(err => console.error(err));
    }

    // -----------------------
    // เรียก filter ทุกครั้งที่ dropdown3/4 เปลี่ยนค่า
    // -----------------------
    $w("#dropdown3").onChange(applyFilter);
    $w("#dropdown4").onChange(applyFilter);
});




$w.onReady(async () => {
    // 🔹 ซ่อนข้อความ status ตอนเริ่ม
    $w("#textStatus").hide();
    const tableDataset = $w("#dataset1");

    // -----------------------
    // 1️⃣ ดึงหลักสูตรลง dropdown
    // -----------------------
    try {
        let courses = await wixData.query("12c4b1bf0ad7b1d").find();

        $w("#dropdownCourse").options = [
            { label: "เลือกหลักสูตร", value: "" },   // ⭐ ไม่กรอง
            ...courses.items.map(item => {
                return { 
                    label: item.title_fld, 
                    value: JSON.stringify({
                        id: item._id,               // สำหรับ reference
                        code: item.description_fld  // ใช้สร้าง subCode
                    })
                };
            })
        ];


        // dropdown3 (ตัวกรอง) — เพิ่ม "เลือกทั้งหมด"
        $w("#dropdown3").options = [
            { label: "เลือกหมวดหมู่หลัก", value: "" },  // ค่าว่าง = ไม่กรอง
            ...courses.items.map(item => ({
                label: item.title_fld,
                value: item._id
            }))
        ];

        
    } catch (err) {
        console.error("❌ ดึงหลักสูตรผิดพลาด:", err);
    }

    // -----------------------
    // 2️⃣ ดึงหมวดหมู่หลักลง dropdown
    // -----------------------
    try {
        let mainCats = await wixData.query("12c1bybbuj0adb5dve2i").find();

        $w("#dropdownMainCategory").options = [
            { label: "เลือกทั้งหมด", value: "" },   // ⭐ ไม่กรอง
            ...mainCats.items.map(item => {
                return {
                    label: item.title_fld,
                    value: JSON.stringify({
                        id: item._id,        // สำหรับ reference
                        code: item.number    // ใช้สร้าง subCode
                    })
                };
            })
        ];


        // dropdown4 (ตัวกรอง) — เพิ่ม "เลือกทั้งหมด"
        $w("#dropdown4").options = [
            { label: "เลือกทั้งหมด", value: "" },  // ค่าว่าง = ไม่กรอง
            ...mainCats.items.map(item => ({
                label: item.title_fld,
                value: item._id
            }))
        ];

    } catch (err) {
        console.error("❌ ดึงหมวดหมู่หลักผิดพลาด:", err);
    }

    // -----------------------
    // 3️⃣ ปุ่มเพิ่มหมวดหมู่รอง
    // -----------------------
    $w("#btnAddSubCategory").onClick(async () => {
        const DISPLAY_TIME = 6000;
        const textStatus = $w("#textStatus");
        textStatus.hide();

        const name = $w("#inputName").value.trim();
        const courseValue = $w("#dropdownCourse").value;
        const mainValue = $w("#dropdownMainCategory").value;

        // ตรวจ input และ dropdown ว่าง
        if (!name || !courseValue || !mainValue) {
            textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
            textStatus.style.color = "#ff9900";
            textStatus.show();
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);
            return;
        }

        const courseData = JSON.parse(courseValue);
        const mainData = JSON.parse(mainValue);

        const courseCode = courseData.code;
        const courseRef = courseData.id;
        const mainCode = Number(mainData.code);
        const mainRef = mainData.id;

        try {
            textStatus.text = "กำลังบันทึกข้อมูล...";
            textStatus.style.color = "#00b050";
            textStatus.show();

            // ตรวจชื่อซ้ำ
            const duplicate = await wixData.query("72cz1bbkv0adu2j7g")
                .eq("title_fld", name)
                .eq("course", courseCode)
                .eq("categoriesid", mainCode)
                .find();

            if (duplicate.items.length > 0) {
                textStatus.text = `❌ มีรายการหมวดหมู่รองนี้แล้ว`;
                textStatus.style.color = "#ff3b30";
                setTimeout(() => textStatus.hide(), DISPLAY_TIME);
                return;
            }

            // หา subNumber ล่าสุด
            const existing = await wixData.query("72cz1bbkv0adu2j7g")
                .eq("course", courseCode)
                .eq("categoriesid", mainCode)
                .descending("subNumber")
                .limit(1)
                .find();

            let nextSubNumber = 1;
            if (existing.items.length > 0) {
                const lastNumber = existing.items[0].subNumber;
                if (!isNaN(lastNumber)) nextSubNumber = lastNumber + 1;
            }

            const code = `${courseCode}${mainCode}${nextSubNumber}`;

            const newRecord = {
                title_fld: name,
                code: code,
                subNumber: nextSubNumber,
                course: courseCode,
                categoriesid: mainCode,
                reference1: courseRef,
                reference: mainRef
            };

            await wixData.insert("72cz1bbkv0adu2j7g", newRecord);
            // เพิ่มตรงนี้เลยครับ
             await tableDataset.refresh();
    
            // แสดงข้อความสำเร็จ + ล้าง input + reset dropdown
            textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
            textStatus.style.color = "#00b050";
            textStatus.show();
            $w("#inputName").value = "";
            $w("#dropdownCourse").value = "";
            $w("#dropdownMainCategory").value = "";
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);

        } catch (err) {
            console.error("❌ เพิ่มข้อมูลผิดพลาด:", err);
            textStatus.text = `❌ เกิดข้อผิดพลาดในการบันทึกข้อมูล: ${err.message || err}`;
            textStatus.style.color = "#ff3b30";
            textStatus.show();
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);
        }
    });


});


///// ลบข้อมูลตารางหมวดหมู่รอง 




let selectedSubcategoryId = null;
let selectedCourseLessonIds = [];

$w("#repeater1").onItemReady(($item, itemData) => {

    $item("#buttonDelete").onClick(async () => {

        selectedSubcategoryId = itemData._id;  // เก็บค่าของรายการที่เลือก

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];

        if (targetItem) {
            session.setItem("lastSubcategoryId", targetItem._id);
        } else {
            session.removeItem("lastSubcategoryId");
        }

        const subcategorCMS = "72cz1bbkv0adu2j7g";
        const courseLessonCMS = "42c6b0ada5bt1e3esf";
        const lessonCMS = "o3ceb7ae2i5c";

        try {

            // 1) หา courseLesson ทั้งหมด
            const resultCourseLesson = await wixData.query(courseLessonCMS)
                .eq("reference2", selectedSubcategoryId)
                .find();

            selectedCourseLessonIds = resultCourseLesson.items.map(item => item._id);
            const countCourseLesson = selectedCourseLessonIds.length;

            // 2) หา lesson ทั้งหมด
            let countLesson = 0;
            if (selectedCourseLessonIds.length > 0) {
                const promises = selectedCourseLessonIds.map(id =>
                    wixData.query(lessonCMS).eq("reference", id).count()
                );
                const lessonCounts = await Promise.all(promises);
                countLesson = lessonCounts.reduce((a, b) => a + b, 0);
            }

            // แสดงผลใน popup
            $w("#textCountCourseLesson").text =
                `จำนวนคอร์สเรียน ${countCourseLesson} คอร์สเรียน`;

            $w("#textCountLesson").text =
                `จำนวนบทเรียนในคอร์สเรียน ${countLesson} บทเรียน`;

            $w('#boxPopupConfrim').show();

        } catch (error) {
            console.error("เกิดข้อผิดพลาด:", error);
        }
    });

    // ปุ่มแก้ไข

    $item("#buttonEdit").onClick(() => {
        session.setItem("lastSubcategoryId", itemData._id);
    });



});


$w("#buttonDeleteCourselesson").onClick(async () => {

    const subcategorCMS = "72cz1bbkv0adu2j7g";
    const courseLessonCMS = "42c6b0ada5bt1e3esf";
    const lessonCMS = "o3ceb7ae2i5c";
    const questionCMS = "l3cfiac9gva8m";
    const evaluationCMS = "12c2bigibg5brdq2ewb8a7a3a6r";
    $w('#boxPopupConfrim').hide();
    $w("#boxPopupDelete").show();
    try {
        /*
        // 1) ลบทุก Lesson ในทุก CourseLesson
        for (const courseId of selectedCourseLessonIds) {
            const resultLesson = await wixData.query(lessonCMS)
                .eq("reference", courseId)
                .find();

            for (const lesson of resultLesson.items) {
                await wixData.remove(lessonCMS, lesson._id);
                console.log("Deleted Lesson:", lesson._id);
            }
        }

        // 2) ลบ CourseLesson
        for (const courseId of selectedCourseLessonIds) {
            await wixData.remove(courseLessonCMS, courseId);
            console.log("Deleted CourseLesson:", courseId);
        }

        // 3) ลบ Subcategory
        await wixData.remove(subcategorCMS, selectedSubcategoryId);
        console.log("Deleted Subcategory:", selectedSubcategoryId);
        */


        ////////////////// 1) ลบทุก Lesson ในทุก CourseLesson
        for (const courseId of selectedCourseLessonIds) {

            let lessonResults = await wixData.query(lessonCMS)
                .eq("reference", courseId)
                .limit(100)
                .find();

            while (true) {

                for (const lesson of lessonResults.items) {

                    const lessonId = lesson._id;

                    ////////////////// 2) ลบ Questions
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

                    ////////////////// 3) ลบ Evaluations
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

                    ////////////////// 4) ลบ Lesson
                    await wixData.remove(lessonCMS, lessonId);
                    console.log("Deleted Lesson:", lessonId);
                }

                if (!lessonResults.hasNext()) break;
                lessonResults = await lessonResults.next();
            }
        }

        ////////////////// 5) ลบ CourseLesson
        for (const courseId of selectedCourseLessonIds) {
            await wixData.remove(courseLessonCMS, courseId);
            console.log("Deleted CourseLesson:", courseId);
        }

        ////////////////// 6) ลบ Subcategory
        await wixData.remove(subcategorCMS, selectedSubcategoryId);
        console.log("Deleted Subcategory:", selectedSubcategoryId);

        //refresh dataset
        await $w("#dataset1").refresh();


        // =========================
        // ไปยังIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastSubcategoryId");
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
            session.removeItem("lastSubcategoryId");
        }


        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);


    } catch (err) {
        console.error("เกิดข้อผิดพลาด:", err);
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
        const savedId = session.getItem("lastSubcategoryId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง Subcategory เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ Subcategory ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastSubcategoryId");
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

