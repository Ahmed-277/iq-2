// seed-questions-node.js
const fs = require("fs");
const path = require("path");

const categories = {
  technology: [
    { sub:"history", template: (i)=>({ text: `سؤال تكنولوجي تاريخي رقم ${i}`, difficulty: i%3===0?"hard":(i%3===1?"medium":"easy") }) },
    { sub:"programming", template: (i)=>({ text: `سؤال برمجي عام رقم ${i}`, difficulty: i%3===0?"hard":(i%3===1?"medium":"easy") }) },
    { sub:"hardware", template: (i)=>({ text: `سؤال هاردوير رقم ${i}`, difficulty: i%3===0?"hard":(i%3===1?"medium":"easy") }) }
  ],
  sports: [
    { sub:"football", template: (i)=>({ text: `سؤال كرة قدم رقم ${i}`, difficulty: i%2===0?"easy":"medium" }) },
    { sub:"basketball", template: (i)=>({ text: `سؤال كرة سلة رقم ${i}`, difficulty: "easy" }) }
  ],
  history: [
    { sub:"ancient", template: (i)=>({ text: `سؤال تاريخي قديم رقم ${i}`, difficulty: "medium" }) }
  ]
};

function genMcq(category, text, idx, tags){
  return {
    id: `${category}_${idx}`,
    category: category,
    tags: tags || [category],
    difficulty: idx%5===0?"hard":(idx%5<=2?"easy":"medium"),
    type: "mcq",
    text: text,
    options: ["خيار أ","خيار ب","خيار ج","خيار د"],
    answer: Math.floor(Math.random()*4)
  };
}

function ensureDir(p){
  if(!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

async function generateLocalFiles(perCategoryCount){
  perCategoryCount = perCategoryCount || 1000;
  const outDir = path.join(__dirname, "assets", "questions");
  ensureDir(outDir);
  for(const cat of Object.keys(categories)){
    const arr = [];
    for(let i=1;i<=perCategoryCount;i++){
      const group = categories[cat][i % categories[cat].length];
      const text = group.template(i).text;
      const tags = [group.sub, cat];
      arr.push(genMcq(cat, text, i, tags));
    }
    const filePath = path.join(outDir, `${cat}.json`);
    fs.writeFileSync(filePath, JSON.stringify(arr, null, 2), "utf8");
    console.log("wrote", filePath, arr.length);
  }
}

async function uploadToFirestore(perCategoryCount){
  const admin = require("firebase-admin");
  if(!process.env.GOOGLE_APPLICATION_CREDENTIALS){
    console.error("Set GOOGLE_APPLICATION_CREDENTIALS env var to your service account JSON");
    process.exit(1);
  }
  admin.initializeApp({ credential: admin.credential.applicationDefault() });
  const db = admin.firestore();
  for(const cat of Object.keys(categories)){
    for(let i=1;i<=perCategoryCount;i++){
      const group = categories[cat][i % categories[cat].length];
      const text = group.template(i).text;
      const doc = genMcq(cat, text, i, [group.sub,cat]);
      const ref = db.collection("questions").doc(doc.id);
      await ref.set(doc);
      if(i % 100 === 0) console.log("uploaded", cat, i);
    }
  }
  console.log("upload complete");
}

async function main(){
  const count = parseInt(process.argv[2] || "1000", 10);
  const mode = process.argv[3] || "local"; // local | firestore
  if(mode === "local"){
    await generateLocalFiles(count);
  } else {
    await uploadToFirestore(count);
  }
}

main().catch(console.error);
