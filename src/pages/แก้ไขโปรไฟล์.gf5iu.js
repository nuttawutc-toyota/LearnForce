import wixWindow from 'wix-window';
import wixData from 'wix-data';
import { session } from 'wix-storage';
import { uploadSignature } from 'backend/signature.jsw';

let memberDepartment = null;
let memberDlr = null;
let memberBranch = null;
let memberId = null;
let memberCode = null;
let memberFirstName = null;
let memberLastName = null;
let memberPhoto = null;
let imageUrl = null;
let memberSignature = null;


$w("#popupsignature").onMessage(async (event) => {

  const msg = event.data;

  // 🔥 1. รับลายเซ็น
  if (msg?.type === "signature") {

    const data = msg.data;

    const fileName = `${memberFirstName}_${memberLastName}`;
    $w('#popupsignature').hide();
    $w('#boxPopupLoading').show();
    
    try {
      const result = await uploadSignature(data, fileName);
        
      if (result.success) {
        console.log("Drive URL:", result.url);

        const memberDetail = await wixData.query("MemberDetail")
          .eq("memberID", memberId)
          .limit(1)
          .find();

        if (memberDetail.items.length === 0) {
          console.error("❌ ไม่พบข้อมูล MemberDetail");
          return;
        }

        let updateItem = memberDetail.items[0];
        updateItem.signature = result.url;

        // แยก File ID จาก Google Drive URL
        const matchId = result.url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
        updateItem.signatureID = matchId ? matchId[1] : null;

        await wixData.update("MemberDetail", updateItem);
        console.log("✅ อัปเดต URL ลายเซ็น สำเร็จ");
        
        $w('#boxPopupLoading').hide();
        $w('#boxPopupSuccess').show();

        await new Promise(resolve => setTimeout(resolve, 3000));
        $w('#boxPopupSuccess').hide();
        $w('#boxEditProfile').show();

        memberSignature = result.url;

      } else {
        console.error(result.error);
        $w('#boxPopupLoading').hide();
        $w('#boxPopupError').show();

        await new Promise(resolve => setTimeout(resolve, 3000));
        $w('#boxPopupError').hide();
        $w('#boxEditProfile').show();
      }

    } catch (err) {
      console.error("Upload error:", err);
      $w('#boxPopupLoading').hide();
      $w('#boxPopupError').show();

      await new Promise(resolve => setTimeout(resolve, 3000));
      $w('#boxPopupError').hide();
      $w('#boxEditProfile').show();
    }
  }

  // 🔥 2. ปิด popup
  if (msg?.type === "closeSignaturePopup") {
    $w("#popupsignature").hide();
    $w("#boxEditProfile").show();
  }

});




$w.onReady(async () => {

    $w('#popupsignature').hide();
    $w('#boxPopupLoading').hide();
    $w('#boxPopupError').hide();
    $w('#boxPopupSuccess').hide();


$w('#buttonShowsignature').onClick(() => {

    $w('#popupsignature').show();
    $w('#boxEditProfile').hide();

    // 🔥 ถ้ามีลายเซ็น → ส่งเข้า iframe
    if (memberSignature) {

        const match = memberSignature.match(/\/d\/(.*?)\//);
        let imageUrl = memberSignature;

        if (match) {
            const fileId = match[1];
            imageUrl = `https://lh3.googleusercontent.com/d/${fileId}`;
        }

        console.log("SEND SIGNATURE:", imageUrl);

        // ❗ ต้อง delay นิดนึงให้ iframe โหลดก่อน
        setTimeout(() => {
            $w("#popupsignature").postMessage({
                type: "loadSignature",
                url: imageUrl
            });
        }, 300);
    }

});

    const context = wixWindow.lightbox.getContext();

    memberDepartment  = context.memberDepartment;
    memberDlr         = context.memberDlr;
    memberBranch      = context.memberBranch;
    memberId          = context.memberId;
    memberCode        = context.memberCode;
    memberFirstName   = context.memberFirstName;
    memberLastName    = context.memberLastName;
    memberPhoto       = context.memberPhoto;
    memberSignature   = context.memberSignature;
    

    console.log('ข้อมูลจากปุ่ม setting:', context);

    /* =========================
       LOAD DLR (Dropdown)
    ========================== */
    try {
        const result = await wixData.query("DlrTkkGroup")
        .ascending("_createdDate")
        .find();

        $w('#dropdownDlr').options = result.items.map(item => ({
            label: `${item.codeDlr}-${item.title}`,
            value: item._id
        }));

        if (memberDlr) {
            $w('#dropdownDlr').value = memberDlr;
        }

    } catch (err) {
        console.error("❌ โหลด DlrTkkGroup ผิดพลาด:", err);
    }

    /* =========================
       🔹 LOAD BRANCH ตาม DLR ที่เลือก (รอให้ DLR โหลดเสร็จก่อน)
    ========================== */
    if (memberDlr) {
        await loadBranchByDlr(memberDlr, memberBranch); // ส่งค่าเดิมไปด้วย
    }

    /* =========================
       🔹 เมื่อเปลี่ยน DLR → โหลดสาขาใหม่
    ========================== */
    $w('#dropdownDlr').onChange(async () => {
        const selectedDlrId = $w('#dropdownDlr').value;
        await loadBranchByDlr(selectedDlrId, null); // ไม่ส่งค่าเดิม เพราะเปลี่ยน DLR แล้ว
    });

    /* =========================
       LOAD DEPARTMENT (Dropdown)
    ========================== */
    try {
        const result = await wixData.query("DepartmentTkkGroup")
        .ascending("title") // 🔥 ก-ฮ
        .find();

        $w('#dropdownDepartment').options = result.items.map(item => ({
            label: `${item.title} (${item.codeDepartment})`,
            value: item._id
        }));

        if (memberDepartment) {
            $w('#dropdownDepartment').value = memberDepartment;
        }

    } catch (err) {
        console.error("❌ โหลด DepartmentTkkGroup ผิดพลาด:", err);
    }

    /* =========================
       SET INPUT TEXT
    ========================== */
    $w('#inputCode').value       = memberCode || '';
    $w('#inputFirstName').value  = memberFirstName || '';
    $w('#inputLastName').value   = memberLastName || '';

    if (memberPhoto) {
      $w('#imageProfile').src = memberPhoto;
    } 
});

/* =========================
   🔹 ฟังก์ชันโหลดสาขาตาม DLR
========================== */
async function loadBranchByDlr(dlrId, defaultBranchId = null) {
    try {
        if (!dlrId) {
            $w('#dropdownBranch').options = [];
            return;
        }

        // 🔹 Query เฉพาะสาขาที่มี dlrID ตรงกับที่เลือก
        const result = await wixData.query("BranchTkkGroup")
            .ascending("_createdDate") // 🔥 เพิ่มตรงนี้
            .eq("dlrID", dlrId)
            .find();

        $w('#dropdownBranch').options = result.items.map(item => ({
            label: `${item.codeBranch}-${item.title}`,
            value: item._id
        }));

        // 🔹 ถ้ามีค่าเดิม (defaultBranchId) ให้เลือกไว้
        if (defaultBranchId && result.items.some(item => item._id === defaultBranchId)) {
            $w('#dropdownBranch').value = defaultBranchId;
        } else {
            // แก้เป็น → เลือกอันแรกอัตโนมัติ
            if (result.items.length > 0) {
                $w('#dropdownBranch').value = result.items[0]._id;
            }
        }

    } catch (err) {
        console.error("❌ โหลด BranchTkkGroup ผิดพลาด:", err);
    }
}

/* =========================
   BUTTON CANCEL
========================== */
$w('#buttonCancel').onClick(() => {
    wixWindow.lightbox.close({ confirm: false });
});

/* =========================
   BUTTON close
========================== */
$w('#vectorImage13').onClick(() => {
    wixWindow.lightbox.close({ confirm: false });
});

/* =========================
   BUTTON SAVE
========================== */
$w('#buttonSave').onClick(async () => {
    $w('#buttonSave').disable();

    try {
        const result = await wixData.query("MemberDetail")
            .eq("memberID", memberId)
            .limit(1)
            .find();

        if (result.items.length === 0) {
            console.error("❌ ไม่พบข้อมูล MemberDetail");
            $w('#buttonSave').enable();
            return;
        }

        let updateItem = result.items[0];

        updateItem.employeeCode  = $w('#inputCode').value;
        updateItem.firstName     = $w('#inputFirstName').value;
        updateItem.lastName      = $w('#inputLastName').value;
        updateItem.dlrID         = $w('#dropdownDlr').value;
        updateItem.branchID      = $w('#dropdownBranch').value;
        updateItem.departmentID  = $w('#dropdownDepartment').value;

        const uploadBtn = $w('#uploadProfileImage');
        imageUrl = null;

        if (uploadBtn.value.length > 0) {
            const uploadedFiles = await uploadBtn.uploadFiles();
            imageUrl = uploadedFiles[0].fileUrl;
            updateItem.imageProfile = imageUrl;
        }

        await wixData.update("MemberDetail", updateItem);
        console.log("✅ อัปเดตข้อมูล MemberDetail สำเร็จ");

        if (imageUrl) {
            session.setItem("profileImageSrc", imageUrl);
            console.log("🖼️ มีรูปภาพใหม่:", imageUrl);
        }

        wixWindow.lightbox.close({ confirm: true });

    } catch (err) {
        console.error("❌ บันทึกข้อมูลล้มเหลว:", err);
        $w('#buttonSave').enable();
    }
});