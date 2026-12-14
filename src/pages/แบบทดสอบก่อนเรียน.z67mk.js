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

let courseId;


$w.onReady(async () => {

    const lessonTest = session.getItem("lessonTest");
    console.log("IDบทเรียน:", lessonTest);
    $w("#resultText").hide();
    
    // โหลดคำถามทั้งหมดจาก CMS คำถามจากบทเรียน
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

    // โหลดเกณฑ์ผ่านการประเมิน / เงื่อนไขการประเมิน cms บทเรียน
    try {
        const result = await wixData
            .query("o3ceb7ae2i5c")
            .eq("_id", lessonTest)   // ⭐ _id ตรงกับ lessonTest
            .limit(1)
            .find();

        if (result.items.length === 0) {
            console.log("ไม่พบเงื่อนไขการประเมิน");
            setTimeout(() => {
                wixWindow.openLightbox("แบบทดสอบผิดพลาด", {
                    message: "เกิดข้อผิดพลาดในการโหลดคำถาม โปรดตรวจสอบบทเรียนใหม่อีกครั้ง"
                }).then((data) => {
                    if (data?.redirect) {
                        wixLocation.to(data.redirect);
                    }
                });
            }, 500);

            return;
            
        }

        const evaluation = result.items[0];
        const numQuestionLesson = evaluation.number;        // จำนวนุาม
        const courseIdInLesson = evaluation.reference       // id คอร์สเรียน

        courseId = courseIdInLesson;
        numQuestion = numQuestionLesson;


    } catch (err) {
        console.error("โหลดเงื่อนไขไม่ได้:", err);
        $w('#resultText').text = "เกิดข้อผิดพลาดในการโหลดเงื่อนไขการประเมิน";
        $w("#resultText").show();
        return;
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

        // ตรวจสอบว่าตอบครบ
        checkAllAnswered();

        // แสดงสถานะกำลังบันทึก
        $w('#resultText').text = "กำลังบันทึกข้อมูล...";
        $w('#resultText').style.color = "#00b050";
        $w('#resultText').show();
        $w('#submitBtn').disable();

        const currentQuestions = $w('#questionsRepeater').data;

        let score = 0;

        // คำนวณคะแนน
        currentQuestions.forEach((q) => {
            if (userAnswers[q._id] === q.answer) {
                score++;
            }
        });

        const total = currentQuestions.length;
        const percent = Math.round((score / total) * 100);

        try {
            // ดึงข้อมูลสมาชิก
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

            // บันทึกข้อมูลลง Collection ผลการทดสอบ
            await wixData.insert("12c2bigibg5brdq2ewb8a7a3a6r", {
                courseID: courseId,
                lessonID: lessonTest,
                memberId: memberId,
                fullName: fullName,
                scorebefore: score,
                totalbefore: total,
                percentbefore: percent,
                statusLearning: "กำลังเรียน",
            });

            // เปิด Lightbox แสดงผล
            const data = await wixWindow.openLightbox("ป๊อบอัพประเมินก่อนเรียน", {
                score,
                total,
                percent,
                fullName
            });

            // รับค่าที่ส่งกลับจาก Lightbox
            if (data?.redirect) {
                wixLocation.to(data.redirect);
            }


        } catch (err) {
            console.error("Error:", err);
            $w('#resultText').text = "เกิดข้อผิดพลาด กรุณาลองใหม่";
            $w('#resultText').style.color = "#ff0000";
        }
    });



});
