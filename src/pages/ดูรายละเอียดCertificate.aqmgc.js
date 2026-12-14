import wixWindow from 'wix-window';
import { getPdfUrl } from 'backend/detailPdf.jsw';
import wixData from "wix-data";




$w.onReady(async () => {
  try {
    // 🔹 รับข้อมูลจากหน้าหลัก
    const context = wixWindow.lightbox.getContext();
    const idCertificate = context.idCertificate;
    const idRecord = context.idRecord;

    // 🔹 เรียกฟังก์ชันสร้าง PDF
    const result = await getPdfUrl(idCertificate);

    if (result?.pdfUrl) {
      const generatedPdfUrl = result.pdfUrl;

      console.log("pdfUrl:", generatedPdfUrl);

      // ✅ เปลี่ยนสี Box
      $w("#box3").style.backgroundColor = "#149E4C"; // เขียว
      $w("#textStatusdetail").text = "สร้างเอกสารสำเร็จ";
      $w("#textDetail").text = "สร้างเอกสารตัวอย่างเรียบร้อยแล้ว";  

      //เพิ่มลง database

      const currentItem = await wixData.get("12c4bat2bgd4izag3j", idRecord);
        // ✅ แก้ข้อมูล
      currentItem.urltemplate = generatedPdfUrl;

      await wixData.update("12c4bat2bgd4izag3j", currentItem);

      // ✅ ตั้งค่า link ปุ่ม
      $w("#buttonDetailNew").link = generatedPdfUrl;

      // ✅ แสดงปุ่ม
      $w("#groupButton").show();

    } else {
      $w("#textStatusdetail").text = "❌ ไม่สามารถสร้างเอกสารได้";
      $w("#textDetail").text = "เกิดข้อผิดพลาดสร้างตัวอย่างไม่สำเร็จ";  
    }

  } catch (err) {
    console.error(err);
    $w("#textStatusdetail").text = "❌ เกิดข้อผิดพลาด";
    $w("#textDetail").text = "เกิดข้อผิดพลาดสร้างตัวอย่างไม่สำเร็จ";  
  }
});


$w("#buttonCancel").onClick(() => {
  wixWindow.lightbox.close({ confirm:false });
});
