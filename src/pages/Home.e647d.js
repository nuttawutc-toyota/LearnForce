

import { currentMember } from 'wix-members';
import wixData from 'wix-data';
import { session } from 'wix-storage';

$w.onReady(async () => {

  // กันรันซ้ำเฉพาะใน session เดียว (optional)
  if (session.getItem("memberChecked")) return;

  const member = await currentMember.getMember({ fieldsets: ["FULL"] });
  if (!member) return;

  const memberId = member._id;
  const email = member.loginEmail;

  const firstName = member.contactDetails?.firstName || "";
  const lastName  = member.contactDetails?.lastName  || "";

  const customFields = member.contactDetails?.customFields || {};
  const memberDlr   = customFields["custom.dlr-foqefzaivhvrsbjswtonlsbvrlbvqvs"]?.value || "";
  const memberSakha = customFields["custom.sakha-zfindjckyaxpczasqmljahpwvisow"]?.value || "";
  const memberFay   = customFields["custom.fay-whecnlvqozbfotgzuwaemdwvuwokcql"]?.value || "";
  const memberCode  = customFields["custom.rhas-phnakngan-ntirvcbwkbyglkwxanmq"]?.value || "";

  // 🔍 เช็คจาก DB ทุกครั้ง
  const res = await wixData.query("MemberDetail")
    .eq("memberID", memberId) // 👈 ต้องตรงกับตอน insert
    .limit(1)
    .find();

  if (res.items.length === 0) {
    await wixData.insert("MemberDetail", {
      memberID: memberId,   // 👈 ใช้ชื่อเดียวกัน
      email: email,
      firstName: firstName,
      lastName: lastName,
      dlrID: memberDlr,
      branchID: memberSakha,
      departmentID: memberFay,
      employeeCode: memberCode,
    });

    console.log("✅ Created MemberDetail");
  } else {
    console.log("ℹ️ MemberDetail already exists");
  }

  session.setItem("memberChecked", "true");
});

