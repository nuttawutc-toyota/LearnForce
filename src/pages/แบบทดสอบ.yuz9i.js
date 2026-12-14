import wixData from 'wix-data';
import { currentMember } from 'wix-members';
import { generatePDF } from 'backend/generatePDF.jsw';
import wixWindow from 'wix-window';
import wixLocation from 'wix-location';
import { session } from "wix-storage";

// ⭐ Global variables
let allQuestions = [];
let userAnswers = {};   // <-- เปลี่ยนจาก array → object (เก็บด้วย questionId)
let numQuestion;        //คำถามที่ต้องทำ
let passPercentage;     //เกณ์ผ่านร้อยละ
let certificate;        //มีเกรียบัตรไหม มีใช้งาน กับ ไม่ใช้งาน
let lessonName;         //ชื่อบทเรียน
let trainerName;        //ชื่อเทรนเนอร์
let courseId;           //Id คอร์สเรียน
let trainerId;          //Id เทรนเนอร์
let signatureId;
//cms ของ certificate
let certificateId = null;
let certificatetemplate = null;     // ID ใบ certificate


$w.onReady(async () => {

    const lessonTest = session.getItem("lessonTest");
    console.log("IDบทเรียน:", lessonTest);
    $w("#resultText").hide();
    

    // โหลดคำถามทั้งหมดจาก CMS คำถามบทเรียน
    try {
        const result = await wixData
            .query("l3cfiac9gva8m")
            .eq("lesson_Id", lessonTest)   // ⭐ กรองเฉพาะ lesson_Id ที่ตรง
            .find();

        allQuestions = result.items;

    } catch (err) {
        console.error("โหลดคำถามไม่ได้:", err);

        setTimeout(() => {
            wixWindow.openLightbox("แบบทดสอบผิดพลาด", {
                message: "เกิดข้อผิดพลาดในการโหลดคำถาม กรุณาลองใหม่อีกครั้ง"
            }).then((data) => {
                if (data?.redirect) {
                    wixLocation.to(data.redirect);
                }
            });
        }, 500);

        return;
    }


    // โหลดเกณฑ์ผ่านการประเมิน / เงื่อนไขการประเมิน จาก cms บทเรีนน
    try {
        const result = await wixData
            .query("o3ceb7ae2i5c")
            .eq("_id", lessonTest)   // ⭐ _id ตรงกับ lessonTest
            .limit(1)
            .find();

        if (result.items.length === 0) {
            throw new Error("ไม่พบเงื่อนไขการประเมิน");
        }

        const evaluation = result.items[0];

        const numQuestionLesson = evaluation.number;        // จำนวนุาม
        const passpercentageLesson = evaluation.percentage; // % ผ่าน
        const certificateLesson = evaluation.certificate;   // ได้เกียรติบัตรไหม
        const name = evaluation.title_fld;   // ชื่อบทเรียน
        const certificateIdcms = evaluation.certificateId;  // รหัส id ของ certificate cms

        numQuestion = numQuestionLesson;
        passPercentage = passpercentageLesson;
        certificate = certificateLesson;
        lessonName = name;
        certificateId = certificateIdcms;
        

        const courseIdInLesson = evaluation.reference
        courseId = courseIdInLesson;


        // ✅ ดึงข้อมูลจากคอร์ส
        const courseData = await wixData.get("42c6b0ada5bt1e3esf", courseIdInLesson);
        trainerName = courseData.newField; // มันคือ id filed
        trainerId = courseData.memberID; // id ของครูฝึก

        // ✅ ดึงข้อมูลจากคอร์สรายละเอียดสมาชิก (ลา่ยเซ็น)
        const trainerData = await wixData
            .query("MemberDetail")
            .eq("memberID", trainerId) // 🔥 เอา trainerId ไปเทียบกับ field memberID
            .limit(1)
            .find();
        const signatureDetail = trainerData.items[0];

        if (signatureDetail && signatureDetail.signatureID) {
            signatureId = signatureDetail.signatureID;
        } else {
            signatureId = null;
        }

        console.log("รหัสลายเซ็น:", {
            signatureId
        });

        console.log("บทเรียน:", {
            name
        });

    } catch (err) {
        console.error("โหลดเงื่อนไขไม่ได้:", err);
        $w('#resultText').text = "เกิดข้อผิดพลาดในการโหลดเงื่อนไขการประเมิน";
        $w("#resultText").show();
        return;
    }

    console.log("เกณฑ์ผ่าน:", {
        numQuestion,
        passPercentage,
        certificate,
    });


    // โหลดคำเกียรติบัตร เฉพาะกรณีใช้งาน
    if (certificate === "ใช้งาน" && certificateId) {

        try {
            const result = await wixData
                .query("12c4bat2bgd4izag3j")   // collection เกียรติบัตร
                .eq("_id", certificateId)
                .limit(1)
                .find();

            if (result.items.length > 0) {
                const certificateDetail = result.items[0];

                // ⭐ field reference ไป template (ชื่อ field ต้องตรง CMS)
                certificatetemplate = certificateDetail.idCertificate || "";
            }

            console.log("certificatetemplate(IdของSlideเกียนติบัตร)=", certificatetemplate);

        } catch (err) {
            console.error("โหลดเกียรติบัตรไม่ได้:", err);
            // ไม่ throw / ไม่ return
            // 👉 ปล่อยให้ certificatetemplate เป็น ""
        }
    }


    // มีคำถาม แต่ไม่ถึงขั้นต่ำ
    if (allQuestions.length < numQuestion) {
        $w('#questionsRepeater').collapse();

        setTimeout(() => {
            wixWindow.openLightbox("แบบทดสอบผิดพลาด", {
                message: "เกิดข้อผิดพลาดในการโหลดคำถาม จำนวนคำถามน้อยกว่าเกณฑ์"
            }).then((data) => {
                if (data?.redirect) {
                    wixLocation.to(data.redirect);
                }
            });
        }, 500);
        
    }


    
    // ฟังก์ชันสุ่มคำถาม
    function getRandomQuestions(arr, max) {
        const copy = [...arr];
        const selected = [];
        const count = Math.min(max, copy.length);

        for (let i = 0; i < count; i++) {
            const randIndex = Math.floor(Math.random() * copy.length);
            selected.push(copy[randIndex]);
            copy.splice(randIndex, 1);
        }
        return selected;
    }

    // ⭐ โหลดคำถามใหม่ (โดยไม่ reload หน้า)
    function loadNewQuestions() {
    
        const newQuestions = getRandomQuestions(allQuestions, numQuestion);

        userAnswers = {};   // รีเซ็ตคำตอบแบบ object

        $w('#questionsRepeater').data = [];
        $w('#questionsRepeater').data = newQuestions;

        $w('#submitBtn').disable();
        $w("#resultText").hide();

        //console.log("🟦 โหลดคำถามใหม่:", newQuestions);
        //console.log("userAnswers:", userAnswers);
    }

    // โหลดคำถามรอบแรก
    loadNewQuestions();

    // Configure Repeater
    $w('#questionsRepeater').onItemReady(($item, itemData, index) => {

        // Reset ค่าเก่าที่ติด DOM
        $item('#choices').value = undefined;
        $item('#choices').selectedIndex = undefined;

        $item('#questionText').text = `ข้อที่ ${index + 1}. ${itemData.title}`;

        // 🖼 รูปคำถาม
        if (itemData.image) {
            $item('#imageQuestion').src = itemData.image;

            // ⭐ ตั้งค่าให้รูปพอดี ไม่ตัด
            $item('#imageQuestion').fitMode = "fit";

            // ⭐ แสดงรูป
            $item('#imageQuestion').expand();
        } else {
            // ❌ ไม่มีรูป → ซ่อน
            $item('#imageQuestion').collapse();
        }
                    
        $item('#choices').options = [
            { label: itemData.choiceone, value: "choiceone" },
            { label: itemData.choicetwo, value: "choicetwo" },
            { label: itemData.choicethree, value: "choicethree" },
            { label: itemData.choicefour, value: "choicefour" }
        ];

        const questionId = itemData._id;  // <-- ใช้เป็น key ใหม่
        const questionTitle = itemData.title;   // ⬅ เอามาใช้งานได้

        $item('#choices').onChange(() => {
            userAnswers[questionId] = $item('#choices').value;  // ⬅ เก็บด้วย questionId
            //console.log("userAnswers:", userAnswers);
            //console.log("คำถาม:", questionTitle);
            checkAllAnswered();
        });
    });

    // ตรวจสอบว่าตอบครบหรือยัง
    function checkAllAnswered() {
        const currentQuestions = $w('#questionsRepeater').data;

        const allAnswered = currentQuestions.every(q =>
            userAnswers[q._id] !== undefined && userAnswers[q._id] !== null
        );

        if (allAnswered) $w('#submitBtn').enable();
        else $w('#submitBtn').disable();
    }


    // เมื่อกด Submit
    $w('#submitBtn').onClick(async () => {

        checkAllAnswered();
        $w('#resultText').text = `กำลังบันทึกข้อมูล...`;
        $w('#resultText').style.color = "#00b050";
        $w("#resultText").show();
        $w('#submitBtn').disable();

        const currentQuestions = $w('#questionsRepeater').data;

        let score = 0;

        // ⭐ ใช้การเทียบด้วย questionId
        currentQuestions.forEach((q) => {
            if (userAnswers[q._id] === q.answer) score++;
        });

        const total = currentQuestions.length;
        const percent = Math.round((score / total) * 100);

        try {
            const member = await currentMember.getMember();

            if (!member) {
                console.log("ยังไม่ได้ล็อกอิน");
                return;
            }

            const memberId = member._id;
            
            const memberDetail = await wixData
                .query("MemberDetail")
                .eq("memberID", memberId)   // ⭐ _id ตรงกับ memberDetail
                .limit(1)
                .find();

            if (memberDetail.items.length === 0) {
                throw new Error("ไม่พบสมาชิก");
            }

            const memberEmployeeDetail = memberDetail.items[0];
            const firstName = memberEmployeeDetail.firstName;
            const lastName = memberEmployeeDetail.lastName;
            const fullName = `${firstName} ${lastName}`.trim();

            console.log("Member ID:", memberId);
            console.log("Full Name:", fullName);

            let pdfUrl = null;
            
            // ⭐ เช็คหรือสร้าง PDF ถ้า percent >= 80
            if (percent >= passPercentage) {
                // ❌ certificate ไม่ใช้งาน → ไม่สร้าง PDF
                if (certificate === "ไม่ใช้งาน") {
                    pdfUrl = null;
                } else {
                    const pdfResult = await generatePDF(fullName, lessonName, trainerName, signatureId, certificatetemplate);
                    if (pdfResult.success) pdfUrl = pdfResult.pdfUrl;
                    console.log(pdfUrl);
                }
            }

            // ⭐ บันทึกผลการทดสอบหลังเรียน
            const existing = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
                .eq("memberId", memberId)
                .eq("lessonID", lessonTest)
                .eq("courseID", courseId)
                .limit(1)
                .find();

            const old = existing.items[0];

            // clone ข้อมูลเดิม
            let updatedData = { ...old };

            // ⭐ นับจำนวนครั้งที่ทำแบบทดสอบ
            const attemptCount = (updatedData.attemptCount || 0) + 1;
            updatedData.attemptCount = attemptCount;

            console.log(`🔢 ทำแบบทดสอบครั้งที่: ${attemptCount}`);

            // ⭐ เช็คผลการประเมิน
            const isPassed = percent >= passPercentage;

            if (isPassed) {
                // ✅ กรณีผ่าน
                updatedData.score = score;
                updatedData.total = total;
                updatedData.percent = percent;
                updatedData.evaluation = "ผ่าน";
                updatedData.statusLearning = "ผ่าน";
                updatedData.urlCertificate = pdfUrl;
                
                console.log("✅ ผ่านการประเมิน");

            } else {
                // ❌ กรณีไม่ผ่าน
                updatedData.score = score;
                updatedData.total = total;
                updatedData.percent = percent;
                updatedData.evaluation = "ไม่ผ่าน";
                updatedData.statusLearning = "กำลังเรียน";
                updatedData.urlCertificate = null;

                // 🔄 ถ้าทำครั้งที่ 2 แล้วยังไม่ผ่าน → รีเซ็ตให้เริ่มใหม่
                if (attemptCount >= 2) {
                    updatedData.score = score;
                    updatedData.total = total;
                    updatedData.percent = percent;
                    updatedData.evaluation = "ไม่ผ่าน";
                    updatedData.statusLearning = "กำลังเรียน";
                    updatedData.videoProgress = null;
                    updatedData.videoCompletedDate = null;
                    updatedData.attemptCount = 0; // รีเซ็ตจำนวนครั้ง
                    
                    console.log("🔄 ทำครั้งที่ 2 แล้วไม่ผ่าน → รีเซ็ตให้ดูวิดีโอใหม่");
                } else {
                    console.log("⚠️ ไม่ผ่านครั้งที่ 1 → ยังทำได้อีก 1 ครั้ง");
                }
            }

            await wixData.update("12c2bigibg5brdq2ewb8a7a3a6r", updatedData);

            // ⭐ เปิด Lightbox
            if (isPassed) {
                await wixWindow.openLightbox("ผ่านการประเมิน", {
                    score, 
                    total, 
                    percent, 
                    pdfUrl, 
                    fullName
                }).then((data) => {
                    if (data?.redirect) wixLocation.to(data.redirect);
                });
            } else {
                // 🔔 แจ้งเตือนถ้าทำครั้งที่ 2 แล้วไม่ผ่าน
                const message = attemptCount >= 2 
                    ? "คุณทำไม่ผ่าน 2 ครั้งแล้ว กรุณาดูวิดีโอใหม่อีกครั้ง" 
                    : `คุณทำไม่ผ่าน เหลืออีก ${2 - attemptCount} ครั้ง`;

                await wixWindow.openLightbox("ไม่ผ่านการประเมิน", {
                    score, 
                    total, 
                    percent, 
                    pdfUrl: "", 
                    fullName,
                    message // ส่งข้อความไปแสดงใน Lightbox
                }).then((data) => {
                    if (!data) return;
                    if (data.redirect) wixLocation.to(data.redirect);
                });
            }

        } catch (err) {
            console.error("Error:", err);
            $w('#resultText').text = "เกิดข้อผิดพลาด กรุณาลองใหม่";
            $w('#resultText').style.color = "#ff0000";
        }
    });


});
