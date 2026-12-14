import wixData from "wix-data";
import wixUsers from "wix-users";

$w.onReady(async () => {
    /*/
    // default ซ่อนไว้ก่อน
    $w('#groupmenuAdmin').collapse();

    // ยังไม่ login → จบ
    if(!wixUsers.currentUser.loggedIn){
        console.log("ยังไม่ได้ login");
        return;
    }

    // console legacy (จะเห็นว่าเป็น Member ตลอด)
    console.log("legacy role:", wixUsers.currentUser.role);

    // ดึง member roles จริง
    const roles = await wixUsers.currentUser.getRoles();
    const roleNames = roles.map(r => r.name);

    console.log("member roles:", roleNames);

    // ใส่ role ที่อนุญาต
    const allow = ["Admin", "Owner", "Collaborator"];

    // ถ้าตรงแม้แต่ตัวเดียว => ให้เห็นเมนู
    if(roleNames.some(r => allow.includes(r))){
        $w('#groupmenuAdmin').expand();
    }
    */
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
        filterDataset1(); // กรอง dataset ด้วย
    });

    // เมื่อหมวดหมู่หลักเปลี่ยน → อัปเดตหมวดหมู่รอง
    $w("#dropdownFilterMainCategory").onChange(() => {
        updateSecondaryCategoryDropdown();
        filterDataset1(); // กรอง dataset ด้วย
    });


    // เมื่อหมวดหมู่รองเปลี่ยน → อัปเดตหลักสูตร, หมวดหมู่หลัก และกรอง dataset
    $w("#dropdownFilterSecondaryCategory").onChange(() => {
        updateCourseDropdownFromSecondary();
        updateMainCategoryDropdownFromSecondary();
        filterDataset1();
    });


    // กรองครั้งแรก
    filterDataset1();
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
async function filterDataset1() {
    const dataset = $w("#dataset1");

    const courseId = $w("#dropdownFilterCourse").value || "";
    const mainId = $w("#dropdownFilterMainCategory").value || "";
    const seconId = $w("#dropdownFilterSecondaryCategory").value || "";

    const now = new Date();

    let filter = wixData.filter();

    // -----------------------------
    // filter ตาม dropdown
    // -----------------------------
    if (courseId !== "") filter = filter.eq("reference", courseId);
    if (mainId !== "") filter = filter.eq("reference1", mainId);
    if (seconId !== "") filter = filter.eq("reference2", seconId);

    // -----------------------------
    // ⭐ filter วันหมดอายุ
    // -----------------------------
    filter = filter.and(
        wixData.filter()
            .ge("endDate", now)     // ยังไม่หมดอายุ
            .or(
                wixData.filter().eq("endDate", null) // lifetime
            )
    );

    try {
        await dataset.setFilter(filter);
        console.log("🎯 กรอง dataset1 + ตัดคอร์สหมดอายุ สำเร็จ");
    } catch (err) {
        console.error("❌ กรอง dataset1 ผิดพลาด:", err);
    }
}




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