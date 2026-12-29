/* ผลงานที่ให้โหวต แก้ไฟล์นี้ไฟล์เดียวเมื่อมีคลิป
   clip ใส่ได้: ลิงก์ YouTube, ไฟล์วิดีโอ (.mp4 เช่น "assets/central-a.mp4") หรือรูปภาพ
   เว้นว่าง "" = ขึ้นว่าคลิปกำลังมา และยังกดโหวตไม่ได้
   id ของป้ายต้องตรงกับ VOTE_BOARDS ใน Apps Script, id ของผลงานเป็นตัวอักษร a-z ตัวเดียว */
const VOTE_BOARDS = [
  {
    id: "central",
    goal: 1,
    name: "LED Comma Central World",
    options: [
      { id: "a", name: "แบบ A", clip: "" },
      { id: "b", name: "แบบ B", clip: "" },
      { id: "c", name: "แบบ C", clip: "" },
    ],
  },
  {
    id: "mbk",
    goal: 2,
    name: "MBK MEGA LED",
    options: [
      { id: "a", name: "แบบ A", clip: "" },
      { id: "b", name: "แบบ B", clip: "" },
      { id: "c", name: "แบบ C", clip: "" },
    ],
  },
];
