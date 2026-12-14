import { getPdfUrl } from 'backend/detailPdf';
import wixData from "wix-data";
import { session } from 'wix-storage';
import wixLocation from 'wix-location';
import { addGoogleSlides } from 'backend/addSlides';

let currentItemId;



$w.onReady(() => {

  $w("#dynamicDataset").onReady(async () => {

    const itemData = $w("#dynamicDataset").getCurrentItem();

    const currentItemId = itemData._id;
    const idCertificate = itemData.idCertificate;
    let urlImage = itemData.urltemplate; // อาจมี หรือ ยังไม่มี


    // 🔹 ถ้ายังไม่มี URL → สร้างก่อน
    if (!urlImage) {
      console.log("ยังไม่มีรูป → สร้าง PDF");
      $w("#boxshownoimage").expand();
      const result = await getPdfUrl(idCertificate);

      if (!result?.pdfUrl) {
        console.error("❌ สร้าง PDF ไม่สำเร็จ");
        return;
      }

      urlImage = result.pdfUrl;

      const currentItem = await wixData.get("12c4bat2bgd4izag3j", currentItemId);
        // ✅ แก้ข้อมูล
      currentItem.urltemplate = urlImage;

      await wixData.update("12c4bat2bgd4izag3j", currentItem);

    }

    // 🔹 แยก File ID จาก Google Drive URL
    const fileIdMatch = urlImage.match(/\/d\/([a-zA-Z0-9_-]+)/);

    if (fileIdMatch && fileIdMatch[1]) {
      const fileId = fileIdMatch[1];

      // ✅ URL สำหรับแสดงรูป
      const finalImageUrl = `https://lh3.googleusercontent.com/d/${fileId}`;

      $w("#imageCertificate").src = finalImageUrl;
      $w("#imageCertificate").fitMode = "fit";
      $w("#imageCertificate").show();
      $w("#boxshownoimage").collapse();  // ถ้ามีรูปให้ซ่อน

      console.log("✅ แสดงรูปสำเร็จ:", finalImageUrl);
    } else {
      console.error("❌ ไม่สามารถดึง File ID จาก URL ได้");
    }

  });

});




$w("#textStatus").hide();
const DISPLAY_TIME = 6000;     
const textStatus = $w("#textStatus");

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


    if (!result.success) {
      throw new Error(result.error);
    }

    const currentItem = await wixData.get("12c4bat2bgd4izag3j", currentItemId);
      // ✅ แก้ข้อมูล
    currentItem.title = templateName;
    currentItem.urlCertificate = result.fileUrl;
    currentItem.idCertificate = result.fileId;

    await wixData.update("12c4bat2bgd4izag3j", currentItem);

  
    textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
    textStatus.style.color = "#00b050";
    textStatus.show();
    // เพิ่มตรงนี้เลยครับ

    $w("#slidesUrlInput").value = "";
    $w("#templateNameInput").value = "";
    session.setItem("lastCertificateId", currentItemId);
    console.log("✅ Slides URL:", result.fileUrl);
    wixLocation.to("/เกียรติบัตร"); // เปลี่ยนเป็น slug หน้าเกียรติบัตร


  } catch (err) {
    console.error("❌ Backend error:", err);
    textStatus.style.color = "#ff3b30";
    textStatus.text = "❌ เพิ่มคำถามผิดพลาด";
    textStatus.show();
  }
});


$w("#goToCertificate").onClick(() => {
    session.setItem("lastCertificateId", currentItemId);
 
    wixLocation.to("/เกียรติบัตร"); // เปลี่ยนเป็น slug หน้าเกียรติบัตร
 });