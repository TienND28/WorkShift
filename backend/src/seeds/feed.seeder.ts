import mongoose from "mongoose";
import { User } from "../modules/user/models/user.model.js";
import { Organization } from "../modules/organization/organization.model.js";
import { Province } from "../modules/location/province.model.js";
import { District } from "../modules/location/district.model.js";
import { Ward } from "../modules/location/ward.model.js";
import { Industry } from "../modules/organization/industry/industry.model.js";
import { Position } from "../modules/recruitment/job/position/position.model.js";
import { JobPosting, Job, JobShiftDate } from "../modules/recruitment/job/model/index.js";
import { JobPostingStatus, ShiftDateStatus, UserStatus, Gender } from "../common/enums/index.js";

// Helper to get or seed locations
async function getOrSeedLocation(provName: string, distName: string, wardName: string) {
  let prov = await Province.findOne({ name: new RegExp(provName, "i") });
  if (!prov) {
    prov = await Province.create({
      name: provName,
      code: provName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-"),
    });
  }

  let dist = await District.findOne({ name: new RegExp(distName, "i"), provinceId: prov._id });
  if (!dist) {
    dist = await District.create({
      name: distName,
      code: distName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-"),
      provinceId: prov._id,
    });
  }

  let wrd = await Ward.findOne({ name: new RegExp(wardName, "i"), districtId: dist._id });
  if (!wrd) {
    wrd = await Ward.create({
      name: wardName,
      code: wardName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-"),
      districtId: dist._id,
    });
  }

  return { provinceId: prov._id, districtId: dist._id, wardId: wrd._id };
}

// Helper to get or seed position
async function getOrSeedPosition(indCode: string, indName: string, posCode: string, posName: string) {
  let industry = await Industry.findOne({ code: indCode });
  if (!industry) {
    industry = await Industry.create({ code: indCode, name: indName, isActive: true });
  }

  let position = await Position.findOne({ code: posCode });
  if (!position) {
    position = await Position.create({
      code: posCode,
      name: posName,
      industryId: industry._id,
      isActive: true,
    });
  }

  return { industryId: industry._id, positionId: position._id };
}

export async function seedFeedData() {
  console.log("🌱 Checking if feed database needs seeding...");
  
  // Find or create test poster user
  let poster = await User.findOne({ email: "test_employer@workshift.com" });
  if (!poster) {
    poster = await User.create({
      username: "test_employer",
      fullName: "Nhà tuyển dụng mẫu",
      email: "test_employer@workshift.com",
      status: UserStatus.ACTIVE,
      isSystemAdmin: false,
    });
  }

  // Get locations
  const locationDanang = await getOrSeedLocation("Đà Nẵng", "Ngũ Hành Sơn", "Hòa Hải");
  const locationQ1 = await getOrSeedLocation("Hồ Chí Minh", "Quận 1", "Bến Nghé");
  const locationThuduc = await getOrSeedLocation("Hồ Chí Minh", "Thủ Đức", "Bình Thọ");

  // Get positions/industries
  const hospitalityInd = await getOrSeedPosition("hospitality", "Khách sạn & Du lịch", "housekeeping", "Buồng phòng");
  const fnbInd = await getOrSeedPosition("fnb", "Ăn uống & Phục vụ", "barista", "Pha chế / Barista");
  const retailInd = await getOrSeedPosition("retail", "Bán lẻ & Siêu thị", "sales-staff", "Nhân viên bán hàng");

  // Additional custom positions for Sheraton
  const posTapvu = await Position.findOneAndUpdate(
    { name: "Tạp vụ" },
    { name: "Tạp vụ", code: "tap-vu", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );
  const posBep88 = await Position.findOneAndUpdate(
    { name: "Bếp Table 88" },
    { name: "Bếp Table 88", code: "bep-table-88", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );
  const posBepBanquet = await Position.findOneAndUpdate(
    { name: "Bếp Banquet" },
    { name: "Bếp Banquet", code: "bep-banquet", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );
  const posNhang88 = await Position.findOneAndUpdate(
    { name: "Nhà hàng Table 88" },
    { name: "Nhà hàng Table 88", code: "nhang-table-88", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );
  const posHouseman = await Position.findOneAndUpdate(
    { name: "Houseman" },
    { name: "Houseman", code: "houseman", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );
  const posPoolClean = await Position.findOneAndUpdate(
    { name: "Vệ sinh hồ bơi" },
    { name: "Vệ sinh hồ bơi", code: "ve-sinh-ho-boi", industryId: hospitalityInd.industryId, isActive: true },
    { upsert: true, new: true }
  );

  // 1. Create Organization: Sheraton Danang
  let orgSheraton = await Organization.findOne({ slug: "sheraton-danang" });
  if (!orgSheraton) {
    orgSheraton = await Organization.create({
      ownerId: poster._id,
      name: "Sheraton Grand Danang Resort",
      slug: "sheraton-danang",
      description: "Resort 5 sao đẳng cấp quốc tế tại bãi biển Non Nước, Đà Nẵng.",
      logo: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=100&h=100&fit=crop",
      address: "35 Trường Sa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng",
      provinceId: locationDanang.provinceId,
      districtId: locationDanang.districtId,
      wardId: locationDanang.wardId,
      organizationType: hospitalityInd.industryId,
      contactPhone: "02363988999",
      email: "sheraton.danang@marriott.com",
      isActive: true,
      isDeleted: false,
    });
  }

  // 2. Create Organization: Highlands Coffee
  let orgHighlands = await Organization.findOne({ slug: "highlands-q1" });
  if (!orgHighlands) {
    orgHighlands = await Organization.create({
      ownerId: poster._id,
      name: "Highlands Coffee - Quận 1",
      slug: "highlands-q1",
      description: "Thương hiệu cà phê Việt hàng đầu, nơi chia sẻ niềm đam mê.",
      logo: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=100&h=100&fit=crop",
      address: "135 Nguyễn Huệ, Bến Nghé, Quận 1, Hồ Chí Minh",
      provinceId: locationQ1.provinceId,
      districtId: locationQ1.districtId,
      wardId: locationQ1.wardId,
      organizationType: fnbInd.industryId,
      contactPhone: "19001755",
      email: "contact@highlandscoffee.com.vn",
      isActive: true,
      isDeleted: false,
    });
  }

  // 3. Create Organization: WinMart+
  let orgWinmart = await Organization.findOne({ slug: "winmart-thuduc" });
  if (!orgWinmart) {
    orgWinmart = await Organization.create({
      ownerId: poster._id,
      name: "WinMart+ Thủ Đức",
      slug: "winmart-thuduc",
      description: "Chuỗi cửa hàng tiện lợi WinMart+ chất lượng, tiện ích.",
      logo: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=100&h=100&fit=crop",
      address: "24 Dân Chủ, Bình Thọ, Thủ Đức, Hồ Chí Minh",
      provinceId: locationThuduc.provinceId,
      districtId: locationThuduc.districtId,
      wardId: locationThuduc.wardId,
      organizationType: retailInd.industryId,
      contactPhone: "02471066866",
      email: "winmart.thuduc@wincommerce.com.vn",
      isActive: true,
      isDeleted: false,
    });
  }

  // Generate 10 days starting from today (so the feed dates are always fresh and active)
  const baseDate = new Date();
  baseDate.setHours(0, 0, 0, 0);

  const getRelativeDate = (offset: number): Date => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + offset);
    return d;
  };

  // Helper to format date label like "19-Jun"
  const getRelativeDateLabel = (offset: number): string => {
    const d = getRelativeDate(offset);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d.getDate()}-${months[d.getMonth()]}`;
  };

  // Date labels for reference (offset 0 to 9)
  const dateLabels = Array.from({ length: 10 }, (_, i) => getRelativeDateLabel(i));

  // --- JOB POSTING 1: Sheraton Danang (Multiple Positions) ---
  let postSheraton = await JobPosting.findOne({ organizationId: orgSheraton._id, title: /casual nhiều vị trí/i });
  if (!postSheraton) {
    postSheraton = await JobPosting.create({
      organizationId: orgSheraton._id,
      posterId: poster._id,
      title: "Sheraton Grand Danang Resort tuyển dụng casual nhiều vị trí tháng này",
      description: "Tuyển nhân sự casual hỗ trợ vận hành resort trong giai đoạn cao điểm du lịch hè. Lịch làm việc linh hoạt đăng ký theo ca.",
      location: {
        provinceId: locationDanang.provinceId,
        districtId: locationDanang.districtId,
        wardId: locationDanang.wardId,
        address: "35 Trường Sa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng",
      },
      requirements: "Có sức khỏe tốt, chăm chỉ, trung thực. Ưu tiên ứng viên có kinh nghiệm làm việc tại các khách sạn/resort 4-5 sao. Đồng phục tự chuẩn bị theo hướng dẫn.",
      benefits: "Hỗ trợ ăn ca tại canteen resort. Cung cấp nước uống và đồng phục hỗ trợ trong ca làm việc. Môi trường làm việc chuyên nghiệp, sang trọng.",
      status: JobPostingStatus.PUBLISHED,
      publishedAt: new Date(Date.now() - 3 * 3600 * 1000), // 3 hours ago
    });

    // Create Jobs for Sheraton
    const jobsData = [
      { posId: posTapvu._id, title: "Tạp vụ", salary: 300000, shifts: [
        { time: "08:00 - 16:00", slots: { 1: 2, 2: 1, 3: 2, 4: 2 } }, // offset days: slots
        { time: "16:00 - 24:00", slots: { 1: 1, 3: 1 } }
      ]},
      { posId: posBep88._id, title: "Bếp Table 88", salary: 250000, shifts: [
        { time: "05:00 - 13:00", slots: { 1: 2, 2: 2 } },
        { time: "14:00 - 22:00", slots: { 2: 1 } }
      ]},
      { posId: posBepBanquet._id, title: "Bếp Banquet", salary: 250000, shifts: [
        { time: "08:00 - 16:00", slots: { 1: 2, 2: 3, 3: 1 } },
        { time: "14:00 - 22:00", slots: { 3: 3 } }
      ]},
      { posId: posNhang88._id, title: "Nhà hàng Table 88", salary: 250000, shifts: [
        { time: "07:00 - 15:00", slots: { 1: 4 } },
        { time: "08:00 - 16:00", slots: { 2: 2 } },
        { time: "15:00 - 23:00", slots: { 2: 1 } }
      ]},
      { posId: hospitalityInd.positionId, title: "Buồng phòng", salary: 270000, shifts: [
        { time: "07:00 - 15:00", slots: { 0: 1 } },
        { time: "08:30 - 16:30", slots: { 0: 1, 2: 3 } },
        { time: "11:00 - 19:00", slots: { 0: 1 } }
      ]},
      { posId: posHouseman._id, title: "Houseman", salary: 250000, shifts: [
        { time: "11:00 - 19:00", slots: { 0: 1 } }
      ]},
      { posId: posPoolClean._id, title: "Vệ sinh hồ bơi", salary: 250000, shifts: [
        { time: "11:00 - 19:00", slots: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 } }
      ]}
    ];

    let sortOrder = 0;
    for (const item of jobsData) {
      const job = await Job.create({
        jobPostingId: postSheraton._id,
        positionId: item.posId,
        title: item.title,
        isActive: true,
        sortOrder,
      });
      sortOrder++;

      // Create Shift Dates for this Job
      for (const shift of item.shifts) {
        // Create dates for the 10-day range
        for (let offset = 0; offset < 10; offset++) {
          const slots = shift.slots[offset as keyof typeof shift.slots] || 0;
          if (slots > 0) {
            const shiftDate = getRelativeDate(offset);
            const times = shift.time.split(" - ");
            const startTimeStr = times[0] || "08:00";
            const endTimeStr = times[1] || "16:00";
            const [shHour, shMin] = startTimeStr.split(":");
            const [ehHour, ehMin] = endTimeStr.split(":");

            await JobShiftDate.create({
              jobId: job._id,
              jobPostingId: postSheraton._id,
              jobShiftTemplateId: new mongoose.Types.ObjectId(), // mock template ID
              date: shiftDate,
              startTime: `${shHour}:${shMin}`,
              endTime: `${ehHour}:${ehMin}`,
              totalSlots: slots,
              assignedCount: 0,
              reservedCount: 0,
              salary: item.salary,
              genderRequirement: Gender.ANY,
              status: ShiftDateStatus.OPEN,
              isOpen: true,
            });
          }
        }
      }
    }
    console.log("   ✅ Seeded Sheraton Danang Resort (Multiple Positions) Job Posting!");
  }

  // --- JOB POSTING 2: Highlands Coffee (Single Position) ---
  let postHighlands = await JobPosting.findOne({ organizationId: orgHighlands._id });
  if (!postHighlands) {
    postHighlands = await JobPosting.create({
      organizationId: orgHighlands._id,
      posterId: poster._id,
      title: "Tuyển gấp Nhân viên pha chế ca tối tại Nguyễn Huệ",
      description: "Tuyển nhân viên pha chế (Barista) ca tối 18:00 - 22:00, từ Thứ 2 đến Thứ 6. Được đào tạo kỹ năng pha chế chuyên nghiệp và làm việc trong môi trường năng động.",
      location: {
        provinceId: locationQ1.provinceId,
        districtId: locationQ1.districtId,
        wardId: locationQ1.wardId,
        address: "135 Nguyễn Huệ, Bến Nghé, Quận 1, Hồ Chí Minh",
      },
      requirements: "Ưu tiên các bạn sinh viên có kinh nghiệm pha chế cơ bản, nhanh nhẹn, giao tiếp tốt, có ngoại hình ưa nhìn.",
      benefits: "Lương 45.000đ/giờ + thưởng doanh số. Phụ cấp gửi xe và giảm giá 50% đồ uống khi mua tại cửa hàng trong ca làm việc.",
      status: JobPostingStatus.PUBLISHED,
      publishedAt: new Date(Date.now() - 5 * 3600 * 1000), // 5 hours ago
    });

    const job = await Job.create({
      jobPostingId: postHighlands._id,
      positionId: fnbInd.positionId,
      title: "Nhân viên Pha chế / Barista (Ca tối)",
      isActive: true,
      sortOrder: 0,
    });

    // Create a shift date for testing
    await JobShiftDate.create({
      jobId: job._id,
      jobPostingId: postHighlands._id,
      jobShiftTemplateId: new mongoose.Types.ObjectId(),
      date: getRelativeDate(0),
      startTime: "18:00",
      endTime: "22:00",
      totalSlots: 3,
      assignedCount: 0,
      reservedCount: 0,
      salary: 45000,
      genderRequirement: Gender.ANY,
      status: ShiftDateStatus.OPEN,
      isOpen: true,
    });
    console.log("   ✅ Seeded Highlands Coffee (Single Position) Job Posting!");
  }

  // --- JOB POSTING 3: WinMart+ (Single Position with Image URL) ---
  let postWinmart = await JobPosting.findOne({ organizationId: orgWinmart._id });
  if (!postWinmart) {
    postWinmart = await JobPosting.create({
      organizationId: orgWinmart._id,
      posterId: poster._id,
      title: "Cần tuyển Nhân viên Bán hàng & Thu ngân siêu thị WinMart+",
      description: "Tuyển gấp nhân viên bán hàng kiêm thu ngân ca sáng từ 6:00 - 14:00 các ngày cuối tuần (Thứ 7 & Chủ Nhật). Phù hợp cho sinh viên làm thêm cuối tuần.",
      location: {
        provinceId: locationThuduc.provinceId,
        districtId: locationThuduc.districtId,
        wardId: locationThuduc.wardId,
        address: "24 Dân Chủ, Bình Thọ, Thủ Đức, Hồ Chí Minh",
      },
      requirements: "Trung thực, cẩn thận trong việc thanh toán và đếm tiền. Có thái độ phục vụ khách hàng lịch sự và chu đáo.",
      benefits: "Lương 28.000đ/giờ. Được đào tạo nghiệp vụ thu ngân và cơ hội thăng tiến lên Cửa hàng phó sau 6 tháng làm việc tích cực.",
      status: JobPostingStatus.PUBLISHED,
      publishedAt: new Date(Date.now() - 8 * 3600 * 1000), // 8 hours ago
    });

    const job = await Job.create({
      jobPostingId: postWinmart._id,
      positionId: retailInd.positionId,
      title: "Nhân viên Bán hàng & Thu ngân (Cuối tuần)",
      isActive: true,
      sortOrder: 0,
    });

    await JobShiftDate.create({
      jobId: job._id,
      jobPostingId: postWinmart._id,
      jobShiftTemplateId: new mongoose.Types.ObjectId(),
      date: getRelativeDate(1),
      startTime: "06:00",
      endTime: "14:00",
      totalSlots: 5,
      assignedCount: 0,
      reservedCount: 0,
      salary: 28000,
      genderRequirement: Gender.ANY,
      status: ShiftDateStatus.OPEN,
      isOpen: true,
    });
    console.log("   ✅ Seeded WinMart+ (Single Position) Job Posting!");
  }

  console.log("🎉 Seed finished successfully!");
}
