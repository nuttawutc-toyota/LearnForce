import { currentMember } from 'wix-members';
import wixData from 'wix-data';
import wixLocation from 'wix-location';
import wixWindow from 'wix-window';
import { session } from 'wix-storage';

let memberDepartment = null;
let memberDlr = null;
let memberBranch = null;
let memberId = null;
let memberCode = null;
let memberFirstName = null;
let memberLastName = null;
let memberPhoto = null;
let memberSignature = null;

let courseIdsByDepartment = [];


/// Card สรุปข้อมูลการเรียน
let totalCourses = 0;
let completedCourses = 0;
let studyingCourses = 0;


// ⭐ PAGINATION
let allCourseRows = [];
let currentPage = 1;
const PAGE_SIZE = 4;




$w.onReady(async () => {
  $w("#repeater1").collapse();
  //$w("#pagination").collapse();

  initializePage();
  $w('#buttonsetting').onClick(async () => {
      const result = await wixWindow.openLightbox('แก้ไขโปรไฟล์', {
          memberDepartment,
          memberDlr,
          memberBranch,
          memberId,
          memberCode,
          memberFirstName,
          memberLastName,
          memberPhoto,
          memberSignature
      });
      
      // ⭐ เมื่อปิด lightbox แล้ว
      if (result && result.confirm) {
          console.log("✅ บันทึกข้อมูลสำเร็จ → รีโหลดข้อมูล");
          await initializePage(); // เรียกฟังก์ชันโหลดข้อมูลใหม่
      }
  });

  $w('#boxEditImage').onClick(async () => {
      const result = await wixWindow.openLightbox('แก้ไขโปรไฟล์', {
          memberDepartment,
          memberDlr,
          memberBranch,
          memberId,
          memberCode,
          memberFirstName,
          memberLastName,
          memberPhoto,
          memberSignature
      });
      
      if (result && result.confirm) {
          console.log("✅ บันทึกข้อมูลสำเร็จ → รีโหลดข้อมูล");
          await initializePage();
      }
  });

});


async function initializePage() {
  /* =========================
    LOAD MEMBER DATA
  ========================== */
  try {
    // ⚠️ ต้องใช้ FULL ถึงจะได้ custom fields
    const member = await currentMember.getMember({ fieldsets: ["FULL"] });

    memberId = member._id;

    const resultmemberDetail = await wixData
        .query("MemberDetail")
        .eq("memberID", memberId)   // ⭐ _id ตรงกับ lessonTest
        .limit(1)
        .find();

    if (resultmemberDetail.items.length === 0) {
        throw new Error("ไม่พบข้อมูล Detail User");
    }

    const memberDetail = resultmemberDetail.items[0];

    memberBranch = memberDetail.branchID;       
    memberDepartment = memberDetail.departmentID;    
    memberCode = memberDetail.employeeCode;
    memberFirstName = memberDetail.firstName;
    memberLastName = memberDetail.lastName;
    memberDlr = memberDetail.dlrID;
    memberPhoto = memberDetail.imageProfile;
    memberSignature = memberDetail.signature;

    if (memberPhoto) {
      $w('#imageProfile').src = memberPhoto;
      $w('#imageProfileHeader').src = memberPhoto;
    } 



    $w("#codeEmployee").text = `รหัสพนักงาน : ${memberDetail.employeeCode}`;
    $w("#employeeName").text = `${memberDetail.firstName} ${memberDetail.lastName}`;

  } catch (error) {
    console.error("❌ Error loading member data:", error);
    return;
  }




  /* =========================
    LOAD Branch DATA
  ========================== */
  
  try {
    const resultbranch = await wixData
      .query("BranchTkkGroup")
      .eq("_id", memberBranch)
      .find();

    if (resultbranch.items.length === 0) {
      console.warn("❌ ไม่พบข้อมูลสาขา");
    } else {
      const branchCode = resultbranch.items[0].codeBranch;
      const branchName = resultbranch.items[0].title;
      $w("#branchname").text = `สาขา : ${branchCode}-${branchName}`;
    }

  } catch (err) {
    console.error("❌ โหลด BranchTkkGroup ผิดพลาด:", err);
  }



  /* =========================
    LOAD department DATA
  ========================== */
  try {
    const resultdepartment = await wixData
      .query("DepartmentTkkGroup")
      .eq("_id", memberDepartment)
      .find();

    if (resultdepartment.items.length === 0) {
      console.warn("❌ ไม่พบข้อมูลฝ่าย");
      $w("#text46").text = "ไม่พบคอร์สเรียนที่ต้องเรียนในขณะนี้";
    } else {
      const departmentName = resultdepartment.items[0].title;
      const codeDepartment = resultdepartment.items[0].codeDepartment;
      $w("#departmentName").text = `ฝ่าย : ${departmentName} (${codeDepartment})`;    
    }

  } catch (err) {
    console.error("❌ โหลด Department ผิดพลาด:", err);
  }



  /* =========================
    ⭐ LOAD COURSES ไม่บังคับ (ที่ไม่อยู่ในฝ่าย)
  ========================== */
  try {
    // 1. ดึง courseID ที่เป็นคอร์สบังคับของฝ่ายนี้
    let courseIdsInDepartment = [];
    
    try {
      const deptMapResult = await wixData
        .query("CourseDepartmentMap")
        .eq("departmentID", memberDepartment)
        .find();
      
      courseIdsInDepartment = deptMapResult.items
        .map(item => item.courseID)
        .filter(Boolean);
        
      //console.log("courseID บังคับของฝ่าย:", courseIdsInDepartment);
    } catch (err) {
      console.warn("⚠️ โหลด CourseDepartmentMap ไม่สำเร็จ:", err);
    }

    // 2. ดึงคอร์สทั้งหมด
    const allCoursesResult = await wixData
      .query("42c6b0ada5bt1e3esf")
      .find();

    // 3. กรองเอาเฉพาะคอร์สที่ไม่บังคับ (ไม่อยู่ใน courseIdsInDepartment)
    const optionalCourses = allCoursesResult.items.filter(course => 
      !courseIdsInDepartment.includes(course._id)
    );

    //console.log(`✅ คอร์สไม่บังคับทั้งหมด: ${optionalCourses.length} คอร์ส`);

    if (optionalCourses.length === 0) {
      console.warn("❌ ไม่มีคอร์สไม่บังคับ");
      $w("#repeater1").collapse();
      //$w("#pagination").collapse();
      
      // รีเซ็ตค่าสรุป
      $w("#textTotalCourses").text = "0";
      $w("#textCompleted").text = "0";
      $w("#textStudying").text = "0";
      $w("#textPercent").text = "0%";
      return;
    }

    // รีเซ็ตค่า
    totalCourses = 0;
    completedCourses = 0;
    studyingCourses = 0;

    const repeaterData = [];
    const now = new Date();

    // ⭐ วนลูปเฉพาะคอร์สไม่บังคับ
    for (const course of optionalCourses) {
      const courseID = course._id;
      const courseName = course.title_fld || "ไม่มีชื่อ";
      const courseImage = course.image_fld || "";
      const startDate = course.startDate;
      const endDate = course.endDate;
      const sluggotoLesson = course["link-kh-rseriiyn-title_fld"];

      // คำนวณบทเรียน
      let totalLessons = 0;
      let learnedCount = 0;

      try {
        const lessonResult = await wixData
          .query("o3ceb7ae2i5c")
          .eq("reference", courseID)
          .find();

        totalLessons = lessonResult.items.length;

        if (totalLessons > 0) {
          const lessonIds = lessonResult.items.map(l => l._id);

          const learningResult = await wixData
            .query("12c2bigibg5brdq2ewb8a7a3a6r")
            .eq("memberId", memberId)
            .eq("statusLearning", "ผ่าน")
            .hasSome("lessonID", lessonIds)
            .find();

          learnedCount = learningResult.items.length;
        }

      } catch (err) {
        console.error(`❌ โหลดบทเรียนของ ${courseName} ผิดพลาด:`, err);
      }

      // นับสรุป
      totalCourses++;

      if (totalLessons > 0 && learnedCount === totalLessons) {
        completedCourses++;
        //console.log(`   ✅ ${courseName}: เรียนจบแล้ว (${learnedCount}/${totalLessons})`);
      } else {
        studyingCourses++;
        //console.log(`   📖 ${courseName}: กำลังเรียน (${learnedCount}/${totalLessons})`);
      }

      let isExpired = false;

      if (endDate) {
        const end = new Date(endDate);
        isExpired = now > end; // ถ้าเกิน endDate = หมดอายุ
      }

      // เตรียมข้อมูลสำหรับ repeater วันที่เรียน
      let classtimeText = "";
      if (startDate && endDate) {
        classtimeText = `ระยะเวลา : ${formatDate(startDate)} - ${formatDate(endDate)}`;
      } else {
        classtimeText = "ระยะเวลา : เรียนได้ตลอดชีพ";
      }

      // กำหนดสถานะการเรียน
      let statusLearning = "studying"; // ค่าเริ่มต้น
      if (totalLessons > 0 && learnedCount === totalLessons) {
        statusLearning = "completed"; // เรียนจบแล้ว
      }

      repeaterData.push({
        _id: courseID,
        courseName: courseName,
        courseImage: courseImage,
        classtime: classtimeText,
        lessonProgress: `${learnedCount} / ${totalLessons} บทเรียน`,
        sluggotoLesson: sluggotoLesson,
        isExpired,
        statusLearning
      });
    }


    // =========================
    // ⭐ PAGINATION SETUP ใส่ข้อมูลลง repeater
    // =========================
    allCourseRows = repeaterData;

    if (allCourseRows.length === 0) {
      // ❌ ไม่มีคอร์ส
      $w("#repeater1").data = [];
      $w("#repeater1").collapse();
      $w("#text46").text = "ไม่พบคอร์สเรียนที่ต้องเรียนในขณะนี้";
      //$w("#pagination").collapse();
    } else {
      // ✅ มีคอร์ส
      $w("#repeater1").expand();

      currentPage = 1;
      $w("#pagination").currentPage = 1;

      const totalPages = Math.ceil(allCourseRows.length / PAGE_SIZE);
      $w("#pagination").totalPages = totalPages;

      totalPages <= 1
        //? $w("#pagination").collapse()
        //: $w("#pagination").expand();

      renderCoursePage();
    }


    // แสดงผลสรุป
    const percent =
      totalCourses > 0
        ? Math.round((completedCourses / totalCourses) * 100)
        : 0;

    $w("#textTotalCourses").text = totalCourses.toString();
    $w("#textCompleted").text = completedCourses.toString();
    $w("#textStudying").text = studyingCourses.toString();
    $w("#textPercent").text = `${percent}%`;

  } catch (err) {
    console.error("❌ โหลดคอร์สผิดพลาด:", err);
  }



}





$w("#pagination").onChange((event) => {
  currentPage = event.target.currentPage;
  renderCoursePage();
});




/* =========================
  แสดงข้อมูลใน Card
========================== */
$w("#repeater1").onItemReady(($item, itemData) => {
  
  // แสดงชื่อคอร์ส
  $item("#courseName").text = itemData.courseName;

  // แสดงรูป
  if (itemData.courseImage) {
    $item("#image").src = itemData.courseImage;
  }

  // แสดงระยะเวลา
  $item("#classtime").text = itemData.classtime;

  // แสดงความคืบหน้า
  // ไม่ใช้ $item("#lessonProgress").text = itemData.lessonProgress;

  // =========================
  // STATUS TAG
  // =========================

  const progressText = itemData.lessonProgress || "";

  if (itemData.isExpired) {

    $item("#statusProgress").text = `หมดเวลาเรียน : ${progressText}`;
    $item("#statusProgress").style.color = "#5A5A5A";
    $item("#statusProgress").style.backgroundColor = "#F2F2F2";

  } else if (itemData.statusLearning === "completed") {

    $item("#statusProgress").text = `เรียนแล้ว : ${progressText}`;
    $item("#statusProgress").style.color = "#1F7A1F";
    $item("#statusProgress").style.backgroundColor = "#E8F5E9";

  } else {

    $item("#statusProgress").text = `กำลังเรียน : ${progressText}`;
    $item("#statusProgress").style.color = "#B85C00";
    $item("#statusProgress").style.backgroundColor = "#FFF3E0";
  }



  // แสดงปุ่ม
  if (itemData.isExpired) {
    $item("#buttongotoLesson").disable();
    $item("#buttongotoLesson").label = "หมดเวลาเรียน";
  } else {
    $item("#buttongotoLesson").enable();
    $item("#buttongotoLesson").label = "เข้าเรียน";
    $item("#buttongotoLesson").onClick(() => {
      wixLocation.to(itemData.sluggotoLesson);
    });
  }

});



///////////////////////////////////////// แปลงวันที่

function formatDate(date) {
    const d = new Date(date);
    const months = [
        "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
        "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
    ];

    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear() + 543;

    return `${day} ${month} ${year.toString().slice(-2)}`;
}


function renderCoursePage() {
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;

  const pageData = allCourseRows.slice(startIndex, endIndex);

  $w("#repeater1").data = pageData;
}