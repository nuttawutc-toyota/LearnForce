// Velo API: https://www.wix.com/velo/reference/api-overview/introduction
import wixData from 'wix-data';

$w.onReady(() => {

  // ===== ตั้งค่า input =====
  $w('#input1').placeholder = "รหัสผ่าน";
  $w('#input1').label = "รหัสผ่าน";

  // ===== โหลด dropdown ตอนเปิดหน้า =====
  loadDlrDropdown();
  loadBranchDropdown(); // โหลดสาขาทั้งหมดก่อน (ค่าเริ่มต้น)
  loadDepartmentDropdown();

  // ===== เมื่อเลือก DLR =====
  $w("#dropdownDlr").onChange(() => {
    const dlrId = $w("#dropdownDlr").value;

    console.log("=== เลือก DLR ===");
    console.log("DLR _id:", dlrId);

    // reset branch ทุกครั้งที่เปลี่ยน DLR
    $w("#dropdownBranch").value = "";

    loadBranchDropdown(dlrId);
  });

  // ===== เมื่อเลือก Branch =====
  $w("#dropdownBranch").onChange(() => {
    const branchId = $w("#dropdownBranch").value;

    console.log("=== เลือก Branch ===");
    console.log("Branch _id:", branchId);
  });
});


// ================= FUNCTIONS =================

// โหลด DLR
async function loadDlrDropdown() {
  const result = await wixData.query("DlrTkkGroup")
    .ascending("_createdDate")
    .find();

  console.log("DLR ทั้งหมด:", result.items);

  const options = [
    { label: "เลือกดีลเลอร์", value: "" },
    ...result.items.map(item => ({
      label: `${item.codeDlr} - ${item.title}`,
      value: item._id
    }))
  ];

  $w("#dropdownDlr").options = options;
  $w("#dropdownDlr").value = "";
}

// โหลด Branch (กรองตาม DLR ถ้ามี)
async function loadBranchDropdown(dlrId = "") {

  console.log(
    "โหลด Branch ด้วย dlrId:",
    dlrId ? dlrId : "(ทั้งหมด)"
  );

  let query = wixData.query("BranchTkkGroup")
    .ascending("_createdDate");

  if (dlrId) {
    query = query.eq("dlrID", dlrId); // อ้างอิง _id ของ DLR
  }

  const result = await query.find();

  console.log("Branch ที่เจอ:", result.items);

  const options = [
    { label: "เลือกสาขา", value: "" },
    ...result.items.map(item => ({
      label: `${item.codeBranch}-${item.title}`,
      value: item._id
    }))
  ];

  $w("#dropdownBranch").options = options;
  $w("#dropdownBranch").value = "";
}


// โหลด Department
async function loadDepartmentDropdown() {
  const result = await wixData.query("DepartmentTkkGroup")
    .ascending("title")
    .find();

  console.log("Department ทั้งหมด:", result.items);

  const options = [
    { label: "เลือกฝ่าย", value: "" },
    ...result.items.map(item => ({
      label: `${item.title} (${item.codeDepartment})`,
      value: item._id
    }))
  ];

  $w("#dropdownDepartment").options = options;
  $w("#dropdownDepartment").value = "";
}