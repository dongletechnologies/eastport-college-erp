const fs = require('fs');
const path = require('path');

// 1. Patch src/components/ModuleViewsController.tsx
const mvcPath = path.join(__dirname, '..', 'src', 'components', 'ModuleViewsController.tsx');
let mvc = fs.readFileSync(mvcPath, 'utf8');

// Replace usr.email, usr.fullName, usr.role
mvc = mvc.replace(/const mName = usr\.fullName\.toLowerCase\(\)\.includes\(q\);/g, 'const mName = (usr.fullName || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const mEmail = usr\.email\.toLowerCase\(\)\.includes\(q\);/g, 'const mEmail = (usr.email || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const mRole = usr\.role\.toLowerCase\(\)\.includes\(q\);/g, 'const mRole = (usr.role || "").toLowerCase().includes(q); const mAdm = (usr.admissionNo || "").toLowerCase().includes(q);');
mvc = mvc.replace(/return mName \|\| mEmail \|\| mRole;/g, 'return mName || mEmail || mRole || mAdm;');

// Replace st.email in attendance
mvc = mvc.replace(/const matchEmail = st\.email\.toLowerCase\(\)\.includes\(q\);/g, 'const matchEmail = (st.email || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const matchEmp = st\.employeeNo\.toLowerCase\(\)\.includes\(q\);/g, 'const matchEmp = (st.employeeNo || "").toLowerCase().includes(q);');

// Replace u.email.toLowerCase() in account filters
mvc = mvc.replace(/u\.email\.toLowerCase\(\) !== newTeacherAcc\.email\.toLowerCase\(\)/g, '(u.email || "").toLowerCase() !== (newTeacherAcc.email || "").toLowerCase()');
mvc = mvc.replace(/u\.email\.toLowerCase\(\) !== newNontAcc\.email\.toLowerCase\(\)/g, '(u.email || "").toLowerCase() !== (newNontAcc.email || "").toLowerCase()');
mvc = mvc.replace(/u\.email\.toLowerCase\(\) !== newAcc\.email\.toLowerCase\(\)/g, '(!u.email || !newAcc.email || u.email.toLowerCase() !== newAcc.email.toLowerCase())');
mvc = mvc.replace(/u\.employeeNo\.toLowerCase\(\) !== newAcc\.employeeNo\.toLowerCase\(\)/g, '(!u.employeeNo || !newAcc.employeeNo || u.employeeNo.toLowerCase() !== newAcc.employeeNo.toLowerCase())');
mvc = mvc.replace(/u\.admissionNo\.toLowerCase\(\) !== newAcc\.admissionNo\.toLowerCase\(\)/g, '(!u.admissionNo || !newAcc.admissionNo || u.admissionNo.toLowerCase() !== newAcc.admissionNo.toLowerCase())');

// Replace currentUser?.email
mvc = mvc.replace(/\(s\) => \(props as any\)\.currentUser\?\.email && s\.email\.toLowerCase\(\) === \(props as any\)\.currentUser\.email\.toLowerCase\(\)/g, '(s) => (props as any).currentUser?.email && s.email && s.email.toLowerCase() === (props as any).currentUser.email.toLowerCase()');

// Replace st.fullName / st.admissionNo in attendance and cards
mvc = mvc.replace(/const matchName = st\.fullName\.toLowerCase\(\)\.includes\(q\);/g, 'const matchName = (st.fullName || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const matchAdm = st\.admissionNo\.toLowerCase\(\)\.includes\(q\);/g, 'const matchAdm = (st.admissionNo || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const matchRole = st\.role\.toLowerCase\(\)\.includes\(q\);/g, 'const matchRole = (st.role || "").toLowerCase().includes(q);');

// Replace transport vehicle filters
mvc = mvc.replace(/v\.plateNumber\.toLowerCase\(\)\.includes\(transportSearch\.toLowerCase\(\)\)/g, '(v.plateNumber || "").toLowerCase().includes((transportSearch || "").toLowerCase())');
mvc = mvc.replace(/v\.model\.toLowerCase\(\)\.includes\(transportSearch\.toLowerCase\(\)\)/g, '(v.model || "").toLowerCase().includes((transportSearch || "").toLowerCase())');
mvc = mvc.replace(/rt\.name\.toLowerCase\(\)\.includes\(transportSearch\.toLowerCase\(\)\)/g, '(rt.name || "").toLowerCase().includes((transportSearch || "").toLowerCase())');

// Replace allergies and exam scorecard search
mvc = mvc.replace(/return st\.fullName\.toLowerCase\(\)\.includes\(q\) \|\| st\.admissionNo\.toLowerCase\(\)\.includes\(q\);/g, 'return (st.fullName || "").toLowerCase().includes(q) || (st.admissionNo || "").toLowerCase().includes(q);');
mvc = mvc.replace(/s\.fullName\.toLowerCase\(\)\.includes\(examScorecardSearchQuery\.toLowerCase\(\)\) \|\|\s+s\.admissionNo\.toLowerCase\(\)\.includes\(examScorecardSearchQuery\.toLowerCase\(\)\)/g, '(s.fullName || "").toLowerCase().includes((examScorecardSearchQuery || "").toLowerCase()) || (s.admissionNo || "").toLowerCase().includes((examScorecardSearchQuery || "").toLowerCase())');
mvc = mvc.replace(/st\.fullName\.toLowerCase\(\)\.includes\(batchSearchTerm\.toLowerCase\(\)\) \|\|\s+st\.admissionNo\.toLowerCase\(\)\.includes\(batchSearchTerm\.toLowerCase\(\)\)/g, '(st.fullName || "").toLowerCase().includes((batchSearchTerm || "").toLowerCase()) || (st.admissionNo || "").toLowerCase().includes((batchSearchTerm || "").toLowerCase())');

// Roles directory
mvc = mvc.replace(/return s\.name\.toLowerCase\(\)\.includes\(q\) \|\| s\.code\.toLowerCase\(\)\.includes\(q\) \|\| s\.description\.toLowerCase\(\)\.includes\(q\);/g, 'return (s.name || "").toLowerCase().includes(q) || (s.code || "").toLowerCase().includes(q) || (s.description || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const matchName = r\.label\.toLowerCase\(\)\.includes\(q\);/g, 'const matchName = (r.label || "").toLowerCase().includes(q);');
mvc = mvc.replace(/const matchDesc = r\.desc\.toLowerCase\(\)\.includes\(q\);/g, 'const matchDesc = (r.desc || "").toLowerCase().includes(q);');

fs.writeFileSync(mvcPath, mvc, 'utf8');
console.log('✓ Successfully patched ModuleViewsController.tsx with defensive null guards.');

// 2. Patch src/services/dataConsistencyService.ts
const dcsPath = path.join(__dirname, '..', 'src', 'services', 'dataConsistencyService.ts');
let dcs = fs.readFileSync(dcsPath, 'utf8');

dcs = dcs.replace(/u\.email\.includes\("admin@"\)/g, '(u.email || "").includes("admin@")');
dcs = dcs.replace(/u\.email\.includes\(st\.admissionNo\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\/g, ""\)\)/g, '(u.email || "").includes(st.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, ""))');

fs.writeFileSync(dcsPath, dcs, 'utf8');
console.log('✓ Successfully patched dataConsistencyService.ts with defensive null guards.');
