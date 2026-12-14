import wixData from "wix-data";
import wixLocation from 'wix-location';
import { session } from "wix-storage";

const COURSELESSON_COLLECTION = "42c6b0ada5bt1e3esf";
const COURSE_COLLECTION = "12c4b1bf0ad7b1d";
const MAINCATEGORY_COLLECTION = "12c1bybbuj0adb5dve2i";
const SECONCATEGORY_COLLECTION = "72cz1bbkv0adu2j7g";

let currentItemId; // เก็บ id ของ item ปัจจุบัน
let slugCodePage; // เก็บ slug ของคอร์สเรียนไม่ใช้แล้ว
const textStatus = $w("#textStatus");


const REPEATER_ID = "#repeater1";
const DATASET_ID = "#dynamicDataset";
const ALBUM_FIELD = "imagealttext_fld"; // 🔹 เปลี่ยนเป็น Field Key จริง

let deleteIndexAlbum = null;
let deleteIndexFile = null;
let deleteNameFile = null;

$w.onReady(function () {

  // =========================
  // ตั้งค่าเริ่มต้นให้ซ่อน popup
  // =========================

  // ป๊อบอัพอัลบัม
  $w('#boxPopupAlbum').hide();
    
  $w('#buttonCancelPopupAlbum').onClick(() => {
      deleteIndexAlbum = null
      $w('#boxPopupAlbum').hide();
  });

  $w('#buttonConfirmDeleteAlbum').onClick(() => {
    deletePhotoFromAlbum(deleteIndexAlbum);
    deleteIndexAlbum = null;
    $w('#boxPopupAlbum').hide();
  });

  // ป๊อบอัพไฟล์
  $w('#boxPopupFile').hide();

  $w('#buttonCancelFile').onClick(() => {
      deleteIndexFile = null;
      $w('#boxPopupFile').hide();
  });

  $w('#buttonConfirmDeleteFile').onClick(() => {
    deleteFileFromDataset(deleteIndexFile);
    deleteIndexFile = null;
    $w('#boxPopupFile').hide();
  });


  $w("#dynamicDataset").onReady(async () => {
    const currentItem = $w("#dynamicDataset").getCurrentItem();
    console.log("🟢 ข้อมูลของหน้านี้:", currentItem);

    // =========================
    // ดึงข้อมูลเอกสารประกอบการสอน
    // =========================

    loadFilesToRepeater()

    // =========================
    // กดลบเพื่อเปิดป๊อบอัพลบไฟล์
    // =========================

    $w("#fileRepeater").onItemReady(($item, itemData) => {
        $item("#fileName").text = decodeURIComponent(itemData.fileName);
        $item("#downloadBtn").link = itemData.fileUrl;
        $item("#downloadBtn").target = "_blank";
        $item("#deleteButtonFile").onClick(() => {
            deleteIndexFile = itemData.index;   // ⭐ จำ index
            console.log("🗑 เตรียมลบไฟล์ index:", deleteIndexFile);
            $w('#boxPopupFile').show();         // ⭐ เปิด popup
        });
    });


    // =========================
    // ดึงข้อมูลอัลบัมรูปภาพ
    // =========================

    loadAlbumToRepeater();

    // =========================
    // กดลบเพื่อเปิดป๊อบอัพลบไฟล์
    // =========================
 
    $w(REPEATER_ID).onItemReady(($item, itemData) => {
        $item("#itemImage").src = itemData.src;
        $item("#deleteButtonAlbum").onClick(() => {
            deleteIndexAlbum = itemData.index; // ⭐ จำ index
            console.log("🗑 เตรียมลบ index:", deleteIndexAlbum);
            $w('#boxPopupAlbum').show();           // ⭐ เปิด popup
        });
    });

    currentItemId = currentItem._id; // เก็บ _id ไว้ใช้ตอนอัปเดต
    
    // ✅ ค่าพื้นฐานจาก collection ปัจจุบัน
    const courseId = currentItem.reference;      // id หลักสูตร
    const mainCategoryId = currentItem.reference1; // id หมวดหมู่หลัก
    const seconCategoryId = currentItem.reference2; // id หมวดหมู่รอง
    const lessonname = currentItem.title_fld;
    const linkdoc = currentItem.url1;
    const code = currentItem.code;
    const descriptionCourse = currentItem.description_fld;
    const startDate = currentItem.startDate; // วันที่เริ่มต้น
    const endDate = currentItem.endDate; // วันทีสิ้นสุด
    slugCodePage = currentItem["link-kh-rseriiyn-1-title_fld"];

    // ✅ ใส่ค่าที่มีอยู่แล้วลง input
    $w("#lessonname").value = lessonname || "";
    $w("#code").value = code || "";
    $w("#linkdoc").value = linkdoc || "";
    $w("#descriptionCourse").value = descriptionCourse || "";
    $w("#startDate").value = startDate || null;
    $w("#endDate").value   = endDate   || null;


    // ⭐ Logic เปิด/ปิด switch ตามข้อมูล
    if (startDate || endDate) {
        // มีวันที่ → เปิด
        $w("#switchShowDate").checked = true;
        $w("#boxShowDate").expand();

    } else {
        // ไม่มีวันที่ → ปิด
        $w("#switchShowDate").checked = false;
        $w("#boxShowDate").collapse();
    }

    $w("#switchShowDate").onChange(() => {
        if ($w("#switchShowDate").checked) {
        // ✅ เปิด switch → แสดง
        $w("#boxShowDate").expand();
        } else {
        // ❌ ปิด switch → ซ่อน
        $w("#boxShowDate").collapse();
        }
    });

    // ✅ ดึงชื่อหลักสูตรโดยใช้ id
    if (courseId) {
      try {
        const courseData = await wixData.get(COURSE_COLLECTION, courseId);

        if (courseData) {
          console.log("📘 ข้อมูลหลักสูตรที่ดึงได้:", courseData);
          $w("#course").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหลักสูตรที่มี ID นี้:", courseId);
          $w("#course").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลหลักสูตรไม่สำเร็จ:", err);
        $w("#course").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#course").value = "";
    }

    // ✅ ดึงชื่อหมวดหมู่หลักโดยใช้ id
    if (mainCategoryId) {
      try {
        const courseData = await wixData.get(MAINCATEGORY_COLLECTION, mainCategoryId);

        if (courseData) {
          console.log("📘 ข้อมูลหมวดหลักที่ดึงได้:", courseData);
          $w("#mainCategory").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหมวดหลักที่มี ID นี้:", mainCategoryId);
          $w("#mainCategory").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลหมวดหลักไม่สำเร็จ:", err);
        $w("#mainCategory").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#mainCategory").value = "";
    }

    // ✅ ดึงชื่อหมวดหมู่รองโดยใช้ id
    if (seconCategoryId) {
      try {
        const courseData = await wixData.get(SECONCATEGORY_COLLECTION, seconCategoryId);

        if (courseData) {
          console.log("📘 ข้อมูลหมวดรองที่ดึงได้:", courseData);
          $w("#seconCategory").value = courseData.title_fld || "";
        } else {
          console.warn("⚠️ ไม่พบหมวดลองที่มี ID นี้:", seconCategoryId);
          $w("#seconCategory").value = "";
        }
      } catch (err) {
        console.error("❌ ดึงข้อมูลหมวดลองไม่สำเร็จ:", err);
        $w("#seconCategory").value = "";
      }
    } else {
      console.warn("⚠️ ไม่มีค่า reference1 ใน currentItem");
      $w("#seconCategory").value = "";
    }

    // ✅ แสดงข้อมูลใน console สำหรับ debug
    console.log("🎯 รหัสหมวดหมู่:", code);
    
  });
});


$w("#buttonSave").onClick(async () => {
  const newLessonname = $w("#lessonname").value.trim();
  const newdescriptionCourse = $w("#descriptionCourse").value;
  const startDate = $w("#startDate").value;
  const endDate = $w("#endDate").value;

  // =======================
  // ✅ ตรวจสอบวันที่ (ไม่บังคับ แต่ต้องครบถ้ากรอก)
  // =======================

  const hasStartDate = !!startDate;
  const hasEndDate = !!endDate;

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
  }

  try {
    $w("#textStatus").text = "กำลังบันทึกข้อมูล...";
    textStatus.style.color = "#00b050"; // เขียว
    $w("#textStatus").show();
    
    // ✅ ดึงข้อมูล item เดิมจาก collection
    const currentItem = await wixData.get(COURSELESSON_COLLECTION, currentItemId);

 
    currentItem.title_fld = newLessonname;
    currentItem.description_fld = newdescriptionCourse;

    if ($w("#switchShowDate").checked) {
      currentItem.startDate = startDate;
      currentItem.endDate = endDate;
      currentItem.typeCourse = "กำหนดวันที่";
    } else {
      currentItem.startDate = null;
      currentItem.endDate = null;
      currentItem.typeCourse = "ปกติ";
    }


    // =========================
    // อัปโหลดไฟล์เอกสาร ถ้ามี
     // =========================
    if ($w("#uploadfile").value.length > 0) {

        const uploaded = await $w("#uploadfile").uploadFiles();
        console.log("📤 Uploaded Docs:", uploaded);

        const newdocument = uploaded
            .filter(file => file && file.fileUrl)
            .map(file => file.fileUrl);   // ✅ เอาเฉพาะ URL

        // ✅ ดึงของเก่ามาก่อน
        const olddocument = currentItem.arraydocument || [];

        // ✅ รวมของเก่า + ใหม่
        currentItem.arraydocument = [...olddocument, ...newdocument];

        console.log("🧩 Final Document Array:", currentItem.arraydocument);
    }


    // =========================
    // อัปโหลดรูปภาพ ถ้ามี
    // =========================
    if ($w("#uploadCourseCoverPage").value.length > 0) {
        const uploaded = await $w("#uploadCourseCoverPage").uploadFiles();
        if (uploaded[0]?.fileUrl) {
        currentItem.image_fld = uploaded[0].fileUrl; // ✅ เฉพาะตอนมีไฟล์ใหม่
        }
    }


    // =========================
    // อัปโหลดอัลบัม ถ้ามี
    // =========================
    if ($w("#uploadImageOther").value.length > 0) {
      const uploaded = await $w("#uploadImageOther").uploadFiles();

      console.log("📸 Uploaded Files Result:", uploaded);

      // ✅ แปลงเป็น array สำหรับ Media Gallery
      const newGalleryImages = uploaded
        .filter(file => file && file.fileUrl)
        .map(file => ({
          src: file.fileUrl,
          type: "image",
          title: file.originalFileName || "",
          description: ""
        }));

      // ✅ ดึงของเก่ามาก่อน
      const oldGallery = currentItem.imagealttext_fld || [];

      // ✅ รวมของใหม่กับของเก่า (ไม่ลบของเดิม)
      currentItem.imagealttext_fld = [...oldGallery, ...newGalleryImages];

      console.log("🧩 Final Gallery Array:", currentItem.imagealttext_fld);
    }

    

    // ✅ ส่งกลับไปอัปเดต พร้อมฟิลด์อื่นๆ ที่ยังอยู่ครบ
    const updated = await wixData.update(COURSELESSON_COLLECTION, currentItem);

    console.log("✅ อัปเดตสำเร็จ:", updated);
    $w("#textStatus").text = "บันทึกสำเร็จ ✅";
    
    session.setItem("lastCourseLessonId", currentItemId);
    wixLocation.to("/จัดการคอร์สเรียน"); 

  } catch (err) {
    console.error("❌ อัปเดตไม่สำเร็จ:", err);
    $w("#textStatus").style.color = "#ff3b30"; // แดง
    $w("#textStatus").text = "เกิดข้อผิดพลาด ❌";
  
  }
});



$w("#goToCourseLesson").onClick(() => {

    session.setItem("lastCourseLessonId", currentItemId);
    wixLocation.to("/จัดการคอร์สเรียน"); 

});




/////////// Load อัลบัม
function loadAlbumToRepeater() {
    const currentItem = $w(DATASET_ID).getCurrentItem();
    const albumPhotos = currentItem[ALBUM_FIELD] || [];

    const repeaterData = albumPhotos.map((photo, index) => ({
        _id: String(index),
        src: photo.src,
        index: index
    }));

    $w(REPEATER_ID).data = repeaterData;
}


/////////// Edit อัลบัม

function deletePhotoFromAlbum(indexToDelete) {
    const currentItem = $w(DATASET_ID).getCurrentItem();
    let albumPhotos = currentItem[ALBUM_FIELD] || [];

    const updatedAlbum = albumPhotos.filter((_, i) => i !== indexToDelete);

    $w(DATASET_ID).setFieldValue(ALBUM_FIELD, updatedAlbum);

    $w(DATASET_ID).save()
        .then(() => {
            console.log("✅ บันทึกข้อมูลใหม่เรียบร้อย กำลังรีเฟรช dataset...");
            return $w(DATASET_ID).refresh(); // รอให้รีเฟรชเสร็จก่อน
        })
        .then(() => {
            console.log("🔄 dataset โหลดใหม่เรียบร้อย กำลังอัปเดต repeater...");
            loadAlbumToRepeater();
        })
        .catch(err => console.error("❌ เกิดข้อผิดพลาดในการบันทึกหรือรีเฟรช:", err));
}



function deleteFileFromDataset(indexToDelete) {

    const currentItem = $w(DATASET_ID).getCurrentItem();
    let files = currentItem.arraydocument || [];   // ⭐ field เอกสารหลายไฟล์

    const updatedFiles = files.filter((_, i) => i !== indexToDelete);

    $w(DATASET_ID).setFieldValue("arraydocument", updatedFiles);

    $w(DATASET_ID).save()
        .then(() => {
            console.log("✅ ลบไฟล์ + บันทึกสำเร็จ");
            return $w(DATASET_ID).refresh();
        })
        .then(() => {
            console.log("🔄 dataset โหลดใหม่");
            loadFilesToRepeater();   // ⭐ รีโหลด repeater
        })
        .catch(err => console.error("❌ ลบไฟล์ผิดพลาด:", err));
}



function loadFilesToRepeater() {

    const currentItem = $w(DATASET_ID).getCurrentItem();
    const files = currentItem.arraydocument;

    if (!files || files.length === 0) {
        $w("#fileRepeater").collapse();
        return;
    }

    const formattedFiles = files.map((fileUrl, index) => ({
        _id: index.toString(),
        index: index, // ⭐ สำคัญสำหรับลบ
        fileUrl: fileUrl,
        fileName: fileUrl.split("/").pop()
    }));

    $w("#fileRepeater").data = formattedFiles;
    $w("#fileRepeater").expand();
}
