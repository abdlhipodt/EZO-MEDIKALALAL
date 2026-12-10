// أدوات تصدير الملفات: PDF / Word / Excel + المشاركة والحفظ
const SRC={
  h2c:'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  pdf:'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  xl:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
};
const P={};
function load(k,ready){
  if(ready())return Promise.resolve();
  return P[k]||(P[k]=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=SRC[k];
    s.onload=()=>ok();s.onerror=()=>{delete P[k];no(new Error('load:'+k))};
    document.head.appendChild(s);
  }));
}
export const MIME={pdf:'application/pdf',word:'application/msword',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
export const EXT={pdf:'.pdf',word:'.doc',xlsx:'.xlsx'};

// PDF من HTML (صور بدقة عالية، يدعم العربية كما تظهر في المتصفح) مع تقسيم الصفحات
export async function mkPdf(html,width){
  await Promise.all([load('h2c',()=>window.html2canvas),load('pdf',()=>window.jspdf)]);
  const w=document.createElement('div');
  w.style.cssText='position:fixed;left:-10000px;top:0;width:'+(width||680)+'px;background:#fff;color:#111;direction:rtl';
  w.innerHTML=html;document.body.appendChild(w);
  try{
    if(document.fonts&&document.fonts.ready)await document.fonts.ready;
    const cv=await window.html2canvas(w,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
    const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
    const m=10,pw=210-2*m,ph=297-2*m,k=pw/cv.width,sl=Math.floor(ph/k);
    for(let y=0,i=0;y<cv.height;y+=sl,i++){
      const part=document.createElement('canvas');part.width=cv.width;part.height=Math.min(sl,cv.height-y);
      part.getContext('2d').drawImage(cv,0,y,cv.width,part.height,0,0,cv.width,part.height);
      if(i)pdf.addPage();
      pdf.addImage(part.toDataURL('image/jpeg',.92),'JPEG',m,m,pw,part.height*k);
    }
    return pdf.output('blob');
  }finally{w.remove()}
}

// Word: مستند HTML بصيغة تفتحها Word وWPS وGoogle Docs
export function mkDoc(html,title){
  const h='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>'+(title||'EZO')+'</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>body{font-family:Tahoma,Arial,sans-serif;direction:rtl;text-align:right}table{border-collapse:collapse}td,th{padding:4px 6px;text-align:right}</style></head><body dir="rtl">'+html+'</body></html>';
  return new Blob(['\ufeff',h],{type:MIME.word});
}

// Excel: sheets = [{name, rows:[[...],[...]], cols:[عرض الأعمدة]}]
export async function mkXlsx(sheets){
  await load('xl',()=>window.XLSX);
  const X=window.XLSX,wb=X.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  sheets.forEach(s=>{
    const ws=X.utils.aoa_to_sheet(s.rows);
    if(s.cols)ws['!cols']=s.cols.map(c=>({wch:c}));
    X.utils.book_append_sheet(wb,ws,String(s.name).slice(0,31));
  });
  const out=X.write(wb,{bookType:'xlsx',type:'array'});
  return new Blob([out],{type:MIME.xlsx});
}

export function dl(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
// مشاركة الملف نفسه (واتساب، Drive...) وإن لم يدعمها الجهاز يُحفظ على الجوال
export async function shareFile(blob,name){
  const f=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[f]})){
    try{await navigator.share({files:[f],title:name});return 'shared'}catch(e){if(e&&e.name==='AbortError')return 'cancel'}
  }
  dl(blob,name);return 'saved';
}
