import wixData from "wix-data";
import { session } from 'wix-storage';
import { currentMember } from 'wix-members';

let allSecondaryCats = []; // 🧠 เก็บข้อมูลหมวดหมู่รองย่อยทั้งหมด
$w.onReady(async () => {


    // =======================
    // แสดงกล่องวันที่เปิดปิดเริ่มต้นปิด
    // =======================
    $w("#boxShowDate").collapse();
    $w("#switchShowDate").onChange(() => {
        if ($w("#switchShowDate").checked) {
        // ✅ เปิด switch → แสดง
        $w("#boxShowDate").expand();
        } else {
        // ❌ ปิด switch → ซ่อน
        $w("#boxShowDate").collapse();
        $w("#startDate").value = null;
        $w("#endDate").value = null;
        }
    });

    $w("#textStatus").hide();


    // =======================
    // 1️⃣ โหลด dropdownCourse
    // =======================
    try {
        let courses = await wixData.query("12c4b1bf0ad7b1d").find();
        //console.log("✅ ดึงหลักสูตร:", courses.items);

        $w("#dropdownCourse").options = [
            { label: "เลือกหลักสูตร", value: "" },   // ⭐ ค่าเริ่มต้น
            ...courses.items.map(item => ({
                label: item.title_fld,
                value: JSON.stringify({ id: item._id })
            }))
        ];

        // ⭐ ตั้งค่า default
        $w("#dropdownCourse").value = "";

    } catch (err) {
        console.error("❌ ดึงหลักสูตรผิดพลาด:", err);
    }


    
    // =======================
    // 2️⃣ โหลด dropdownMainCategory
    // =======================
    try {
        let mainCats = await wixData.query("12c1bybbuj0adb5dve2i").find();
        console.log("✅ ดึงหมวดหมู่หลัก:", mainCats.items);

        $w("#dropdownMainCategory").options = [
            { label: "เลือกหมวดหมู่หลัก", value: "" },   // ⭐ ค่าเริ่มต้น
            ...mainCats.items.map(item => ({
                label: item.title_fld,
                value: JSON.stringify({ id: item._id })
            }))
        ];

        // ⭐ ตั้งค่า default
        $w("#dropdownMainCategory").value = "";

    } catch (err) {
        console.error("❌ ดึงหมวดหมู่หลักผิดพลาด:", err);
    }

    
    // =======================
    // 3️⃣ โหลดหมวดหมู่รองทั้งหมด
    // =======================
    try {
        const seconCats = await wixData.query("72cz1bbkv0adu2j7g").find();
        allSecondaryCats = seconCats.items;

        console.log(`✅ โหลดหมวดรองทั้งหมด (${allSecondaryCats.length})`);

        // ⭐ เรียก render ครั้งแรก (แสดงทั้งหมด)
        renderSecondaryDropdown();

    } catch (err) {
        console.error("❌ ดึงหมวดหมู่รองผิดพลาด:", err);
    }


    function renderSecondaryDropdown() {

        const courseValue = $w("#dropdownCourse").value;
        const mainValue   = $w("#dropdownMainCategory").value;

        let filtered = allSecondaryCats;

        // ✅ กรองตาม Course (ถ้ามี)
        if (courseValue) {
            const courseData = JSON.parse(courseValue);

            filtered = filtered.filter(item =>
                (item.reference1?._id || item.reference1) === courseData.id
            );
        }

        // ✅ กรองตาม MainCategory (ถ้ามี)
        if (mainValue) {
            const mainData = JSON.parse(mainValue);

            filtered = filtered.filter(item =>
                (item.reference?._id || item.reference) === mainData.id
            );
        }

        console.log("🎯 หมวดรองหลังกรอง:", filtered.length);

        $w("#dropdownSecondaryCategory").options = [
            { label: "เลือกหมวดหมู่รอง", value: "" },
            ...filtered.map(item => ({
                label: item.title_fld,
                value: JSON.stringify({
                    id: item._id,
                    code: item.code
                })
            }))
        ];

        $w("#dropdownSecondaryCategory").value = "";
    }

    $w("#dropdownCourse").onChange(() => {
        renderSecondaryDropdown();
    });

    $w("#dropdownMainCategory").onChange(() => {
        renderSecondaryDropdown();
    });

});





$w("#dropdownCourse").onChange( (event) => {
    console.log("📥 dropdownCourse เปลี่ยน:", event);
    $w("#dropdownSecondaryCategory").value = undefined;
    filterSecondaryCategories();
});

$w("#dropdownMainCategory").onChange( (event) => {
    console.log("📥 dropdownMainCategory เปลี่ยน:", event);
    $w("#dropdownSecondaryCategory").value = undefined;
    filterSecondaryCategories();
});



// =======================
// ✅ ฟังก์ชันกรอง
// =======================
function filterSecondaryCategories() {
    console.log("🚀 เรียกใช้ filterSecondaryCategories");

    const courseValue = $w("#dropdownCourse").value;
    const mainCatValue = $w("#dropdownMainCategory").value;

    // เคลียร์ก่อนใส่ใหม่
    $w("#dropdownSecondaryCategory").options = [];
    $w("#dropdownSecondaryCategory").value = undefined;

    if (!courseValue || !mainCatValue) {
        console.warn("⚠️ ยังไม่ได้เลือก dropdown ใด dropdown หนึ่ง");
        return;
    }

    let courseId, mainCatId;
    try {
        courseId = JSON.parse(courseValue).id;
        mainCatId = JSON.parse(mainCatValue).id;
    } catch (err) {
        console.error("❌ JSON parse ผิดพลาด:", err);
        return;
    }

    //console.log("✅ courseId:", courseId);
    //console.log("✅ mainCatId:", mainCatId);

    const filtered = allSecondaryCats.filter(item => {
        const refCourseId = item.reference1?._id || item.reference1;
        const refMainCatId = item.reference?._id || item.reference;
        return refCourseId === courseId && refMainCatId === mainCatId;
    });

    //console.log(`🔎 กรองได้ ${filtered.length} รายการ:`, filtered);

    $w("#dropdownSecondaryCategory").options = filtered.map(item => ({
        label: item.title_fld,
        value: JSON.stringify({
            id: item._id,
            code: item.code,
            courses: item.reference1?._id || item.reference1,
            mainCats: item.reference?._id || item.reference
        })
    }));
}



$w.onReady(() => {
    const tableDataset = $w("#dataset2");
    $w("#btnAdd").onClick(async () => {
        const DISPLAY_TIME = 6000;
        const textStatus = $w("#textStatus");
        textStatus.hide();
        const courseValue = $w("#dropdownCourse").value;
        const mainValue = $w("#dropdownMainCategory").value;
        const seconValue = $w("#dropdownSecondaryCategory").value;
        const lessonname = $w("#lessonname").value.trim();
        const descriptioncourse = $w("#description").value;
        const uploadCourseCover = $w("#uploadCourseCoverPage");
        const uploadImageOther = $w("#uploadImageOther");
        const fileDocument = $w("#uploadfile");
        const startDate = $w("#startDate").value;
        const endDate = $w("#endDate").value;
  
        if (!lessonname || !courseValue || !mainValue || !seconValue || !descriptioncourse) {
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

        if (fileDocument.value.length === 0) {
            textStatus.text = "⚠️ กรุณาอัปโหลดเอกสาร";
            textStatus.style.color = "#ff9900";
            textStatus.show();
            return;
        }

        if (uploadImageOther.value.length === 0) {
            textStatus.text = "⚠️ กรุณาอัปโหลดรูปอัลบั้ม";
            textStatus.style.color = "#ff9900";
            textStatus.show();
            return;
        }

        // =======================
        // ✅ ตรวจสอบวันที่ (ไม่บังคับ แต่ต้องครบถ้ากรอก)
        // =======================
        const hasStartDate = !!startDate;
        const hasEndDate = !!endDate;

        let typeCourse = "ปกติ";

        // กรอกมาแค่ช่องเดียว ❌
        if (hasStartDate !== hasEndDate) {
            textStatus.text = "⚠️ หากกำหนดวันที่ ต้องกรอกทั้งวันเริ่มต้นและวันสิ้นสุด";
            textStatus.style.color = "#ff9900";
            textStatus.show();
            return;
        }

        // กรอกครบทั้งสองช่อง
        if (hasStartDate && hasEndDate) {

            if (endDate < startDate) {
                textStatus.text = "⚠️ วันที่สิ้นสุดต้องมากกว่าวันที่เริ่มต้น";
                textStatus.style.color = "#ff9900";
                textStatus.show();
                return;
            }

            typeCourse = "กำหนดวันที่";
        }



        const courseData = JSON.parse(courseValue);
        const mainData = JSON.parse(mainValue);
        const seconData = JSON.parse(seconValue);
        const courseRef = courseData.id;
        const mainRef = mainData.id;
        const seconRef = seconData.id;
        const seconCode = seconData.code;

        try {
            textStatus.text = "กำลังบันทึกข้อมูล...";
            textStatus.style.color = "#00b050";
            textStatus.show();


            const duplicate = await wixData.query("42c6b0ada5bt1e3esf")
                .eq("title_fld", lessonname)
                .find();


            if (duplicate.items.length > 0) {
                textStatus.text = "❌ มีรายการนี้อยู่แล้วในระบบ";
                textStatus.style.color = "#ff3b30";
                setTimeout(() => textStatus.hide(), DISPLAY_TIME);
                return;
            }


            const existing = await wixData.query("42c6b0ada5bt1e3esf")
                .eq("code1", seconCode)
                .descending("number")
                .limit(1)
                .find();


            let nextSubNumber = 1;
            if (existing.items.length > 0) {
                const lastNumber = existing.items[0].number;
                if (!isNaN(lastNumber)) {
                    nextSubNumber = lastNumber + 1;
                }
            }


            // แปลง nextSubNumber เป็น string 2 หลัก หาก < 10 จะเติม 0 หน้า
            const nextSubNumberStr = nextSubNumber < 10 
                ? String(nextSubNumber).padStart(2, '0') 
                : String(nextSubNumber);

            // สร้าง newCode
            const newCode = `${seconCode}${nextSubNumberStr}`;

            //  อัปโหลดไฟล์เอกสาร
            let uploadedDocsUrls = [];
            if ($w("#uploadfile").value.length > 0) {
                const uploaded = await $w("#uploadfile").uploadFiles();
                console.log("Uploaded:", uploaded);
                uploadedDocsUrls = uploaded
                    .filter(file => file && file.fileUrl)
                    .map(file => file.fileUrl);   // ⭐ เอาเฉพาะ URL
            }
            
            
            // อัปโหลดรูปภาพ ปก
            let uploadedCoursePageImageUrl = null;
            if (uploadCourseCover.value.length > 0) {
                const uploaded = await uploadCourseCover.uploadFiles();
                if (uploaded[0]?.fileUrl) {
                    uploadedCoursePageImageUrl = uploaded[0].fileUrl;
                }
            }

            // uploadImageOther สำหรับอัลบัม (Media Gallery)
            let uploadedOtherImagesUrls = [];
            if ($w("#uploadImageOther").value.length > 0) {

                // อัปโหลดไฟล์
                const uploaded = await $w("#uploadImageOther").uploadFiles();
                //console.log("Uploaded Files Result:", uploaded);
                // ✅ สร้าง array สำหรับ Media Gallery
                uploadedOtherImagesUrls = uploaded
                    .filter(file => file && file.fileUrl)
                    .map(file => ({
                        src: file.fileUrl,
                        type: "image",
                        title: file.originalFileName || "",
                        description: ""
                    }));
                console.log("Final Gallery Array:", uploadedOtherImagesUrls);
            }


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


            // ✅ เตรียมข้อมูล
            const newRecord = {
                title_fld: lessonname,
                code: newCode,
                code1: seconCode,
                number: nextSubNumber,
                reference: courseRef,
                reference1: mainRef,
                reference2: seconRef,
                arraydocument: uploadedDocsUrls.length > 0 ? uploadedDocsUrls : null,
                description_fld: descriptioncourse,
                image_fld: uploadedCoursePageImageUrl || null,
                imagealttext_fld: uploadedOtherImagesUrls.length > 0 ? uploadedOtherImagesUrls : null,
                typeCourse: typeCourse,
                startDate: typeCourse === "กำหนดวันที่" ? startDate : null,
                endDate: typeCourse === "กำหนดวันที่" ? endDate : null,
                newField: fullName,
                memberID: memberId
            };

            await wixData.insert("42c6b0ada5bt1e3esf", newRecord);
            await tableDataset.refresh();
            textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
            textStatus.style.color = "#00b050";
            textStatus.show();

            // ✅ ล้างค่า (optional)
            $w("#lessonname").value = "";
            $w("#dropdownCourse").value = "";
            $w("#dropdownMainCategory").value = "";
            $w("#dropdownSecondaryCategory").value = "";
            $w("#description").value = "";
            $w("#startDate").value = null;
            $w("#endDate").value = null;
            uploadCourseCover.reset();
            fileDocument.reset();
            uploadImageOther.reset();
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);

        } catch (err) {
            console.error("❌ เกิดข้อผิดพลาด:", err);
            textStatus.text = `❌ ผิดพลาด: ${err.message || err}`;
            textStatus.style.color = "#ff3b30";
            textStatus.show();
            setTimeout(() => textStatus.hide(), DISPLAY_TIME);
        }
    });
});



/////////////////////////////////filter

// -----------------------------
// 🔹 ตัวแปรเก็บข้อมูลสำหรับ filter
// -----------------------------
let filterAllCourses = [];
let filterAllMainCats = [];
let filterAllSecondaryCats = [];

// -----------------------------
// 🔹 onReady
// -----------------------------
$w.onReady(async () => {
    await loadFilterData();

    // เมื่อหลักสูตรเปลี่ยน → อัปเดตหมวดหมู่รอง
    $w("#dropdownFilterCourse").onChange(() => {
        updateSecondaryCategoryDropdown();
        filterDataset2(); // กรอง dataset ด้วย
    });

    // เมื่อหมวดหมู่หลักเปลี่ยน → อัปเดตหมวดหมู่รอง
    $w("#dropdownFilterMainCategory").onChange(() => {
        updateSecondaryCategoryDropdown();
        filterDataset2(); // กรอง dataset ด้วย
    });


    // เมื่อหมวดหมู่รองเปลี่ยน → อัปเดตหลักสูตร, หมวดหมู่หลัก และกรอง dataset
    $w("#dropdownFilterSecondaryCategory").onChange(() => {
        updateCourseDropdownFromSecondary();
        updateMainCategoryDropdownFromSecondary();
        filterDataset2();
    });


    // กรองครั้งแรก
    filterDataset2();
});


// -----------------------------
// 🔹 โหลดข้อมูลทั้งหมดสำหรับ filter
// -----------------------------
async function loadFilterData() {
    try {
        // 🔹 หลักสูตร
        const courseRes = await wixData.query("12c4b1bf0ad7b1d").find();
        filterAllCourses = courseRes.items;

        // 🔹 หมวดหมู่หลัก
        const mainRes = await wixData.query("12c1bybbuj0adb5dve2i").find();
        filterAllMainCats = mainRes.items;

        // 🔹 หมวดหมู่ย่อย
        const seconRes = await wixData.query("72cz1bbkv0adu2j7g").find();
        filterAllSecondaryCats = seconRes.items;

        // -----------------------------
        // ตั้งค่า dropdown หลักสูตร
        // -----------------------------
        $w("#dropdownFilterCourse").options = [
            { label: "เลือกทั้งหมด", value: "" },
            ...filterAllCourses.map(i => ({
                label: i.title_fld,
                value: i._id
            }))
        ];

        // -----------------------------
        // ตั้งค่า dropdown หมวดหมู่หลัก
        // -----------------------------
        $w("#dropdownFilterMainCategory").options = [
            { label: "เลือกทั้งหมด", value: "" },
            ...filterAllMainCats.map(i => ({
                label: i.title_fld,
                value: i._id
            }))
        ];

        // -----------------------------
        // ตั้งค่า dropdown หมวดหมู่รอง
        // -----------------------------
        $w("#dropdownFilterSecondaryCategory").options = [
            { label: "เลือกทั้งหมด", value: "" },
            ...filterAllSecondaryCats.map(i => ({
                label: i.title_fld,
                value: i._id,
                courseRef: i.reference1?._id || i.reference1,
                mainRef: i.reference?._id || i.reference
            }))
        ];

        // -----------------------------
        // ตั้งค่า default dropdown = all
        // -----------------------------
        $w("#dropdownFilterCourse").value = "";
        $w("#dropdownFilterMainCategory").value = "";
        $w("#dropdownFilterSecondaryCategory").value = "";

    } catch (err) {
        console.error("❌ โหลดข้อมูล filter ผิดพลาด:", err);
    }
}

// -----------------------------
// 🔹 อัปเดต dropdown หมวดหมู่รอง
// -----------------------------
function updateSecondaryCategoryDropdown() {
    const selectedCourse = $w("#dropdownFilterCourse").value;
    const selectedMain = $w("#dropdownFilterMainCategory").value;

    let filteredSeconCats = filterAllSecondaryCats;

    // กรองตามหลักสูตร
    if (selectedCourse !== "") {
        filteredSeconCats = filteredSeconCats.filter(
            i => (i.courseRef || i.reference1?._id || i.reference1) === selectedCourse
        );
    }

    // กรองตามหมวดหมู่หลัก
    if (selectedMain !== "") {
        filteredSeconCats = filteredSeconCats.filter(
            i => (i.mainRef || i.reference?._id || i.reference) === selectedMain
        );
    }

    // อัปเดต dropdown
    $w("#dropdownFilterSecondaryCategory").options = [
        { label: "เลือกทั้งหมด", value: "" },
        ...filteredSeconCats.map(i => ({
            label: i.title_fld,
            value: i._id
        }))
    ];

    // ถ้าไม่ต้องการ reset ให้ลบบรรทัดนี้
    $w("#dropdownFilterSecondaryCategory").value = "";
}

// -----------------------------
// 🔹 อัปเดตหลักสูตรจากหมวดหมู่รอง
// -----------------------------
function updateCourseDropdownFromSecondary() {
    const selectedSecondaryId = $w("#dropdownFilterSecondaryCategory").value;
    if (selectedSecondaryId !== "") {
        const selectedSecondary = filterAllSecondaryCats.find(i => i._id === selectedSecondaryId);
        if (selectedSecondary) {
            const courseId = selectedSecondary.courseRef || selectedSecondary.reference1?._id || selectedSecondary.reference1;
            $w("#dropdownFilterCourse").value = courseId || "";
        }
    } else {
        $w("#dropdownFilterCourse").value = "";
    }
}

// -----------------------------
// 🔹 อัปเดตหมวดหมู่หลักจากหมวดหมู่รอง
// -----------------------------
function updateMainCategoryDropdownFromSecondary() {
    const selectedSecondaryId = $w("#dropdownFilterSecondaryCategory").value;
    if (selectedSecondaryId !== "") {
        const selectedSecondary = filterAllSecondaryCats.find(i => i._id === selectedSecondaryId);
        if (selectedSecondary) {
            const mainId = selectedSecondary.mainRef || selectedSecondary.reference?._id || selectedSecondary.reference;
            $w("#dropdownFilterMainCategory").value = mainId || "";
        }
    } else {
        $w("#dropdownFilterMainCategory").value = "";
    }
}


// -----------------------------
// 🔹 ฟังก์ชันกรอง dataset2
// -----------------------------
async function filterDataset2() {
    const dataset = $w("#dataset2");

    const courseId = $w("#dropdownFilterCourse").value || "";
    const mainId = $w("#dropdownFilterMainCategory").value || "";
    const seconId = $w("#dropdownFilterSecondaryCategory").value || "";

    let filter = wixData.filter();

    if (courseId !== "") filter = filter.eq("reference", courseId);
    if (mainId !== "") filter = filter.eq("reference1", mainId);
    if (seconId !== "") filter = filter.eq("reference2", seconId);

    try {
        await dataset.setFilter(filter);
        console.log("🎯 กรอง dataset2 สำเร็จ");
    } catch (err) {
        console.error("❌ กรอง dataset2 ผิดพลาด:", err);
    }
}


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

///////////////////////////////////////// ลบคอร์สเรียน



let selectedCourseId = null;

$w("#repeater1").onItemReady(($item, itemData) => {

    // ====== แสดงระยะเวลาเรียน ======
    const startDate = itemData.startDate;
    const endDate = itemData.endDate;

    if (startDate && endDate) {
        // มีวันเริ่ม + วันสิ้นสุด
        $item("#classtime").text = `ระยะเวลา : ${formatDate(startDate)} - ${formatDate(endDate)}`;
    } else {
        // ไม่มีวันหมดอายุ (Lifetime)
        $item("#classtime").text = "ระยะเวลา : เรียนได้ตลอดชีพ";
    }

    $item("#buttonDelete").onClick(async () => {
        
        selectedCourseId = itemData._id;     // เก็บ ID คอร์สที่เลือก
        const courseId = selectedCourseId;
        

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset2").getTotalCount();
        const result = await $w("#dataset2").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];

        if (targetItem) {
            session.setItem("lastCourseLessonId", targetItem._id);
        } else {
            session.removeItem("lastCourseLessonId");
        }
        
        try {

            console.log("courseId:", courseId);

            // นับบทเรียน
            const count = await wixData.query("o3ceb7ae2i5c")
                .eq("reference", courseId)
                .count();

            // แสดงจำนวนบทเรียนใน popup
            $w("#textCount").text =
                `จำนวนบทเรียนในคอร์สเรียน ${count} บทเรียน`;


            $w('#boxPopupConfrim').show();

        } catch (err) {
            console.error("เกิดข้อผิดพลาด:", err);
        }

    });


    // ปุ่มแก้ไข (อันนี้ไม่ต้องแก้)
    $item("#buttonEdit").onClick(() => {
        session.setItem("lastCourseLessonId", itemData._id);
     
    });


    // ปุ่มจัดการเนื้อหาบทเรียน (อันนี้ไม่ต้องแก้)
    $item("#buttonManageLesson").onClick(() => {
        session.setItem("lastCourseLessonId", itemData._id);
     
    });

});



$w.onReady(() => {
    const dataset = $w("#dataset2");

    dataset.onReady(async () => {
        const savedId = session.getItem("lastCourseLessonId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง CourseLesson เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ CourseLesson ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastCourseLessonId");
    });
});


$w("#buttonDeleteCourselesson").onClick(async () => {
    $w('#boxPopupConfrim').hide();
    const courseId = selectedCourseId;

    if (!courseId) {
        console.error("ไม่มี courseId ที่เลือก");
        return;
    }
    $w("#boxPopupDelete").show();
    try {
        
        ////////////////// 1. หา lessons (เอาให้ครบ)
        let lessonResults = await wixData.query("o3ceb7ae2i5c")
            .eq("reference", courseId)
            .limit(1000)
            .find();

        while (true) {

            for (const lesson of lessonResults.items) {

                const lessonId = lesson._id;

                ////////////////// 2. ลบ questions ของ lesson นี้
                let qResults = await wixData.query("l3cfiac9gva8m")
                    .eq("lesson_Id", lessonId)
                    .limit(1000)
                    .find();

                while (true) {
                    for (let q of qResults.items) {
                        await wixData.remove("l3cfiac9gva8m", q._id);
                    }

                    if (!qResults.hasNext()) break;
                    qResults = await qResults.next();
                }

                ////////////////// 3. ลบ evaluations ของ lesson นี้
                let eResults = await wixData.query("12c2bigibg5brdq2ewb8a7a3a6r")
                    .eq("lessonID", lessonId)
                    .limit(1000)
                    .find();

                while (true) {
                    for (let e of eResults.items) {
                        await wixData.remove("12c2bigibg5brdq2ewb8a7a3a6r", e._id);
                    }

                    if (!eResults.hasNext()) break;
                    eResults = await eResults.next();
                }

                ////////////////// 4. ลบ lesson
                await wixData.remove("o3ceb7ae2i5c", lessonId);
                console.log("deleted lesson:", lessonId);
            }

            if (!lessonResults.hasNext()) break;
            lessonResults = await lessonResults.next();
        }

        ////////////////// 5. ลบ course (สุดท้าย)
        await wixData.remove("42c6b0ada5bt1e3esf", courseId);
        console.log("deleted course:", courseId);
      
        // 4) refresh dataset
        await $w("#dataset2").refresh();


        // =========================
        // ไปยังIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastCourseLessonId");
        console.log("🔍 savedId หลัง refresh:", savedId);
        if (savedId) {
            const total = $w("#dataset2").getTotalCount();
            const result = await $w("#dataset2").getItems(0, total);
            //console.log("📋 items หลัง refresh:", result.items.map(i => i._id));
            const foundIndex = result.items.findIndex(item => item._id === savedId);
            //console.log("📍 foundIndex:", foundIndex);
            if (foundIndex !== -1) {
                await $w("#dataset2").setCurrentItemIndex(foundIndex);
            }
            session.removeItem("lastCourseLessonId");
        }


        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

        console.log("ลบสำเร็จ");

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
