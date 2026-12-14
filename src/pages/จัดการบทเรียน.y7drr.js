import wixData from "wix-data";

const DISPLAY_TIME = 6000;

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


let selectedLessonId = null;   // ⭐ เก็บ ID ของบทเรียนที่ถูกกดลบ
let selectedLessonLabel = "";  // ⭐ เก็บชื่อบทเรียนแสดงใน popup


$w("#dataset1").onReady(() => loadLessons());


async function loadLessons() {
    const result = await $w("#dataset1").getItems(0, 1000);
    const items = result.items;

    if (!items || items.length === 0) return;

    // ⭐ ล้างก่อนเสมอ เพื่อบังคับให้ onItemReady ทำงานใหม่ทุกครั้ง
    $w("#repeater1").data = [];

    $w("#repeater1").onItemReady(($item, itemData, index) => {

        const seq = index + 1;
        const lessonLabel = `บทที่ ${seq} ${itemData.title_fld || ""}`;

        $item("#lessontitleinRepater").text = lessonLabel;

        // ▶ เปิดบทเรียน
        $item("#lessonButton").onClick(() => {
            const videoUrl = itemData.video?.url || itemData.video;
            if (videoUrl) {
                $w("#videoPlayer").src = videoUrl;
                $w("#videoPlayer").play();
            }
            $w("#lessonTitle").text = lessonLabel;
        });

        // 🗑 ปุ่มลบใน Repeater → แค่เก็บค่า + เปิด popup
        $item("#buttonDelete").onClick(() => {
            selectedLessonId = itemData._id;
            selectedLessonLabel = lessonLabel;

            console.log("เลือกบทเรียนที่จะลบ:", selectedLessonId);

            $w('#boxPopupConfrim').show();
        });

    });

    // ⭐ set ใหม่หลัง onItemReady ถูกผูกแล้ว
    $w("#repeater1").data = items;

    // เริ่มบทแรก
    const firstItem = items[0];
    const firstVideo = firstItem.video?.url || firstItem.video;

    if (firstVideo) $w("#videoPlayer").src = firstVideo;

    $w("#lessonTitle").text = `บทที่ 1 ${firstItem.title_fld || ""}`;
}


/* =====================================================
    ⭐ ปุ่มลบจริง — อยู่ภายนอก onItemReady
===================================================== */
$w("#buttonDeletelesson").onClick(async () => {
    
    $w('#boxPopupConfrim').hide();
    if (!selectedLessonId) {
        console.error("❌ ไม่มี selectedLessonId ให้ลบ");
        return;
    }
    $w("#boxPopupDelete").show();
    const lessonId = selectedLessonId;

    try {
        console.log("กำลังลบบทเรียน:", selectedLessonId);

        ////////////////// 1. ลบ questions (ให้ครบ)
        let qResults = await wixData.query("l3cfiac9gva8m")
            .eq("lesson_Id", lessonId)
            .limit(100)
            .find();

        while (true) {
            for (let q of qResults.items) {
                await wixData.remove("l3cfiac9gva8m", q._id);
            }

            if (!qResults.hasNext()) break;
            qResults = await qResults.next();
        }

        ////////////////// 2. ลบ evaluations (ให้ครบ)
        let eResults = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
            .eq("lessonID", lessonId)
            .limit(100)
            .find();

        while (true) {
            for (let e of eResults.items) {
                await wixData.remove("12c2bigibg5brdq2ewb8a7a3a6r", e._id);
            }

            if (!eResults.hasNext()) break;
            eResults = await eResults.next();
        }

        ////////////////// 3. ลบ lesson (ตัวสุดท้าย)
        await wixData.remove("o3ceb7ae2i5c", lessonId);

        console.log("✅ ลบหมดจริง 100% แล้ว");

        /*
        const now = new Date();
        ////////////////// ลบตารางหลัก

        const currentItem = await wixData.get("o3ceb7ae2i5c", selectedLessonId);
        currentItem.deletedAt = now;
        await wixData.update("o3ceb7ae2i5c", currentItem);

        ////////////////// ลบตารางคำถาม 
        const relatedQuestion = await wixData.query("l3cfiac9gva8m")
            .eq("lesson_Id", selectedLessonId) // ✅ ใช้ตัวเดียวกัน
            .find();

        for (let item of relatedQuestion.items) {
            const fullItem = await wixData.get("l3cfiac9gva8m", item._id); // ✅ get ก่อน
            fullItem.deletedAt = now;
            await wixData.update("l3cfiac9gva8m", fullItem); // ✅ update collection เดิม
        }

        ////////////////// ลบตารางคำถามผลการประเมิน 
        const relatedEvaluation = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
            .eq("lessonID", selectedLessonId) // ✅ ใช้ตัวเดียวกัน
            .find();

        for (let item of relatedEvaluation.items) {
            const fullItem = await wixData.get("12c2bigibg5brdq2ewb8a7a3a6r", item._id); // ✅ get ก่อน
            fullItem.deletedAt = now;
            await wixData.update("12c2bigibg5brdq2ewb8a7a3a6r", fullItem); // ✅ update collection เดิม
        }
        ///////////////////////////////////////////////////////////////////////////
        */

        console.log("✅ ลบสำเร็จ:", selectedLessonId);
        await $w("#dataset1").refresh();
        await loadLessons();

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);


    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        console.error("ID:", selectedLessonId);

        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }

});








$w.onReady(() => {

    // เริ่มต้น ซ่อนก่อน
    $w("#boxdropdowncertificate").collapse();

    $w("#switchStatus").onChange(() => {
        if ($w("#switchStatus").checked) {
        // ✅ เปิด switch → แสดง
        $w("#boxdropdowncertificate").expand();
        } else {
        // ❌ ปิด switch → ซ่อน
        $w("#boxdropdowncertificate").collapse();
        }
    });

    
    setupNumberInput("#inputNumtest");
    setupNumberInput("#percentageInput");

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







$w.onReady(async() => {

    const textStatus = $w("#textStatus");
    textStatus.hide();

    const tableDataset = $w("#dataset1");


    // ----------------------- โหลด Dropdown
    try {
        let certificate = await wixData.query("12c4bat2bgd4izag3j").find();

        $w("#dropdowncertificate").options = [
            { label: "— เกียรติบัตรมาตรฐาน —", value: "" },   // ⭐ เพิ่มแค่นี้
            ...certificate.items.map(item => {
                return { 
                    label: item.title, 
                    value: item._id   // ⭐ ต้องเป็น string
                };
            })
        ];

        // ⭐ ตั้งค่าเริ่มต้น = ไม่เลือก
        $w("#dropdowncertificate").value = "";

    } catch (err) {
        console.error("❌ ดึงหลักสูตรผิดพลาด:", err);
    }


    // โหลด Repeater ตอนเปิดหน้า
   

    // รอ dynamicDataset ของ course
    $w("#dynamicDataset").onReady(() => {
        
        const currentItem = $w("#dynamicDataset").getCurrentItem();
        const courseId = currentItem._id;

        $w("#courseName").value = currentItem.title_fld;

        $w("#btnAddLesson").onClick(async () => {

            const lessonName = $w("#lessonName").value.trim();
            const percentagePass = Number($w("#percentageInput").value);
            const numtest = Number($w("#inputNumtest").value);
            const videoFiles = $w("#uploadVdio").value;
            const uploadCourseCover = $w("#uploadCourseCoverPage");
            const certificatestatus = $w("#switchStatus").checked ? "ใช้งาน" : "ไม่ใช้งาน";
            // ⭐ ถ้า dropdown ว่าง → ให้เป็น null
            const certificateTemplateValue = $w("#dropdowncertificate").value || null;


            if (!lessonName) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }
            if (!percentagePass) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }
            if (!numtest) {
                textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            if (uploadCourseCover.value.length === 0) {
                textStatus.text = "⚠️ กรุณาอัปโหลดรูปปก";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }
            if (!videoFiles || videoFiles.length === 0) {
                textStatus.text = "⚠️ กรุณาอัปโหลดวิดิโอ";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            try {

                textStatus.text = "กำลังบันทึกข้อมูล...";
                textStatus.style.color = "#00b050";
                textStatus.show();


                // Upload Cover
                let uploadedCoursePageImageUrl = null;
                if (uploadCourseCover.value.length > 0) {
                    const uploaded = await uploadCourseCover.uploadFiles();
                    if (uploaded[0]?.fileUrl) {
                        uploadedCoursePageImageUrl = uploaded[0].fileUrl;
                    }
                }

                // Upload VDO
                const uploadResult = await $w("#uploadVdio").uploadFiles();
                const videoUrl = uploadResult[0].fileUrl;


                // record ใหม่
                const newLesson = {
                    title_fld: lessonName,
                    reference: courseId,
                    video: videoUrl,
                    image_fld: uploadedCoursePageImageUrl || null,
                    number: numtest,
                    percentage:percentagePass,
                    certificate: certificatestatus,
                    
                };

                // ⭐ ใส่ reference เฉพาะตอน "ใช้งาน" และมีค่า
                if (certificatestatus === "ใช้งาน" && certificateTemplateValue) {
                    newLesson.certificateId = certificateTemplateValue;
                }

                await wixData.insert("o3ceb7ae2i5c", newLesson);
                console.log(certificateTemplateValue);

                textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
                textStatus.style.color = "#00b050";
                textStatus.show();

                await tableDataset.refresh();
                await loadLessons();        // ★★ แก้ตรงนี้ ★★

                $w("#lessonName").value = "";
                $w("#percentageInput").value = "";
                $w("#inputNumtest").value = "";
                uploadCourseCover.reset();
                $w("#uploadVdio").reset();
                $w("#switchStatus").checked = false;  // false = ไม่ผ่าน
                $w("#dropdowncertificate").value = "";
                $w("#boxdropdowncertificate").collapse(); // ซ่อน filed dropdown

                setTimeout(() => textStatus.hide(), DISPLAY_TIME);

            } catch (err) {
                console.error("❌ ERR:", err);
                textStatus.text = "❌ เพิ่มบทเรียนผิดพลาด";
                textStatus.show();
            }
        });
    });
});





