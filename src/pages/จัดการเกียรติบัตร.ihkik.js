import { addGoogleSlides } from 'backend/addSlides';
import wixData from "wix-data";
import { session } from 'wix-storage';
import wixLocation from 'wix-location';
import wixWindow from 'wix-window';

const tableDataset = $w("#dataset1");
const textStatus = $w("#textStatus");
const DISPLAY_TIME = 6000;     
let certificateId;
$w.onReady(() => {


    const dataset = $w("#dataset1");

    dataset.onReady(async () => {
        const savedId = session.getItem("lastCertificateId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง Certificate เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ Certificate ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastCertificateId");
    });


  $w("#textStatus").hide();

  $w("#buttonSave").onClick(async () => {

    const slidesUrl = $w("#slidesUrlInput").value;
    const templateName = $w("#templateNameInput").value;

    if (!slidesUrl) {
      textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
      textStatus.style.color = "#ff9900";
      textStatus.show();
      return;
    }

    if (!templateName) {
      textStatus.text = "⚠️ กรุณากรอกข้อมูลให้ครบถ้วน";
      textStatus.style.color = "#ff9900";
      textStatus.show();
      return;
    }


    try {
      textStatus.text = "กำลังบันทึกข้อมูล...";
      textStatus.style.color = "#00b050";
      textStatus.show();

      const result = await addGoogleSlides(slidesUrl, templateName);

      if (result.success) {
        const newRecord = {
        title: templateName,
        urlCertificate: result.fileUrl,
        idCertificate: result.fileId,
        };

        await wixData.insert("12c4bat2bgd4izag3j", newRecord);


        textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
        textStatus.style.color = "#00b050";
        textStatus.show();
        // เพิ่มตรงนี้เลยครับ
        await tableDataset.refresh();

        $w("#slidesUrlInput").value = "";
        $w("#templateNameInput").value = "";
        setTimeout(() => textStatus.hide(), DISPLAY_TIME);
        console.log("✅ Slides URL:", result.fileUrl);
      } else {
        console.error("❌ GAS error:", result.error);
        textStatus.style.color = "#ff3b30";
        textStatus.text = "❌ เกิดข้อผิดพลาด App Script";
        textStatus.show();
      }

    } catch (err) {
      console.error("❌ Backend error:", err);
      textStatus.style.color = "#ff3b30";
      textStatus.text = "❌ เกิดข้อผิดพลาด App Script";
      textStatus.show();
    }
  });


  $w("#repeater1").onItemReady(($item, itemData) => {

      // ✅ set link ตรงๆ เหมือนใน lightbox
    if (itemData.urltemplate) {
      $item("#buttonDetail").link = itemData.urltemplate;
      $item("#buttonDetail").target = "_blank";
    } else {
      // ไม่มี URL → ใช้ onClick เปิด lightbox
      $item("#buttonDetail").onClick(() => {
        session.setItem("lastCertificateId", itemData._id);
        wixWindow.openLightbox("ดูรายละเอียดCertificate", {
          idCertificate: itemData.idCertificate,
          idRecord: itemData._id
        });
      });
    }

    $item("#buttonDelete").onClick(async () => {

        certificateId = itemData._id;     // เก็บ ID คอร์สที่เลือก
        console.log(certificateId);

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];

        if (targetItem) {
            session.setItem("lastCertificateId", targetItem._id);
        } else {
            session.removeItem("lastCertificateId");
        }
   


        $w('#boxPopupConfrim').show();
    });


  });
  
});




$w("#buttonDeteleCertificate").onClick(async () => {
    $w('#boxPopupConfrim').hide();

    if (!certificateId) {
        console.error("❌ ไม่มี certificateId ให้ลบ");
        return;
    }
    $w("#boxPopupDelete").show();

    try {
        await wixData.remove("12c4bat2bgd4izag3j", certificateId);
        console.log("✅ ลบสำเร็จ:", certificateId);
        await $w("#dataset1").refresh();

        // =========================
        // ไปยังIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastCertificateId");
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
            session.removeItem("lastCertificateId");
        }

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);


       
    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        console.error("ID:", certificateId);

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