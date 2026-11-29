const {test}=require('node:test'),assert=require('node:assert/strict');
const {wrapLines,sectionsFromPlan}=require('../dist/invitation.js');
test('invitation wraps long notes and unbroken words without dropping text',()=>{
 const ctx={measureText:s=>({width:s.length*10})},text='Chocolate con malvaviscos\n'+'a'.repeat(120);
 const lines=wrapLines(ctx,text,200);assert(lines.every(s=>s.length<=20));assert.equal(lines.join('').replaceAll(' ',''),text.replaceAll('\n','').replaceAll(' ',''));
});
test('download contains all chosen details and no controls',()=>{
 const sections=sectionsFromPlan({city:'Cajamarca',invitation:{day:'Sábado 5',time:'6:00 p. m.',cravings:'Café (Latte) · Tortas (Tres leches)',ambience:'Al aire libre · Con musiquita de fondo',note:'Sin azúcar'}});
 assert.equal(sections.length,5);assert(sections.some(s=>s.text==='Café (Latte)\nTortas (Tres leches)'));assert(sections.some(s=>s.text==='Sorpresa · Cajamarca'));assert(sections.some(s=>s.text==='Sin azúcar'));assert(!JSON.stringify(sections).includes('Descargar'));
});
