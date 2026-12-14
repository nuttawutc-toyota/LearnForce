import wixData from 'wix-data';
import { currentMember } from 'wix-members';
import { session } from "wix-storage";
import wixLocation from 'wix-location';
import wixWindow from 'wix-window';

let lessonIdSelect = null;
let courseIdSelectbeforetest = null;
let lessonTotal = null;
let userId = null; 
let courseId = null; 
let statusEvaluationbeforetest = null;

// ⭐ ตัวแปรควบคุมวิดีโอ
let lastGoodTime = 0;
let isSeekingBack = false;
let videoCheckInterval = null;

$w.onReady(function () {


    // ดึงข้อมูลของ item ปัจจุบัน
    const currentItem = $w("#dynamicDataset").getCurrentItem();
    console.log("🟢 ข้อมูลของ dynamicDataset หน้านี้:", currentItem);
    courseId = currentItem._id;
    courseIdSelectbeforetest = currentItem["link-kh-rseriiyn-title_fld"]; 
    // ⭐ เช็ควันหมดเวลาเรียน
    if (currentItem.endDate) {
        const endDate = new Date(currentItem.endDate);
        const now = new Date();

        if (now > endDate) {
            setTimeout(() => {
                wixWindow.openLightbox("หมดเวลาคอร์สเรียน");
            }, 500);
            return; // หยุดการทำงานต่อ
        }
    }
    

    // =========================================================================
    // ⭐⭐ โหลดบทเรียน ⭐⭐
    // =========================================================================
    $w("#dataset1").onReady(async () => {
        const lessonFromSession = session.getItem("lessonTest");
        const result = await $w("#dataset1").getItems(0, 1000);
        const items = result.items;

        lessonTotal = items;
        console.log("ค่า lessonTotal", lessonTotal);
        
        
        // โหลดสถานะการเรียนและแสดงผล
        await learnProgressStatus(courseId);
        
        // แสดงบทเรียน แรกถ้ายังไม่ประเมินอะไร ถ้าประเมินแล้วจะกลับมาบทเรียนเดิมก่อนประเมิน 
        if (lessonTotal && lessonTotal.length > 0) {

            // ⭐ มีค่า session → หา lesson เดิม
            if (lessonFromSession) {
                const foundIndex = lessonTotal.findIndex(
                    lesson => lesson._id === lessonFromSession
                );

                if (foundIndex !== -1) {
                    displayFirstLesson(lessonTotal[foundIndex], foundIndex);
                    console.log("🔁 กลับมาบทเดิม:", lessonTotal[foundIndex]);
                    return;
                } else {
                    console.warn("❌ ไม่พบบทเรียนใน session → ลบค่า");
                    session.removeItem("lessonTest");
                }
            }

            // 🔵 fallback → บทแรก
            displayFirstLesson(lessonTotal[0], 0);
            console.log("➡️ เปิดบทแรก (fallback)");
        }
        
    });
    

    // =========================================================================
    // ⭐⭐ ฟังก์ชันโหลดประวัติการเรียน ⭐⭐
    // =========================================================================
    async function learnProgressStatus(courseId) {
        try {
            const member = await currentMember.getMember();
            if (!member) {
                console.warn("ยังไม่ได้ล็อกอิน จึงไม่สามารถแสดงผลประเมินได้");
                return;
            }

            userId = member._id;
            console.log("userId:", userId);
            const statuses = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
                .eq("memberId", userId)
                .eq("courseID", courseId)
                .descending("_createdDate")
                .find();

            console.log("📊 สถานะการเรียนทั้งหมด:", statuses.items);
            renderLessons(lessonTotal, statuses.items);

        } catch (err) {
            console.error("เกิดข้อผิดพลาดตอนโหลดสถานะประเมิน:", err);
            renderLessons(lessonTotal, []);
        }
    }

    // =========================================================================
    // ⭐⭐ ระบบควบคุมวิดีโอ - ไม่ให้กดข้าม ⭐⭐
    // =========================================================================
    setupVideoControl();

});

// ================= ⭐ ตั้งค่าควบคุมวิดีโอ =================
function setupVideoControl() {
    const video = $w("#videoPlayer1");
    
    // ✅ อัปเดตเวลาเฉพาะตอนวิดีโอกำลังเล่น
    video.onProgress(() => {
        if (!isSeekingBack && video.isPlaying) {
            lastGoodTime = video.currentTime;
            
            // ⭐ เช็คว่าดูใกล้จบแล้วหรือยัง (98%)
            if (video.duration > 0) {
                const percent = (lastGoodTime / video.duration) * 100;
                if (percent >= 98) {
                    // ✅ บันทึกสถานะดูวิดีโอจบ
                    markVideoAsCompleted();
                    console.log("🎉 ดูวิดีโอจบแล้ว 98%");
                }
            }
        }
    });

    // 🔒 กันการลากข้าม
    if (videoCheckInterval) {
        clearInterval(videoCheckInterval);
    }
    
    videoCheckInterval = setInterval(() => {
        if (isSeekingBack) return;
        
        const now = video.currentTime;
        if (now > lastGoodTime + 0.3) {
            isSeekingBack = true;
            video.seek(lastGoodTime);
            setTimeout(() => {
                isSeekingBack = false;
            }, 350);
        }
    }, 200);

    // 🔄 รีเซ็ตเมื่อเริ่มวิดีโอใหม่
    video.onPlay(() => {
        console.log("▶️ เริ่มเล่นวิดีโอ");
    });
}

// ================= ⭐ บันทึกสถานะดูวิดีโอจบ + เปิดปุ่มอัตโนมัติ =================
async function markVideoAsCompleted() {
    try {
        // 🔍 ค้นหารายการล่าสุดของบทเรียนนี้
        const result = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
            .eq("memberId", userId)
            .eq("courseID", courseId)
            .eq("lessonID", lessonIdSelect)
            .descending("_createdDate")
            .limit(1)
            .find();

        // ❌ ไม่พบข้อมูล
        if (result.items.length === 0) {
            console.warn("ไม่พบข้อมูลบทเรียนสำหรับอัปเดตวิดีโอ");
            return;
        }

        // ✅ ดึง document ตัวจริง
        const item = result.items[0];

        // ⭐ เช็คว่ามีคะแนนหลังเรียนหรือยัง และผลการประเมิน
        const hasAfterTestScore = (
            item.score !== null && 
            item.total !== null && 
            item.total > 0
        );
        const isPassed = item.evaluation === "ผ่าน";
        const isFailed = item.evaluation === "ไม่ผ่าน";

        // ✅ อัปเดตสถานะวิดีโอ (ถ้ายังไม่เคยบันทึก)
        if (item.videoProgress !== "ดูแล้ว") {
            item.videoProgress = "ดูแล้ว";
            item.videoCompletedDate = new Date();

            // ✅ อัปเดตกลับไปที่ collection
            const updated = await wixData.update("12c2bigibg5brdq2ewb8a7a3a6r", item);
            console.log("✅ บันทึกสถานะวิดีโอสำเร็จ:", updated);
        }

        // 🎯 เปิดปุ่มประเมินหลังเรียนอัตโนมัติ
        // กรณี 1: ยังไม่เคยทำ → เปิดปุ่ม
        if (!hasAfterTestScore) {
            if ($w("#buttontestafter").enabled === false) {
                $w("#buttontestafter").enable();
                console.log("✅ ดูวิดีโอจบ + ยังไม่เคยทำประเมิน → เปิดปุ่มอัตโนมัติ");
            }
        }
        // กรณี 2: ทำแล้วแต่ไม่ผ่าน → เปิดปุ่มให้ทำซ้ำ
        else if (isFailed) {
            if ($w("#buttontestafter").enabled === false) {
                $w("#buttontestafter").enable();
                console.log("🔄 ดูวิดีโอจบ + ประเมินไม่ผ่าน → เปิดปุ่มให้ทำซ้ำ");
            }
        }
        // กรณี 3: ทำแล้วและผ่าน → ไม่เปิดปุ่ม
        else if (isPassed) {
            console.log("⚠️ ดูวิดีโอจบแต่ประเมินผ่านแล้ว → ไม่เปิดปุ่ม");
        }
        
    } catch (err) {
        console.error("❌ บันทึกสถานะวิดีโอไม่สำเร็จ:", err);
    }
}

// ================= แสดงข้อมูลบทเรียนแรก =================
async function displayFirstLesson(firstLesson, index) {
    lessonIdSelect = firstLesson._id;

    // รีเซ็ตตัวแปรควบคุมวิดีโอ
    lastGoodTime = 0;
    isSeekingBack = false;

    // แสดงชื่อบทเรียน
    if ($w("#lessonName")) {
        $w("#lessonName").text = `บทที่ ${index + 1} ${firstLesson.title_fld}`;
    }
    
    // แสดงวิดีโอ (ถ้ามี)
    if ($w("#videoPlayer1") && firstLesson.video) {
        $w("#videoPlayer1").src = firstLesson.video;
    }
    
    // ✅ แสดงคะแนนของบทเรียนแรก
    await displayLessonScore(firstLesson._id);
    
    console.log("✅ แสดงบทเรียนแรก:", firstLesson.title_fld);
}

// ================= MAP STATUS =================
function mapStatusByLesson(statuses) {
    const map = {};
    statuses.forEach(s => {
        map[s.lessonID] = s;
    });
    return map;
}

// ================= ✅ แสดงคะแนนของบทเรียนที่เลือก =================
async function displayLessonScore(lessonId) {
    try {
        const result = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
            .eq("memberId", userId)
            .eq("courseID", courseId)
            .eq("lessonID", lessonId)
            .descending("_createdDate")
            .limit(1)
            .find();

        let hasDoneBeforeTest = false;
        let hasDoneAfterTest = false;
        let hasWatchedVideo = false;

        $w("#scorebeforetest").text = "0 / 0";
        $w("#scoreaftertest").text = "0 / 0";

        if (result.items.length > 0) {
            const status = result.items[0];

            if (status.videoProgress === "ดูแล้ว") {
                hasWatchedVideo = true;
            }

            if (
                status.scorebefore !== null &&
                status.totalbefore !== null &&
                status.totalbefore > 0
            ) {
                $w("#scorebeforetest").text = `${status.scorebefore} / ${status.totalbefore}`;
                hasDoneBeforeTest = true;
            }

            if (
                status.score !== null &&
                status.total !== null &&
                status.total > 0
            ) {
                $w("#scoreaftertest").text = `${status.score} / ${status.total}`;
                hasDoneAfterTest = true;
            }

            if (status.evaluation === "ผ่าน") {
                $w("#statusaftertest").text = "ผลการประเมิน : ผ่าน";
                $w("#statusaftertest").style.color = "#2ECC71";
            } else if (status.evaluation === "ไม่ผ่าน") {
                $w("#statusaftertest").text = "ผลการประเมิน : ไม่ผ่าน";
                $w("#statusaftertest").style.color = "#E74C3C";
            } else {
                $w("#statusaftertest").text = "ผลการประเมิน : ยังไม่ประเมิน";
                $w("#statusaftertest").style.color = "#7F8C8D";
            }
        }

        // ===== ควบคุม UI ตามสถานะการเรียน =====

        // 🔴 ทำแบบทดสอบหลังเรียนแล้ว
        if (hasDoneAfterTest) {
            $w("#videoPlayer1").expand();
            $w("#boxpopuphideVideo").collapse();
            $w("#buttontestbefore").disable();

            // ✅ ผ่าน → ปิดปุ่มถาวร
            if (result.items[0].evaluation === "ผ่าน") {
                $w("#buttontestafter").disable();
                console.log("🔒 ประเมินผ่าน → ปิดปุ่มถาวร");
            }
            // ⭐ ไม่ผ่าน → เช็ค videoProgress ก่อน
            else if (result.items[0].evaluation === "ไม่ผ่าน") {
                if (hasWatchedVideo) {
                    $w("#buttontestafter").enable();
                    console.log("🔄 ไม่ผ่าน + ดูวิดีโอแล้ว → เปิดปุ่ม");
                } else {
                    $w("#buttontestafter").disable();
                    console.log("⛔ ไม่ผ่าน + videoProgress เป็น null → ต้องดูวิดีโอใหม่ก่อน");
                }
            }
            // ไม่มีสถานะชัดเจน → ปิดปุ่ม
            else {
                $w("#buttontestafter").disable();
                console.log("🔒 ไม่มีสถานะชัดเจน → ปิดปุ่ม");
            }
        }

        // 🟢 ทำก่อนเรียนแล้ว + ดูวิดีโอจบแล้ว → เปิดปุ่มหลังเรียน
        else if (hasDoneBeforeTest && hasWatchedVideo) {
            $w("#videoPlayer1").expand();
            $w("#boxpopuphideVideo").collapse();
            $w("#buttontestbefore").disable();
            $w("#buttontestafter").enable();
            console.log("✅ ทำก่อนเรียนแล้ว + ดูวิดีโอจบแล้ว → เปิดปุ่มหลังเรียน");
        }

        // 🟡 ทำก่อนเรียนแล้ว แต่ยังดูวิดีโอไม่จบ → รอดูจบ 98%
        else if (hasDoneBeforeTest && !hasWatchedVideo) {
            $w("#videoPlayer1").expand();
            $w("#boxpopuphideVideo").collapse();
            $w("#buttontestbefore").disable();
            $w("#buttontestafter").disable();
            console.log("⏳ ทำก่อนเรียนแล้ว → รอดูวิดีโอจบ 98%");
        }

        // 🔵 ยังไม่ทำอะไรเลย
        else {
            $w("#videoPlayer1").collapse();
            $w("#boxpopuphideVideo").expand();
            $w("#buttontestbefore").enable();
            $w("#buttontestafter").disable();
            console.log("🆕 ยังไม่เริ่มเรียน → ต้องทำก่อนเรียนก่อน");
        }

    } catch (err) {
        console.error("เกิดข้อผิดพลาดตอนโหลดคะแนน:", err);
        $w("#scorebeforetest").text = "0 / 0";
        $w("#scoreaftertest").text = "0 / 0";
        $w("#videoPlayer1").collapse();
        $w("#boxpopuphideVideo").expand();
        $w("#buttontestbefore").enable();
        $w("#buttontestafter").disable();
    }
}

// ================= RENDER =================
function renderLessons(lessonTotal, statuses) {
    const statusMap = mapStatusByLesson(statuses);

    $w("#repeater1").data = lessonTotal;

    $w("#repeater1").onItemReady(($item, itemData, index) => {
        const status = statusMap[itemData._id];

        let canOpen = false;
        let statusText = "ยังไม่เริ่มเรียน";
        let scoreText = "-";

        // ===== ฟังก์ชันช่วยแสดงสถานะ + คะแนน =====
        function setStatusAndScore(status) {
            if (!status) return;

            // ---- สถานะ ----
            if (status.statusLearning === "ผ่าน") {
                statusText = "เรียนแล้ว";
            }
            else if (status.statusLearning === "กำลังเรียน") {
                statusText = "กำลังเรียน";
            }
            else {
                statusText = "ยังไม่เริ่มเรียน";
            }

            // ---- คะแนน ----
            if (
                status.scorebefore !== undefined &&
                status.totalbefore !== undefined
            ) {
                scoreText = `${status.scorebefore} / ${status.totalbefore}`;
            }
        }

        // 🟢 บทเรียนแรก เปิดได้เสมอ
        if (index === 0) {
            canOpen = true;
            setStatusAndScore(status);
        }

        // 🟢 บทเรียนถัดไป เปิดได้เมื่อบทก่อนหน้า "ผ่าน"
        else {
            const previousLesson = lessonTotal[index - 1];
            const previousStatus = statusMap[previousLesson._id];

            if (previousStatus && previousStatus.statusLearning === "ผ่าน") {
                canOpen = true;
                setStatusAndScore(status);
            } else {
                canOpen = false;
                statusText = "ล็อก";
                scoreText = "-";
            }
        }

        // ===== แสดงข้อมูล =====
        $item("#listlessonNameInRepater").text =
            `บทที่ ${index + 1} ${itemData.title_fld}`;

        $item("#liststatusInRepater").text = statusText;

        if ($item("#scorebeforetest")) {
            $item("#scorebeforetest").text = scoreText;
        }

        // ===== เปิด / ล็อก =====
        if (canOpen) {
            $item("#btnSelectLesson").enable();
            $item("#btnSelectLesson").show();
            $item("#lockIcon").hide();
        } else {
            $item("#btnSelectLesson").disable();
            $item("#btnSelectLesson").hide();
            $item("#lockIcon").show();
        }

        // ===== คลิกเลือกบทเรียน =====
        $item("#btnSelectLesson").onClick(async () => {
            lessonIdSelect = itemData._id;

            $w("#statusaftertest").text = "ผลการประเมิน : ยังไม่ประเมิน";
            $w("#statusaftertest").style.color = "#7F8C8D"; // เทา

            lastGoodTime = 0;
            isSeekingBack = false;

            if ($w("#lessonName")) {
                $w("#lessonName").text =
                    `บทที่ ${index + 1} ${itemData.title_fld}`;
            }

            if ($w("#videoPlayer1") && itemData.video) {
                $w("#videoPlayer1").src = itemData.video;
            }

            await displayLessonScore(itemData._id);

            console.log("🎯 เลือกบทเรียน:", itemData.title_fld);
        });
    });
}



// --------------------------
// ปุ่มทดสอบก่อนเรียน
$w("#buttontestbefore").onClick(() => {
    session.setItem("lessonTest", lessonIdSelect);
    session.setItem("slugCoursePage", courseIdSelectbeforetest);
    wixLocation.to("/แบบทดสอบก่อนเรียน"); // เปลี่ยนเป็น slug หน้าแบบทดสอบของคุณ

});


// --------------------------
// ปุ่มทดสอบหลังเรียน
$w("#buttontestafter").onClick(() => {
    session.setItem("lessonTest", lessonIdSelect);
    session.setItem("slugCoursePage", courseIdSelectbeforetest);
    wixLocation.to("/แบบทดสอบ"); // เปลี่ยนเป็น slug หน้าแบบทดสอบของคุณ

});






$w.onReady(() => {

  $w("#dynamicDataset").onReady(() => {

    const currentItem = $w("#dynamicDataset").getCurrentItem();
    const files = currentItem.arraydocument; // ✅ ใช้ชื่อ field จริง

    console.log("Files:", files);

    if (!files || files.length === 0) {
        console.log("No files found ❌");
        $w("#fileRepeater").collapse();
        return;
    }

    // แปลง string ให้เป็น object สำหรับ repeater
    const formattedFiles = files.map((fileUrl, index) => {
        return {
            _id: index.toString(),
            fileUrl: fileUrl,
            fileName: fileUrl.split("/").pop()
        };
    });

    $w("#fileRepeater").data = formattedFiles;

    $w("#fileRepeater").onItemReady(($item, itemData) => {

        $item("#fileName").text = decodeURIComponent(itemData.fileName);

        $item("#downloadBtn").link = itemData.fileUrl;
        $item("#downloadBtn").target = "_blank";

    });

  });

});