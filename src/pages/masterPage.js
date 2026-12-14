import wixData from 'wix-data';
import { currentMember } from 'wix-members';
import { session } from 'wix-storage';
import wixUsers from "wix-users";


let imageSrc = null;

$w.onReady(async () => {
  $w('#groupmenuAdmin').collapse();
  await loadProfileImageHeader();
  await checkRole();
});

async function loadProfileImageHeader() {

  // 🔁 เคยโหลดแล้ว
  const cachedImage = session.getItem("profileImageSrc");
  console.log("มีรูปภาพ", cachedImage)
  
  if (cachedImage) {
    $w('#imageProfileHeader').src = cachedImage;
    return;
  }

  const member = await currentMember.getMember();
  const memberId = member._id;

  const result = await wixData.query("MemberDetail")
    .eq("memberID", memberId)
    .limit(1)
    .find();

  if (result.items.length === 0) return;

  const profileImage = result.items[0].imageProfile;
  imageSrc = profileImage

  if (imageSrc) {
    session.setItem("profileImageSrc", imageSrc);
    $w('#imageProfileHeader').src = imageSrc;
 
  }
}


async function checkRole() {

    let roleNames = [];

    const cached = session.getItem("memberRoles");

    if (!cached) {

        const roles = await wixUsers.currentUser.getRoles();
        roleNames = roles.map(r => r.name);
        session.setItem("memberRoles", JSON.stringify(roleNames));

    } else {

        roleNames = JSON.parse(cached);

    }

    const allow = ["Admin", "Owner", "Collaborator", "Trainer"];
    console.log("สิทธิการใช้งาน", roleNames);

    if (roleNames.some(r => allow.includes(r))) {
        $w('#groupmenuAdmin').expand();
    }
}
