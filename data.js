/* بيانات تجريبية لمشروع 00-Odoo-Syria-Healthcare-ERP — للعرض فقط (ليست بيانات سوق رسمية) */
window.DATA = {
  rate: 11500,
  governorates: ["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","دير الزور","الرقة","الحسكة","درعا","السويداء","القنيطرة"],
  drugs: [
    {id:"d01", brand:"بنادول", active:"باراسيتامول", strength:"500 مغ", form:"أقراص", mfr:"أوباري", perBox:20, perStrip:5, price:4200, rx:false,
      batches:[{no:"BN-2401", exp:"2027-03-31", qty:180},{no:"BN-2318", exp:"2026-09-30", qty:40},{no:"BN-2502", exp:"2028-01-31", qty:220}]},
    {id:"d02", brand:"سيتامول", active:"باراسيتامول", strength:"500 مغ", form:"أقراص", mfr:"الديماس", perBox:20, perStrip:5, price:3100, rx:false,
      batches:[{no:"DM-1180", exp:"2027-06-30", qty:95},{no:"DM-1204", exp:"2028-04-30", qty:140}]},
    {id:"d03", brand:"أوجمنتين", active:"أموكسيسيلين + كلافولانيك", strength:"625 مغ", form:"أقراص", mfr:"بركات", perBox:14, perStrip:7, price:18500, rx:true,
      batches:[{no:"BR-7741", exp:"2027-01-31", qty:62},{no:"BR-7802", exp:"2027-11-30", qty:110}]},
    {id:"d04", brand:"أموكسيل", active:"أموكسيسيلين", strength:"500 مغ", form:"كبسولات", mfr:"ألفا", perBox:16, perStrip:8, price:9400, rx:true,
      batches:[{no:"AL-3390", exp:"2026-12-31", qty:28},{no:"AL-3411", exp:"2027-09-30", qty:75}]},
    {id:"d05", brand:"جلوكوفاج", active:"ميتفورمين", strength:"850 مغ", form:"أقراص", mfr:"ألفا", perBox:30, perStrip:10, price:9600, rx:true,
      batches:[{no:"AL-5521", exp:"2027-05-31", qty:130},{no:"AL-5388", exp:"2026-11-30", qty:15}]},
    {id:"d06", brand:"نورفاسك", active:"أملوديبين", strength:"5 مغ", form:"أقراص", mfr:"المها", perBox:30, perStrip:10, price:11200, rx:true,
      batches:[{no:"MH-2107", exp:"2027-08-31", qty:88}]},
    {id:"d07", brand:"لوزيك", active:"أوميبرازول", strength:"20 مغ", form:"كبسولات", mfr:"أوباري", perBox:14, perStrip:7, price:8750, rx:true,
      batches:[{no:"OB-6610", exp:"2027-02-28", qty:54},{no:"OB-6712", exp:"2028-02-29", qty:96}]},
    {id:"d08", brand:"أوميبرازول ألفا", active:"أوميبرازول", strength:"20 مغ", form:"كبسولات", mfr:"ألفا", perBox:14, perStrip:7, price:6300, rx:true,
      batches:[{no:"AL-8801", exp:"2027-07-31", qty:120}]},
    {id:"d09", brand:"فنتولين", active:"سالبوتامول", strength:"100 مكغ/بخة", form:"بخاخ", mfr:"بركات", perBox:1, perStrip:1, price:24500, rx:true,
      batches:[{no:"BR-9021", exp:"2027-10-31", qty:46}]},
    {id:"d10", brand:"روسفين", active:"سيفترياكسون", strength:"1 غ", form:"فيال حقن", mfr:"أمينو", perBox:1, perStrip:1, price:14000, rx:true,
      batches:[{no:"AM-4410", exp:"2027-04-30", qty:210}]},
    {id:"d11", brand:"فولتارين", active:"ديكلوفيناك", strength:"50 مغ", form:"أقراص", mfr:"ابن الهيثم", perBox:20, perStrip:10, price:5600, rx:false,
      batches:[{no:"IH-1204", exp:"2027-12-31", qty:160}]},
    {id:"d12", brand:"كلاريتين", active:"لوراتادين", strength:"10 مغ", form:"أقراص", mfr:"الديماس", perBox:10, perStrip:5, price:6900, rx:false,
      batches:[{no:"DM-2255", exp:"2027-03-31", qty:70}]},
    {id:"d13", brand:"لانتوس", active:"إنسولين غلارجين", strength:"100 وحدة/مل", form:"قلم جاهز", mfr:"تامر", perBox:1, perStrip:1, price:78000, rx:true,
      batches:[{no:"TM-1180", exp:"2027-01-31", qty:34}]},
    {id:"d14", brand:"ليبيتور", active:"أتورفاستاتين", strength:"20 مغ", form:"أقراص", mfr:"أوباري", perBox:30, perStrip:10, price:16400, rx:true,
      batches:[{no:"OB-7712", exp:"2027-06-30", qty:64}]},
    {id:"d15", brand:"زيثروماكس", active:"أزيثرومايسين", strength:"500 مغ", form:"أقراص", mfr:"بركات", perBox:3, perStrip:3, price:12800, rx:true,
      batches:[{no:"BR-5567", exp:"2027-09-30", qty:52}]},
    {id:"d16", brand:"كونكور", active:"بيسوبرولول", strength:"5 مغ", form:"أقراص", mfr:"ألفا", perBox:30, perStrip:10, price:7900, rx:true,
      batches:[{no:"AL-9912", exp:"2027-11-30", qty:102}]},
    {id:"d17", brand:"فيتامين د3", active:"كوليكالسيفيرول", strength:"50000 وحدة", form:"كبسولات", mfr:"المها", perBox:8, perStrip:4, price:5400, rx:false,
      batches:[{no:"MH-3390", exp:"2028-05-31", qty:190}]},
    {id:"d18", brand:"سالبوتامول أوباري", active:"سالبوتامول", strength:"2 مغ/5 مل", form:"شراب", mfr:"أوباري", perBox:1, perStrip:1, price:8200, rx:true,
      batches:[{no:"OB-3320", exp:"2027-05-31", qty:58}]}
  ],
  pharmacies: [
    {id:"p1", name:"صيدلية الشفاء", gov:"دمشق", limit:3000000, used:1850000, phone:"011-331-4402"},
    {id:"p2", name:"صيدلية النور", gov:"حلب", limit:1800000, used:1620000, phone:"021-224-7710"},
    {id:"p3", name:"صيدلية الحياة", gov:"حمص", limit:1200000, used:410000, phone:"031-445-1190"},
    {id:"p4", name:"صيدلية الرحمة", gov:"اللاذقية", limit:1500000, used:700000, phone:"041-236-6655"},
    {id:"p5", name:"صيدلية ابن سينا", gov:"حماة", limit:900000, used:860000, phone:"033-221-3308"},
    {id:"p6", name:"صيدلية السلام", gov:"طرطوس", limit:1100000, used:250000, phone:"043-229-1144"},
    {id:"p7", name:"صيدلية الهدى", gov:"إدلب", limit:800000, used:120000, phone:"—"},
    {id:"p8", name:"صيدلية الأمل", gov:"دير الزور", limit:1000000, used:640000, phone:"051-228-9931"}
  ],
  routes: [
    {id:"R-01", name:"خط دمشق وريفها", driver:"محمود الحلبي", vehicle:"فان 12 — 887341", stops:3, status:"ينطلق 08:00"},
    {id:"R-02", name:"خط الساحل", driver:"سامر ديب", vehicle:"براد 8 — 552190", stops:4, status:"في التحميل"},
    {id:"R-03", name:"خط الشمال", driver:"رامي قاسم", vehicle:"فان 10 — 331027", stops:3, status:"جاهز"}
  ],
  patients: [
    {id:"SH-1042", name:"أحمد محمود الصالح", masked:"أحمد م.", age:46, sex:"ذكر", gov:"دمشق", phone:"0932-114-882",
     chronic:["سكري نوع 2","ارتفاع ضغط"], allergies:["بنسلين"], visits:[
       {date:"2026-12-18", doctor:"د. سمر الخطيب", dx:"سكري نوع 2 — متابعة", rx:"ميتفورمين 850 مغ"},
       {date:"2026-10-04", doctor:"د. سمر الخطيب", dx:"ارتفاع ضغط — تعديل جرعة", rx:"أملوديبين 5 مغ"}]},
    {id:"SH-1088", name:"ريم عبد الرحمن عوض", masked:"ريم ع.", age:31, sex:"أنثى", gov:"ريف دمشق", phone:"0955-330-117",
     chronic:["ربو تحسسي"], allergies:["أسبرين"], visits:[
       {date:"2026-12-02", doctor:"د. نضال حاج", dx:"ربو — نوبة متوسطة", rx:"سالبوتامول بخاخ"}]},
    {id:"SH-1103", name:"خالد حسين الحمصي", masked:"خالد ح.", age:58, sex:"ذكر", gov:"حمص", phone:"0944-812-330",
     chronic:["قصور قلب","ارتفاع ضغط"], allergies:["أسبرين","سلفا"], visits:[
       {date:"2026-12-11", doctor:"د. فادي مرعي", dx:"قصور قلب — مرحلة 2", rx:"بيسوبرولول 5 مغ"}]},
    {id:"SH-1150", name:"لمى سمير درويش", masked:"لمى س.", age:24, sex:"أنثى", gov:"دمشق", phone:"0937-221-905",
     chronic:["حمل — أسبوع 28"], allergies:[], visits:[
       {date:"2026-12-15", doctor:"د. رنا العلي", dx:"متابعة حمل", rx:"حديد + فيتامين د"}]},
    {id:"SH-1177", name:"عمر داود القاسم", masked:"عمر د.", age:67, sex:"ذكر", gov:"حلب", phone:"0949-770-211",
     chronic:["قصور كلوي — مرحلة 3"], allergies:[], visits:[
       {date:"2026-12-08", doctor:"د. نضال حاج", dx:"قصور كلوي — متابعة مخبرية", rx:"—"}]},
    {id:"SH-1190", name:"سمر نعيم خوري", masked:"سمر ن.", age:39, sex:"أنثى", gov:"اللاذقية", phone:"0938-664-120",
     chronic:["قصور درقية"], allergies:["سلفا"], visits:[
       {date:"2026-11-27", doctor:"د. رنا العلي", dx:"قصور درقية — ضبط الجرعة", rx:"ليفوثيروكسين"}]}
  ],
  tests: [
    {id:'t1', name:'سكر الدم', unit:'mg/dL', low:70, high:110, critLow:50, critHigh:450},
    {id:'t2', name:'خضاب الدم Hb', unit:'غ/دل', low:12, high:16, critLow:7, critHigh:20},
    {id:'t3', name:'كريات الدم البيضاء WBC', unit:'10³/µL', low:4, high:11, critLow:2, critHigh:30},
    {id:'t4', name:'الهيموغلوبين السكري HbA1c', unit:'%', low:4, high:5.7, critLow:3, critHigh:10},
    {id:'t5', name:'كرياتينين', unit:'mg/dL', low:0.6, high:1.3, critLow:0.2, critHigh:4},
    {id:'t6', name:'بوتاسيوم', unit:'mmol/L', low:3.5, high:5.1, critLow:2.5, critHigh:6.5},
    {id:'t7', name:'إنزيمات الكبد ALT', unit:'U/L', low:7, high:56, critLow:1, critHigh:500},
    {id:'t8', name:'CRP', unit:'mg/L', low:0, high:5, critLow:0, critHigh:100},
    {id:'t9', name:'هرمون الغدة الدرقية TSH', unit:'mIU/L', low:0.4, high:4, critLow:0.05, critHigh:20}
  ],
  vehicles: [
    {id:"AMB-11", name:"إسعاف 11", base:"دمشق", type:"إسعافي", oxygen:6, consumables:{أقنعة:24, محاليل:18, ضمادات:40}},
    {id:"AMB-24", name:"إسعاف 24", base:"حلب", type:"إسعافي", oxygen:3, consumables:{أقنعة:12, محاليل:9, ضمادات:22}},
    {id:"MOB-03", name:"عيادة متنقلة 03", base:"ريف دمشق", type:"عيادة متنقلة", oxygen:2, consumables:{أقنعة:30, محاليل:26, ضمادات:15}},
    {id:"AMB-07", name:"إسعاف 07", base:"حمص", type:"إسعافي", oxygen:5, consumables:{أقنعة:16, محاليل:12, ضمادات:30}},
    {id:"TRN-02", name:"نقل مريض 02", base:"اللاذقية", type:"نقل مريض", oxygen:1, consumables:{أقنعة:6, محاليل:4, ضمادات:10}}
  ],
  missions: [
    {id:"MS-2210", type:"إسعافي", from:"دمشق — المزة", to:"مشفى المواساة", vehicle:"AMB-11", priority:"حرجة", status:"في الطريق"},
    {id:"MS-2209", type:"نقل مريض", from:"حمص — بابا عمرو", to:"مشفى الباسل", vehicle:"AMB-07", priority:"عادية", status:"في الموقع"},
    {id:"MS-2208", type:"عيادة متنقلة", from:"ريف دمشق — دوما", to:"مركز الرعاية الأولية", vehicle:"MOB-03", priority:"عادية", status:"بانتظار"},
    {id:"MS-2207", type:"إسعافي", from:"حلب — صلاح الدين", to:"مشفى الكندي", vehicle:"AMB-24", priority:"حرجة", status:"مكتملة"}
  ],
  devices: [
    {id:"DV-01", name:"جهاز أشعة رقمي DR-500", serial:"SHD-DR-2019-0412", client:"مشفى المواساة — دمشق", start:"2023-05-10", months:36, sla:8, price:145000000, maint:"2026-06-15"},
    {id:"DV-02", name:"جهاز تصوير طبقي CT-128", serial:"SHD-CT-2022-0087", client:"مشفى الأسد الجامعي — دمشق", start:"2024-02-01", months:36, sla:4, price:980000000, maint:"2026-08-02"},
    {id:"DV-03", name:"منظار بطن عالي الدقة", serial:"SHD-LP-2023-1150", client:"مشفى الشامي — دمشق", start:"2025-03-12", months:24, sla:12, price:210000000, maint:"2026-09-12"},
    {id:"DV-04", name:"جهاز تخطيط قلب ECG-12", serial:"SHD-EC-2024-2201", client:"عيادة القلب — دمشق", start:"2024-11-20", months:24, sla:24, price:18500000, maint:"2026-05-20"},
    {id:"DV-05", name:"حاضنة أطفال حديثي الولادة", serial:"SHD-IN-2022-0930", client:"مشفى الكندي — حلب", start:"2022-10-05", months:48, sla:6, price:62000000, maint:"2026-04-05"},
    {id:"DV-06", name:"مضخة تسريب محكومة", serial:"SHD-PU-2025-0112", client:"مشفى الباسل — حماة", start:"2025-09-01", months:12, sla:48, price:7400000, maint:"2026-09-01"},
    {id:"DV-07", name:"جهاز غسيل كلى HD-8", serial:"SHD-HD-2021-0455", client:"مشفى تشرين — اللاذقية", start:"2021-06-18", months:60, sla:6, price:340000000, maint:"2026-06-18"},
    {id:"DV-08", name:"جهاز أشعة محمول", serial:"SHD-PX-2023-0664", client:"مشفى الوطني — طرطوس", start:"2023-12-01", months:24, sla:12, price:52000000, maint:"2026-12-01"}
  ]
};
